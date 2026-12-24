import {isGiftAnswer} from './gift-answer.mjs?v=1';
const gate=document.querySelector('#gift-gate'),experience=document.querySelector('#experience'),choice=document.querySelector('#gate-choice'),answer=document.querySelector('#gate-answer'),reminder=document.querySelector('#gate-reminder'),input=document.querySelector('#gift-answer'),feedback=document.querySelector('#gift-feedback');
let revealed=false,exitTimer,disposeGift;
const music=document.querySelector('#reveal-music'),musicToggle=document.querySelector('#music-toggle'),musicRetry=document.querySelector('#music-retry');
const hasMusic=!!(music.getAttribute('src')||music.querySelector('source[src]'));
let musicTimer,needsMusic=false;
function syncMusic(){
 const playing=!music.paused&&!music.ended&&!needsMusic;
 musicToggle.setAttribute('aria-pressed',String(playing));
 musicToggle.setAttribute('aria-label',playing?'Pause music':'Play music');
 musicToggle.querySelector('.sound-waves').style.opacity=playing?'1':'.3';
 musicRetry.hidden=!needsMusic;
}
function retryMusic(){
 clearTimeout(musicTimer);needsMusic=true;syncMusic();
}
function startMusic(){
 if(!hasMusic)return;
 musicToggle.hidden=false;needsMusic=false;syncMusic();
 clearTimeout(musicTimer);
 const from=music.currentTime;
 musicTimer=setTimeout(()=>{if(music.paused||music.currentTime<=from+.05)retryMusic()},3000);
 try{const play=music.play();if(play)play.catch(retryMusic)}catch{retryMusic()}
}
music.addEventListener('playing',()=>{clearTimeout(musicTimer);needsMusic=false;syncMusic()});
music.addEventListener('timeupdate',()=>{if(!music.paused&&music.currentTime>0){clearTimeout(musicTimer);needsMusic=false;syncMusic()}});
music.addEventListener('pause',()=>{clearTimeout(musicTimer);syncMusic()});
music.addEventListener('ended',()=>{clearTimeout(musicTimer);needsMusic=false;syncMusic()});
music.addEventListener('error',()=>{if(revealed)retryMusic()});
musicToggle.addEventListener('click',()=>{if(music.paused||music.ended||needsMusic)startMusic();else{clearTimeout(musicTimer);needsMusic=false;music.pause()}});
musicRetry.addEventListener('click',startMusic);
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
async function reveal(e){
 e.preventDefault();
 if(!isGiftAnswer(input.value)){
  feedback.textContent='Not quite. Take another look at your gift and try again.';
  input.setAttribute('aria-invalid','true');input.focus({preventScroll:true});return;
 }
 if(revealed)return;revealed=true;clearTimeout(exitTimer);startMusic();input.blur();
 if(disposeGift)disposeGift();gate.hidden=true;document.body.classList.remove('gift-pending');experience.hidden=false;document.title='Merry Christmas, baba!';
 try{await import('./app.js?v=13')}catch(error){console.error(error);document.querySelector('#loading').textContent='Something went wrong. Please refresh to try again.'}
}
answer.querySelector('button[type="submit"]').addEventListener('click',reveal);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)reveal(e)});
answer.addEventListener('submit',reveal);
window.addEventListener('pageshow',e=>{if(e.persisted&&revealed)location.reload()});

