/* Self-registration management. This panel is available only to signed-in event administrators. */
let regEvent='',regData=null,regBusy=false,regPolling=false,regRevision=0;
function registrationReset(){if($('regQRDialog').open)$('regQRDialog').close();$('regQRImage').replaceChildren();regRevision++;regEvent='';regData=null;$('registrationPanel').classList.add('hidden');$('regLink').value='';$('regRows').innerHTML='';$('regNote').textContent='';$('regCounts').textContent='';}
function registrationPaint(d,first=false){
 regData=d;
 if(first)$('regCapacity').value=d.capacity;
 $('regCounts').textContent=d.participants.length+' registered · '+d.used+'/'+d.capacity+' slots used · '+(d.open?'Registration open':'Registration closed');
 $('regLink').value=d.key?new URL('../register/#'+d.key,location.href).href:'';
 $('regCopy').disabled=!d.key;$('regQR').disabled=!d.key;$('regOpen').disabled=regBusy||d.status!=='lobby';$('regClose').disabled=regBusy||!d.open;
 $('regExport').disabled=!d.participants.length;
 $('regRows').innerHTML=d.participants.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+esc(p.email||'—')+'</td><td>'+esc(p.company||'—')+'</td><td>'+esc(p.display_name)+'</td><td>'+(p.disabled?'Disabled':'Registered')+'</td><td>'+esc(p.score??0)+'</td><td>'+esc(p.rounds??0)+'</td></tr>').join('');
}
async function registrationRefresh(){
 if(!jwt||!eventId||data?.event?.id!==eventId||data?.event?.mode!=='simulation'){registrationReset();return;}
 const current=eventId,first=regEvent!==current;
 if(first){registrationReset();regEvent=current;$('registrationPanel').classList.remove('hidden');$('regNote').textContent='Checking registration availability…';$('regOpen').disabled=true;$('regClose').disabled=true;$('regCopy').disabled=true;$('regQR').disabled=true;$('regExport').disabled=true;}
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
$('regExport').onclick=()=>{if(!regData)return;csv([['Full name','Email','Company','Public display name','Registered at','Disabled','Score','Rounds completed'],...regData.participants.map(p=>[p.name,p.email,p.company,p.display_name,p.registered_at,p.disabled,p.score,p.rounds])],'private-participant-registration.csv')};

/* Fixed QR version 4-L, byte mode, mask 0. Event URL encoded locally. */
function eventQR(text){
 const bytes=Array.from(text,c=>c.charCodeAt(0));if(bytes.length>78||bytes.some(b=>b>127))throw Error('Unsupported QR URL');
 const bits=[];const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
 put(4,4);put(bytes.length,8);for(const b of bytes)put(b,8);put(0,Math.min(4,640-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));for(let i=0;data.length<80;i++)data.push(i%2?17:236);
 const mul=(a,b)=>{let z=0;while(b){if(b&1)z^=a;a<<=1;if(a&256)a^=285;b>>>=1}return z};
 let gen=[1],root=1;for(let i=0;i<20;i++){const next=Array(gen.length+1).fill(0);for(let j=0;j<gen.length;j++){next[j]^=gen[j];next[j+1]^=mul(gen[j],root)}gen=next;root=mul(root,2)}
 const rem=Array(20).fill(0);for(const b of data){const f=b^rem.shift();rem.push(0);for(let j=0;j<20;j++)rem[j]^=mul(gen[j+1],f)}
 const stream=[...data,...rem].flatMap(b=>Array.from({length:8},(_,i)=>(b>>>(7-i))&1));
 const n=33,m=Array.from({length:n},()=>Array(n).fill(null));const set=(x,y,v)=>{if(x>=0&&y>=0&&x<n&&y<n)m[y][x]=v?1:0};
 for(const [cx,cy] of [[3,3],[29,3],[3,29]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4)}
 for(let i=8;i<n-8;i++){set(i,6,i%2===0);set(6,i,i%2===0)}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(26+dx,26+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const f=0x77c4,fb=i=>(f>>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,fb(i));set(8,7,fb(6));set(8,8,fb(7));set(7,8,fb(8));for(let i=9;i<15;i++)set(14-i,8,fb(i));for(let i=0;i<8;i++)set(n-1-i,8,fb(i));for(let i=8;i<15;i++)set(8,n-15+i,fb(i));set(8,n-8,1);
 let k=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let v=0;v<n;v++){const y=((right+1)&2)===0?n-1-v:v;for(let j=0;j<2;j++){const x=right-j;if(m[y][x]!==null)continue;set(x,y,(stream[k++]||0)^((x+y)%2===0?1:0))}}}
 return m;
}
function registrationQR(url){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 41 41');svg.setAttribute('width','328');svg.setAttribute('height','328');svg.setAttribute('role','img');svg.setAttribute('aria-label','Scan to register for this event');svg.setAttribute('shape-rendering','crispEdges');
 const bg=document.createElementNS(svg.namespaceURI,'rect');bg.setAttribute('width','41');bg.setAttribute('height','41');bg.setAttribute('fill','white');svg.append(bg);
 const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',eventQR(url).flatMap((row,y)=>row.map((v,x)=>v?'M'+(x+4)+' '+(y+4)+'h1v1h-1z':'')).join(''));p.setAttribute('fill','black');svg.append(p);return svg;
}

$('regQR').onclick=()=>{try{const url=$('regLink').value;if(!url)return;$('regQRImage').replaceChildren(registrationQR(url));$('regQRDialog').showModal()}catch(e){$('regNote').textContent=e.message+'; use Copy registration link instead.'}};
$('regQRClose').onclick=()=>$('regQRDialog').close();
