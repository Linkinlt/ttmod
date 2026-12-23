#!/bin/sh
# Ghép script: phần TB + TizenTube gốc (đổi bản TizenTube: thay file trong thư mục tizentube/ rồi chạy lại)
TT=tizentube/userScript-1.15.2.js
b(){ { echo "window.__ttmodVariant='$2';"; cat common.js; echo; [ -n "$3" ] && cat $3; echo; echo "/* ===== TizenTube (reisxd, GPL-3.0) ===== */"; cat $TT; } > $1; }
b tv_tizentubemod.js tv updater.js
b mb_tizentubemod.js mb touch.js
b mb16_tizentubemod.js mb touch.js
