// Galerija
const g=document.getElementById('gallery');
for(let i=1;i<=9;i++){const im=document.createElement('img');im.src=`images/foto${i}.jpg`;im.alt='RR-Workshop foto '+i;im.loading='lazy';
im.onclick=()=>{const lb=document.createElement('div');lb.className='lightbox';lb.innerHTML=`<img src="${im.src}">`;lb.onclick=()=>lb.remove();document.body.appendChild(lb)};g.appendChild(im)}
document.getElementById('y').textContent=new Date().getFullYear();

// Kalendārs (dati glabājas Lovable Cloud)
const sb=supabase.createClient(RR_CONFIG.url,RR_CONFIG.key);
const MONTHS=['Janvāris','Februāris','Marts','Aprīlis','Maijs','Jūnijs','Jūlijs','Augusts','Septembris','Oktobris','Novembris','Decembris'];
const WD=['P','O','T','C','Pk','S','Sv'];
document.getElementById('weekdays').innerHTML=WD.map(d=>`<div>${d}</div>`).join('');
const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fmt=k=>{const[y,m,d]=k.split('-');return `${d}.${m}.${y}`};
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STATUS={pending:'⏳ Gaida apstiprinājumu',approved:'✅ Apstiprināts',rejected:'❌ Noraidīts'};
let busy=new Set();
let bookings=JSON.parse(localStorage.getItem('rr_my_bookings')||'[]');
const save=()=>localStorage.setItem('rr_my_bookings',JSON.stringify(bookings));
let view=new Date();view.setDate(1);let selected=null;
const today=new Date();today.setHours(0,0,0,0);
// Laiki, kas jau pagājuši (pēc apmeklētāja pulksteņa), nav izvēlami
const slotPast=(k,t)=>{const[y,m,d]=k.split('-').map(Number),[h,mi]=t.split(':').map(Number);return new Date(y,m-1,d,h,mi)<=new Date()};
const timeSel=document.getElementById('time');
const SLOTS=[...timeSel.options].map(o=>o.value).filter(Boolean);
const dayOver=k=>SLOTS.every(t=>slotPast(k,t));
function updateTimes(){[...timeSel.options].forEach(o=>{if(!o.value)return;o.disabled=!!selected&&slotPast(selected,o.value)});
  if(timeSel.selectedOptions[0]?.disabled)timeSel.value=''}
async function loadBusy(){const{data,error}=await sb.rpc('get_busy_dates');if(!error)busy=new Set(data.map(r=>r.booking_date));render()}
async function loadStatuses(){if(!bookings.length)return renderList();
  const{data}=await sb.rpc('get_booking_statuses',{ids:bookings.map(b=>b.id)});
  if(data)bookings.forEach(b=>{const r=data.find(x=>x.id===b.id);if(r)b.status=r.status});save();renderList();render()}
function render(){
  document.getElementById('month').textContent=`${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
  const days=document.getElementById('days');days.innerHTML='';
  const offset=(view.getDay()+6)%7, n=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
  for(let i=0;i<offset;i++)days.insertAdjacentHTML('beforeend','<div class="day empty"></div>');
  for(let i=1;i<=n;i++){
    const d=new Date(view.getFullYear(),view.getMonth(),i),k=key(d),el=document.createElement('div');
    el.textContent=i;el.className='day';
    const holiday=RR_HOLIDAYS.name(k);
    if(holiday){el.classList.add('holiday');el.title=holiday;el.setAttribute('aria-disabled','true');el.setAttribute('aria-label',`${fmt(k)} — ${holiday}`)}
    else if(d<today||dayOver(k)){el.classList.add('past');el.title='Pagājis datums'}
    else if(d.getDay()===0||d.getDay()===6){el.classList.add('off');el.title='Brīvdiena'}
    else if(busy.has(k)){el.classList.add('busy');el.title='Aizņemts'}
    else if(bookings.some(b=>b.date===k&&b.status==='pending')){el.classList.add('mine');el.title='Tavs pieteikums gaida apstiprinājumu'}
    else{el.classList.add('free');if(selected===k)el.classList.add('sel');
      el.onclick=()=>{selected=selected===k?null:k;document.getElementById('date').value=selected?fmt(selected):'';updateTimes();render()}}
    days.appendChild(el)}
}
document.getElementById('prev').onclick=()=>{view.setMonth(view.getMonth()-1);render()};
document.getElementById('next').onclick=()=>{view.setMonth(view.getMonth()+1);render()};
function renderList(){const ul=document.getElementById('mylist');
  ul.innerHTML=bookings.length?'':'<li class="muted">Pagaidām nav pieteikumu.</li>';
  bookings.forEach((b,i)=>{const li=document.createElement('li');
    li.innerHTML=`<span><b>${fmt(b.date)} ${esc(b.time)}</b> — ${esc(b.service)} · <em>${STATUS[b.status]||''}</em></span>`;
    const btn=document.createElement('button');btn.textContent='Noņemt';btn.title='Noņem no šī saraksta. Lai atceltu apstiprinātu vizīti, zvani 26604031.';
    btn.onclick=()=>{bookings.splice(i,1);save();render();renderList()};
    li.appendChild(btn);ul.appendChild(li)})}
document.getElementById('form').onsubmit=async e=>{e.preventDefault();const msg=document.getElementById('msg'),btn=e.target.querySelector('button');
  if(!selected){msg.style.color='#ff6b6b';msg.textContent='Lūdzu, izvēlies datumu kalendārā.';return}
  if(RR_HOLIDAYS.name(selected)){msg.style.color='#ff6b6b';msg.textContent='Svētku dienās pieteikt vizīti nav iespējams.';return}
  const v=id=>document.getElementById(id).value.trim();
  if(slotPast(selected,v('time'))){msg.style.color='#ff6b6b';msg.textContent='Šis laiks jau ir pagājis. Lūdzu, izvēlies citu laiku vai datumu.';updateTimes();render();return}
  const row={booking_date:selected,booking_time:v('time'),name:v('name'),phone:v('phone'),vehicle:v('vehicle'),model:v('model'),service:v('service'),note:v('note')};
  const id=crypto.randomUUID();
  btn.disabled=true;msg.style.color='#ccc';msg.textContent='Sūta...';
  const{error}=await sb.from('bookings').insert({id,...row});
  btn.disabled=false;
  if(error){console.error('Pieteikuma kļūda:',error);msg.style.color='#ff6b6b';msg.textContent='Neizdevās nosūtīt. Lūdzu, zvani 26604031.';return}
  // E-pasta paziņojums meistaram
  fetch('https://formsubmit.co/ajax/'+RR_CONFIG.ownerEmail,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({_subject:`Jauns pieteikums ${fmt(selected)} ${row.booking_time}`,Datums:fmt(selected),Laiks:row.booking_time,Vārds:row.name,Tālrunis:row.phone,Transports:row.vehicle,Modelis:row.model,Pakalpojums:row.service,Komentārs:row.note,Apstiprināt:location.href.replace(/[^/]*$/,'')+'admin.html'})}).catch(()=>{});
  bookings.push({id,date:selected,time:row.booking_time,service:row.service,status:'pending'});save();
  msg.style.color='#5fe08f';msg.textContent=`Paldies! Pieteikums ${fmt(selected)} plkst. ${row.booking_time} nosūtīts. Meistars to apstiprinās un sazināsies ar jums.`;
  selected=null;e.target.reset();updateTimes();render();renderList()};
setInterval(()=>{updateTimes();render()},60000);
render();renderList();loadBusy();loadStatuses();

// Karte
const pos=[56.3876673,24.2101654]; // RR Workshop, Sunteikas
const map=L.map('map').setView(pos,13);
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Tiles &copy; Esri — Sources: Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCAN, Esri Japan, METI, Esri China (Hong Kong), OpenStreetMap contributors, GIS User Community'}).addTo(map);
L.marker(pos).addTo(map).bindPopup('<b>RR-Workshop</b><br>Sunteikas, Īslīces pag.<br>Tel. 26604031').openPopup();
