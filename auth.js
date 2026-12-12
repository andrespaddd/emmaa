(function () {
  'use strict';
  const CONFIG = {
    apiKey: "AIzaSyDGJJmtG_1k-_0ujE37oYqSTRPF_qhkMLo",
    authDomain: "emmaa-b13f5.firebaseapp.com",
    projectId: "emmaa-b13f5",
    storageBucket: "emmaa-b13f5.firebasestorage.app",
    messagingSenderId: "382176543301",
    appId: "1:382176543301:web:ff13e15f8e680c4016592c"
  };
  const USERS = {
    Andrea: { email: "andre.spad.2007x@gmail.com", uid: "JZkSmx59xcVEUJPfupiOnZt577l2" },
    Emma: { email: "qyrorivolution@gmail.com", uid: "NyahwFc5KlYothMZw0w020SAvlC2" }
  };
  const LOCKS = "profileLocks_v1";
  const LEASE_MS = 90000;
  const HEARTBEAT_MS = 25000;
  const SESSION_KEY = "loveApp_deviceSession_v2";
  const ROLE_KEY = "loveApp_authenticatedRole_v2";
  const dbKey = "loveApp_selectedUser_v1";
  localStorage.removeItem(dbKey);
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
    if (location.pathname.endsWith("/app.html") || location.pathname === "/") {
      location.reload();
    } else {
      location.replace("./app.html");
    }
  }

  async function signIn(role, password) {
    const account = USERS[role];
    if (!account) throw new Error("Profilo non valido.");
    await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    const credential = await auth.signInWithEmailAndPassword(account.email, password);
    if (credential.user.uid !== account.uid) {
      await auth.signOut();
      throw new Error("L'account Firebase selezionato non corrisponde al profilo " + role + ".");
    }
    try {
      await acquire(role, credential.user.uid);
    } catch (e) {
      await auth.signOut();
      throw e;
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
    await authReady;
    const user = auth.currentUser;
    const role = localStorage.getItem(ROLE_KEY);
    const account = USERS[role];
    if (!user || !account || user.uid !== account.uid) return false;
    // La validità del lock deve essere verificata online: la cache offline
    // non può autorizzare l'apertura di una sessione protetta.
    const snap = await db.collection(LOCKS).doc(role).get({ source: "server" });
    const data = snap.exists ? snap.data() : null;
    const leaseUntil = data && data.leaseUntil && typeof data.leaseUntil.toMillis === "function"
      ? data.leaseUntil.toMillis() : 0;
    if (!data || data.uid !== user.uid || data.sessionId !== sessionId || leaseUntil <= Date.now()) return false;
    activeRole = role;
    startHeartbeat();
    return true;
  }

  async function guardPage() {
    if (location.pathname.endsWith("/app.html")) return true;
    try {
      const ok = await validateCurrentSession();
      if (!ok) {
        location.replace("./app.html");
      } else {
        document.documentElement.style.visibility = "visible";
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
    if (location.pathname.endsWith("/app.html")) return Promise.resolve(true);
    if (!pageAccessPromise) pageAccessPromise = guardPage();
    return pageAccessPromise;
  }

  window.LoveAuth = { auth, db, users: USERS, signIn, release, validateCurrentSession, guardPage, ensurePageAccess, get role() { return activeRole || localStorage.getItem(ROLE_KEY); } };
  window.addEventListener("pagehide", () => {
    // Non cancellare il lock su pagehide: la navigazione tra pagine della PWA
    // deve mantenere la sessione. Il lease scade automaticamente in caso di crash.
  });
  if (!location.pathname.endsWith("/app.html")) {
    document.documentElement.style.visibility = "hidden";
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", ensurePageAccess, { once: true });
    } else {
      ensurePageAccess();
    }
  }
})();
