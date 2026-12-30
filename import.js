import { validateQuestionnaire } from './questionnaire.js';
import { headers, stages, riskRatings, vendorTiers, evidence } from './sample-data.js';
const MAX_FILE = 5 * 1024 * 1024;
const MAX_XML = 12 * 1024 * 1024;
const MAX_ROWS = 2000;
const decoder = new TextDecoder();
const documents = headers.slice(9, 15);
const normalize = value => String(value ?? '').trim();
function dateValue(value) {
  if (!value) return '';
  if (/^\d+(?:\.\d+)?$/.test(value)) {
    const serial = Number(value);
    if (serial < 61 || serial > 2958465) return '';
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000).toISOString().slice(0,10);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0,10) === value ? value : '';
}
export function validateRecord(row, label = 'Record') {
  const record = Object.fromEntries(headers.map((header, i) => [header,normalize(row[i])]));
  for (const name of headers) if (record[name].length > 200) throw Error(`${label}: ${name} is too long.`);
  for (const name of ['Vendor ID','Vendor','Service','Owner','Risk tier','Vendor tier','Stage','Onboarded','Due']) {
    if (!record[name]) throw Error(`${label}: ${name} is required.`);
  }
  for (const [name, options] of [['Risk tier',riskRatings],['Vendor tier',vendorTiers],['Stage',stages],...documents.map(name=>[name,evidence])]) {
    const match = options.find(option => option.toLowerCase() === record[name].toLowerCase());
    if (!match) throw Error(`${label}: ${name} must be ${options.join(', ')}.`);
    record[name] = match;
  }
  record['Assigned analyst'] ||= 'Unassigned';
  for (const name of ['Onboarded','Due','Completed','Assigned date','Stage updated']) {
    if (record[name]) {
      const date = dateValue(record[name]);
      if (!date) throw Error(`${label}: ${name} must be a valid date (YYYY-MM-DD).`);
      record[name] = date;
    }
  }
  for (const name of ['Assigned date','Stage updated']) {
    if (record[name] && record[name] < record.Onboarded) throw Error(`${label}: ${name} cannot precede onboarding.`);
  }
  if (record['Assigned analyst'] !== 'Unassigned' && !record['Assigned date']) throw Error(`${label}: assigned assessments require an assigned date.`);
  if (record.Due < record.Onboarded) throw Error(`${label}: due date cannot precede onboarding.`);
  if (record.Stage === 'Completed' && !record.Completed) throw Error(`${label}: completed assessments need a completion date.`);
  if (record.Completed && (record.Stage !== 'Completed' || record.Completed < record.Onboarded)) throw Error(`${label}: completion date must be on or after onboarding and the stage must be Completed.`);
  if (record.Stage === 'Completed' && documents.some(name => record[name] === 'Missing')) throw Error(`${label}: resolve all applicable missing documents before completing.`);
  if (record['Risk score'] !== '') {
    const score=Number(record['Risk score']);
    if (!Number.isInteger(score) || score < 0 || score > 100) throw Error(`${label}: risk score must be a whole number from 0 to 100.`);
    record['Risk score']=String(score);
  }
  return validateQuestionnaire(record,label,dateValue);
}
export function validateRows(rows) {
  if (rows.length < 2) throw Error('The tracker needs a header and at least one vendor.');
  const inputHeaders = rows[0].map(value => normalize(value).replace(/^\uFEFF/, '').toLowerCase());
  const indexes = headers.map(header => inputHeaders.indexOf(header.toLowerCase()));
  const missing = headers.slice(0,16).filter((_,i)=>indexes[i] === -1);
  if (missing.length) throw Error(`Missing template columns: ${missing.join(', ')}.`);
  const records = []; const ids = new Set();
  for (let i=1;i<rows.length;i++) {
    if (rows[i].every(value => !normalize(value))) continue;
    if (records.length >= MAX_ROWS) throw Error('Limit: 2,000 vendor records.');
    const values=indexes.map(index=>index<0?'':rows[i][index]);
    // The original demo tracker lacked vendor criticality and assignment columns.
    if (indexes[16] === -1) values[16] = ({critical:'Tier 1',high:'Tier 2',moderate:'Tier 3',low:'Tier 4'})[normalize(values[4]).toLowerCase()] || '';
    const record = validateRecord(values, `Row ${i+1}`);
    const id=record['Vendor ID'].toLowerCase();
    if (ids.has(id)) throw Error(`Row ${i+1}: duplicate Vendor ID ${record['Vendor ID']}.`);
    ids.add(id); records.push(record);
  }
  if (!records.length) throw Error('The tracker has no vendor records.');
  return records;
}
export function parseCSV(text) {
  const rows=[]; let row=[], value='', quoted=false;
  for (let i=0;i<text.length;i++) {
    const char=text[i];
    if (char==='"') {
      if (quoted && text[i+1]==='"') {value+='"';i++;}
      else if (quoted || !value) quoted=!quoted;
      else throw Error('Invalid CSV quotation.');
    } else if (!quoted && char===',') {row.push(value);value='';}
    else if (!quoted && (char==='\n'||char==='\r')) {if(char==='\r'&&text[i+1]==='\n')i++;row.push(value);rows.push(row);row=[];value='';}
    else value+=char;
  }
  if (quoted) throw Error('CSV contains an unclosed quoted field.');
  if(row.length||value){row.push(value);rows.push(row);}
  return rows;
}
function xml(text) {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error('Unexpected XML declaration in the workbook.');
  const doc = new DOMParser().parseFromString(text,'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw Error('Invalid workbook XML.');
  return doc;
}
const nodes=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name));
async function zipReader(buffer) {
  const view=new DataView(buffer), bytes=new Uint8Array(buffer);
  const u32=offset=>view.getUint32(offset,true), u16=offset=>view.getUint16(offset,true);
  let end=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--) if(u32(i)===0x06054b50 && i+22+u16(i+20)===bytes.length){end=i;break;}
  if(end<0||u16(end+4)||u16(end+6)) throw Error('Invalid or unsupported Excel workbook.');
  const count=u16(end+10);let start=u32(end+16);const entries=new Map();
  if(count>512) throw Error('Workbook contains too many files.');
  for(let i=0;i<count;i++) {
    if(start+46>bytes.length||u32(start)!==0x02014b50) throw Error('Invalid Excel archive.');
    const nameLen=u16(start+28),extra=u16(start+30),comment=u16(start+32);
    if(start+46+nameLen+extra+comment>bytes.length) throw Error('Invalid Excel archive entry.');
    const name=decoder.decode(bytes.slice(start+46,start+46+nameLen));
    entries.set(name,{flags:u16(start+8),method:u16(start+10),compressed:u32(start+20),size:u32(start+24),offset:u32(start+42)});
    start+=46+nameLen+extra+comment;
  }
  return async function read(name, optional=false) {
    const entry=entries.get(name);
    if(!entry){if(optional)return null;throw Error('Excel workbook is missing '+name+'.');}
    const {flags,method,compressed,size,offset}=entry;
    if(flags&1||size>MAX_XML||offset+30>bytes.length||u32(offset)!==0x04034b50) throw Error('Unsupported or oversized Excel worksheet.');
    const dataStart=offset+30+u16(offset+26)+u16(offset+28);
    if(dataStart+compressed>bytes.length) throw Error('Invalid compressed Excel data.');
    const compressedData=bytes.slice(dataStart,dataStart+compressed);
    if(method===0){if(compressed!==size)throw Error('Invalid workbook size.');return decoder.decode(compressedData);}
    if(method!==8) throw Error('Unsupported Excel compression.');
    if(typeof DecompressionStream==='undefined') throw Error('This browser cannot read XLSX. Save the tracker as CSV and retry.');
    const reader=new Blob([compressedData]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    let total=0;const chunks=[];
    try{while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>MAX_XML||total>size)throw Error('Excel worksheet exceeds size limit.');chunks.push(value);}}finally{await reader.cancel();}
    if(total!==size)throw Error('Invalid decompressed workbook size.');
    return decoder.decode(await new Blob(chunks).arrayBuffer());
  };
}
export async function parseXlsx(buffer) {
  const read=await zipReader(buffer);
  const workbook=xml(await read('xl/workbook.xml'));
  if(nodes(workbook,'workbookPr')[0]?.getAttribute('date1904')?.match(/^(1|true)$/i)) throw Error('The 1904 Excel date system is unsupported. Use the template or ISO date text.');
  const first=nodes(workbook,'sheet')[0];if(!first)throw Error('Workbook has no worksheet.');
  const relationId=first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||first.getAttribute('r:id');
  const relationships=xml(await read('xl/_rels/workbook.xml.rels'));
  const relationship=nodes(relationships,'Relationship').find(node=>node.getAttribute('Id')===relationId);
  if(!relationship||relationship.getAttribute('TargetMode')==='External')throw Error('Invalid worksheet reference.');
  const target=relationship.getAttribute('Target')||'';
  const path=target.startsWith('/')?target.slice(1):'xl/'+target;
  if(!path.startsWith('xl/worksheets/')||path.includes('..'))throw Error('Unsupported worksheet location.');
  const sharedXML=await read('xl/sharedStrings.xml',true);
  const shared=sharedXML?nodes(xml(sharedXML),'si').map(node=>nodes(node,'t').map(t=>t.textContent).join('')):[];
  const sheet=xml(await read(path)), result=[];
  for(const row of nodes(sheet,'row')){
    if(result.length>MAX_ROWS+100)throw Error('Worksheet has too many rows.');
    const values=[];
    for(const cell of nodes(row,'c')){
      const ref=cell.getAttribute('r')||'';const match=ref.match(/^([A-Z]+)\d+$/);if(!match)continue;
      let col=0;for(const char of match[1])col=col*26+char.charCodeAt(0)-64;
      if(col>256)continue;
      const type=cell.getAttribute('t');const v=nodes(cell,'v')[0]?.textContent||'';
      const value=type==='inlineStr'?nodes(cell,'t').map(t=>t.textContent).join(''):type==='s'?shared[Number(v)]||'':type==='e'?'#ERROR':v;
      values[col-1]=value;
    }
    result.push(Array.from(values,value=>value??''));
  }
  return result;
}
export async function importTracker(file) {
  if(!file||file.size>MAX_FILE||file.size===0)throw Error('Choose a nonempty XLSX or CSV file under 5 MB.');
  const ext=file.name.toLowerCase().split('.').pop();
  let rows;
  if(ext==='xlsx')rows=await parseXlsx(await file.arrayBuffer());
  else if(ext==='csv')rows=parseCSV(await file.text());
  else throw Error('Use an XLSX or CSV file.');
  return validateRows(rows);
}
export function csv(records) {
  const safe=value=>{let text=String(value??'');if(/^[\t\r\n ]*[=+\-@]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';};
  return [headers,...records.map(record=>headers.map(header=>record[header]))].map(row=>row.map(safe).join(',')).join('\r\n');
}
