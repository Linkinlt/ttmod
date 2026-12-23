window.__ttmodVariant='tv';
/* TizenTube mod (TB) – chạy trước TizenTube gốc.
 * 1) Tắt kiểm tra cập nhật, tắt bớt tính năng nặng (lần đầu).
 * 2) Bỏ màn "Ai đang xem?" (tự chọn tài khoản đầu tiên).
 * 3) Tải TizenTube gốc như bình thường.
 */
(function () {
  if (window.__ttmodLoaded) return;
  window.__ttmodLoaded = true;
  // Ghim phiên bản TizenTube: muốn lên bản mới thì sửa số này trên GitHub
  var TT_VERSION = '1.15.2';
  var ORIGINAL = 'https://cdn.jsdelivr.net/npm/@foxreis/tizentube@' + TT_VERSION + '/dist/userScript.js';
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
      var ev = document.createEvent('Event');
      ev.initEvent(type, true, true);
      ev.keyCode = code; ev.which = code; ev.key = name;
      document.dispatchEvent(ev);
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

/* Tự cập nhật APK theo ý mình: đọc version.json trên GitHub (Linkinlt/ttmod).
 * Có bản mới → hiện bảng nhỏ: OK = cập nhật, Back = để mai nhắc lại. */
(function () {
  var VERSION_URL = 'https://cdn.jsdelivr.net/gh/Linkinlt/ttmod@main/version.json?t=' + Math.floor(Date.now() / 3600000);
  function cur() {
    try { return window.h5vcc && window.h5vcc.tizentube ? String(window.h5vcc.tizentube.GetVersion()) : ''; } catch (e) { return ''; }
  }
  function ask(info) {
    if (document.getElementById('ttmod-update')) return;
    var box = document.createElement('div');
    box.id = 'ttmod-update';
    box.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:2147483647;'
      + 'background:#202124;color:#fff;padding:32px 40px;border-radius:16px;font-size:28px;font-family:sans-serif;'
      + 'box-shadow:0 8px 40px rgba(0,0,0,.6);max-width:70%;text-align:center;line-height:1.5';
    box.innerHTML = '<div style="font-size:34px;font-weight:bold;margin-bottom:12px">Có bản YouTube mới (' + info.versionName + ')</div>'
      + '<div>' + (info.note || '') + '</div>'
      + '<div style="margin-top:20px;opacity:.85">Bấm <b>OK</b> để cập nhật · Bấm <b>Quay lại</b> để để sau</div>';
    document.body.appendChild(box);
    function onKey(e) {
      var k = e.keyCode;
      if (k === 13 || k === 23) {
        e.stopImmediatePropagation(); e.preventDefault();
        box.innerHTML = 'Đang tải bản mới… màn hình cài đặt sẽ hiện ra, chọn <b>Cài đặt</b>.';
        try { window.h5vcc.tizentube.InstallAppFromURL(info.url); } catch (x) {}
        setTimeout(close, 15000);
      } else if (k === 27 || k === 8 || k === 4 || k === 461) {
        e.stopImmediatePropagation(); e.preventDefault();
        localStorage.setItem('ttmod-update-later', String(Date.now() + 24 * 3600 * 1000));
        close();
      }
    }
    function close() { document.removeEventListener('keydown', onKey, true); if (box.parentNode) box.parentNode.removeChild(box); }
    document.addEventListener('keydown', onKey, true);
  }
  setTimeout(function () {
    var c = cur();
    if (!c) return;
    if (Number(localStorage.getItem('ttmod-update-later') || 0) > Date.now()) return;
    fetch(VERSION_URL).then(function (r) { return r.json(); }).then(function (j) {
      var info = j && j[window.__ttmodVariant || 'tv'];
      if (info && info.versionName && info.url && info.versionName !== c) ask(info);
    }).catch(function () {});
  }, 15000);
})();
