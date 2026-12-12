const firebaseConfig = {
    apiKey: "AIzaSyDGJJmtg_1k-_0ujE37oYqSTRPf_qhkmLo",
    authDomain: "emmaa-b13f5.firebaseapp.com",
    projectId: "emmaa-b13f5",
    storageBucket: "emmaa-b13f5.firebasestorage.app",
    messagingSenderId: "382176543301",
    appId: "1:382176543301:web:ff13e15f8e680c4016592c"
  };

  if (!firebase.apps.length) {
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  }
  const db = firebase.firestore();

  // Esempio scrittura e ascolto in tempo reale
  async function salvaDato(docId, data) {
    await db.collection("loveGiftShared").doc(docId).set(
      { ...data, updatedAt: Date.now() },
      { merge: true }
    );
  }

  function ascoltaDato(docId, callback) {
    return db.collection("loveGiftShared").doc(docId).onSnapshot((snap) => {
      if (snap.exists) callback(snap.data());
    });
  }
