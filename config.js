const URL_BASE='https://juqmsjoobnokyssxqokr.supabase.co';
const PUBLIC_KEY='sb_publishable_g0wBhVrvOgIG6ipn60Qv8A_Uj1ikMvV';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.max(0,s)%60).padStart(2,'0');
async function req(path,body,jwt){const headers={'apikey':PUBLIC_KEY,'Content-Type':'application/json'};if(jwt)headers.Authorization='Bearer '+jwt;const r=await fetch(URL_BASE+path,{method:'POST',headers,body:JSON.stringify(body)});let d;try{d=await r.json()}catch{throw Error('Connection error '+r.status)}if(!r.ok)throw Error(d.message||d.msg||d.error_description||'Request failed '+r.status);return d;}
const rpc=(name,body,jwt)=>req('/rest/v1/rpc/'+name,body,jwt);
const zones=[{"title": "Build It", "icon": "🏭", "desc": "Architecture", "badge": "Factory Architect"}, {"title": "Shop Smart", "icon": "🛒", "desc": "Switch selection", "badge": "BoM Boss"}, {"title": "Ring Master", "icon": "🔄", "desc": "Resiliency", "badge": "Ring Master"}, {"title": "Power Up", "icon": "⚡", "desc": "Power & PoE", "badge": "Power Guru"}, {"title": "AGV Racer", "icon": "🚙", "desc": "Industrial wireless", "badge": "Wireless Wizard"}, {"title": "Remote Connect", "icon": "📡", "desc": "Industrial routing", "badge": "WAN Wizard"}, {"title": "AI Engineer", "icon": "🤖", "desc": "Management & AI", "badge": "AI Engineer"}];
