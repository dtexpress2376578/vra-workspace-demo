import { questionnaireHeaders, demoQuestionnaire } from './questionnaire.js';
export const headers = ['Vendor ID','Vendor','Service','Owner','Risk tier','Stage','Onboarded','Due','Completed','Part A','Part B','Insurance','COI','W-8','W-9','Risk score','Vendor tier','Assigned analyst','Assigned date','Stage updated',...questionnaireHeaders];
export const stages = ['Onboarding','Assessment','Evidence review','Risk decision','Completed'];
export const riskRatings = ['Critical','High','Moderate','Low'];
export const vendorTiers = ['Tier 1','Tier 2','Tier 3','Tier 4'];
export const tierDescriptions = {'Tier 1':'Mission critical','Tier 2':'High business impact','Tier 3':'Moderate business impact','Tier 4':'Limited business impact'};
export const analysts = ['Jordan Ellis','Morgan Blake','Alex Rivera','Taylor Brooks','Casey Reed','Unassigned'];
export const evidence = ['Received','Missing','N/A'];
const rows = [
 ['VRA-1001','Example Cloud Services','Cloud hosting','Cloud Security','Critical','Evidence review','2026-11-12','2026-12-15','','Received','Missing','Received','Missing','N/A','Received'],
 ['VRA-1002','Harborline Analytics (Demo)','Analytics SaaS','Data Governance','High','Assessment','2026-12-01','2027-01-12','','Received','Missing','Missing','Missing','Received','N/A'],
 ['VRA-1003','Northstar Payments (Demo)','Payment processing','Finance Risk','Critical','Risk decision','2026-11-08','2026-12-20','','Received','Received','Received','Received','N/A','Received'],
 ['VRA-1004','Meridian Facilities (Demo)','Facilities support','Procurement','Low','Completed','2026-11-02','2026-12-02','2026-11-19','Received','Received','Received','Received','N/A','Received'],
 ['VRA-1005','Asterpoint Software (Demo)','Workflow automation','IT Risk','High','Onboarding','2026-12-21','2027-01-20','','Missing','Missing','Missing','Missing','N/A','Missing'],
 ['VRA-1006','Cedarline Networks (Demo)','Network services','Infrastructure','High','Completed','2026-11-05','2026-12-05','2026-12-03','Received','Received','Received','Received','N/A','Received'],
 ['VRA-1007','Valecrest Logistics (Demo)','Supply chain platform','Operations','Moderate','Evidence review','2026-12-03','2027-01-05','','Received','Received','Missing','Missing','Received','N/A'],
 ['VRA-1008','Orion Desk (Demo)','Helpdesk software','IT Operations','Moderate','Completed','2026-11-18','2026-12-15','2026-12-12','Received','Received','Received','Received','N/A','Received'],
 ['VRA-1009','Maplegrid Storage (Demo)','Data backup','Cloud Security','High','Assessment','2026-11-27','2026-12-27','','Received','Missing','Received','Received','N/A','Missing'],
 ['VRA-1010','Silverbrook Advisory (Demo)','Consulting','Procurement','Low','Onboarding','2026-12-22','2027-01-25','','Missing','Missing','N/A','N/A','N/A','Received'],
 ['VRA-1011','Keystone Identity (Demo)','Identity management','Security Engineering','Critical','Risk decision','2026-12-05','2027-01-08','','Received','Received','Received','Received','Received','N/A'],
 ['VRA-1012','Juniperline Learning (Demo)','Training platform','HR Technology','Low','Completed','2026-11-10','2026-12-10','2026-11-25','Received','Received','N/A','N/A','N/A','Received']
];

const assignments = [
 ['Tier 1','Jordan Ellis','2026-11-12','2026-12-07'],
 ['Tier 2','Morgan Blake','2026-12-02','2026-12-05'],
 ['Tier 1','Alex Rivera','2026-11-09','2026-12-15'],
 ['Tier 4','Taylor Brooks','2026-11-03','2026-11-19'],
 ['Tier 2','Casey Reed','2026-12-22','2026-12-22'],
 ['Tier 2','Jordan Ellis','2026-11-06','2026-12-03'],
 ['Tier 3','Morgan Blake','2026-12-04','2026-12-18'],
 ['Tier 3','Alex Rivera','2026-11-19','2026-12-12'],
 ['Tier 1','Jordan Ellis','2026-11-28','2026-12-05'],
 ['Tier 4','Taylor Brooks','2026-12-23','2026-12-23'],
 ['Tier 1','Casey Reed','2026-12-06','2026-12-18'],
 ['Tier 4','Taylor Brooks','2026-11-11','2026-11-25']
];
export const sampleRows = rows.map((row,index)=>{const base=[...row,String(({Critical:92,High:76,Moderate:54,Low:24}[row[4]]) - index % 5),...assignments[index]];return [...base,...demoQuestionnaire(base,index)];});
