import * as T from 'three';
import {state,clamp,smooth} from './timing.mjs';

const stage=document.querySelector('#stage'),loading=document.querySelector('#loading'),hint=document.querySelector('#hint'),replay=document.querySelector('#replay'),pause=document.querySelector('#pause');
const viewer=document.querySelector('#viewer'),full=document.querySelector('#full'),counter=document.querySelector('#counter');
let current=1,lastFocus;
function showPhoto(id){
 current=(id+49)%50+1;
 full.src='./photos/'+String(current).padStart(2,'0')+'.webp';full.alt='Christmas memory '+current+' of 50';
 counter.textContent=current+' / 50';
 if(!viewer.open){lastFocus=document.activeElement;viewer.show();document.body.classList.add('preview-open');document.querySelector('#close').focus({preventScroll:true})}
}
document.querySelector('#close').onclick=()=>viewer.close();
document.querySelector('#prev').onclick=()=>showPhoto(current-1);
document.querySelector('#next').onclick=()=>showPhoto(current+1);
viewer.addEventListener('close',()=>{document.body.classList.remove('preview-open');lastFocus?.focus({preventScroll:true})});
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
viewer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();viewer.close()}else if(e.key==='ArrowLeft'){e.preventDefault();showPhoto(current-1)}else if(e.key==='ArrowRight'){e.preventDefault();showPhoto(current+1)}});
let swipeStart=null;full.addEventListener('touchstart',e=>swipeStart=e.touches[0].clientX,{passive:true});full.addEventListener('touchend',e=>{if(swipeStart!==null){let dx=e.changedTouches[0].clientX-swipeStart;if(Math.abs(dx)>45)showPhoto(current+(dx<0?1:-1));swipeStart=null}},{passive:true});
const scene=new T.Scene(),tree=new T.Group();scene.add(tree);
let renderer;
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10000);camera.position.set(0,35,1600);camera.lookAt(0,35,0);
// Motion is the central experience. Provide a visible pause rather than silently skipping it.
let paused=false;
function setPaused(value){paused=value;pause.setAttribute('aria-pressed',String(value));pause.setAttribute('aria-label',value?'Resume animation':'Pause animation');pause.classList.toggle('paused',value)}
pause.onclick=()=>setPaused(!paused);
let width=1,height=1,worldH=1250,zoom=1,pan=0,angle=0,dragged=false,active=new Map(),lastDist=0;
let start=null,replayAt=null,last=0,clock=0,lastPhase='',star,props=[],material;
const texLoader=new T.TextureLoader();
const rand=(i)=>{const x=Math.sin(i*127.1+31.7)*43758.5453;return x-Math.floor(x)};
function texture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx}
function makeStar(){
 return texture(256,256,c=>{let g=c.createRadialGradient(128,128,3,128,128,127);g.addColorStop(0,'rgba(255,255,226,.95)');g.addColorStop(.22,'rgba(255,215,120,.58)');g.addColorStop(.55,'rgba(231,160,48,.18)');g.addColorStop(1,'rgba(231,160,48,0)');c.fillStyle=g;c.fillRect(0,0,256,256);
 c.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,r=i%2?27:67;let x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();let l=c.createLinearGradient(78,72,175,190);l.addColorStop(0,'#fffde1');l.addColorStop(.5,'#ffd66c');l.addColorStop(1,'#c7841e');c.fillStyle=l;c.shadowColor='#ffdc80';c.shadowBlur=24;c.fill();c.strokeStyle='#fff7bd';c.lineWidth=2;c.stroke()})
}
function makeBall(color){
 return texture(128,152,c=>{c.strokeStyle='#c99b49';c.lineWidth=2;c.beginPath();c.moveTo(64,2);c.lineTo(64,33);c.stroke();
 c.fillStyle='#c79546';c.fillRect(57,29,14,12);let g=c.createRadialGradient(47,54,1,65,84,46);g.addColorStop(0,'#fff2bd');g.addColorStop(.15,color[0]);g.addColorStop(.55,color[1]);g.addColorStop(1,color[2]);c.beginPath();c.arc(64,85,43,0,Math.PI*2);c.fillStyle=g;c.shadowColor=color[0];c.shadowBlur=8;c.fill();c.shadowBlur=0;c.strokeStyle='#f4d49477';c.lineWidth=1.4;c.stroke();c.beginPath();c.arc(46,64,9,3.4,5.3);c.strokeStyle='#ffffeac0';c.stroke()})
}
function photoTexture(img,id){
 const i=id-1;
 return texture(144,178,c=>{c.strokeStyle='#e6b359';c.lineWidth=2;c.beginPath();c.moveTo(72,0);c.lineTo(72,25);c.stroke();
 c.fillStyle='#f1d59a';c.shadowColor='#daba5d';c.shadowBlur=4;c.fillRect(4,24,136,148);c.shadowBlur=0;c.fillStyle='#fff2cf';c.fillRect(8,27,128,142);c.drawImage(img,(i%8)*256,Math.floor(i/8)*256,256,256,12,31,120,120);c.fillStyle='#b98843';c.fillRect(66,158,12,1)})
}
function resize(){
 width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);const a=width/height;
 worldH=Math.max(1390,855/a);camera.left=-worldH*a/2;camera.right=worldH*a/2;camera.top=worldH/2;camera.bottom=-worldH/2;camera.zoom=zoom;camera.position.y=35+pan;camera.lookAt(0,35+pan,0);camera.updateProjectionMatrix();
 renderer.setSize(width,height,false);const header=document.querySelector('header');header.style.top=Math.max(12,height*(.5-(449-35)/worldH)-header.offsetHeight-height/worldH*62-12)+'px';if(material)material.uniforms.pixel.value=height/worldH*zoom*renderer.getPixelRatio();
}
function setZoom(v){zoom=clamp(v,.78,2.8);if(zoom<=1)pan=0;resize()}
document.addEventListener('keydown',e=>{if(!renderer||viewer.open||e.ctrlKey||e.metaKey)return;if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom*1.3)}else if(e.key==='-'){e.preventDefault();setZoom(zoom/1.3)}});
const uniforms={growth:{value:0},scatter:{value:0},time:{value:0},pixel:{value:1}};
const vertex=`
 attribute vec3 tint;attribute float diameter;attribute float kind;attribute float phase;attribute vec3 launch;attribute float speed;
 uniform float growth;uniform float scatter;uniform float time;uniform float pixel;
 varying vec3 vTint;varying float vAlpha;varying float vKind;
 void main(){
 float birth=clamp((position.y+440.0)/840.0,0.0,1.0)*.68+length(position.xz)/350.0*.12;
 float g=smoothstep(birth,birth+.22,growth);float f=scatter*(360.0+speed*1120.0);
 vec3 p=vec3(position.x*g,-425.0+(position.y+425.0)*g,position.z*g)+launch*f;
 p.z+=scatter*300.0;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 float tw=0.72+0.28*sin(time*(1.6+phase*2.)+phase*47.);
 float bright=kind<1.5?0.68:tw;
 // Red lights take turns fading on and off at a gentle, irregular cadence.
 if(kind>6.5){float cycle=0.5+0.5*sin(time*(1.8+phase*1.5)+phase*27.0);bright=0.06+0.94*smoothstep(.22,.76,cycle);}
 vTint=tint*(kind>2.5?1.18:0.92);vAlpha=g*bright*(1.-scatter*.42);vKind=kind;
 gl_PointSize=clamp(diameter*pixel*(kind>6.5?3.7:(kind>2.5?2.25:1.55))*(1.+scatter*1.5),1.2,42.);
 }`;
const fragment=`
 varying vec3 vTint;varying float vAlpha;varying float vKind;
 void main(){
 float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
 float core=1.-smoothstep(.15,.78,r);float halo=exp(-r*r*4.6)*(1.-smoothstep(.78,1.,r));
 float a=(vKind>2.5?core*.9+halo*.35:core*.85+halo*.22)*vAlpha;
 vec3 c=vTint*(1.+core*.35);
 if(vKind>6.5){c=mix(vec3(1.,.025,.04),vec3(1.,.72,.42),pow(core,5.));a=(core*.75+halo*.7)*vAlpha;}
 gl_FragColor=vec4(c,a);
 }`;
function pine(buffer){
 const d=new DataView(buffer),n=buffer.byteLength/16;
 const stride=width<650||navigator.maxTouchPoints>0?2:1,N=Math.ceil(n/stride),p=new Float32Array(N*3),c=new Float32Array(N*3),diam=new Float32Array(N),kind=new Float32Array(N),phase=new Float32Array(N),launch=new Float32Array(N*3),speed=new Float32Array(N);
 for(let i=0,j=0;i<n;i+=stride,j++){const o=i*16,k=j*3;
 p[k]=d.getInt16(o,true)/24;p[k+1]=500-d.getInt16(o+2,true)/24;p[k+2]=d.getInt16(o+4,true)/24;
 for(let a=0;a<3;a++){c[k+a]=d.getUint8(o+6+a)/255;launch[k+a]=(d.getUint8(o+12+a)-128)/126}
 launch[k+1]*=-1;diam[j]=d.getUint8(o+9)/16;kind[j]=d.getUint8(o+10);phase[j]=d.getUint8(o+11)/255;speed[j]=d.getUint8(o+15)/255;
 }
 const geom=new T.BufferGeometry();for(const [k,v,s] of [['position',p,3],['tint',c,3],['diameter',diam,1],['kind',kind,1],['phase',phase,1],['launch',launch,3],['speed',speed,1]])geom.setAttribute(k,new T.BufferAttribute(v,s));
 material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending});const points=new T.Points(geom,material);points.frustumCulled=false;tree.add(points);
}
function recalcProps(s){
 const c=Math.cos(angle),si=Math.sin(angle);
 for(const item of props){let {sprite,row}=item;let [kind,x,y,z,size,drop,tilt,seed,a,v]=row;
 const f=s.growth,g=smooth((f-((850-y)/850)*.66)/.24),r=s.scatter;
 const travel=r*(480+v*420),dx=Math.sin(a)*travel,dy=Math.cos(a)*travel;
 sprite.position.set(x*g+dx, -425+(500-y-drop+425)*g+dy,z*g+Math.sin(a*2)*travel+300*r);
 let depth=(z*c-x*si)/380;
 const opacity=(kind>0?s.photos:g*(1-r*.85))*(r>.9?.30:1)*clamp(.42+depth*.75,.12,1);
 sprite.material.opacity=opacity;sprite.visible=opacity>.025;
 sprite.scale.set(size*(kind>0?1.08:1.2),size*(kind>0?1.34:1.42),1).multiplyScalar(.3+.7*g);
 sprite.material.rotation=tilt+Math.sin(clock*1.2+seed*12)*.045;
 }
 star.material.opacity=smooth((s.growth-.6)/.4)*(1-s.scatter*.65);
 star.visible=star.material.opacity>.02;star.position.set(0,449+175*s.scatter,0);star.scale.setScalar(153+8*Math.sin(clock*2));
}
function initProps(rows,atlas){
 const colors=[['#ffd887','#c18b2c','#58320d'],['#ffb6a0','#bc3b34','#4e111e'],['#bdf3ce','#2ca87a','#0a4942']].map(makeBall);
 for(const row of rows){const k=row[0],map=k>0?photoTexture(atlas,k):colors[-k-1];const m=new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:0}); const sprite=new T.Sprite(m);sprite.userData.id=k;tree.add(sprite);props.push({sprite,row})}
 star=new T.Sprite(new T.SpriteMaterial({map:makeStar(),transparent:true,depthWrite:false,opacity:0}));star.userData.star=true;scene.add(star);
}
let lastState;
function loop(now){
 if(start===null){start=now;last=now}
 const dt=document.hidden?0:Math.min(.35,Math.max(0,(now-last)/1000));last=now;
 if(!paused){clock+=dt;if(!active.size)angle+=dt*.23}
 const s=state(clock,replayAt);lastState=s;if(stage.dataset.phase!==s.phase)stage.dataset.phase=s.phase;uniforms.growth.value=s.growth;uniforms.scatter.value=s.scatter;uniforms.time.value=clock;
 if(s.phase!==lastPhase){lastPhase=s.phase;hint.textContent={grow:'A little Christmas magic is growing.',hold:'Make a wish…',burst:'',return:'Memories are finding their way home.',memories:'Drag to turn · pinch to zoom · tap a photo or the star'}[s.phase];replay.disabled=s.phase!=='memories'}
 tree.rotation.y=angle;recalcProps(s);renderer.render(scene,camera);requestAnimationFrame(loop)
}
function trigger(){if(lastState?.phase==='memories'){replayAt=clock;replay.disabled=true;setPaused(false)}}
replay.onclick=trigger;
const ray=new T.Raycaster();
function tap(x,y){
 if(!lastState||lastState.phase!=='memories')return;const r=stage.getBoundingClientRect();ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1),camera);
 if(ray.intersectObject(star).length){if(viewer.open)viewer.close();trigger();return}
 const hit=ray.intersectObjects(props.filter(o=>o.row[0]>0&&o.sprite.visible&&o.sprite.material.opacity>.36).map(o=>o.sprite))[0];if(hit)showPhoto(hit.object.userData.id);else if(viewer.open)viewer.close()
}
const dist=()=>{const [a,b]=active.values();return Math.hypot(a.x-b.x,a.y-b.y)};
stage.addEventListener('pointerdown',e=>{try{stage.setPointerCapture(e.pointerId)}catch(_){};active.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY});if(active.size===1)dragged=false;else{dragged=true;lastDist=dist()}});
stage.addEventListener('pointermove',e=>{let p=active.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(active.size>1){const d=dist();if(lastDist>0&&d>0)setZoom(zoom*d/lastDist);lastDist=d;dragged=true}else{if(Math.hypot(p.x-p.ox,p.y-p.oy)>7)dragged=true;if(dragged){angle+=dx*.008;if(zoom>1){pan=clamp(pan+dy*worldH/height/zoom,-420,420);resize()}}}});
function up(e){if(!active.has(e.pointerId))return;const canTap=active.size===1&&!dragged&&e.type==='pointerup';active.delete(e.pointerId);if(canTap)tap(e.clientX,e.clientY);if(!active.size)lastDist=0}
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);stage.addEventListener('lostpointercapture',e=>{active.delete(e.pointerId);if(!active.size)lastDist=0});document.addEventListener('visibilitychange',()=>{active.clear();lastDist=0;last=performance.now()});window.addEventListener('pageshow',e=>{if(e.persisted){active.clear();last=performance.now();if(!viewer.open){clock=0;angle=0;replayAt=null;lastPhase=''}}});stage.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0015))},{passive:false});
async function image(url){return new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url})}
async function boot(){
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,navigator.maxTouchPoints>0?1.45:1.6));renderer.setClearColor(0x000000,0);stage.append(renderer.domElement);resize();window.addEventListener('resize',resize);if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(stage);document.fonts.ready.then(resize);
 const [bin,rows,atlas]=await Promise.all([fetch('./assets/pine.bin?v=2').then(r=>{if(!r.ok)throw Error('Tree not found');return r.arrayBuffer()}),fetch('./assets/decor.json').then(r=>{if(!r.ok)throw Error('Decor not found');return r.json()}),image('./photos/prints.webp')]);
 pine(bin);initProps(rows,atlas);resize();loading.hidden=true;requestAnimationFrame(loop);
 }catch(e){console.error(e);loading.textContent='The tree could not load. Please refresh to try again.'}
}
boot();
