const URL_BASE='https://juqmsjoobnokyssxqokr.supabase.co';
const PUBLIC_KEY='sb_publishable_g0wBhVrvOgIG6ipn60Qv8A_Uj1ikMvV';
const fmt=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.max(0,s)%60).padStart(2,'0');
async function req(path,body,jwt){const headers={'apikey':PUBLIC_KEY,'Content-Type':'application/json'};if(jwt)headers.Authorization='Bearer '+jwt;const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);try{const r=await fetch(URL_BASE+path,{method:'POST',headers,body:JSON.stringify(body),signal:c.signal});let d;try{d=await r.json()}catch{const e=Error('Response interrupted');e.transient=true;throw e}if(!r.ok){const e=Error(d.message||d.msg||'Request rejected');e.transient=r.status===429||r.status>=500;throw e}return d}catch(e){if(e.name==='AbortError'||e instanceof TypeError){const x=Error('Connection interrupted');x.transient=true;throw x}throw e}finally{clearTimeout(timer)}}
const rpc=(name,body,jwt)=>req('/rest/v1/rpc/'+name,body,jwt);
