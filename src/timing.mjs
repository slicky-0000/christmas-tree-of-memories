export const GROW=8,HOLD=7,BURST=.24,RETURN=4.4;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function state(elapsed,replayAt=null,reduced=false){
  if(reduced&&replayAt===null)return {phase:'memories',growth:1,scatter:0,photos:1};
  const e=replayAt===null?elapsed-GROW-HOLD:elapsed-replayAt;
  if(replayAt===null&&elapsed<GROW)return {phase:'grow',growth:smooth(elapsed/GROW),scatter:0,photos:0};
  if(e<0)return {phase:'hold',growth:1,scatter:0,photos:0};
  if(e<BURST)return {phase:'burst',growth:1,scatter:smooth(e/BURST),photos:replayAt===null?0:1-smooth(e/BURST)};
  if(e<BURST+RETURN){const p=clamp((e-BURST)/RETURN);return {phase:'return',growth:1,scatter:1-smooth(p),photos:smooth((p-.12)/.72)}}
  return {phase:'memories',growth:1,scatter:0,photos:1}
}
