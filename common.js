/* TizenTube mod (TB) – chạy trước TizenTube gốc.
 * 1) Tắt kiểm tra cập nhật, tắt bớt tính năng nặng (lần đầu).
 * 2) Bỏ màn "Ai đang xem?" (tự chọn tài khoản đầu tiên).
 * 3) Tải TizenTube gốc như bình thường.
 */
(function () {
  if (window.__ttmodLoaded) return;
  window.__ttmodLoaded = true;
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

  // ---- 2c. Mở từ app khác với một video (Trợ lý TB, launcher…) lúc YouTube mới khởi động ----
  // Lúc khởi động YouTube hay làm rơi video được gửi sang (nhất là sau màn "Ai đang xem?") và chỉ mở trang chủ.
  // Nhớ video đó, chừng 30 giây đầu nếu vẫn chưa vào video thì tự mở lại một lần.
  function vidOf(u) {
    if (!u) return '';
    var m = /[?&#]v=([\w-]{11})/.exec(u) || /youtu\.be\/([\w-]{11})/.exec(u) || /\/(?:shorts|embed|live)\/([\w-]{11})/.exec(u);
    return m ? m[1] : '';
  }
  var wantVid = '', wantAt = 0, reopened = 0;
  function want(u, why) {
    var id = vidOf(u);
    if (!id) return;
    wantVid = id; wantAt = Date.now(); reopened = 0;
    log('Video được gửi sang (' + why + '): ' + id);
  }
  try {
    var rt = window.h5vcc && window.h5vcc.runtime;
    if (rt) {
      want(rt.initialDeepLink, 'lúc mở app');
      if (rt.onDeepLink && rt.onDeepLink.addListener) rt.onDeepLink.addListener(function (u) { want(u, 'khi đang chạy'); });
    }
    want(location.href, 'địa chỉ');
  } catch (e) { log('deeplink ' + e); }
  var deepTimer = setInterval(function () {
    if (!wantVid) return;
    var age = Date.now() - wantAt;
    if (age > 30000 || reopened >= 2) { wantVid = ''; return; }
    if (location.href.indexOf(wantVid) >= 0) { wantVid = ''; return; } // đã vào đúng video
    if (age < 3000) return;                                        // cho YouTube tự mở trước
    var txt = document.body ? (document.body.innerText || '') : '';
    if (WORDS.test(txt)) return;                                   // còn đang ở màn "Ai đang xem?"
    reopened++;
    log('YouTube chưa mở video → tự mở lại ' + wantVid);
    location.hash = '#/watch?v=' + wantVid;
  }, 1000);

  // ---- 3. TizenTube gốc được gắn liền ngay sau đoạn này (cùng một file) ----
})();
