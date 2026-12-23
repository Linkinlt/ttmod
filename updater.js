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
