import * as T from 'three';
const host=document.querySelector('.gate-art');
const gate=document.querySelector('#gift-gate');
if(host&&gate&&!gate.hidden){
 try{createGift()}catch(err){console.warn('Gift art unavailable',err)}
}
function createGift(){
 const scene=new T.Scene(),group=new T.Group();scene.add(group);
 const camera=new T.PerspectiveCamera(39,1,.1,80);camera.position.set(3.1,2.4,4.85);camera.lookAt(0,.22,0);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');host.append(canvas);
 scene.add(new T.AmbientLight(0xe4c7ae,1.05));const key=new T.DirectionalLight(0xffecc9,3.1);key.position.set(-4,6,5);scene.add(key);
 const rim=new T.DirectionalLight(0xd95448,1.55);rim.position.set(4,3,-5);scene.add(rim);
 const bodyMat=new T.MeshStandardMaterial({color:0x361014,metalness:.12,roughness:.72});
 const lidMat=new T.MeshStandardMaterial({color:0x541a1c,metalness:.16,roughness:.63});
 const goldMat=new T.MeshStandardMaterial({color:0xbd8b35,metalness:.42,roughness:.37,side:T.DoubleSide});
 const darkGold=new T.MeshStandardMaterial({color:0x966a27,metalness:.35,roughness:.44,side:T.DoubleSide});
 let seed=24122026;function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const pos=[],rgb=[],diam=[],phase=[],glow=[];
 const colorsRed=[[.43,.035,.045],[.79,.09,.105],[1,.21,.19],[.57,.045,.05],[1,.47,.31]];
 const colorsGold=[[.93,.64,.23],[.78,.45,.12],[1,.8,.4],[1,.96,.72],[.54,.29,.06]];
 const col=(palette)=>palette[Math.floor(rnd()*palette.length)];
 function dot(x,y,z,palette,brightness=1,size=.8,light=0){const c=col(palette),b=brightness*(.72+rnd()*.54);pos.push(x,y,z);rgb.push(...c.map(v=>Math.min(1,v*b)));diam.push(size*(.65+rnd()*.9));phase.push(rnd());glow.push(light)}
 function meshBox(w,h,d,x,y,z,mat){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);group.add(m);return m}
 function surface(w,h,d,x,y,z,n,palette){
  for(let i=0;i<n;i++){
   const face=Math.floor(rnd()*6),u=rnd()-.5,v=rnd()-.5,j=.006+rnd()*.010;
   let a,b,c;
   if(face<2){a=(face===0?1:-1)*(w/2+j);b=u*h;c=v*d}
   else if(face<4){a=u*w;b=(face===2?1:-1)*(h/2+j);c=v*d}
   else{a=u*w;b=v*h;c=(face===4?1:-1)*(d/2+j)}
   const edge=(Math.abs(u)>.475||Math.abs(v)>.475),size=edge?1.4:.55+rnd()*.65,lit=rnd()<.10;
   dot(x+a,y+b,z+c,palette,edge?1.18:lit?1.14:.77,size,lit?1:0)
  }
 }
 const W=2.28,H=1.78,D=1.93,bodyY=-.15,lidY=.81,lidH=.24;
 meshBox(W,H,D,0,bodyY,0,bodyMat);surface(W,H,D,0,bodyY,0,22100,colorsRed);
 meshBox(W+.14,lidH,D+.14,0,lidY,0,lidMat);surface(W+.14,lidH,D+.14,0,lidY,0,6500,colorsRed);
 // Folded ribbon wraps around each face, in relief above the velvet wrapping.
 const r=.31,front=D/2+.014,lidFront=(D+.14)/2+.018,side=W/2+.014,lidSide=(W+.14)/2+.018,top=lidY+lidH/2+.015;
 for(const s of [-1,1]){
  meshBox(r,H,.025,0,bodyY,s*front,goldMat);surface(r,H,.025,0,bodyY,s*front,1600,colorsGold);
  meshBox(r,lidH,.026,0,lidY,s*lidFront,goldMat);surface(r,lidH,.026,0,lidY,s*lidFront,370,colorsGold);
  meshBox(.025,H,r,s*side,bodyY,0,darkGold);surface(.025,H,r,s*side,bodyY,0,1450,colorsGold);
  meshBox(.026,lidH,r,s*lidSide,lidY,0,goldMat);surface(.026,lidH,r,s*lidSide,lidY,0,340,colorsGold);
 }
 meshBox(r,.025,D+.14,0,top,0,goldMat);surface(r,.025,D+.14,0,top,0,1000,colorsGold);
 meshBox(W+.14,.025,r,0,top+.012,0,goldMat);surface(W+.14,.025,r,0,top+.012,0,1000,colorsGold);
 // Ribbon piping and tiny gold foil flecks at edges of the lid.
 for(const s of [-1,1])for(const k of [-1,1]){
  for(let i=0;i<140;i++){const t=i/139;dot((t-.5)*(W+.14),lidY+k*lidH*.5,s*lidFront,colorsGold,1.05,1.2,.8);dot(s*lidSide,lidY+k*lidH*.5,(t-.5)*(D+.14),colorsGold,1.05,1.2,.8)}
 }
 function ribbonLoop(sign,offset){
  const N=80,M=6,vertices=[],indices=[];
  function point(t,v){const a=Math.PI*t,s=Math.sin(a),x=sign*(1.05*s)*(1+.17*Math.sin(2*a)),y=top+.04+.63*s+.22*Math.sin(2*a),z=offset+sign*.34*Math.sin(2*a)+v*.26;return [x,y,z]}
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){vertices.push(...point(i/N,j/M-.5))}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const q=i*(M+1)+j;indices.push(q,q+1,q+M+1,q+1,q+M+2,q+M+1)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();group.add(new T.Mesh(geo,goldMat));
  for(let i=0;i<3200;i++){const t=rnd(),v=rnd()-.5,p=point(t,v);dot(p[0],p[1]+.008,p[2]+(rnd()-.5)*.016,colorsGold,Math.abs(v)>.46?1.25:1.0,.7+rnd()*.5,rnd()<.18?1:0)}
 }
 ribbonLoop(1,.03);ribbonLoop(-1,-.03);
 const knot=new T.Mesh(new T.SphereGeometry(.165,24,16),goldMat);knot.scale.set(1,.66,1.2);knot.position.set(0,top+.09,0);group.add(knot);
 for(let i=0;i<300;i++){const a=rnd()*Math.PI*2,b=Math.acos(2*rnd()-1);dot(.17*Math.sin(b)*Math.cos(a),top+.09+.12*Math.cos(b),.20*Math.sin(b)*Math.sin(a),colorsGold,1.15,1.3,1)}
 // A few luminous grains escape the edges: restrained, not a background of icons.
 for(let i=0;i<125;i++){const a=rnd()*Math.PI*2,r=1.45+rnd()*.6,y=-1.01+rnd()*2.95;dot(Math.cos(a)*r,y,Math.sin(a)*r,colorsGold,.65,1.2+rnd()*1.8,.9)}
 const geom=new T.BufferGeometry();for(const [name,arr,size] of [['position',pos,3],['tint',rgb,3],['diameter',diam,1],['phase',phase,1],['spark',glow,1]])geom.setAttribute(name,new T.Float32BufferAttribute(arr,size));
 const uni={time:{value:0},scale:{value:1}};
 const mat=new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 attribute vec3 tint;attribute float diameter;attribute float phase;attribute float spark;uniform float time;uniform float scale;varying vec3 vTint;varying float vA;varying float vSpark;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float pulse=.6+.4*sin(time*(1.1+phase*1.8)+phase*31.);vTint=tint;vA=mix(.63,.25+.75*pulse,spark);vSpark=spark;gl_PointSize=clamp(diameter*scale*(1.+spark*.65)*5./max(2.,-mv.z),1.,10.);}`,fragmentShader:`
 varying vec3 vTint;varying float vA;varying float vSpark;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float core=1.-smoothstep(.12,.75,r);float halo=exp(-r*r*4.8)*(1.-smoothstep(.7,1.,r));vec3 c=mix(vTint,vec3(1.,.85,.58),pow(core,3.)*vSpark*.65);gl_FragColor=vec4(c,(core*.95+halo*.3)*vA);}`});
 group.add(new T.Points(geom,mat));
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;const ctx=shadowCanvas.getContext('2d'),rad=ctx.createRadialGradient(64,64,5,64,64,61);rad.addColorStop(0,'rgba(0,0,0,.6)');rad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=rad;ctx.fillRect(0,0,128,128);const sh=new T.Mesh(new T.PlaneGeometry(4.6,3.8),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=-1.06;scene.add(sh);
 let frame=0,disposed=false;
 function cleanup(){if(disposed)return;disposed=true;observer.disconnect();cancelAnimationFrame(frame);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});sh.geometry.dispose();sh.material.map.dispose();sh.material.dispose();renderer.dispose();canvas.remove()}
 function size(){const w=host.clientWidth,h=host.clientHeight;if(gate.hidden){cleanup();return}if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();uni.scale.value=Math.max(.85,Math.min(2.3,w*renderer.getPixelRatio()/230));renderer.render(scene,camera)}
 const observer=new ResizeObserver(size);observer.observe(host);size();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(now){if(gate.hidden){cleanup();return}const t=now/1000;group.rotation.y=-.18+(reduced?0:Math.sin(t*.55)*.13);uni.time.value=reduced?0:t;renderer.render(scene,camera);if(!reduced)frame=requestAnimationFrame(draw)}
 renderer.render(scene,camera);host.classList.add('gift-art-ready');frame=requestAnimationFrame(draw);

}

