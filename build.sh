#!/bin/sh
# Assembles public/index.html and public/app.js from src/. Run after editing anything in src/.
set -e
cd "$(dirname "$0")"
{ cat src/1_head.html; printf '<script src="/app.js"></script>\n</body>\n</html>\n'; } > public/index.html
{ printf '/* Built from src/ by build.sh — edit src/, not this file. */\n(()=>{\n"use strict";\n'; cat src/2_core.js src/2b_sync.js src/2c_remind.js src/3_views.js src/4_sheets.js src/5_boot.js; printf '\n})();\n'; } > public/app.js
echo "built public/index.html and public/app.js"
