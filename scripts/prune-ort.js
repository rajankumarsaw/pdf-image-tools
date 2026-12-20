'use strict';
/* onnxruntime-node ships CUDA/TensorRT and every platform. Netlify runs
   linux-x64 only, so drop the rest before the function is packaged. */
const fs = require('fs');
const path = require('path');

const base = path.join(__dirname, '..', 'node_modules', 'onnxruntime-node', 'bin', 'napi-v3');
const drop = [
  'linux/x64/libonnxruntime_providers_cuda.so',
  'linux/x64/libonnxruntime_providers_tensorrt.so',
  'linux/x64/libonnxruntime_providers_shared.so',
  'linux/x64/libonnxruntime.so.1.19.2',
];
let freed = 0;
for (const rel of drop) {
  const p = path.join(base, rel);
  try {
    freed += fs.statSync(p).size;
    fs.unlinkSync(p);
  } catch (e) {}
}
for (const dir of ['darwin', 'win32', 'linux/arm64']) {
  const p = path.join(base, dir);
  try {
    fs.rmSync(p, { recursive: true, force: true });
  } catch (e) {}
}
console.log('pruned onnxruntime:', Math.round(freed / 1048576), 'MB removed');
