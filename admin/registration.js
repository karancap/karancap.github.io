/* Self-registration management. This panel is available only to signed-in event administrators. */
let regEvent='',regData=null,regBusy=false,regPolling=false,regRevision=0;
function registrationReset(){regRevision++;regEvent='';regData=null;$('registrationPanel').classList.add('hidden');$('regLink').value='';$('regRows').innerHTML='';$('regNote').textContent='';$('regCounts').textContent='';}
function registrationPaint(d,first=false){
 regData=d;
 if(first||document.activeElement!==$('regCapacity'))$('regCapacity').value=d.capacity;
 $('regCounts').textContent=d.participants.length+' registered · '+d.used+'/'+d.capacity+' slots used · '+(d.open?'Registration open':'Registration closed');
 $('regLink').value=d.key?new URL('../register/#'+d.key,location.href).href:'';
 $('regCopy').disabled=!d.key;$('regOpen').disabled=regBusy||d.status!=='lobby';$('regClose').disabled=regBusy||!d.open;
 $('regExport').disabled=!d.participants.length;
 $('regRows').innerHTML=d.participants.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+esc(p.email||'—')+'</td><td>'+esc(p.company||'—')+'</td><td>'+esc(p.display_name)+'</td><td>'+(p.disabled?'Disabled':'Registered')+'</td></tr>').join('');
}
async function registrationRefresh(){
 if(!jwt||!eventId||data?.event?.id!==eventId||data?.event?.mode!=='simulation'){registrationReset();return;}
 const current=eventId,first=regEvent!==current;
 if(first){registrationReset();regEvent=current;$('registrationPanel').classList.remove('hidden');$('regNote').textContent='Checking registration availability…';$('regOpen').disabled=true;$('regClose').disabled=true;$('regCopy').disabled=true;$('regExport').disabled=true;}
 if(regBusy||regPolling)return;regPolling=true;const rev=regRevision;
 try{const d=await rpc('arena_registration_admin',{p_event:current},jwt);if(jwt&&eventId===current&&rev===regRevision){registrationPaint(d,first||!regData);if($('regNote').textContent==='Checking registration availability…')$('regNote').textContent='Set a participant limit, open registration and share the link.';}}
 catch(e){if(jwt&&eventId===current&&rev===regRevision){$('regNote').textContent='Registration unavailable: '+e.message;$('regOpen').disabled=true;$('regClose').disabled=true;}}
 finally{regPolling=false;}
}
async function registrationChange(action){
 if(regBusy||!regData||eventId!==regEvent)return;
 const capacity=Number($('regCapacity').value);
 if(action==='open'&&(!Number.isInteger(capacity)||capacity<1||capacity>200)){$('regNote').textContent='Enter a participant limit from 1 to 200.';return}
 regBusy=true;const current=eventId,rev=++regRevision;$('regOpen').disabled=true;$('regClose').disabled=true;$('regNote').textContent='Saving…';
 try{const d=await rpc('arena_registration_admin',{p_event:current,p_action:action,...(action==='open'?{p_capacity:capacity}:{})},jwt);if(jwt&&current===eventId&&rev===regRevision){registrationPaint(d,true);$('regNote').textContent=action==='open'?'Registration open. Copy the event link and share it with participants.':'New registration closed.';}}
 catch(e){if(jwt&&current===eventId&&rev===regRevision)$('regNote').textContent=e.message;}
 finally{regBusy=false;if(jwt&&current===eventId&&rev===regRevision&&regData)registrationPaint(regData); }
}
$('regOpen').onclick=()=>registrationChange('open');
$('regClose').onclick=()=>registrationChange('close');
$('regCopy').onclick=async()=>{const field=$('regLink');if(!field.value)return;try{await navigator.clipboard.writeText(field.value);$('regNote').textContent='Registration link copied.'}catch{field.focus();field.select();$('regNote').textContent='Copy the selected link.'}};
$('regExport').onclick=()=>{if(!regData)return;csv([['Full name','Email','Company','Public display name','Registered at','Disabled'],...regData.participants.map(p=>[p.name,p.email,p.company,p.display_name,p.registered_at,p.disabled])],'private-participant-registration.csv')};
