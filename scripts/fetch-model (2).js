'use strict';
/* Downloads the U2-Net model into the function folder at build time, so the
   binary does not have to live in the repository. */
const fs = require('fs');
const path = require('path');
const https = require('https');

const dest = path.join(__dirname, '..', 'netlify', 'functions', 'remove-bg', 'u2net.onnx');
const url = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net.onnx';

if (fs.existsSync(dest) && fs.statSync(dest).size > 150000000) {
  console.log('model already present:', fs.statSync(dest).size, 'bytes');
  process.exit(0);
}
fs.mkdirSync(path.dirname(dest), { recursive: true });

function get(u, redirects) {
  https
    .get(u, { headers: { 'user-agent': 'netlify-build' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        return get(res.headers.location, redirects - 1);
      }
      if (res.statusCode !== 200) {
        console.error('model download failed:', res.statusCode);
        process.exit(1);
      }
      const out = fs.createWriteStream(dest);
      res.pipe(out);
      out.on('finish', () => {
        out.close(() => console.log('model saved:', fs.statSync(dest).size, 'bytes'));
      });
    })
    .on('error', (e) => {
      console.error('model download error:', e.message);
      process.exit(1);
    });
}
get(url, 5);
