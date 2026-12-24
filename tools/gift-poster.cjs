// Offline first paint. Uses exactly the geometry and angle of the first animation frame.
const {createCanvas,loadImage} = require('@napi-rs/canvas');
const fs = require('node:fs');
const path = require('node:path');

async function render() {
  const {createBagScene} = await import('../src/bag-scene.mjs');
  const {START_ANGLE} = await import('../src/gift-art.js');
  const dir = path.resolve(__dirname, '../docs/assets');
  const print = await loadImage(path.join(dir,'bag-print.webp'));
  const canvas = createCanvas(720,720);
  createBagScene(print,createCanvas)(canvas.getContext('2d'),START_ANGLE,0);
  fs.writeFileSync(path.join(dir,'gift-poster.webp'),canvas.toBuffer('image/webp',89));
}

render().catch(err => { console.error(err); process.exitCode = 1; });
