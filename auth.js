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
  const UID_BY_ROLE = { Andrea: 'fB9YZ3R9JWeOBGJVLDsKenztLlC3', Emma: 'NyahwFc5KlYothMZw0w020SAvlC2' };
  const EMAIL_BY_ROLE = { Andrea: 'andre.spad.2007x@gmail.com', Emma: 'qyrorivolution@gmail.com' };
  const ROLE_KEY = "loveApp_authenticatedRole_v2";
  const dbKey = "loveApp_selectedUser_v1";
  const isLandingPage = () => location.pathname.endsWith("/") || location.pathname.endsWith("/index.html");
  const isAppEntryPage = () => location.pathname.endsWith("/app.html") || location.pathname.endsWith("/home.html");
  if (!window.firebase) throw new Error("Firebase SDK non caricato.");
  if (!firebase.apps.length) firebase.initializeApp(CONFIG);
  const auth = firebase.auth();
  const db = firebase.firestore();

  async function signIn(role) {
    if (!ROLES.includes(role)) throw new Error('Profilo non valido.');
    await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    if (typeof auth.authStateReady === 'function') {
      try { await auth.authStateReady(); } catch (_) {}
    }

    const expectedUid = UID_BY_ROLE[role];
    let user = auth.currentUser;

    // Se il dispositivo possiede già l'account storico corretto, riutilizzalo.
    if (user && !user.isAnonymous && user.uid === expectedUid) {
      localStorage.setItem(ROLE_KEY, role);
      localStorage.setItem(dbKey, role);
      return role;
    }

    // Un utente anonimo è proprio la causa del profilo vuoto: non va promosso
    // come se fosse l'account storico. Lo chiudiamo prima del login corretto.
    if (user && user.isAnonymous) {
      await auth.signOut();
      user = null;
    }
    if (user && !user.isAnonymous && user.uid !== expectedUid) {
      throw new Error('Questo dispositivo è collegato a un altro account Firebase. Esci da quell’account prima di scegliere ' + role + '.');
    }

    const email = EMAIL_BY_ROLE[role];
    const password = window.prompt('Per aprire il tuo account ' + role + ' già esistente, inserisci la password del tuo account. La password non viene salvata nell’app.');
    if (password === null || !password.length) {
      throw new Error('Accesso annullato. Per recuperare il profilo ' + role + ' serve la password del suo account Firebase.');
    }

    const credential = await auth.signInWithEmailAndPassword(email, password);
    if (!credential.user || credential.user.uid !== expectedUid) {
      await auth.signOut();
      throw new Error('L’account aperto non corrisponde al profilo ' + role + '. Nessun dato è stato modificato.');
    }

    localStorage.setItem(ROLE_KEY, role);
    localStorage.setItem(dbKey, role);
    return role;
  }
  async function release() {
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(dbKey);
    try { await auth.signOut(); } catch (error) { console.warn('Sign-out Firebase non riuscito:', error); }
  }

  async function waitForRestoredAuthState() {
    if (typeof auth.authStateReady === "function") {
      try { await auth.authStateReady(); } catch (_) {}
    }
    // Alcuni browser mobili completano il ripristino IndexedDB dopo il primo
    // paint dell'iframe: attendi il primo evento Auth prima di mostrare il login.
    if (auth.currentUser) return auth.currentUser;
    return await new Promise((resolve) => {
      let settled = false;
      let unsubscribe = null;
      const finish = (user) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (unsubscribe) unsubscribe();
        resolve(user || null);
      };
      const timeout = setTimeout(() => finish(auth.currentUser), 4500);
      unsubscribe = auth.onAuthStateChanged(
        (user) => finish(user),
        () => finish(null)
      );
      if (settled && unsubscribe) unsubscribe();
    });
  }
  async function validateCurrentSession() {
    const role = localStorage.getItem(ROLE_KEY);
    if (!ROLES.includes(role)) return false;
    const user = await waitForRestoredAuthState();
    return Boolean(user && !user.isAnonymous && UID_BY_ROLE[role] === user.uid);
  }

  function signalSpaPageReady() {
    if (window.parent !== window) window.parent.postMessage({ type: "emma:page-ready", page: location.pathname.split("/").pop() }, location.origin);
  }
  async function guardPage() {
    if (isAppEntryPage() || isLandingPage()) { signalSpaPageReady(); return true; }
    try {
      const ok = await validateCurrentSession();
      if (!ok) location.replace("./app.html");
      else { document.documentElement.style.visibility = "visible"; signalSpaPageReady(); }
      return ok;
    } catch (error) {
      console.error("Verifica sessione fallita:", error);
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
  window.LoveAuth = {
    auth, db, roles: ROLES, uidByRole: UID_BY_ROLE, emailByRole: EMAIL_BY_ROLE, signIn, release, validateCurrentSession, guardPage, ensurePageAccess,
    get role() { return localStorage.getItem(ROLE_KEY); }
  };
  if (location.pathname.endsWith("/home.html")) signalSpaPageReady();
  if (!(isAppEntryPage() || isLandingPage())) {
    document.documentElement.style.visibility = "hidden";
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensurePageAccess, { once: true });
    else ensurePageAccess();
  }
})();
