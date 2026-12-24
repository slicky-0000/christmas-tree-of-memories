// Orthographic 3D paper model. Each flat panel projects to an affine map,
// so a single 2D canvas can paint it even when WebGL is disabled.
const {sin, cos, abs, PI, hypot} = Math;
const TAU = 2 * PI;
export const SIZE = 560;
const W = 133, TOP = -109, BOTTOM = 210, H = BOTTOM - TOP;
const MOUTH = 43, BASE = 68, PLEAT = 21, EYE = 53;

function randomSource() {
  let seed = 0x24122026;
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}

export function camera(yaw, pitch, lift) {
  const c = cos(yaw), s = sin(yaw), a = cos(pitch), b = sin(pitch);
  return function project(x, y, z) {
    const depth = z * c - x * s;
    return [x*c + z*s, y*a + depth*b + lift, depth*a - y*b];
  };
}

function path(ctx, points, closed = true) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  if (closed) ctx.closePath();
}

function fill(ctx, points, color) {
  path(ctx, points);
  ctx.fillStyle = color;
  ctx.fill();
}

function line(ctx, points, color, width) {
  path(ctx, points, false);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function gradient(ctx, a, b, stops) {
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
  for (const [i, color] of stops) g.addColorStop(i, color);
  return g;
}

function glow(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [i, color] of stops) g.addColorStop(i, color);
  ctx.fillStyle = g;
  ctx.fillRect(x-r, y-r, 2*r, 2*r);
}

function spark(ctx, x, y, r) {
  fill(ctx, [[x, y-r], [x+r*.11,y-r*.11], [x+r*.78,y], [x+r*.11,y+r*.11],
    [x,y+r], [x-r*.11,y+r*.11], [x-r*.78,y], [x-r*.11,y-r*.11]], '#fff5cc');
}

function grainSprites(makeCanvas) {
  return ['#ffba48', '#ff3232', '#80efbb'].map(color => {
    const sprite = makeCanvas(64, 64);
    const c = sprite.getContext('2d');
    glow(c, 32, 32, 32, [[0,'#fffdea'], [.085,'#fff2bf'], [.16,color+'ee'],
      [.27,color+'60'], [.51,color+'29'], [1,color+'00']]);
    return sprite;
  });
}

// Static fine grain is drawn once at texture resolution. Only the small
// fraction catching the changing light needs animation on each frame.
function paper(print, makeCanvas, random) {
  const front = makeCanvas(640, 768), side = makeCanvas(256, 640);
  const c = front.getContext('2d');
  if (print) c.drawImage(print, 0, 0, front.width, front.height);
  else {
    c.fillStyle = gradient(c, [0,0], [640,768], [[0,'#911628'],[.45,'#5e0714'],[1,'#b91828']]);
    c.fillRect(0, 0, 640, 768);
  }
  let pixels;
  // A webview may restrict pixel readback. The print can still be painted.
  try { pixels = c.getImageData(0, 0, 640, 768).data; } catch {}
  const glints = [];
  for (let i = 0; i < 28500; i++) {
    const x = random()*640, y = random()*768, j = ((y|0)*640 + (x|0))*4;
    const lit = pixels ? (pixels[j] + pixels[j+1]) / 510 : .45;
    // Concentrate flecks on the gold inks of the original print.
    const brass = pixels ? pixels[j] > 116 && pixels[j+1] > pixels[j]*.57 : random() < .38;
    const r = .45 + random()**2 * (1.1 + lit);
    c.fillStyle = brass ? (random() < .43 ? '#fff4c2' : '#ffbf5c')
      : (random() < .38 ? '#ffc36b' : '#fa3731');
    c.globalAlpha = .12 + random() * (.21 + .48*lit);
    c.fillRect(x, y, r, r);
    if (brass && random() < .026) glints.push([x*2*W/640,y*H/768,random()*TAU,random()]);
  }
  c.globalAlpha = 1;
  const s = side.getContext('2d');
  for (let i = 0; i < 10600; i++) {
    const r = random()**2 * 1.6 + .5;
    s.fillStyle = random() < .12 ? '#ffba72' : '#ff4147';
    s.globalAlpha = .1 + .55*random();
    s.fillRect(random()*side.width,random()*side.height,r,r);
  }
  return {front, side, glints};
}

function mountHole(ctx, x, y) {
  const brass = gradient(ctx, [x-4,y-5], [x+4,y+6],
    [[0,'#ffe7b2'],[.27,'#ae6622'],[.54,'#ffdb8a'],[.83,'#74420f'],[1,'#ffcd65']]);
  for (const [dy,r,color] of [[1,6.4,'#41140599'],[0,5.8,brass],[0,4.15,'#2a0608']]) {
    ctx.beginPath();
    ctx.arc(x, y+dy, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function printPanel(ctx, project, sign, material, lights, time, facing, sideLight) {
  const tl = project(-W*sign, TOP, sign*MOUTH);
  const tr = project(W*sign, TOP, sign*MOUTH);
  const bl = project(-W*sign, BOTTOM, sign*BASE);
  const a = (tr[0]-tl[0])/(2*W), b = (tr[1]-tl[1])/(2*W);
  const c = (bl[0]-tl[0])/H, d = (bl[1]-tl[1])/H;
  if (a*d-b*c < .001) return;
  ctx.save();
  ctx.transform(a,b,c,d,tl[0],tl[1]);
  ctx.drawImage(material.front, 0,0,2*W,H);
  const edge = 1 - Math.max(0, facing);
  ctx.fillStyle = gradient(ctx, [0,0], [2*W,H*.24], [
    [0,'#33020f4f'],[.095,'#34022c05'],[.71,'#41130c00'],[1,'#39081040']]);
  ctx.fillRect(0,0,2*W,H);
  ctx.fillStyle = 'rgba(32,3,4,' + (.34*edge*edge) + ')';
  ctx.fillRect(0,0,2*W,H);
  // A broad specular reflection travels across the varnish.
  const sheen = W * (.78 - sideLight*2.55);
  ctx.fillStyle = gradient(ctx,[sheen-87,0],[sheen+87,34],[
    [0,'#fff4c700'],[.39,'#ffdda11d'],[.48,'#fffce236'],[.62,'#ffe6b51d'],[1,'#ffe6b500']]);
  ctx.fillRect(0,0,2*W,H);
  ctx.strokeStyle = '#f6bd62a1';
  ctx.lineWidth = .85;
  ctx.strokeRect(.35,.35,2*W-.7,H-.7);
  line(ctx, [[0,.35],[2*W,.35]], '#ffedb9', 1.15);
  for (const [x,y,phase,r] of material.glints) {
    const pulse = sin(phase + time*(1.55+r));
    if (pulse < .54) continue;
    ctx.globalAlpha = (pulse-.54)*2.1;
    const size = 2.8 + 4*r;
    ctx.drawImage(lights[0], x-size,y-size,2*size,2*size);
  }
  // These are the three star highlights on the wrapping in the video.
  for (const [u,v,phase] of [[.559,.252,0],[.15,.652,2.15],[.93,.46,4.3]]) {
    const x=u*2*W,y=v*H,flash=(.5+.5*cos(time*1.65+phase))**4;
    ctx.globalAlpha = .3+.66*flash;
    ctx.drawImage(lights[0],x-36,y-36,72,72);
    spark(ctx, x,y,5+13*flash);
  }
  ctx.globalAlpha = 1;
  mountHole(ctx,W-EYE,19);
  mountHole(ctx,W+EYE,19);
  ctx.restore();
}

function mouth(ctx, project) {
  const edge = (s,z) => project(s*W,TOP,z*MOUTH);
  const fold = s => project(s*(W-PLEAT),TOP,0);
  const rim = [edge(-1,1),fold(-1),edge(-1,-1),edge(1,-1),fold(1),edge(1,1)];
  // The tucked side pleats are visible below the two notches in the rim.
  for (const s of [-1,1]) {
    const p = edge(s,1), q = edge(s,-1), m = fold(s);
    const lower = v => [v[0],v[1]+19];
    fill(ctx,[p,m,lower(m),lower(p)],'#991426');
    fill(ctx,[q,m,lower(m),lower(q)],'#740614');
  }
  ctx.save();
  path(ctx, rim);
  ctx.clip();
  ctx.fillStyle = '#240508';
  ctx.fillRect(-200,TOP-70,400,140);
  for (const s of [-1,1]) {
    const a = edge(s,-1), b = edge(s,1), m = fold(s);
    const inside = q => [q[0],q[1]+18];
    fill(ctx,[a,m,inside(m),inside(a)],'#4b0512');
    fill(ctx,[b,m,inside(m),inside(b)],'#780b1b');
    const u = edge(-1,s), v = edge(1,s);
    if ((u[0] > v[0]) === (s > 0)) {
      fill(ctx,[u,v,inside(v),inside(u)],gradient(ctx,u,[u[0],u[1]+16],
        [[0,'#9f2226'],[.13,'#68111d'],[1,'#200307']]));
    }
  }
  ctx.restore();
  path(ctx,rim);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#f4a366';
  ctx.stroke();
}

function foldedSide(ctx, project, sign, texture, light) {
  const l = project(sign*W,TOP,sign*MOUTH), r = project(sign*W,TOP,-sign*MOUTH);
  const bl = project(sign*W,BOTTOM,sign*BASE), br = project(sign*W,BOTTOM,-sign*BASE);
  const fold = project(sign*(W-PLEAT),TOP,0), join = project(sign*(W-4),BOTTOM-64,0);
  const base = project(sign*W,BOTTOM,0);
  if (br[0] - bl[0] < .15) return;
  ctx.save();
  path(ctx, [l,fold,r,br,bl]);
  ctx.clip();
  ctx.fillStyle = '#700518';
  ctx.fillRect(-190,TOP-90,380,H+180);
  const left = [l,fold,join,bl], right = [r,fold,join,br];
  const leftInk = gradient(ctx,[bl[0],0],[join[0],0],[[0,'#b10b29'],[.4,'#90031d'],[1,'#590315']]);
  const rightInk = gradient(ctx,[join[0],0],[br[0],0],[[0,'#3f010d'],[.55,'#750217'],[1,'#9d081d']]);
  if (light > 0) {
    fill(ctx,right,rightInk);
    fill(ctx,left,leftInk);
  } else {
    fill(ctx,left,leftInk);
    fill(ctx,right,rightInk);
  }
  fill(ctx,[bl,join,br],gradient(ctx,join,base,[[0,'#8b051b'],[1,'#d51630']]));
  line(ctx,[l,fold,r],'#ffbd76',1.55);
  line(ctx,[fold,join,bl],'#38030988',.95);
  line(ctx,[join,br],'#f357465c',.8);
  line(ctx,[br,bl],'#ff9a52ab',1.45);
  const shine = gradient(ctx, [bl[0],0], [br[0],0], [[0,'#ff9f6938'],[.24,'#f2192708'],[.73,'#56131311'],[1,'#ff663d2b']]);
  ctx.fillStyle = shine;
  ctx.fillRect(-190,TOP-90,380,H+180);
  // Project the grain along the fold, keeping the bottom corners aligned.
  ctx.transform((br[0]-bl[0])/texture.width,(br[1]-bl[1])/texture.width,
    0,(base[1]-project(sign*W,TOP,0)[1])/texture.height,bl[0],bl[1]-(base[1]-project(sign*W,TOP,0)[1]));
  ctx.drawImage(texture,0,0);
  ctx.restore();
}

// Two sweeps from each grommet form a pair of gently leaning cord handles.
// Sample at equal distances so the thickness and twist pitch stay constant.
function cord(sign) {
  const curve = [];
  let distance = 0;
  for (let j=0; j<=256; j++) {
    const t = j/256, arch = sin(PI*t), end = Math.min(t,1-t);
    const x = -EYE*cos(PI*t)*(1 + .23*arch) + 3.5*sign*arch*arch;
    const y = TOP + 19 - 122*arch + 2.4*sin(TAU*t)*arch;
    const z = sign*(MOUTH + 2 + 9*(1-Math.exp(-end*100)) - 31*arch*arch);
    if (j) {
      const prior = curve[j-1];
      distance += hypot(x-prior.x, y-prior.y, z-prior.z);
    }
    curve.push({x,y,z,distance});
  }
  const count = Math.round(distance/4.1)*3, result = [];
  for (let i=0,k=1; i<=count;i++) {
    const target = distance*i/count;
    while (k<curve.length-1 && curve[k].distance < target) k++;
    const p = curve[k-1], q = curve[k], u=(target-p.distance)/(q.distance-p.distance);
    result.push([p.x+(q.x-p.x)*u,p.y+(q.y-p.y)*u,p.z+(q.z-p.z)*u]);
  }
  return result;
}

function handle(ctx, project, points, near) {
  const cord = points.map(([x,y,z])=>project(x,y,z));
  ctx.lineCap = 'round';
  line(ctx,cord,near ? '#580610' : '#480416',8.1);
  line(ctx,cord,near ? '#c0162b' : '#931326',6.4);
  const shadow = [], shine = [], thread = [];
  for (let i=2; i<cord.length-2; i+=3) {
    const [x,y] = cord[i];
    const dx = cord[i+2][0]-cord[i-2][0], dy = cord[i+2][1]-cord[i-2][1];
    const len = hypot(dx,dy) || 1;
    const u=dx/len,v=dy/len;
    const along = Math.min(2, len*.34);
    const point = (across, offset) => [x + u*offset - v*across,y + v*offset + u*across];
    shadow.push([point(-3.32,-along),point(.1,.64),point(3.36,along)]);
    shine.push([point(-3,-along-1.5),point(.4,-.8),point(3,along-.8)]);
    const sun = (v-u) > 0 ? 1 : -1;
    thread.push([point(2.5*sun,along*sun-1.1),point(.32*sun,-1.05)]);
  }
  for (const [segments,color,width] of [
    [shadow,'#450309cd',1.45],[shine,near?'#ff6254':'#d72e39',1.2],
    [thread,near?'#ffb282b3':'#ff887296',.84]]) {
    ctx.beginPath();
    for (const [p,q,r] of segments) {
      ctx.moveTo(...p);
      if (r) ctx.quadraticCurveTo(...q,...r);
      else ctx.lineTo(...q);
    }
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }
}

function dustField(random) {
  const seeds = [];
  for (let i = 0; i < 390; i++) {
    const orbit = i < 160, u = random(), choice = random();
    seeds.push({
      angle: TAU*random(), radius: orbit ? 178+random()*32 : 148+random()*104,
      high: random(), speed: .016+.034*random(), drift: random()*TAU,
      size: 1.2+u*u*(orbit ? 3.6 : 6.8), orbit,
      color: choice < .085 ? 1 : choice < .13 ? 2 : 0,
      star: choice > .965
    });
  }
  return seeds;
}

function particles(ctx, project, seeds, lights, time, front) {
  for (const m of seeds) {
    const angle = m.angle + time*(m.orbit ? .22 : .076);
    const h = (m.high + time*m.speed)%1;
    const x = m.radius*cos(angle), z = m.radius*sin(angle);
    const y = m.orbit ? 125 - h*294 - 34*sin(angle) : 217 - h*445;
    const [px,py,pz] = project(x,y,z);
    if ((pz >= 0) !== front) continue;
    const pulse = (.5 + .5*sin(m.drift+time*(1.25+20*m.speed)))**2;
    const r = m.size*(.77+.45*pulse);
    const edge = Math.min(1, h*9, (1-h)*9, (267-abs(py))/36);
    const alpha = edge*(.19+.81*pulse)*(front ? 1 : .72);
    if (alpha <= .035) continue;
    ctx.globalAlpha = alpha;
    ctx.drawImage(lights[m.color], px-r, py-r, r*2, r*2);
    if (m.star && pulse > .46) spark(ctx,px,py,.8+r*.91);
  }
  ctx.globalAlpha=1;
}

export function createBagScene(print, makeCanvas) {
  const random = randomSource();
  const paperStock = paper(print, makeCanvas, random);
  const lights = grainSprites(makeCanvas);
  const motes = dustField(random);
  const handles = [cord(-1),cord(1)];
  return function paint(ctx, yaw, time, calm = false) {
    const scale = ctx.canvas.width/SIZE;
    const c = cos(yaw), s = sin(yaw);
    const lift = calm ? 0 : -4.5*sin(time*1.14);
    const pitch = .202 + (calm ? 0 : .018*sin(.55*time));
    const project = camera(yaw,pitch,lift);
    // Dust keeps floating in world space even when a finger turns the bag.
    const orbit = camera(-.19 + time*.09,pitch,0);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,SIZE,SIZE);
    ctx.translate(SIZE/2,SIZE/2-5);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(0,238);
    ctx.scale(1,.128);
    glow(ctx,0,0,176 + lift,[[0,'#000708a6'],[.54,'#00050862'],[1,'#020e0b00']]);
    ctx.restore();
    particles(ctx,orbit,motes,lights,time,false);
    handle(ctx,project,handles[c >= 0 ? 0 : 1],false);
    mouth(ctx,project);
    foldedSide(ctx,project,s > 0 ? -1 : 1,paperStock.side,c*s);
    for (const sign of [-1,1]) printPanel(ctx,project,sign,paperStock,lights,time,c*sign,s*sign);
    handle(ctx,project,handles[c >= 0 ? 1 : 0],true);
    particles(ctx,orbit,motes,lights,time,true);
    ctx.setTransform(1,0,0,1,0,0);
  };
}
