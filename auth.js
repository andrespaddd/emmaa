(function () {
  'use strict';
  const CONFIG = {
    apiKey: "AIzaSyDGJJmtg_1k-_0ujE37oYqSTRPf_qhkmLo",
    authDomain: "emmaa-b13f5.firebaseapp.com",
    projectId: "emmaa-b13f5",
    storageBucket: "emmaa-b13f5.firebasestorage.app",
    messagingSenderId: "382176543301",
    appId: "1:382176543301:web:ff13e15f8e680c4016592c"
  };
  const ROLES = ['Andrea', 'Emma'];
  const LOCKS = "profileLocks_v1";
  const LEASE_MS = 90000;
  const HEARTBEAT_MS = 25000;
  const SESSION_KEY = "loveApp_deviceSession_v2";
  const ROLE_KEY = "loveApp_authenticatedRole_v2";
  const dbKey = "loveApp_selectedUser_v1";
  const isLandingPage = () => location.pathname.endsWith("/") || location.pathname.endsWith("/index.html");
  const isAppEntryPage = () => location.pathname.endsWith("/app.html") || location.pathname.endsWith("/home.html");
  const sessionId = (function () {
    let value = localStorage.getItem(SESSION_KEY);
    if (!value) {
      value = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() :
        Date.now().toString(36) + Math.random().toString(36).slice(2);
      localStorage.setItem(SESSION_KEY, value);
    }
    return value;
  })();
  if (!window.firebase) throw new Error("Firebase SDK non caricato.");
  if (!firebase.apps.length) firebase.initializeApp(CONFIG);
  const auth = firebase.auth();
  const db = firebase.firestore();
  let activeRole = null;
  let heartbeat = null;
  let releasing = false;
  const authReady = new Promise(resolve => {
    let unsubscribe = null;
    unsubscribe = auth.onAuthStateChanged(user => {
      if (unsubscribe) unsubscribe();
      resolve(user);
    });
  });

  async function acquire(role, uid) {
    const ref = db.collection(LOCKS).doc(role);
    await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      const old = snap.exists ? snap.data() : null;
      const now = Date.now();
      const oldLeaseUntil = old && old.leaseUntil && typeof old.leaseUntil.toMillis === "function"
        ? old.leaseUntil.toMillis() : (old ? Number(old.leaseUntil) || 0 : 0);
      if (old && oldLeaseUntil > now &&
          !(old.uid === uid && old.sessionId === sessionId)) {
        throw new Error(role + " è già in uso su un altro dispositivo. Esci da quel dispositivo oppure attendi la scadenza della sessione.");
      }
      tx.set(ref, {
        uid, sessionId, leaseUntil: firebase.firestore.Timestamp.fromMillis(now + LEASE_MS),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    activeRole = role;
    localStorage.setItem(ROLE_KEY, role);
    localStorage.removeItem(dbKey);
    startHeartbeat();
  }

  function startHeartbeat() {
    clearInterval(heartbeat);
    heartbeat = setInterval(async () => {
      if (!activeRole || releasing) return;
      const role = activeRole;
      const user = auth.currentUser;
      if (!user) return;
      const ref = db.collection(LOCKS).doc(role);
      try {
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          const data = snap.exists ? snap.data() : null;
          if (!data || data.uid !== user.uid || data.sessionId !== sessionId) {
            throw new Error("Sessione non più valida");
          }
          tx.update(ref, {
            leaseUntil: firebase.firestore.Timestamp.fromMillis(Date.now() + LEASE_MS),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        });
      } catch (e) {
        // Una perdita di rete non invalida la sessione locale: ritenteremo
        // al prossimo heartbeat senza espellere l'utente dall'app.
        const transient = !navigator.onLine ||
          e.code === "unavailable" ||
          e.code === "deadline-exceeded" ||
          e.code === "network-request-failed";
        if (transient) {
          console.warn("Heartbeat in attesa della connessione:", e);
          return;
        }
        console.error("Heartbeat sessione fallito:", e);
        await forceLocalSignOut();
      }
    }, HEARTBEAT_MS);
  }

  async function forceLocalSignOut() {
    clearInterval(heartbeat);
    heartbeat = null;
    activeRole = null;
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(dbKey);
    try { await auth.signOut(); } catch (_) {}
    if (isAppEntryPage() || isLandingPage()) {
      location.reload();
    } else {
      location.replace("./app.html");
    }
  }

  async function signIn(role) {
    if (!ROLES.includes(role)) throw new Error('Profilo non valido.');
    // L'utente sceglie soltanto il profilo: Firebase anonimo e il lock
    // sono servizi invisibili, mai una schermata o una credenziale richiesta.
    let user = auth.currentUser;
    try {
      await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
      if (user && !user.isAnonymous) {
        await auth.signOut();
        user = null;
      }
      if (!user) {
        const credential = await auth.signInAnonymously();
        user = credential.user;
      }
      try {
        await acquire(role, user.uid);
      } catch (lockError) {
        const msg = String((lockError && lockError.message) || '').toLowerCase();
        const quota = lockError && (
          lockError.code === 'resource-exhausted' ||
          lockError.code === 'quota-exceeded' ||
          lockError.code === 'firestore/resource-exhausted' ||
          msg.includes('quota exceeded') ||
          msg.includes('resource exhausted')
        );
        if (!quota && !(!navigator.onLine || (lockError && ['unavailable','deadline-exceeded','network-request-failed'].includes(lockError.code)))) {
          throw lockError;
        }
        console.warn('Lock remoto non disponibile: accesso locale al profilo.', lockError);
        activeRole = role;
        localStorage.setItem(ROLE_KEY, role);
      }
    } catch (authError) {
      const code = authError && authError.code;
      const noAnonymousProvider = code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation';
      const offline = !navigator.onLine || code === 'auth/network-request-failed';
      if (!noAnonymousProvider && !offline) throw authError;
      // Modalità locale: un tocco sul profilo basta, senza password né provider Firebase.
      activeRole = role;
      localStorage.setItem(ROLE_KEY, role);
      console.warn('Accesso locale senza autenticazione Firebase:', authError);
    }
    return role;
  }

  async function release() {
    releasing = true;
    clearInterval(heartbeat);
    heartbeat = null;
    const role = activeRole || localStorage.getItem(ROLE_KEY);
    const user = auth.currentUser;
    try {
      if (role && user) {
        const ref = db.collection(LOCKS).doc(role);
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) return;
          const data = snap.data();
          if (data.uid === user.uid && data.sessionId === sessionId) tx.delete(ref);
        });
      }
    } finally {
      activeRole = null;
      localStorage.removeItem(ROLE_KEY);
      localStorage.removeItem(dbKey);
      await auth.signOut();
      releasing = false;
    }
  }

  async function validateCurrentSession() {
    if (typeof auth.authStateReady === "function") await auth.authStateReady();
    await authReady;
    const user = auth.currentUser;
    const role = localStorage.getItem(ROLE_KEY);
    if (!ROLES.includes(role)) return false;
    // Se il dispositivo era entrato in modalità locale, ripristina direttamente il profilo.
    if (!user) {
      activeRole = role;
      return true;
    }
    if (!user.isAnonymous) return false;

    // Se Firebase Auth conserva già l'utente su questo dispositivo,
    // non chiediamo di nuovo la password. Online controlliamo il lock:
    // se è scaduto lo riacquisiamo automaticamente per la stessa sessione.
    try {
      const ref = db.collection(LOCKS).doc(role);
      const snap = await ref.get({ source: "server" });
      const data = snap.exists ? snap.data() : null;
      const leaseUntil = data && data.leaseUntil && typeof data.leaseUntil.toMillis === "function"
        ? data.leaseUntil.toMillis() : (data ? Number(data.leaseUntil) || 0 : 0);
      const now = Date.now();

      if (data && data.uid === user.uid && data.sessionId === sessionId && leaseUntil > now) {
        // Sessione ancora attiva: basta ripristinare il ruolo locale.
      } else {
        // acquire() rinnova il lock scaduto o mancante; rifiuta invece
        // un altro dispositivo che sta ancora usando attivamente il profilo.
        try {
          await acquire(role, user.uid);
        } catch (lockError) {
          if (lockError && /è già in uso su un altro dispositivo/.test(lockError.message || "")) {
            return false;
          }
          throw lockError;
        }
      }
    } catch (e) {
      const transient = !navigator.onLine ||
        e.code === "unavailable" ||
        e.code === "deadline-exceeded" ||
        e.code === "network-request-failed";
      if (!transient) throw e;
      // Offline: Firebase Auth deve aver già ripristinato l'utente persistito
      // e il ruolo locale deve corrispondere al suo UID.
      if (!user.isAnonymous || localStorage.getItem(ROLE_KEY) !== role) return false;
      console.warn("Sessione locale ripristinata offline:", role);
    }

    activeRole = role;
    if (navigator.onLine) startHeartbeat();
    return true;
  }

  function signalSpaPageReady() {
    if (window.parent !== window) window.parent.postMessage({ type: "emma:page-ready", page: location.pathname.split("/").pop() }, location.origin);
  }

  async function guardPage() {
    if (isAppEntryPage() || isLandingPage()) {
      signalSpaPageReady();
      return true;
    }
    try {
      const ok = await validateCurrentSession();
      if (!ok) {
        location.replace("./app.html");
      } else {
        document.documentElement.style.visibility = "visible";
        signalSpaPageReady();
      }
      return ok;
    } catch (e) {
      console.error("Verifica sessione fallita:", e);
      location.replace("./app.html");
      return false;
    }
  }

  let pageAccessPromise = null;
  function ensurePageAccess() {
    if (isAppEntryPage() || isLandingPage()) return Promise.resolve(true);
    if (!pageAccessPromise) pageAccessPromise = guardPage();
    return pageAccessPromise;
  }

  window.LoveAuth = { auth, db, roles: ROLES, signIn, release, validateCurrentSession, guardPage, ensurePageAccess, get role() { return activeRole || localStorage.getItem(ROLE_KEY); } };
  window.addEventListener("pagehide", () => {
    // Non cancellare il lock su pagehide: la navigazione tra pagine della PWA
    // deve mantenere la sessione. Il lease scade automaticamente in caso di crash.
  });
  if (location.pathname.endsWith("/home.html")) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", signalSpaPageReady, { once: true });
    else signalSpaPageReady();
  }
  if (!(isAppEntryPage() || isLandingPage())) {
    document.documentElement.style.visibility = "hidden";
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", ensurePageAccess, { once: true });
    } else {
      ensurePageAccess();
    }
  }
})();
