/* Bản điện thoại / ô tô: chạm để chọn, vuốt để di chuyển, nút ◀ để quay lại. */
(function () {
  if (window.__ttmodTouch) return;
  window.__ttmodTouch = true;
  var key = function (c, n) { if (window.__ttmodKey) window.__ttmodKey(c, n); };
  var sx = 0, sy = 0, st = 0, moved = false;

  function focusable(el) {
    for (var i = 0; el && i < 12; i++, el = el.parentElement) {
      if (el.tabIndex >= 0 || el.getAttribute && (el.getAttribute('role') || el.getAttribute('tabindex') !== null)) return el;
    }
    return null;
  }

  document.addEventListener('touchstart', function (e) {
    var t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); moved = false;
  }, { passive: true, capture: true });

  document.addEventListener('touchend', function (e) {
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy, adx = Math.abs(dx), ady = Math.abs(dy);
    if (adx > 40 || ady > 40) {
      // Vuốt: mỗi 120px là một bước
      var steps = Math.min(6, Math.max(1, Math.round(Math.max(adx, ady) / 120)));
      for (var i = 0; i < steps; i++) {
        if (adx > ady) key(dx < 0 ? 39 : 37, dx < 0 ? 'ArrowRight' : 'ArrowLeft');
        else key(dy < 0 ? 40 : 38, dy < 0 ? 'ArrowDown' : 'ArrowUp');
      }
      return;
    }
    // Chạm: chọn ô dưới ngón tay rồi bấm OK
    var el = focusable(document.elementFromPoint(t.clientX, t.clientY));
    if (el) {
      try { el.focus(); } catch (x) {}
      setTimeout(function () { key(13, 'Enter'); }, 60);
    } else {
      key(13, 'Enter');
    }
  }, { passive: true, capture: true });

  // Nút quay lại nổi ở góc
  function addBack() {
    if (!document.body || document.getElementById('ttmod-back')) return;
    var b = document.createElement('div');
    b.id = 'ttmod-back';
    b.textContent = '◀';
    b.style.cssText = 'position:fixed;left:16px;top:16px;width:64px;height:64px;border-radius:32px;'
      + 'background:rgba(0,0,0,.55);color:#fff;font-size:34px;line-height:64px;text-align:center;z-index:2147483647;';
    b.addEventListener('touchend', function (e) { e.stopPropagation(); key(27, 'Escape'); }, true);
    document.body.appendChild(b);
  }
  setInterval(addBack, 2000);
})();
