import assert from 'node:assert/strict';
import {createCanvas, loadImage} from '@napi-rs/canvas';
import {createBagScene} from '../src/bag-scene.mjs';
import {mountGift, START_ANGLE, period} from '../src/gift-art.js';

const print = await loadImage('docs/assets/bag-print.webp');
const paint = createBagScene(print,createCanvas);
const target = createCanvas(320,320).getContext('2d');

function frame(yaw,seconds=0) {
  paint(target,yaw,seconds);
  return target.getImageData(0,0,320,320).data;
}
function difference(a,b) {
  assert.equal(a.length,b.length);
  let delta = 0;
  for (let i=0; i<a.length; i++) delta += Math.abs(a[i]-b[i]);
  return delta/a.length;
}
const start = frame(START_ANGLE);
assert(difference(start,frame(START_ANGLE+Math.PI*2)) < 1, 'one complete turn returns the bag');
assert(difference(frame(0),frame(Math.PI/2)) > 15, 'the folded side and printed face are distinct');
assert(difference(start,frame(START_ANGLE,2)) > .5, 'lighting and motes move even at a fixed angle');
assert(period(false)>=20 && period(true)>period(false),'slower motion still turns');

// Drive the real renderer without a browser or WebGL. No ResizeObserver,
// mobile pixel ratio, and a page initially laid out with zero available width.
const raf = new Map();
let next = 0;
globalThis.requestAnimationFrame = fn => { raf.set(++next,fn); return next; };
globalThis.cancelAnimationFrame = id => raf.delete(id);
function tick(now) {
  assert.equal(raf.size,1,'exactly one animation callback');
  const [id,fn] = raf.entries().next().value;
  raf.delete(id);
  fn(now);
}
function mobileCanvas() {
  const canvas=createCanvas(1,1), events=new EventTarget();
  for(const op of ['addEventListener','removeEventListener','dispatchEvent']) canvas[op]=events[op].bind(events);
  canvas.setAttribute=()=>{};
  canvas.remove=()=>{canvas.removed=true};
  return canvas;
}
const motion={matches:true};
globalThis.window = Object.assign(new EventTarget(),{devicePixelRatio:3,matchMedia:()=>motion});
globalThis.document = Object.assign(new EventTarget(),{createElement:mobileCanvas,hidden:false});
let pending;
globalThis.Image = class {
  constructor() {
    Object.defineProperty(print,'src',{configurable:true,set:()=>{pending=()=>print.onload?.()}});
    return print;
  }
};
const classes=new Set(), attributes={};
const button=Object.assign(new EventTarget(),{
  hidden:true, setAttribute:(key,value)=>attributes[key]=value, classList:{toggle(){}}
});
const host={
  clientWidth:0,querySelector:()=>button,
  insertBefore(canvas){ this.canvas=canvas; },
  classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)}
};
const dispose = mountGift(host);
pending();
tick(0);
assert.equal(button.hidden,true);
host.clientWidth=160;
tick(32);
const canvas=host.canvas;
assert.equal(canvas.width,400);
assert.equal(button.hidden,false);
const snapshot=()=>canvas.getContext('2d').getImageData(0,0,400,400).data;
const first=snapshot();
for (let n=1;n<=10;n++) tick(32+n*100);
assert(difference(first,snapshot())>2,'animation runs on mobile with reduced motion');
document.hidden=true;
document.dispatchEvent(new Event('visibilitychange'));
assert.equal(raf.size,0);
document.hidden=false;
document.dispatchEvent(new Event('visibilitychange'));
window.dispatchEvent(new Event('pageshow'));
tick(99000);
const restored=snapshot();
tick(99200);
assert(difference(restored,snapshot())>.1,'rotation restarts when a phone tab becomes visible');
button.dispatchEvent(new Event('click'));
tick(99300);
assert.equal(raf.size,0);
assert.equal(attributes['aria-label'],'Resume gift animation');
button.dispatchEvent(new Event('click'));
tick(99400);
assert.equal(attributes['aria-label'],'Pause gift animation');
canvas.dispatchEvent(new Event('contextlost',{cancelable:true}));
window.dispatchEvent(new Event('resize'));
assert.equal(raf.size,0);
assert(!classes.has('gift-art-ready'),'poster is visible during canvas loss');
canvas.dispatchEvent(new Event('contextrestored'));
tick(99450);
assert(classes.has('gift-art-ready'));
window.dispatchEvent(new Event('pagehide'));
assert.equal(raf.size,0);
window.dispatchEvent(new Event('pageshow'));
host.clientWidth=500;
window.dispatchEvent(new Event('resize'));
tick(99500);
assert.equal(canvas.width,1024,'bounded mobile canvas after rotation');
dispose();
window.dispatchEvent(new Event('resize'));
assert.equal(raf.size,0);
assert.equal(canvas.removed,true);
const cancelEarly=mountGift(host);
cancelEarly();
pending();
assert.equal(raf.size,0,'a late image load cannot bring the gift back after the reveal');
console.log('3D gift, particles, mobile motion, pause, resize, page restore and release passed.');
