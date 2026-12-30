import { headers, stages, riskRatings, vendorTiers, tierDescriptions, analysts, evidence, sampleRows } from './sample-data.js';
import { validateRows, validateRecord, importTracker, csv } from './import.js';
const $=id=>document.getElementById(id);
const template=()=>validateRows([headers,...sampleRows]);
const docs=headers.slice(9,15);
let records=template(), editing=null, importSequence=0;
const today=new Date().toISOString().slice(0,10);
const day=value=>Date.parse(value+'T00:00:00Z')/86400000;
const overdue=record=>record.Stage!=='Completed'&&record.Due<today;
const coverage=record=>{const applicable=docs.filter(key=>record[key]!=='N/A');return {received:applicable.filter(key=>record[key]==='Received').length,total:applicable.length};};
const percent=(num,den)=>den?Math.round(num/den*100):null;
const formatPercent=n=>n===null?'—':`${n}%`;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const addOptions=(select,options)=>options.forEach(value=>select.add(new Option(value,value)));
addOptions($('stage-filter'),stages);addOptions($('tier-filter'),vendorTiers);addOptions($('risk-filter'),riskRatings);
const assignedNames=()=>[...new Set([...analysts,...records.map(r=>r['Assigned analyst'])])].sort((a,b)=>a.localeCompare(b));
const backLink=$('portfolio-link');
if(location.pathname.includes('/assets/vra-demo/')){backLink.hidden=false;backLink.href='../../web-apps-product/';}
function updateAnalystFilter(){const filter=$('analyst-filter'),selected=filter.value;filter.replaceChildren(new Option('All analysts',''));addOptions(filter,assignedNames());filter.value=assignedNames().includes(selected)?selected:'';}
$('as-of').textContent=`As of ${today}`;
function metric(label,value,detail,risk=false){return `<article class="metric${risk?' risk':''}"><span>${label}</span><strong>${value}</strong><small>${detail}</small></article>`;}
function bar(label,num,den,secondary=false){const p=percent(num,den);return `<div class="bar-row"><span>${escape(label)}</span><div class="bar-track" role="meter" aria-label="${escape(label)}" aria-valuemin="0" aria-valuemax="${Math.max(1,den)}" aria-valuenow="${num}"><span class="bar-fill${secondary?' evidence-fill':''}" style="width:${p??0}%"></span></div><span class="bar-number">${secondary?formatPercent(p):num}</span></div>`;}
function renderOverview(){
  const complete=records.filter(r=>r.Stage==='Completed');
  const late=records.filter(overdue).length;
  const high=records.filter(r=>r.Stage!=='Completed'&&['High','Critical'].includes(r['Risk tier'])).length;
  const totals=records.map(coverage).reduce((a,b)=>({received:a.received+b.received,total:a.total+b.total}),{received:0,total:0});
  const cycle=complete.length?Math.round(complete.reduce((sum,r)=>sum+day(r.Completed)-day(r.Onboarded),0)/complete.length):null;
  $('metrics').innerHTML=[metric('Total vendors',records.length,`${records.length-complete.length} open assessments`),metric('Completion rate · KPI',formatPercent(percent(complete.length,records.length)),`${complete.length} completed assessments`),metric('Overdue assessments · KRI',late,'Open past due date',true),metric('Evidence coverage · KPI',formatPercent(percent(totals.received,totals.total)),`${totals.received} of ${totals.total} required items`),metric('Average cycle time · KPI',cycle===null?'—':`${cycle}d`,'Completed assessments only'),metric('High / critical open · KRI',high,'Priority risk exposure',true)].join('');
  $('pipeline').innerHTML=stages.map(stage=>bar(stage,records.filter(r=>r.Stage===stage).length,records.length)).join('');
  $('evidence-chart').innerHTML=docs.map(doc=>bar(doc,records.filter(r=>r[doc]==='Received').length,records.filter(r=>r[doc]!=='N/A').length,true)).join('');
  $('vendor-tiers').innerHTML=vendorTiers.map((tier,index)=>{const group=records.filter(r=>r['Vendor tier']===tier);return `<button type="button" class="tier-card tier-${index+1}" data-tier="${tier}" aria-label="View ${tier} vendors"><span>${tier}</span><strong>${group.length}</strong><small>${tierDescriptions[tier]}</small><small>${group.filter(overdue).length} overdue</small></button>`;}).join('');
}
function renderTeam(){
  const groups=assignedNames().map(name=>({name,rows:records.filter(r=>r['Assigned analyst']===name)})).filter(group=>group.rows.length);
  $('team-body').innerHTML=groups.map(({name,rows})=>{const completed=rows.filter(r=>r.Stage==='Completed').length;const missing=rows.reduce((sum,r)=>{const c=coverage(r);return sum+c.total-c.received;},0);const late=rows.filter(overdue).length;return `<tr><td><strong>${escape(name)}</strong><small>Assessment analyst</small></td><td>${rows.length}</td><td>${rows.length-completed}</td><td>${completed}</td><td>${late?`<span class="late">${late}</span>`:'0'}</td><td>${missing}</td><td>${formatPercent(percent(completed,rows.length))}</td><td><button type="button" class="edit-button" data-analyst="${escape(name)}" aria-label="View ${escape(name)} queue">View queue</button></td></tr>`;}).join('');
}
function filtered(){const term=$('search').value.trim().toLowerCase(),stage=$('stage-filter').value,tier=$('tier-filter').value,risk=$('risk-filter').value,analyst=$('analyst-filter').value,due=$('due-filter').value;return records.filter(r=>(!term||[r.Vendor,r['Vendor ID'],r.Owner,r.Service,r['Assigned analyst']].some(value=>value.toLowerCase().includes(term)))&&(!stage||r.Stage===stage)&&(!tier||r['Vendor tier']===tier)&&(!risk||r['Risk tier']===risk)&&(!analyst||r['Assigned analyst']===analyst)&&(!due||(due==='overdue'&&overdue(r))||(due==='ontrack'&&r.Stage!=='Completed'&&!overdue(r))||(due==='complete'&&r.Stage==='Completed')));}
function renderTable(){
  const rows=filtered();$('result-count').textContent=`Showing ${rows.length} of ${records.length} vendors`;
  $('table-body').innerHTML=rows.length?rows.map(r=>{const c=coverage(r);return `<tr><td><strong>${escape(r.Vendor)}</strong><small>${escape(r['Vendor ID'])} · ${escape(r.Service)}</small></td><td><strong>${escape(r['Assigned analyst'])}</strong><small>${escape(r.Owner)}</small>${r['Assigned date']?`<small>Assigned ${r['Assigned date']}</small>`:''}</td><td><strong>${r['Vendor tier']}</strong><span class="tier ${r['Risk tier'].toLowerCase()}">${r['Risk tier']}</span><small>${r['Risk score']?`${r['Risk score']}/100`:'—'}</small></td><td><span class="stage${r.Stage==='Completed'?' completed':''}">${r.Stage}</span>${r['Stage updated']?`<small>Since ${r['Stage updated']}</small>`:''}</td><td>${r.Onboarded}</td><td>${r.Due}${overdue(r)?'<span class="late">Overdue</span>':''}${r.Completed?`<small>Closed ${r.Completed}</small>`:''}</td><td>${c.received}/${c.total}<small>${formatPercent(percent(c.received,c.total))}</small></td><td><button type="button" class="edit-button" data-record="${escape(r['Vendor ID'])}" aria-label="Open ${escape(r.Vendor)}">Open</button></td></tr>`;}).join(''):'<tr><td colspan="8">No vendors match these filters.</td></tr>';
}
function render(){updateAnalystFilter();renderOverview();renderTeam();renderTable();}
function clearFilters(){for(const id of ['search','stage-filter','tier-filter','risk-filter','analyst-filter','due-filter'])$(id).value='';}
for(const id of ['search','stage-filter','tier-filter','risk-filter','analyst-filter','due-filter'])$(id).addEventListener('input',renderTable);
function openQueue(filter,value){clearFilters();$(filter).value=value;renderTable();$('register-title').setAttribute('tabindex','-1');$('register-title').focus();$('register').scrollIntoView({block:'start'});}
$('team-body').addEventListener('click',event=>{const button=event.target.closest('[data-analyst]');if(button)openQueue('analyst-filter',button.dataset.analyst);});
$('vendor-tiers').addEventListener('click',event=>{const button=event.target.closest('[data-tier]');if(button)openQueue('tier-filter',button.dataset.tier);});
function status(text,error=false){$('import-status').textContent=text;$('import-status').classList.toggle('error',error);}
$('spreadsheet').addEventListener('change',async event=>{
  const file=event.target.files[0];if(!file)return;const sequence=++importSequence;
  status('Reading tracker…');
  try{const imported=await importTracker(file);if(sequence!==importSequence)return;records=imported;clearFilters();render();status(`${records.length} vendors imported from ${file.name}. Dashboard recalculated.`);}
  catch(error){if(sequence===importSequence)status(`${error.message} Existing records retained.`,true);}
  finally{if(sequence===importSequence)event.target.value='';}
});
$('reset-data').addEventListener('click',()=>{importSequence++;records=template();clearFilters();render();status('Fictional sample restored.');});
$('export').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob(['\uFEFF',csv(records)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='vra-vendor-register.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
function field(name,value,options=null,type='text',required=true){
  const control=options?`<select name="${escape(name)}" required>${options.map(option=>`<option${option===value?' selected':''}>${escape(option)}</option>`).join('')}</select>`:`<input name="${escape(name)}" type="${type}" value="${escape(value)}" ${type==='number'?'min="0" max="100" step="1"':'maxlength="200"'} ${required?'required':''}>`;
  return `<label>${escape(name)}${control}</label>`;
}
function openEditor(record){
  editing=record?.['Vendor ID']??null;const data=record??{'Vendor ID':'','Vendor':'','Service':'','Owner':'','Risk tier':'Moderate','Risk score':'','Vendor tier':'Tier 3','Assigned analyst':'Unassigned','Assigned date':'','Stage updated':today,'Stage':'Onboarding','Onboarded':today,'Due':'','Completed':'',...Object.fromEntries(docs.map(doc=>[doc,'Missing']))};
  $('editor-title').textContent=record?`Edit ${data.Vendor}`:'Add vendor';
  $('editor-fields').innerHTML=[field('Vendor ID',data['Vendor ID']),field('Vendor',data.Vendor),field('Service',data.Service),field('Owner',data.Owner),field('Vendor tier',data['Vendor tier'],vendorTiers),field('Assigned analyst',data['Assigned analyst'],assignedNames()),field('Assigned date',data['Assigned date'],null,'date',false),field('Risk tier',data['Risk tier'],riskRatings),field('Risk score',data['Risk score'],null,'number',false),field('Stage',data.Stage,stages),field('Onboarded',data.Onboarded,null,'date'),field('Due',data.Due,null,'date'),field('Completed',data.Completed,null,'date',false),field('Stage updated',data['Stage updated'],null,'date',false)].join('');
  $('editor-docs').innerHTML=docs.map(doc=>field(doc,data[doc],evidence)).join('');$('editor-error').textContent='';$('editor').showModal();
}
$('table-body').addEventListener('click',event=>{const button=event.target.closest('[data-record]');if(button)openEditor(records.find(r=>r['Vendor ID']===button.dataset.record));});
$('add').addEventListener('click',()=>openEditor(null));for(const id of ['close','cancel'])$(id).addEventListener('click',()=>$('editor').close());
$('editor-form').addEventListener('submit',event=>{event.preventDefault();try{const values=new FormData(event.target);const previous=records.find(r=>r['Vendor ID']===editing);if(previous&&previous.Stage!==values.get('Stage')&&previous['Stage updated']===values.get('Stage updated')) values.set('Stage updated',today);if(previous&&previous['Assigned analyst']!==values.get('Assigned analyst')&&previous['Assigned date']===values.get('Assigned date')) values.set('Assigned date',values.get('Assigned analyst')==='Unassigned'?'':today);const record=validateRecord(headers.map(name=>values.get(name)));if(records.some(r=>r['Vendor ID']!==editing&&r['Vendor ID'].toLowerCase()===record['Vendor ID'].toLowerCase()))throw Error('Vendor ID already exists.');if(editing===null)records.push(record);else records=records.map(r=>r['Vendor ID']===editing?record:r);render();$('editor').close();status(`Assessment ${record['Vendor ID']} saved.`);}catch(error){$('editor-error').textContent=error.message;}});
render();
