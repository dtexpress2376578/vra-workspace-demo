// Original, fictional intake and security-review questions for the demo.
export const intakeQuestions = [
  {id:'A01',prompt:'What type of service is being assessed?',options:['Software / SaaS','Infrastructure','Professional services','Business operations']},
  {id:'A02',prompt:'What company data will the vendor handle?',options:['No company data','Internal business data','Confidential data','Regulated / personal data']},
  {id:'A03',prompt:'How will the service connect to company systems?',options:['No direct connection','API / integration','User access','Privileged access']},
  {id:'A04',prompt:'Where is the service delivered or hosted?',options:['Vendor-hosted cloud','Company environment','Hybrid','On-site / offline']},
  {id:'A05',prompt:'Will other service providers support this engagement?',options:['Yes','No','Unknown']}
];
export const controlQuestions = [
  {id:'B01',domain:'Identity & access',prompt:'Is multi-factor authentication enforced for privileged and remote access?',severity:'High',action:'Obtain MFA enforcement evidence and define remediation for uncovered accounts.'},
  {id:'B02',domain:'Data protection',prompt:'Is sensitive information encrypted in transit and at rest?',severity:'High',action:'Confirm encryption scope, key management and treatment of exceptions.'},
  {id:'B03',domain:'Vulnerability management',prompt:'Are security vulnerabilities assessed and remediated within documented targets?',severity:'High',action:'Request recent assessment evidence and a dated remediation plan.'},
  {id:'B04',domain:'Incident response',prompt:'Is there an incident response process with customer notification expectations?',severity:'High',action:'Review the incident plan, notification contacts and escalation timeline.'},
  {id:'B05',domain:'Business continuity',prompt:'Are recovery plans documented and tested against service commitments?',severity:'Moderate',action:'Request continuity plans and recent recovery exercise evidence.'},
  {id:'B06',domain:'Logging & monitoring',prompt:'Are security-relevant events logged, monitored and reviewed?',severity:'Moderate',action:'Review logging coverage, retention and escalation procedures.'},
  {id:'B07',domain:'Third-party oversight',prompt:'Are relevant subcontractors assessed and monitored for security risk?',severity:'Moderate',action:'Review supplier oversight evidence and contractual security obligations.'},
  {id:'B08',domain:'Security governance',prompt:'Are security responsibilities, policies and periodic reviews documented?',severity:'Moderate',action:'Obtain governance documentation and an accountable review owner.'}
];
export const answers=['Not assessed','Yes','Partial','No','N/A'];
export const dispositions=['No finding','Open','In remediation','Risk accepted','Resolved'];
export const aKey=id=>`NSR ${id} answer`;
export const bKey=(id,field)=>`NSR ${id} ${field}`;
const fields=['response','evidence','status','action','owner','due'];
export const questionnaireHeaders=[...intakeQuestions.map(q=>aKey(q.id)),...controlQuestions.flatMap(q=>fields.map(field=>bKey(q.id,field)))];
const gap=response=>['No','Partial'].includes(response);
const normalizeOption=(value,options,label)=>{
  const option=options.find(item=>item.toLowerCase()===String(value||'').trim().toLowerCase());
  if(!option)throw Error(`${label}: choose ${options.join(', ')}.`);
  return option;
};
export function validateQuestionnaire(record,label,readDate){
  for(const q of intakeQuestions){const key=aKey(q.id);record[key]=normalizeOption(record[key]||'Not assessed',['Not assessed',...q.options],`${label} ${q.id}`);}
  for(const q of controlQuestions){
    const key=field=>bKey(q.id,field);
    const response=record[key('response')]=normalizeOption(record[key('response')]||'Not assessed',answers,`${label} ${q.id} response`);
    let status=normalizeOption(record[key('status')]||'No finding',dispositions,`${label} ${q.id} finding status`);
    if(gap(response)&&['No finding','Resolved'].includes(status))status='Open';
    if(status==='Resolved'&&(!['Yes','N/A'].includes(response)||!record[key('evidence')]))throw Error(`${label} ${q.id}: resolution needs a Yes or N/A response and verification evidence.`);
    if(status==='Risk accepted'&&!record[key('action')])throw Error(`${label} ${q.id}: document the acceptance rationale.`);
    if(status!=='No finding'){
      record[key('owner')] ||= record['Assigned analyst']||'Unassigned';
      record[key('due')] ||= record.Due;
      if(gap(response))record[key('action')] ||= q.action;
    }
    if(record[key('due')]){
      const date=readDate(record[key('due')]);if(!date)throw Error(`${label} ${q.id}: finding due date must be valid.`);record[key('due')]=date;
    }
    record[key('status')]=status;
  }
  return record;
}
export function findings(record){
  return controlQuestions.filter(q=>record[bKey(q.id,'status')]&&record[bKey(q.id,'status')]!=='No finding').map(q=>({id:`${record['Vendor ID']}-${q.id}`,vendor:record.Vendor,vendorId:record['Vendor ID'],question:q.id,domain:q.domain,prompt:q.prompt,severity:q.severity,response:record[bKey(q.id,'response')],evidence:record[bKey(q.id,'evidence')],status:record[bKey(q.id,'status')],action:record[bKey(q.id,'action')],owner:record[bKey(q.id,'owner')],due:record[bKey(q.id,'due')]}));
}
export const activeFinding=f=>['Open','In remediation'].includes(f.status);
export function questionnaireProgress(record){
  const keys=[...intakeQuestions.map(q=>aKey(q.id)),...controlQuestions.map(q=>bKey(q.id,'response'))];
  return {answered:keys.filter(key=>record[key]&&record[key]!=='Not assessed').length,total:keys.length};
}
export function demoQuestionnaire(row,index){
  const result={};const complete=row[5]==='Completed';const start=row[5]==='Onboarding';
  const aValues=[['Infrastructure','Software / SaaS','Business operations','Professional services'][index%4],['Confidential data','Internal business data','Regulated / personal data','No company data'][index%4],['API / integration','User access','Privileged access','No direct connection'][index%4],['Vendor-hosted cloud','Hybrid','Company environment','On-site / offline'][index%4],index%3===0?'Yes':'No'];
  intakeQuestions.forEach((q,i)=>result[aKey(q.id)]=start&&i>1?'Not assessed':aValues[i]);
  controlQuestions.forEach((q,i)=>{
    const key=field=>bKey(q.id,field);
    let response=start?'Not assessed':complete?'Yes':(index+i)%5===0?'No':(index+i)%3===0?'Partial':row[5]==='Assessment'&&i>4?'Not assessed':'Yes';
    if(complete&&i===6&&aValues[4]==='No')response='N/A';
    result[key('response')]=response;
    result[key('evidence')]=response==='Yes'?'Fictional supporting evidence reviewed.':response==='N/A'?'Fictional review: no relevant subcontractors.':gap(response)?'Illustrative evidence gap identified.':'';
    result[key('status')]=gap(response)?((index+i)%2?'In remediation':'Open'):'No finding';
    result[key('action')]=gap(response)?q.action:'';
    result[key('owner')]=gap(response)?row[17]:'';
    result[key('due')]=gap(response)?row[7]:'';
  });
  return questionnaireHeaders.map(header=>result[header]||'');
}
