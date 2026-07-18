/**
 * Asset copy script — run once from the project root:
 *   node copy-logo.js
 *
 * Copies logo.jpg and bg.jpg → frontend/public/
 * so Vite can serve them as static assets at /logo.jpg and /bg.jpg
 */
const fs   = require('fs');
const path = require('path');

const root    = __dirname;
const destDir = path.join(root, 'frontend', 'public');

// Create directory if missing
if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
  console.log('✅  Created directory:', destDir);
}

const files = [
  { src: 'logo.jpg', dest: 'logo.jpg' },
  { src: 'bg.jpg',   dest: 'bg.jpg'   },
];

let allOk = true;
files.forEach(({ src, dest }) => {
  const srcPath  = path.join(root, src);
  const destPath = path.join(destDir, dest);

  if (!fs.existsSync(srcPath)) {
    console.error(`❌  Not found: ${srcPath}`);
    allOk = false;
    return;
  }

  fs.copyFileSync(srcPath, destPath);
  const kb = (fs.statSync(destPath).size / 1024).toFixed(1);
  console.log(`✅  Copied ${src}  →  public/${dest}  (${kb} KB)`);
});

if (allOk) {
  console.log('\n🎉  All assets ready! Restart the frontend dev server to see changes.\n');
} else {
  console.log('\n⚠️   Some files were missing — check the paths above.\n');
}
