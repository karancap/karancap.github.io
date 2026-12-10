'use strict';
(async()=>{
 const $=id=>document.getElementById(id),key=location.hash.slice(1),uuid=/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i,storage='arena-registration:'+key;
 const form=$('registerForm'),msg=$('message'),button=$('join');
 const read=()=>{try{return JSON.parse(localStorage.getItem(storage)||'null')}catch{return null}};
 function save(v){localStorage.setItem(storage,JSON.stringify(v));}
 function enter(d){if(!uuid.test(d.token)||!['factory','defender'].includes(d.game))throw Error('Invalid session returned');location.replace('../'+(d.game==='factory'?'factory-tycoon':'ot-defender')+'-sim/#registered:'+d.token);}
 if(!uuid.test(key)){$('eventStatus').textContent='Ask your trainer for the event registration link.';return}
 const saved=read();if(saved?.token){try{enter(saved);return}catch{msg.textContent='Saved session invalid. Contact your trainer.';return}}
 try{const d=await rpc('arena_registration_info',{p_key:key});$('title').textContent=d.title;$('eventStatus').textContent=d.open?'Register once, then wait for the trainer to start.':d.full?'Event is full.': 'New registration is closed.';form.hidden=!d.open&&!saved?.request;if(!d.open&&saved?.request)$('eventStatus').textContent+=' You can retry an earlier interrupted registration.';}
 catch(e){$('eventStatus').textContent=e.message||'Could not check registration. Reload to retry.';return}
 form.onsubmit=async e=>{e.preventDefault();button.disabled=true;msg.textContent='Registering…';try{
  let state=read();if(!state?.request){state={request:crypto.randomUUID()};try{save(state)}catch{throw Error('Enable browser storage or use a regular browser window to register safely.')}}
  const d=await rpc('arena_register',{p_key:key,p_request:state.request,p_name:$('name').value.trim(),p_email:$('email').value.trim(),p_company:$('company').value.trim()});
  if(!uuid.test(d.token)||!['factory','defender'].includes(d.game))throw Error('Server did not confirm registration');
  try{save({...state,...d})}catch{ /* request ID was saved before submission; current tab can still join */ }
  enter(d);
 }catch(e){msg.textContent=e.message||'Registration failed. Retry using the same browser.';button.disabled=false;}};
})();