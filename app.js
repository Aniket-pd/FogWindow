import init,* as aws from './cedar_wasm.js'
import {clock,minutes,decision} from './engine.js'
const $=id=>document.getElementById(id)
let hi=false,example=true,model,records,onlineReady=false,ready=false,request,report,spoken=''
const t=(a,b)=>hi?b:a
const cities={Delhi:'दिल्ली',Lucknow:'लखनऊ',Patna:'पटना',Bhopal:'भोपाल',Jaipur:'जयपुर',Prayagraj:'प्रयागराज',Varanasi:'वाराणसी',Jodhpur:'जोधपुर','Other station in India':'भारत का अन्य स्टेशन'}
const coords={Delhi:[28.64,77.22],Lucknow:[26.85,80.95],Patna:[25.59,85.14],Bhopal:[23.26,77.41],Jaipur:[26.92,75.79],Prayagraj:[25.44,81.82],Varanasi:[25.32,82.99],Jodhpur:[26.29,73.02]}
for(const city of Object.keys(cities))$('city').add(new Option(city,city))
const cityLabel=()=>hi?cities[$('city').value]:$('city').value
const txt=(id,s)=>$(id).textContent=s
const read=()=>({arrival:$('arr').value,departure:$('dep').value,day:+$('day').checked,delay:$('late').valueAsNumber,transfer:$('walk').valueAsNumber,assist:$('assist').checked,confirmed:$('confirmed').checked})
const fmt=m=>clock(m,hi)
function title(m){
 if(m.state==='miss')return t(Math.abs(m.slack)+' min short',Math.abs(m.slack)+' मिनट कम')
 if(m.pending)return t('Confirm assistance','मदद की पुष्टि करें')
 if(m.state==='tight')return t('Tight connection','बहुत कम समय')
 return t(m.slack+' min to spare',m.slack+' मिनट अतिरिक्त')
}
function explain(m){
 const limit=fmt(m.cutoff)
 if(m.state==='miss')return t('You’d need to arrive by '+limit+'. Check a later train before changing your booking.','आपको '+limit+' तक पहुँचना होगा। टिकट बदलने से पहले बाद की ट्रेन जाँचें।')
 if(m.pending)return t('Ask station staff to confirm help before relying on this transfer. Aim to arrive by '+limit+'.','इस बदलाव के लिए स्टेशन से सहायता की पुष्टि करें। '+limit+' तक पहुँचें।')
 if(!m.slack)return t('Arrive by '+limit+'. There’s no spare time. Check a backup.',limit+' तक पहुँचें। अतिरिक्त समय नहीं है। विकल्प जाँचें।')
 return t('Arrive by '+limit+' to keep your boarding buffer. '+(m.allowed?'Recheck if the delay grows.':'Only '+m.slack+' min extra. Check a backup.'),
 limit+' तक पहुँचने पर चढ़ने का समय बचेगा। '+(m.allowed?'देरी बढ़े तो दोबारा जाँचें।':'सिर्फ़ '+m.slack+' मिनट अतिरिक्त हैं। विकल्प जाँचें।'))
}
function errorText(e){
 if(e.message==='order')return t('Choose a departure after arrival, within 24 hours. For midnight crossings select the following day.','आगमन के बाद 24 घंटे के भीतर प्रस्थान चुनें। आधी रात के बाद अगला दिन चुनें।')
 if(e.message==='range')return t('Use whole minutes. Delay 0–720, platform change 1–360.','पूरे मिनट भरें। देरी 0–720 और प्लेटफ़ॉर्म बदलना 1–360।')
 if(e.message==='time')return t('Enter both train times.','दोनों ट्रेनों का समय भरें।')
 return t('Cedar unavailable. Reconnect and reload to check.','Cedar उपलब्ध नहीं है। इंटरनेट से जुड़कर दोबारा खोलें।')
}
function render(){
 window.speechSynthesis?.cancel()
 txt('message','')
 $('confirmRow').hidden=!$('assist').checked
 txt('reset',example?t('Clear example','उदाहरण हटाएँ'):t('Load example','उदाहरण देखें'))
 txt('mode',(example?t('Example','उदाहरण'):t('Your inputs','आपके समय'))+t(' · Same station · India time',' · एक ही स्टेशन · भारतीय समय'))
 const q=read()
 $('slide').max=q.delay>120?'720':'120'
 $('slide').value=q.delay||0
 txt('max','+'+$('slide').max+t(' min',' मिनट'))
 weather()
 if(!ready)return
 let m
 try{m=decision(aws,q)}
 catch(e){model=null;txt('status',errorText(e));$('detail').hidden=true;$('speak').disabled=true;txt('jump','');return}
 model=m
 $('status').dataset.state=m.state
 const headline=document.createElement('h3'),desc=document.createElement('p')
 headline.textContent=title(m)
 desc.textContent=explain(m)
 $('status').replaceChildren(headline,desc)
 txt('jump',title(m)+t(' · View check ↓',' · जाँच देखें ↓'))
 $('detail').hidden=false
 txt('eta',fmt(m.eta));txt('leave',fmt(m.leave))
 txt('budget',t(q.transfer+' min to change + 5 min to board. '+(m.pending?'Help is unconfirmed.':''),q.transfer+' मिनट बदलने और 5 मिनट चढ़ने के लिए। '+(m.pending?'मदद की पुष्टि बाकी है।':'')))
 $('staff').hidden=!q.assist
 $('stress').hidden=q.delay>705
 if(q.delay<=705){
  const slower=decision(aws,{...q,delay:q.delay+15,confirmed:false})
  txt('stressResult',t('Scenario only. Arrival ','सिर्फ़ उदाहरण। आगमन ')+fmt(slower.eta)+' · '+title(slower)+'. '+explain(slower))
 }
 txt('target',t('For 10 extra minutes look for a departure at or after ','10 मिनट अतिरिक्त रखने के लिए इसके बाद की ट्रेन देखें · ')+fmt(m.eta+q.transfer+15)+'.')
 txt('policy',t('AWS Cedar ran on this device. It allows a recommendation only with 10 or more extra minutes and any requested help confirmed. ',
 'AWS Cedar आपके फ़ोन पर चला। सिफ़ारिश के लिए 10 अतिरिक्त मिनट और ज़रूरी मदद की पुष्टि चाहिए। ')+
 t('Extra time ','अतिरिक्त समय ')+m.slack+t(' min. Decision ',' मिनट। निर्णय ')+m.decision.toUpperCase()+t(' for this plan. No railway approval.','। यह रेलवे की अनुमति नहीं है।'))
 spoken=$('mode').textContent+' · '+cityLabel()+'. '+t('Expected arrival ','संभावित आगमन ')+fmt(m.eta)+t(', departure ',', प्रस्थान ')+fmt(m.leave)+'. '+title(m)+'. '+explain(m)+' '+$('budget').textContent+t(' Verify with railway staff.',' रेलवे से पुष्टि करें।')
 $('speak').disabled=!('speechSynthesis' in window)
 compare()
}
function compare(){
 if(!model||$('backup').hidden)return
 $('use').disabled=true
 if(!$('later').value){txt('other','');return}
 try{
  const q={...read(),departure:$('later').value,day:+$('tomorrow').checked,confirmed:false}
  const alt=decision(aws,q)
  if(alt.leave<=model.leave){txt('other',t('Pick a train later than the first departure.','पहले प्रस्थान से बाद का समय चुनें।'));return}
  txt('other',title(alt)+' · '+t('Arrive by ','आगमन सीमा ')+fmt(alt.cutoff)+'. '+t('Check seats and ticket validity.','सीट और टिकट की पुष्टि करें।'))
  $('use').disabled=false
 }catch(e){txt('other',errorText(e))}
}
$('apply').onclick=()=>{$('late').value=read().delay+15;$('confirmed').checked=false;$('stress').open=false;render();$('resultTitle').focus()}
$('staff').onclick=()=>{
 txt('enRequest',(example?'Practice only. ':'')+'I need help changing platforms for the '+clock(model.leave)+' train. Is a step-free route available? Please show me the platform and where to meet staff.')
 txt('hiRequest',(example?'केवल अभ्यास। ':'')+clock(model.leave,true)+' की ट्रेन के लिए प्लेटफ़ॉर्म बदलने में मुझे मदद चाहिए। क्या बिना सीढ़ियों का रास्ता है? कृपया प्लेटफ़ॉर्म और कर्मचारी से मिलने का स्थान बताइए।')
 $('staffDialog').showModal()
}
$('dismiss').onclick=()=>$('staffDialog').close()
$('form').onsubmit=e=>e.preventDefault()
$('form').oninput=e=>{
 if(e.target.id==='slide')$('late').value=e.target.value
 if(['city','arr','dep','day','assist','late','slide'].includes(e.target.id))$('confirmed').checked=false
 if(e.target.id==='city'){request?.abort();request=null;report=null;txt('outlook','');$('forecast').disabled=false}
 if(['arr','dep'].includes(e.target.id))example=false
 render()
}
$('reset').onclick=()=>{
 const clear=example
 $('form').reset();example=!clear
 if(clear)for(const id of ['arr','dep'])$(id).value=''
 if(clear)$('late').value=0
 $('backup').hidden=true;$('later').value='';$('compare').setAttribute('aria-expanded','false')
 request?.abort();request=null;report=null;txt('outlook','');$('forecast').disabled=false;render();$('city').focus()
}
$('compare').setAttribute('aria-expanded','false')
$('compare').setAttribute('aria-controls','backup')
$('compare').onclick=()=>{
 $('backup').hidden=!$('backup').hidden
 $('compare').setAttribute('aria-expanded',String(!$('backup').hidden))
 if(!$('backup').hidden){$('tomorrow').checked=!!read().day;compare();$('later').focus()}
}
$('later').oninput=$('tomorrow').onchange=compare
$('use').onclick=()=>{
 $('dep').value=$('later').value;$('day').checked=$('tomorrow').checked
 $('confirmed').checked=false;example=false;$('compare').click();$('later').value=''
 render();$('resultTitle').focus()
}
$('copy').onclick=async()=>{
 const plan=spoken
 try{await navigator.clipboard.writeText(plan);txt('message',t('Plan copied.','योजना कॉपी हुई।'))}
 catch{txt('message',plan)}
}
$('speak').onclick=()=>{
 if(speechSynthesis.speaking){speechSynthesis.cancel();return}
 const phrase=new SpeechSynthesisUtterance(spoken)
 phrase.lang=t('en-IN','hi-IN')
 phrase.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))txt('message',t('Voice unavailable. Check device speech settings.','आवाज़ उपलब्ध नहीं है। फ़ोन की सेटिंग जाँचें।'))}
 speechSynthesis.speak(phrase)
}
function weather(){
 const available=!!coords[$('city').value]
 $('noWeather').hidden=available
 $('weatherPanel').hidden=!available
 if(!records||!available)return
 const raw=$('arr').value, key=$('city').value
 const expected=raw&&$('late').validity.valid?minutes(raw)+$('late').valueAsNumber:NaN
 const h=Math.floor(expected/60)%24, series=records[key].hours
 txt('weatherTitle',t('Winter visibility in ','सर्दियों में दृश्यता · ')+cityLabel())
 const [low,n]=series[h]||[0,0]
 const hour=Number.isInteger(h)?fmt(h*60):''
 txt('weather',!hour?t('Enter an arrival and delay to highlight the hour.','समय देखने के लिए आगमन और देरी भरें।'):n>=15?t('Near '+hour+', visibility fell below 1 km on '+low+' of '+n+' sampled days.','लगभग '+hour+' बजे '+n+' में से '+low+' दिनों में दृश्यता 1 किमी से कम थी।'):t('Too few reports for this hour.','इस घंटे के पर्याप्त आँकड़े नहीं हैं।'))
 $('chart').replaceChildren(...series.map(([count,total],i)=>{
   const bar=document.createElement('i')
   bar.style.height=(total>=15?Math.max(3,count/total*100):0)+'%'
   if(i===h)bar.className='active'
   return bar
 }))
 $('hours').replaceChildren(...['00','06','12','18','23'].map(v=>{const tag=document.createElement('span');tag.textContent=v;return tag}))
 txt('method',t('Nearby reporting site · ','पास का मौसम केंद्र · ')+records[key].name+t('. At least one reading below 1 km in each hour counted once per day. Bars show the share for hours with at least 15 sampled days.','. हर घंटे 1 किमी से कम की एक या अधिक रीडिंग वाले दिनों को गिना जाता है। पट्टियाँ कम से कम 15 दिनों वाले समय का प्रतिशत दिखाती हैं।'))
 $('table').replaceChildren(...series.map(([low,n],i)=>{
  const row=document.createElement('tr')
  for(const value of [fmt(i*60),low,n])row.insertCell().textContent=value
  return row
 }))
 $('attrib').hidden=!report
 txt('privacy',t('NOAA via Amazon S3 · Jan, Feb & Dec 2024. Nearby weather observations, not delay estimates. Forecast sends city coordinates to Open-Meteo.','NOAA और Amazon S3 · जनवरी, फ़रवरी और दिसंबर 2024। मौसम के आँकड़े हैं, देरी का अनुमान नहीं। पूर्वानुमान के लिए शहर के निर्देशांक Open-Meteo को जाते हैं।'))
 if(report){
  const date=new Date(Date.now()+19800000).toISOString().slice(0,10)
  const time=date+'T'+hour
  const v=report.get(time)
  txt('outlook',Number.isFinite(v)?date+' · '+hour+' IST · '+(v/1000).toFixed(1)+t(' km model visibility (Open-Meteo).',' किमी अनुमानित दृश्यता (Open-Meteo)।'):t('No forecast for this hour today.','आज इस समय का पूर्वानुमान उपलब्ध नहीं है।'))
 }
}
$('forecast').onclick=async()=>{
 const [lat,lon]=coords[$('city').value]
 request=new AbortController()
 const current=request
 $('forecast').disabled=true;$('attrib').hidden=true;report=null;txt('outlook',t('Checking…','जाँच जारी है…'))
 const timer=setTimeout(()=>current.abort(),8500)
 try{
  const url='https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&hourly=visibility&timezone=Asia%2FKolkata&forecast_days=1'
  const res=await fetch(url,{signal:current.signal,referrerPolicy:'no-referrer',credentials:'omit'})
  if(!res.ok)throw Error()
  const data=await res.json()
  if(request!==current)return
  if(current.signal.aborted)throw Error()
  report=new Map(data.hourly.time.map((time,i)=>[time,data.hourly.visibility[i]]))
  weather()
 }catch{if(request===current)txt('outlook',t('Forecast unavailable. Your connection check still works.','पूर्वानुमान उपलब्ध नहीं है। समय की जाँच जारी है।'))}
 finally{clearTimeout(timer);if(request===current)$('forecast').disabled=false}
}
if('IntersectionObserver' in window){
 const jump=$('jump')
 new IntersectionObserver(([entry])=>{
  jump.hidden=!entry.isIntersecting && entry.boundingClientRect.top<0
 },{rootMargin:'0px 0px -110px 0px'}).observe($('trip'))
 new IntersectionObserver(([entry])=>{
  document.body.classList.toggle('reading',entry.isIntersecting||entry.boundingClientRect.top<0)
 }).observe($('resultTitle'))
}
function offline(){txt('offline',onlineReady?t('Ready offline','ऑफ़लाइन तैयार'):t('Local calculations','स्थानीय गणना'))}
function lang(){
 document.documentElement.lang=t('en-IN','hi')
 for(const el of document.querySelectorAll('[data-en]'))el.textContent=t(el.dataset.en,el.dataset.hi)
 for(const opt of $('city').options)opt.textContent=hi?cities[opt.value]:opt.value
 txt('lang',t('हिन्दी','English'));$('lang').lang=t('hi','en')
 $('slide').setAttribute('aria-label',t('Arrival delay in minutes','आने की देरी मिनटों में'))
 txt('guide',t('Enter two train times at the same station, in Indian time. Use the latest delay for your first train. For the second, enter the departure you’ve confirmed.\n\nMove the delay slider to test a fog disruption. Include lifts and assistance in your transfer time. We add five minutes for boarding. These are planning assumptions, not railway rules.\n\nTry a later departure to find a larger margin. Check tickets and assistance with staff. This tool cannot book or track a train.','एक स्टेशन पर दोनों ट्रेनों का भारतीय समय भरें। पहली ट्रेन की देरी दर्ज करें और दूसरी ट्रेन का प्रस्थान जाँचें।\n\nकोहरे के लिए देरी बदलकर देखें। बदलाव के समय में लिफ्ट और मदद शामिल करें। चढ़ने के लिए पाँच मिनट जोड़े जाते हैं। ये अनुमान हैं, रेलवे के नियम नहीं।\n\nबाद की ट्रेन का समय जाँचें। टिकट और सहायता की पुष्टि करें। यह सेवा बुकिंग या ट्रेन ट्रैकिंग नहीं करती।'))
 offline();render()
}
$('lang').onclick=()=>{hi=!hi;lang()}
$('info').onclick=()=>$('infoDialog').showModal()
$('close').onclick=()=>$('infoDialog').close()
lang()
try{
 await init()
 ready=true;render()
}catch{txt('status',errorText(new Error('cedar')))}
try{records=await (await fetch('./winter.json')).json();weather()}
catch{txt('weather',t('Weather history unavailable','मौसम का इतिहास उपलब्ध नहीं है'))}
if('serviceWorker' in navigator&&ready&&records){
 try{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;onlineReady=true;offline()}catch{offline()}
}
