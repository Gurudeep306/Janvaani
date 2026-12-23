#!/usr/bin/env bash
# Builds the browser demo into frontend/build. Needs the packages of frontend and Backend installed.
set -euo pipefail
cd "$(dirname "$0")/.."
BASE=/Janvaani
PUBLIC_URL=$BASE REACT_APP_API_BASE_URL=$BASE/api REACT_APP_ADMIN_URL=$BASE/admin.html npm run build --prefix frontend
OUT=frontend/build
npx --yes esbuild@0.25.12 demo/api.js --bundle --minify --charset=utf8 --outfile=$OUT/demo-api.js
node - <<'JS'
const fs = require("fs");
const OUT = "frontend/build", BASE = "/Janvaani";
const script = `<script src="${BASE}/demo-api.js"></script>`;
function change(from, to, edits) {
    let html = fs.readFileSync(from, "utf8");
    for (const [a, b] of [["<head>", "<head>" + script], ...edits]) {
        if (!html.includes(a)) throw new Error(`${from}: "${a}" not found`);
        html = html.replace(a, b);
    }
    fs.writeFileSync(to, html);
}
change(`${OUT}/index.html`, `${OUT}/index.html`, []);
change("Backend/janvaani_admin_dashboard.html", `${OUT}/admin.html`, [["const B='';", `const B='${BASE}/api';`], ['<a href="/"', `<a href="${BASE}/"`]]);
JS
