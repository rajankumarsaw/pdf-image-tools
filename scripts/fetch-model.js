'use strict';
/* Downloads the ISNet background-removal model into api/isnet.onnx, so the
   178 MB binary never has to live in the repository.

   Used by:
   - a fresh clone before `vercel deploy` (the deploy needs the file, because
     vercel.json lists it under includeFiles)
   - Netlify builds (netlify.toml runs it as the build command)

   Source: https://github.com/danielgatis/rembg/releases (v0.0.0, isnet-general-use.onnx)
   Expected size: 178648008 bytes, sha256 60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a
*/
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

const dest = path.join(__dirname, '..', 'api', 'isnet.onnx');
const url = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx';
const EXPECTED_BYTES = 178648008;
const EXPECTED_SHA256 = '60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a';

function ok() {
  console.log('model already present:', fs.statSync(dest).size, 'bytes');
  process.exit(0);
}

if (fs.existsSync(dest) && fs.statSync(dest).size === EXPECTED_BYTES) ok();

fs.mkdirSync(path.dirname(dest), { recursive: true });

function verify() {
  const size = fs.statSync(dest).size;
  const hash = crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex');
  if (size !== EXPECTED_BYTES || hash !== EXPECTED_SHA256) {
    console.error('model download looks wrong:', size, 'bytes, sha256', hash);
    process.exit(1);
  }
  console.log('model saved:', size, 'bytes, sha256 ok');
}

function get(u, redirects) {
  https
    .get(u, { headers: { 'user-agent': 'pdf-image-tools-build' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        return get(res.headers.location, redirects - 1);
      }
      if (res.statusCode !== 200) {
        console.error('model download failed:', res.statusCode);
        process.exit(1);
      }
      const tmp = dest + '.part';
      const out = fs.createWriteStream(tmp);
      res.pipe(out);
      out.on('finish', () => {
        out.close(() => {
          fs.renameSync(tmp, dest);
          verify();
        });
      });
    })
    .on('error', (e) => {
      console.error('model download error:', e.message);
      process.exit(1);
    });
}
get(url, 5);
