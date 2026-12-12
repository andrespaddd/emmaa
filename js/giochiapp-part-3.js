(async function() {
  if (!window.LoveAuth || !(await window.LoveAuth.ensurePageAccess())) return;
  if (typeof db === "undefined" || typeof salvaDato !== "function" || typeof ascoltaDato !== "function") return;

  const SYNC_DOC_ID = "app_state";
  const SYNCED_KEYS = [
    "loveApp_anniversaryDate_v1",
    "loveApp_streakActive_v1",
    "loveApp_streakCount_v1",
    "loveApp_streakLastLitDate_v2",
    "loveApp_profilePhoto_Emma",
    "loveApp_profilePhoto_Andrea",
    "loveApp_primaryColor_v1",
    "loveApp_secondaryColor_v1",
    "loveApp_inkMode_v1"
  ];

  function isSyncedKey(k) {
    if (!k) return false;
    if (SYNCED_KEYS.includes(k)) return true;
    return (
      k.startsWith("loveApp_thoughtText_v2_") ||
      k.startsWith("loveApp_thoughtDate_v2_") ||
      k.startsWith("loveApp_sparkChat_v1_")
    );
  }

  let isApplyingRemote = false;
  const origSetItem = localStorage.setItem.bind(localStorage);
  const origRemoveItem = localStorage.removeItem.bind(localStorage);

  localStorage.setItem = function(key, value) {
    origSetItem(key, value);
    if (!isApplyingRemote && isSyncedKey(key)) {
      salvaDato(SYNC_DOC_ID, { [key]: value }).catch(() => {});
    }
  };

  localStorage.removeItem = function(key) {
    origRemoveItem(key);
    if (!isApplyingRemote && isSyncedKey(key)) {
      salvaDato(SYNC_DOC_ID, { [key]: null }).catch(() => {});
    }
  };

  ascoltaDato(SYNC_DOC_ID, (data) => {
    if (!data) return;
    let changed = false;
    isApplyingRemote = true;
    try {
      Object.keys(data).forEach((k) => {
        if (k === "updatedAt" || !isSyncedKey(k)) return;
        const remoteVal = data[k];
        const localVal = localStorage.getItem(k);
        if (remoteVal === null || remoteVal === undefined) {
          if (localVal !== null) {
            origRemoveItem(k);
            changed = true;
          }
        } else {
          const strVal = String(remoteVal);
          if (localVal !== strVal) {
            origSetItem(k, strVal);
            changed = true;
          }
        }
      });
    } finally {
      isApplyingRemote = false;
    }

    if (changed) {
      if (typeof initAppColors === "function") initAppColors();
      if (typeof syncThemeFromStorage === "function") syncThemeFromStorage();
      if (typeof syncWhoButtonsAvailability === "function") syncWhoButtonsAvailability();
      if (typeof renderCoupleAvatars === "function") renderCoupleAvatars();
      if (typeof renderThoughtsAndVisibility === "function") renderThoughtsAndVisibility();
      if (typeof renderDailySparkCard === "function") renderDailySparkCard();
      if (typeof refreshAnniversaryDisplay === "function") refreshAnniversaryDisplay();
      if (typeof evaluateStreakIntegrity === "function") evaluateStreakIntegrity(false);
      const chatModal = document.getElementById("sparkChatModal");
      if (chatModal && chatModal.classList.contains("is-open") && typeof renderSparkChatMessages === "function") {
        renderSparkChatMessages();
      }
    }
  });
})();
