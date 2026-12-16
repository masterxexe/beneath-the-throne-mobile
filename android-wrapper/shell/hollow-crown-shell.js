/* Packaged with the Android wrapper. Not part of the web game source.
   Back closes an open dialog, then asks for a second press before leaving. */
(function () {
  var armedUntil = 0;
  var hintTimer = 0;

  function plugin() {
    var cap = window.Capacitor;
    return cap && cap.Plugins && cap.Plugins.App;
  }

  function hint(text) {
    var node = document.getElementById("hollow-crown-back-hint");
    if (!node) {
      node = document.createElement("div");
      node.id = "hollow-crown-back-hint";
      node.setAttribute("role", "status");
      node.style.cssText = "position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483646;max-width:min(320px,calc(100% - 32px));padding:10px 14px;border:1px solid rgba(212,168,75,.7);border-radius:8px;background:rgba(7,8,12,.94);color:#f3e8d4;font:600 14px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none;";
      document.body.appendChild(node);
    }
    node.textContent = text;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () {
      node.remove();
    }, 1600);
  }

  function dismissOverlay() {
    var modal = document.querySelector(".modal-back");
    if (modal) {
      modal.remove();
      window.dispatchEvent(new Event("btt:modals-closed"));
      return true;
    }
    var dialog = document.querySelector("dialog[open]");
    if (dialog && typeof dialog.close === "function") {
      dialog.close();
      return true;
    }
    return false;
  }

  function bind(app) {
    if (window.__hollowCrownBackBound) return;
    window.__hollowCrownBackBound = true;
    app.addListener("backButton", function () {
      if (dismissOverlay()) return;
      var now = Date.now();
      if (now < armedUntil) {
        app.exitApp();
        return;
      }
      armedUntil = now + 2000;
      hint("Press back again to leave");
    });
  }

  var tries = 0;
  var timer = setInterval(function () {
    var app = plugin();
    if (app && app.addListener) {
      clearInterval(timer);
      bind(app);
    } else if (++tries > 50) {
      clearInterval(timer);
    }
  }, 100);
})();
