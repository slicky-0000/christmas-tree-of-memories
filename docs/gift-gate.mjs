import {isGiftAnswer} from './gift-answer.mjs?v=1';
const gate=document.querySelector('#gift-gate'),experience=document.querySelector('#experience'),choice=document.querySelector('#gate-choice'),answer=document.querySelector('#gate-answer'),reminder=document.querySelector('#gate-reminder'),input=document.querySelector('#gift-answer'),feedback=document.querySelector('#gift-feedback');
let revealed=false,exitTimer,disposeGift;
const music=document.querySelector('#reveal-music'),musicToggle=document.querySelector('#music-toggle');
const hasMusic=music.hasAttribute('src');
function syncMusic(){
 const playing=!music.paused&&!music.ended;
 musicToggle.setAttribute('aria-pressed',String(playing));
 musicToggle.setAttribute('aria-label',playing?'Pause music':'Play music');
 musicToggle.querySelector('.sound-waves').style.opacity=playing?'1':'.3';
}
function startMusic(){
 if(!hasMusic)return;
 musicToggle.hidden=false;
 music.play().catch(syncMusic);
}
for(const event of ['play','pause','ended','error'])music.addEventListener(event,syncMusic);
musicToggle.addEventListener('click',()=>{if(music.paused||music.ended)startMusic();else music.pause()});
import('./gift-art.js?v=8').then(({mountGift})=>{
 if(!revealed)disposeGift=mountGift(gate.querySelector('.gate-art'));
}).catch(err=>console.warn('Using gift poster',err));
function setScreen(screen){
 clearTimeout(exitTimer);
 for(const node of [choice,answer,reminder])node.hidden=node!==screen;
 document.querySelector('.gate-card').setAttribute('aria-labelledby',screen.querySelector('h2').id);
 feedback.textContent='';input.removeAttribute('aria-invalid');
 screen.querySelector('h2').focus({preventScroll:true});
}
document.querySelector('#gift-yes').addEventListener('click',()=>{setScreen(answer);input.value='';input.focus()});
document.querySelector('#gift-no').addEventListener('click',()=>{setScreen(reminder);exitTimer=setTimeout(()=>{if(!revealed&&!reminder.hidden)window.close()},1800)});
document.querySelector('#gift-close').addEventListener('click',()=>{window.close()});
document.querySelector('#gift-retry').addEventListener('click',()=>setScreen(choice));
document.querySelector('#gift-back').addEventListener('click',()=>setScreen(choice));
input.addEventListener('input',()=>{feedback.textContent='';input.removeAttribute('aria-invalid')});
answer.addEventListener('submit',async e=>{
 e.preventDefault();
 if(!isGiftAnswer(input.value)){
  feedback.textContent='Not quite. Take another look at your gift and try again.';
  input.setAttribute('aria-invalid','true');input.focus({preventScroll:true});return;
 }
 if(revealed)return;revealed=true;clearTimeout(exitTimer);startMusic();input.blur();
 if(disposeGift)disposeGift();gate.hidden=true;document.body.classList.remove('gift-pending');experience.hidden=false;document.title='Merry Christmas, baba!';
 try{await import('./app.js?v=7')}catch(error){console.error(error);document.querySelector('#loading').textContent='Something went wrong. Please refresh to try again.'}
});
window.addEventListener('pageshow',e=>{if(e.persisted&&revealed)location.reload()});

