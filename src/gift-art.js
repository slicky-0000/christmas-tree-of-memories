import {createBagScene} from './bag-scene.mjs';

export const START_ANGLE = -.51;
const TAU = 2 * Math.PI;
export const period = calm => calm ? 44 : 26;

function surface(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function mountGift(host) {
  const canvas = surface(1,1);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const button = host.querySelector('#gift-motion');
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)') || {matches:false};
  const print = new Image();
  const listeners = [];
  function listen(target, name, callback) {
    target.addEventListener(name, callback);
    listeners.push(() => target.removeEventListener(name, callback));
  }
  canvas.setAttribute('aria-hidden','true');
  host.insertBefore(canvas,button);

  let render, disposed = false, suspended = false, paused = false, lost = false;
  let yaw = START_ANGLE, time = 0, frame = 0, last = null;
  let drag = null, suppressClick = false;
  let measure = true;
  function schedule() {
    if (!frame && render && !lost && !disposed && !document.hidden && !suspended) {
      frame = requestAnimationFrame(tick);
    }
  }
  function resize() {
    measure = true;
    schedule();
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = null;
    drag = null;
    suppressClick = false;
  }
  function tick(now) {
    frame = 0;
    if (disposed || document.hidden || suspended) return;
    if (measure) {
      const width = host.clientWidth;
      if (!width) { schedule(); return; }
      const size = Math.min(1024, Math.round(width*Math.min(2.5,window.devicePixelRatio||1)));
      if (canvas.width !== size) canvas.width = canvas.height = size;
      measure = false;
    } else if (!paused && last !== null && now-last < 15) {
      schedule();
      return;
    }
    const dt = last === null ? 0 : Math.min(.2, Math.max(0,(now-last)/1000));
    last = now;
    if (!paused) {
      if (!drag) yaw += dt*TAU/period(motion.matches);
      time += dt*(motion.matches ? .48 : 1);
    }
    render(ctx,yaw,time,motion.matches);
    if (!host.classList.contains('gift-art-ready')) {
      host.classList.add('gift-art-ready');
      button.hidden = false;
    }
    if (!paused) schedule();
  }
  listen(window,'resize',resize);
  listen(window,'pageshow',() => { suspended = false; last = null; resize(); });
  listen(window,'pagehide',() => { suspended = true; stop(); });
  listen(document,'visibilitychange',() => document.hidden ? stop() : resize());
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  observer?.observe(host);
  listen(canvas,'contextlost',event => {
    event.preventDefault();
    lost = true;
    stop();
    host.classList.remove('gift-art-ready');
  });
  listen(canvas,'contextrestored',() => {
    lost = false;
    if (render) load(print.naturalWidth ? print : null);
    resize();
  });

  // Dragging is optional. Simply opening the page always starts the turn,
  // including on low-power phones and in apps that block video autoplay.
  listen(button,'pointerdown',e => {
    if (drag || e.button !== 0 || !e.isPrimary) return;
    suppressClick = false;
    drag = {id:e.pointerId,x:e.clientX,yaw,width:Math.max(1,host.clientWidth)};
    try { button.setPointerCapture(e.pointerId); } catch {}
  });
  listen(button,'pointermove',e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX-drag.x;
    if (!suppressClick && Math.abs(dx) < 6) return;
    suppressClick = true;
    yaw = drag.yaw + dx*TAU/drag.width;
    schedule();
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    last = null;
    schedule();
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) listen(button,event,release);
  listen(button,'click',e => {
    if (suppressClick && e.detail) { suppressClick=false; return; }
    paused = !paused;
    button.setAttribute('aria-label',paused ? 'Resume gift animation' : 'Pause gift animation');
    button.classList.toggle('is-still',paused);
    last = null;
    schedule();
  });

  function load(texture) {
    if (disposed) return;
    render = createBagScene(texture,surface);
    schedule();
  }
  print.onload = () => load(print);
  print.onerror = () => load(null);
  print.src = './assets/bag-print.webp';
  return function dispose() {
    disposed = true;
    stop();
    observer?.disconnect();
    for (const off of listeners) off();
    print.onload = print.onerror = null;
    render = null;
    canvas.remove();
    canvas.width = canvas.height = 1;
    button.hidden = true;
    host.classList.remove('gift-art-ready');
  };
}

