'use strict';
const STORAGE_KEY='jansetu.localReports.v1';
const sampleReports=[
{id:'JS-SAMPLE1',
title:'Potholes near the community bus stop',
category:'Road',
area:'Sector 7 · Sample area',
status:'Community example',
sample:true},
{id:'JS-SAMPLE2',
title:'Water supply interruption reported',
category:'Water',
area:'Shivaji Nagar · Sample area',
status:'Community example',
sample:true},
{id:'JS-SAMPLE3',
title:'Garbage collection point needs attention',
category:'Waste',
area:'Market road · Sample area',
status:'Community example',
sample:true}];
const $=(s,
r=document)=>r.querySelector(s);
let currentFilter='all',
savedLocation='',
photoUrl='';
function readReports(){try{const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');
return Array.isArray(data)?data.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'):[]}catch{return[]}}
function writeReports(items){try{localStorage.setItem(STORAGE_KEY,
JSON.stringify(items.slice(-30)));
return true}catch{return false}}
function categoryIcon(c){return({Road:'⌁',
Water:'◌',
Waste:'♻',
Drainage:'≋',
Streetlight:'☼',
Other:'＋'})[c]||'＋'}
function renderIssues(){const list=$('#issueList');
if(!list)return;
const all=[...readReports().map(x=>({...x,
status:'Saved on this device',
sample:false})),
...sampleReports];
const visible=all.filter(x=>currentFilter==='all'||x.category===currentFilter);
list.replaceChildren();
visible.slice(0,
7).forEach(item=>{const row=document.createElement('article');
row.className='issue-item';
const symbol=document.createElement('span');
symbol.className='issue-symbol';
symbol.textContent=categoryIcon(item.category);
const body=document.createElement('div');
const title=document.createElement('h4');
title.textContent=item.title;
const meta=document.createElement('p');
meta.textContent=(item.area||'Area not specified')+' · '+(item.sample?'Illustrative example':item.id);
const status=document.createElement('span');
status.className='issue-status';
status.textContent=item.status;
body.append(title,
meta);
row.append(symbol,
body,
status);
list.append(row)});
if(!visible.length){const empty=document.createElement('p');
empty.className='field-hint';
empty.textContent='No saved reports in this category yet.';
list.append(empty)}$('#issueCount').textContent=String(all.length).padStart(2,
'0')+' ITEMS'}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',
()=>{currentFilter=b.dataset.filter;
document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',
x===b));
renderIssues()}));
$('#menuToggle')?.addEventListener('click',
()=>{const nav=$('.main-nav'),
open=nav.classList.toggle('open');
$('#menuToggle').setAttribute('aria-expanded',
String(open))});
document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',
()=>{$('.main-nav').classList.remove('open');
$('#menuToggle').setAttribute('aria-expanded',
'false')}));
$('#locationButton')?.addEventListener('click',
()=>{const status=$('#locationStatus');
if(!navigator.geolocation){status.textContent='Location is not available in this browser.';
return}status.textContent='Requesting location permission…';
navigator.geolocation.getCurrentPosition(p=>{savedLocation=p.coords.latitude.toFixed(4)+', '+p.coords.longitude.toFixed(4);
status.textContent='Location captured in this browser. It will be saved only on this device.';
$('#locationButton').classList.add('location-selected')},
()=>{status.textContent='Location permission was not granted. Enter an area or landmark instead.'},
{enableHighAccuracy:false,
timeout:10000,
maximumAge:60000})});
$('#issuePhoto')?.addEventListener('change',
e=>{const file=e.target.files&&e.target.files[0],
preview=$('#photoPreview');
if(photoUrl)URL.revokeObjectURL(photoUrl);
photoUrl='';
preview.replaceChildren();
preview.hidden=true;
$('#photoName').textContent='JPG, PNG · preview only';
if(!file)return;
if(!['image/jpeg',
'image/png',
'image/webp'].includes(file.type)||file.size>5*1024*1024){e.target.value='';
$('#photoName').textContent='Choose JPG, PNG or WebP under 5 MB.';
return}photoUrl=URL.createObjectURL(file);
const img=document.createElement('img');
img.src=photoUrl;
img.alt='Selected issue photo preview';
const note=document.createElement('small');
note.textContent='Preview only — the photo is not uploaded or stored.';
preview.append(img,
note);
preview.hidden=false;
$('#photoName').textContent=file.name});
$('#reportForm')?.addEventListener('submit',
e=>{e.preventDefault();
const form=e.currentTarget;
if(!form.reportValidity())return;
const data=new FormData(form);
const report={id:'JS-'+Math.random().toString(36).slice(2,
8).toUpperCase(),
title:String(data.get('title')||'').trim(),
category:String(data.get('category')||'Other'),
area:String(data.get('area')||'').trim()||'Area not specified',
description:String(data.get('description')||'').trim(),
location:savedLocation,
createdAt:new Date().toISOString(),
status:'Saved locally'};
if(!report.title)return;
const reports=readReports();
reports.push(report);
const message=$('#formMessage');
if(!writeReports(reports)){message.textContent='Could not save. Browser storage may be full or disabled.';
return}message.textContent='Saved on this device. Local reference ID: '+report.id+'. This was NOT sent to any authority.';
$('#trackInput').value=report.id;
$('#trackResult').textContent='Report saved locally. Select Find report to view details.';
form.reset();
savedLocation='';
$('#locationStatus').textContent='Location is optional and stays in this browser.';
$('#photoPreview').replaceChildren();
$('#photoPreview').hidden=true;
$('#photoName').textContent='JPG, PNG · preview only';
if(photoUrl)URL.revokeObjectURL(photoUrl);
photoUrl='';
renderIssues()});
$('#trackButton')?.addEventListener('click',
()=>{const id=$('#trackInput').value.trim().toUpperCase(),
result=$('#trackResult');
if(!id){result.textContent='Enter the local report ID first.';
return}const report=readReports().find(x=>x.id.toUpperCase()===id);
result.replaceChildren();
if(!report){result.textContent='No locally saved report found. Reports are stored only in the browser where they were created.';
return}const title=document.createElement('strong');
title.textContent=report.id+' · '+report.title;
const details=document.createElement('p');
details.textContent=report.category+' · '+report.area+' · Saved '+new Date(report.createdAt).toLocaleString();
const notice=document.createElement('p');
notice.textContent='Local reference only. No official submission or government status is available.';
result.append(title,
details,
notice)});
const gu={topline:'નાગરિકો માટે જાહેર સેવા પહેલ · ગુજરાત, ભારત',
navExplore:'વિસ્તાર જુઓ',
navReport:'સમસ્યા નોંધાવો',
navServices:'જાહેર સેવાઓ',
navTrack:'સ્થિતિ જુઓ',
raiseIssue:'સમસ્યા નોંધાવો',
heroEyebrow:'તમારો અવાજ સંભળાવવાની નવી રીત',
heroTitle:'તમારો અવાજ.<br><em>તમારો વિસ્તાર.</em>',
heroText:'જાહેર સેવાઓ શોધો, ઉપલબ્ધ સહાય વિશે જાણો અને સ્થાનિક નાગરિક સમસ્યાઓને લોકો સમક્ષ લાવો. શરૂઆત કરવા માટે એક સરળ જગ્યા.',
reportCta:'સ્થાનિક સમસ્યા નોંધાવો',
findServices:'સરકારી સેવાઓ શોધો',
heroNote:'લોકો માટે બનાવેલું. શરૂઆત ગુજરાતથી.',
trustOne:'તમારા વિકલ્પો સમજો',
trustTwo:'સ્થાનિક સમસ્યાઓ દર્શાવો',
trustThree:'માહિતી સરળતાથી મેળવો',
exploreEyebrow:'તમારો વિસ્તાર, તમારી નજરે',
exploreTitle:'નાની સમસ્યાઓ પણ<br><em>ધ્યાન લાયક છે.</em>',
exploreText:'નમૂનાના અહેવાલો જુઓ અથવા તમારા વિસ્તારની સમસ્યા ઉમેરો.',
communityView:'સામુદાયિક દૃશ્ય',
mapNote:'નમૂનાનો નકશો · જીવંત GPS નથી',
recentReports:'સામુદાયિક અહેવાલો',
sampleData:'નમૂનાની માહિતી',
allIssues:'બધા',
road:'રસ્તો',
water:'પાણી',
waste:'કચરો',
addYourReport:'અહેવાલ ઉમેરો',
reportEyebrow:'સમસ્યાને દેખાડો',
reportTitle:'કોઈ સમસ્યા છે?',
reportText:'તમારા વિસ્તારની સમસ્યા જણાવો. વર્ણન અને ઇચ્છા હોય તો ફોટો અથવા અંદાજિત સ્થાન ઉમેરો.',
privacyNote:'આ પૂર્વાવલોકનમાં અહેવાલ આ ઉપકરણમાં જ રહેશે. કોઈ સરકારી કચેરીને મોકલાશે નહીં.',
newReport:'નવો સામુદાયિક અહેવાલ',
issueTitleLabel:'સમસ્યા શું છે?',
categoryLabel:'શ્રેણી',
areaLabel:'વિસ્તાર / ઓળખીતી જગ્યા',
descriptionLabel:'થોડી વધુ માહિતી આપો',
photoLabel:'ફોટો ઉમેરો (વૈકલ્પિક)',
choosePhoto:'ફોટો પસંદ કરો',
locationLabel:'અંદાજિત સ્થાન',
useLocation:'મારું સ્થાન વાપરો',
submitReport:'આ ઉપકરણમાં અહેવાલ સાચવો',
formDisclaimer:'માત્ર પૂર્વાવલોકન. આથી નગરપાલિકા કે સરકારી કચેરીનો સંપર્ક થતો નથી.',
servicesEyebrow:'ઉપલબ્ધ સેવાઓ જાણો',
servicesTitle:'જાહેર સેવાઓ,<br><em>શોધવામાં સરળ.</em>',
servicesText:'સત્તાવાર સરકારી પોર્ટલથી શરૂઆત કરો. અરજી પહેલાં પાત્રતા અને નિયમો તપાસો.',
officialNoteTitle:'અંતિમ નિર્ણય માટે સત્તાવાર માહિતી વાપરો.',
officialNoteText:'જનસેતુ સ્વતંત્ર માહિતી પ્રોજેક્ટ છે, સરકારી વેબસાઇટ નથી.',
trackEyebrow:'તમારા સાચવેલા અહેવાલો',
trackTitle:'વિગતો તમારી<br><em>પાસે રાખો.</em>',
trackText:'આ બ્રાઉઝરમાં સાચવેલા અહેવાલો શોધો. આ સત્તાવાર ફરિયાદ નંબર નથી.',
trackLabel:'તમારો સ્થાનિક અહેવાલ ID દાખલ કરો',
trackButton:'અહેવાલ શોધો ↗',
footerText:'નાગરિકો માટેની સ્વતંત્ર પહેલ. માહિતી શોધવામાં મદદરૂપ.'};
const original=new Map();
function setLanguage(language){const gujarati=language==='gu';
document.documentElement.lang=gujarati?'gu':'en';
$('#languageToggle').textContent=gujarati?'English':'ગુજરાતી';
document.querySelectorAll('[data-i18n]').forEach(el=>{const key=el.dataset.i18n;
if(!original.has(key))original.set(key,
el.innerHTML);
el.innerHTML=gujarati&&gu[key]?gu[key]:original.get(key)})}
$('#languageToggle')?.addEventListener('click',
()=>setLanguage(document.documentElement.lang==='gu'?'en':'gu'));
renderIssues();
