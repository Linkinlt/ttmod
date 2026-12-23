/* TizenTube mod (TB) – chạy trước TizenTube gốc.
 * 1) Tắt kiểm tra cập nhật, tắt bớt tính năng nặng (lần đầu).
 * 2) Bỏ màn "Ai đang xem?" (tự chọn tài khoản đầu tiên).
 * 3) Tải TizenTube gốc như bình thường.
 */
(function () {
  if (window.__ttmodLoaded) return;
  window.__ttmodLoaded = true;
  var ORIGINAL = 'https://cdn.jsdelivr.net/npm/@foxreis/tizentube/dist/userScript.js?v=' + Date.now();
  var FUTURE = function () { return Date.now() + 7 * 24 * 3600 * 1000; };

  function log(m) { try { console.log('[ttmod] ' + m); } catch (e) {} }

  // ---- 1. Cấu hình TizenTube ----
  try {
    var KEY = 'ytaf-configuration';
    var cfg = {};
    try { cfg = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cfg = {}; }
    cfg.enableUpdater = false;                 // không kiểm tra cập nhật
    cfg.dontCheckUpdateUntil = 4102444800;     // năm 2100
    cfg.showWelcomeToast = false;              // không hiện lời chào
    cfg.enableWhoIsWatchingMenu = false;       // không hiện "Ai đang xem?"
    cfg.permanentlyEnableWhoIsWatchingMenu = false;
    cfg.enableWhosWatchingMenuOnAppExit = false;
    if (!localStorage.getItem('ttmod-init')) {
      // Lần đầu: tắt bớt cho nhẹ (người dùng vẫn bật lại được trong cài đặt TizenTube)
      cfg.enableDeArrow = false;
      cfg.enableDeArrowThumbnails = false;
      cfg.enablePreviews = false;
      cfg.enableSponsorBlockToasts = false;
      cfg.enableHqThumbnails = false;
      localStorage.setItem('ttmod-init', '1');
    }
    localStorage.setItem(KEY, JSON.stringify(cfg));
  } catch (e) { log('cfg ' + e); }

  // ---- 2a. Báo với YouTube là màn "Ai đang xem?" vừa hiện rồi ----
  function quietPicker() {
    try {
      var k = 'yt.leanback.default::recurring_actions';
      var raw = localStorage.getItem(k);
      if (!raw) return;
      var t = JSON.parse(raw);
      var d = t && t.data && t.data.data;
      if (!d) return;
      var changed = false;
      for (var name in d) {
        if (/account|whos|watching|startup-screen/i.test(name) && d[name]) {
          d[name].lastFired = FUTURE();
          changed = true;
        }
      }
      if (changed) localStorage.setItem(k, JSON.stringify(t));
    } catch (e) { log('quiet ' + e); }
  }
  quietPicker();
  setInterval(quietPicker, 60000);

  // ---- 2b. Nếu vẫn hiện thì tự bấm OK vào tài khoản đang chọn (tài khoản đầu tiên) ----
  var WORDS = /Ai đang xem|Who's watching|Who’s watching|Thêm tài khoản|Add account|Xem ở chế độ khách|Watch as guest/i;
  function key(code, name) {
    ['keydown', 'keyup'].forEach(function (type) {
      var ev = new KeyboardEvent(type, { key: name, code: name, bubbles: true, cancelable: true });
      try {
        Object.defineProperty(ev, 'keyCode', { get: function () { return code; } });
        Object.defineProperty(ev, 'which', { get: function () { return code; } });
      } catch (e) {}
      (document.activeElement || document.body || document).dispatchEvent(ev);
    });
  }
  window.__ttmodKey = key;
  var pickerTries = 0, pickerStart = Date.now();
  var pickerTimer = setInterval(function () {
    if (Date.now() - pickerStart > 25000) { clearInterval(pickerTimer); return; }
    var txt = document.body ? (document.body.innerText || '') : '';
    if (WORDS.test(txt) && pickerTries < 3) {
      pickerTries++;
      log('Thấy "Ai đang xem?" → bấm OK');
      key(13, 'Enter');
    }
  }, 700);

  // ---- 3. Tải TizenTube gốc ----
  var s = document.createElement('script');
  s.src = ORIGINAL;
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
