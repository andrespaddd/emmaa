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
    try {
      await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
      let user = auth.currentUser;
      // Non disconnettere mai l'account Firebase storico del profilo.
      // L'UID identifica i dati cloud già esistenti di Andrea/Emma.
      if (user && !user.isAnonymous) {
        const expectedUid = UID_BY_ROLE[role];
        if (expectedUid && user.uid !== expectedUid) {
          throw new Error('Questo dispositivo è collegato a un account Firebase diverso. Non lo sostituisco automaticamente per non perdere i dati del profilo.');
        }
      } else if (!user) {
        await auth.signInAnonymously();
        user = auth.currentUser;
      }
    } catch (error) {
      const code = error && error.code;
      const offline = !navigator.onLine || code === 'auth/network-request-failed';
      const providerDisabled = code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation';
      if (!offline && !providerDisabled) throw error;
      console.warn('Accesso locale: Firebase Auth non disponibile.', error);
    }
    // Nessun blocco per profilo: Andrea ed Emma possono collegarsi contemporaneamente da più dispositivi.
    localStorage.setItem(ROLE_KEY, role);
    localStorage.setItem(dbKey, role);
    return role;
  }

  async function release() {
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(dbKey);
    try { await auth.signOut(); } catch (error) { console.warn('Sign-out Firebase non riuscito:', error); }
  }

  async function validateCurrentSession() {
    if (typeof auth.authStateReady === "function") {
      try { await auth.authStateReady(); } catch (_) {}
    }
    const role = localStorage.getItem(ROLE_KEY);
    if (!ROLES.includes(role)) return false;
    const user = auth.currentUser;
    if (!user) return true;
    if (user.isAnonymous) return true;
    return UID_BY_ROLE[role] === user.uid;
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
    auth, db, roles: ROLES, uidByRole: UID_BY_ROLE, signIn, release, validateCurrentSession, guardPage, ensurePageAccess,
    get role() { return localStorage.getItem(ROLE_KEY); }
  };
  if (location.pathname.endsWith("/home.html")) signalSpaPageReady();
  if (!(isAppEntryPage() || isLandingPage())) {
    document.documentElement.style.visibility = "hidden";
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensurePageAccess, { once: true });
    else ensurePageAccess();
  }
})();
