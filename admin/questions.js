
/* Private question manager. Correct answers are fetched only through an admin-authorized RPC. */
let qmData=null,qmSlot=null,qmGame='factory',qmBusy=false,qmGeneration=0;
const qmNames={factory:['Build It','Shop Smart','Ring Master','Power Up','AGV Racer','Remote Connect','AI Engineer'],defender:['Discover','Identity','Segment','Remote Access','Secure Switching','Correlate','AI Judgment']};
function qmRPC(action,extra={}){return rpc('arena_question_admin',{p_action:action,...extra},jwt)}
function qmMessage(s){$('qmMessage').textContent=s}
function qmClose(){qmGeneration++;qmData=null;qmSlot=null;qmBusy=false;$('questionManager').classList.add('hidden');$('questionManager').innerHTML='';$('tabs').classList.remove('hidden');$('dashboard').classList.remove('hidden');$('qmOpen').textContent='Question bank'}
async function qmLoad(){
 const generation=++qmGeneration;qmBusy=true;qmMessage('Loading private bank…');
 try{const d=await qmRPC('list',{p_game:qmGame});if(generation!==qmGeneration||!jwt)return;qmData=d;qmSlot=d.slots.find(q=>q.id===qmSlot?.id)||d.slots[0];qmDraw();qmMessage('Ready · changes apply to future events only.')}
 catch(e){if(generation===qmGeneration)qmMessage(e.message)}finally{if(generation===qmGeneration)qmBusy=false}
}
function qmOpenPanel(){
 if(!$('questionManager').classList.contains('hidden')){qmClose();return}
 $('tabs').classList.add('hidden');$('dashboard').classList.add('hidden');$('questionManager').classList.remove('hidden');$('qmOpen').textContent='Back to event control';
 $('questionManager').innerHTML='<div class="panel"><h2>Private question bank</h2><p class="qm-notice">Each game has 28 fixed competition slots: 14 foundation, 7 applied, 7 champion. Draft new questions or replacements, preview them, then publish to a slot. Existing events keep their original snapshot. Never distribute this screen or draft answers.</p><label class="field">Game<select id="qmGame"><option value="factory">Factory Tycoon</option><option value="defender">OT Defender</option></select></label><p id="qmMessage" role="status" class="banner"></p><div id="qmContent"></div></div>';
 $('qmGame').value=qmGame;$('qmGame').onchange=()=>{if(qmBusy){$('qmGame').value=qmGame;return}qmGame=$('qmGame').value;qmSlot=null;$('qmContent').innerHTML='';qmLoad()};qmLoad();
}
function qmDraw(){
 if(!qmData||!qmSlot)return;
 $('qmContent').innerHTML='<div class="qm-layout"><section><h3>Published slots</h3><div id="qmList" class="qm-list">'+qmData.slots.map(q=>'<button class="secondary" data-slot="'+q.id+'" aria-current="'+(q.id===qmSlot.id)+'">'+esc(qmNames[qmGame][q.zone])+' · '+q.points+' coins<small>'+esc(q.prompt)+'</small></button>').join('')+'</div></section><section id="qmEditor"></section></div><h3>Unpublished drafts</h3><div id="qmDrafts" class="qm-drafts"></div>';
 $('qmList').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(qmBusy)return;qmSlot=qmData.slots.find(q=>q.id===Number(b.dataset.slot));qmDraw()});
 qmEditor();qmDrafts();
}
function qmEditor(){
 const q=qmSlot;const el=$('qmEditor');
 el.innerHTML='<div class="qm-form"><h3>'+esc(qmNames[qmGame][q.zone])+' · '+(q.multi?'Champion / multi-select':q.points===150?'Applied / single-select':'Foundation / single-select')+' · '+q.points+' coins</h3><div class="tools"><button id="qmExisting" class="secondary">Edit current</button><button id="qmNew" class="secondary">Add new replacement</button></div><label>Question<textarea id="qmPrompt" maxlength="1000"></textarea></label><p class="muted">Select the correct answers. A champion question requires at least two correct choices and at least one distractor.</p><div id="qmOptions" class="qm-options"></div><div class="tools"><button class="secondary" id="qmAddOption">Add option</button><button class="secondary" id="qmRemoveOption">Remove last option</button></div><label>Learning explanation<textarea id="qmExplain" maxlength="2000"></textarea></label><div class="tools"><button id="qmPreview" class="secondary">Preview</button><button id="qmSave">Save private draft</button></div><div id="qmPreviewBox" class="panel hidden qm-preview"></div></div>';
 function fill(blank){$('qmPrompt').value=blank?'':q.prompt;$('qmExplain').value=blank?'':q.explanation;const opts=blank?['','','','']:q.options;$('qmOptions').innerHTML='';opts.forEach((o,i)=>addOption(o,!blank&&q.correct.includes(i)));$('qmPreviewBox').classList.add('hidden')}
 function addOption(value='',checked=false){const row=document.createElement('div');row.className='qm-option';row.innerHTML='<input type="checkbox" aria-label="Correct answer"><input type="text" maxlength="350" placeholder="Answer option">';row.children[0].checked=checked;row.children[1].value=value;row.children[0].onchange=()=>{if(!q.multi&&row.children[0].checked)for(const x of $('qmOptions').querySelectorAll('input[type=checkbox]'))if(x!==row.children[0])x.checked=false};$('qmOptions').append(row)}
 function payload(){const rows=[...$('qmOptions').children];return {prompt:$('qmPrompt').value.trim(),options:rows.map(x=>x.children[1].value.trim()),correct:rows.flatMap((x,i)=>x.children[0].checked?[i]:[]),explanation:$('qmExplain').value.trim()}}
 $('qmExisting').onclick=()=>fill(false);$('qmNew').onclick=()=>fill(true);$('qmAddOption').onclick=()=>{if($('qmOptions').children.length<6)addOption()};$('qmRemoveOption').onclick=()=>{if($('qmOptions').children.length>3)$('qmOptions').lastElementChild.remove()};
 $('qmPreview').onclick=()=>{const p=payload(),box=$('qmPreviewBox');box.textContent=p.prompt+'\n\n'+p.options.map((o,i)=>(p.correct.includes(i)?'✓ ':'○ ')+o).join('\n')+'\n\nExplanation: '+p.explanation;box.classList.remove('hidden')};
 $('qmSave').onclick=async()=>{if(qmBusy)return;qmBusy=true;const g=qmGeneration,p=payload();try{await qmRPC('draft',{p_slot:q.id,p_payload:p});if(g===qmGeneration)await qmLoad()}catch(e){if(g===qmGeneration)qmMessage(e.message)}finally{if(g===qmGeneration)qmBusy=false}};fill(false)
}
function qmDrafts(){const el=$('qmDrafts');el.innerHTML=qmData.drafts.length?qmData.drafts.map(d=>'<article class="panel"><span class="tag">Slot '+(d.slot_id%28+1)+'</span><h3>'+esc(d.prompt)+'</h3><p class="qm-preview">'+d.options.map((o,i)=>(d.correct.includes(i)?'✓ ':'○ ')+esc(o)).join('<br>')+'</p><p>'+esc(d.explanation)+'</p><div class="tools"><button data-publish="'+esc(d.revision_id)+'">Publish replacement</button><button class="secondary" data-withdraw="'+esc(d.revision_id)+'">Withdraw draft</button></div></article>').join(''):'<p class="muted">No drafts. Add or edit a question to create one.</p>';
 for(const b of el.querySelectorAll('[data-publish],[data-withdraw]'))b.onclick=async()=>{if(qmBusy)return;const action=b.dataset.publish?'publish':'withdraw',id=b.dataset.publish||b.dataset.withdraw;if(!confirm(action==='publish'?'Replace this slot for future events? Existing events are unchanged.':'Withdraw this unpublished draft?'))return;const g=qmGeneration;qmBusy=true;try{await qmRPC(action,{p_revision:id});if(g===qmGeneration)await qmLoad()}catch(e){if(g===qmGeneration)qmMessage(e.message)}finally{if(g===qmGeneration)qmBusy=false}}
}
$('qmOpen').onclick=qmOpenPanel;
