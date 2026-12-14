'use strict';
const $=(s,r=document)=>r.querySelector(s);
let savedLocation='',photoUrl='';
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-filter]').forEach(item=>item.classList.toggle('active',item===button));
  const category=button.dataset.filter;
  document.querySelectorAll('.remote-issue').forEach(item=>{item.hidden=category!=='all'&&item.dataset.category!==category;});
}));
$('#menuToggle')?.addEventListener('click',()=>{
  const nav=$('.main-nav'),open=nav.classList.toggle('open');
  $('#menuToggle').setAttribute('aria-expanded',String(open));
});
document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>{
  $('.main-nav').classList.remove('open');$('#menuToggle').setAttribute('aria-expanded','false');
}));
$('#locationButton')?.addEventListener('click',()=>{
  const status=$('#locationStatus');
  if(!navigator.geolocation){status.textContent='Location is unavailable in this browser.';return;}
  status.textContent='Requesting location permission…';
  navigator.geolocation.getCurrentPosition(position=>{
    const {latitude,longitude,accuracy}=position.coords;
    savedLocation=latitude.toFixed(3)+', '+longitude.toFixed(3);
    status.textContent='Location captured (approx. '+Math.round(accuracy)+' m accuracy). It will be attached to your report.';
    $('#locationButton').classList.add('location-selected');
    window.dispatchEvent(new CustomEvent('jansetu:location',{detail:{latitude,longitude,accuracy}}));
  },()=>{status.textContent='Location permission denied. You can still enter your area or landmark.';},{enableHighAccuracy:false,timeout:12000,maximumAge:60000});
});
$('#issuePhoto')?.addEventListener('change',event=>{
  const file=event.target.files?.[0],preview=$('#photoPreview');
  if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl='';preview.replaceChildren();preview.hidden=true;
  $('#photoName').textContent='JPG, PNG or WebP · max 5 MB';
  if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){
    event.target.value='';$('#photoName').textContent='Choose JPG, PNG or WebP under 5 MB.';return;
  }
  photoUrl=URL.createObjectURL(file);
  const image=document.createElement('img');image.src=photoUrl;image.alt='Selected report photo preview';
  const note=document.createElement('small');note.textContent='Photo preview. It uploads securely only when you submit.';
  preview.append(image,note);preview.hidden=false;$('#photoName').textContent=file.name;
});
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
exploreText:'તમારા વિસ્તારના મંજૂર થયેલા વાસ્તવિક અહેવાલો જુઓ અથવા નવી સમસ્યા નોંધાવો.',
communityView:'સામુદાયિક દૃશ્ય',
mapNote:'OpenStreetMap · મંજૂર અહેવાલોનું જીવંત સ્થાન',
recentReports:'સામુદાયિક અહેવાલો',
sampleData:'વાસ્તવિક અહેવાલો',
allIssues:'બધા',
road:'રસ્તો',
water:'પાણી',
waste:'કચરો',
addYourReport:'અહેવાલ ઉમેરો',
reportEyebrow:'સમસ્યાને દેખાડો',
reportTitle:'કોઈ સમસ્યા છે?',
reportText:'તમારા વિસ્તારની સમસ્યા જણાવો. વર્ણન અને ઇચ્છા હોય તો ફોટો અથવા અંદાજિત સ્થાન ઉમેરો.',
privacyNote:'સામુદાયિક અહેવાલ મોકલવા માટે સાઇન ઇન કરો. આ સરકારી ફરિયાદ નથી.',
newReport:'નવો સામુદાયિક અહેવાલ',
issueTitleLabel:'સમસ્યા શું છે?',
categoryLabel:'શ્રેણી',
areaLabel:'વિસ્તાર / ઓળખીતી જગ્યા',
descriptionLabel:'થોડી વધુ માહિતી આપો',
photoLabel:'ફોટો ઉમેરો (વૈકલ્પિક)',
choosePhoto:'ફોટો પસંદ કરો',
locationLabel:'અંદાજિત સ્થાન',
useLocation:'મારું સ્થાન વાપરો',
submitReport:'સામુદાયિક અહેવાલ મોકલો',
formDisclaimer:'માત્ર સામુદાયિક અહેવાલ. આથી સરકારી કચેરીનો સંપર્ક થતો નથી.',
servicesEyebrow:'ઉપલબ્ધ સેવાઓ જાણો',
servicesTitle:'જાહેર સેવાઓ,<br><em>શોધવામાં સરળ.</em>',
servicesText:'સત્તાવાર સરકારી પોર્ટલથી શરૂઆત કરો. અરજી પહેલાં પાત્રતા અને નિયમો તપાસો.',
officialNoteTitle:'અંતિમ નિર્ણય માટે સત્તાવાર માહિતી વાપરો.',
officialNoteText:'જનસેતુ સ્વતંત્ર માહિતી પ્રોજેક્ટ છે, સરકારી વેબસાઇટ નથી.',
trackEyebrow:'તમારા સાચવેલા અહેવાલો',
trackTitle:'વિગતો તમારી<br><em>પાસે રાખો.</em>',
trackText:'તમારા ખાતામાંથી મોકલેલા સામુદાયિક અહેવાલો શોધો. આ સત્તાવાર ફરિયાદ નંબર નથી.',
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
