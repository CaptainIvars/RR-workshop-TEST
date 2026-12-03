const sb=supabase.createClient(RR_CONFIG.url,RR_CONFIG.key);
const $=id=>document.getElementById(id);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=k=>{const[y,m,d]=k.split('-');return `${d}.${m}.${y}`};
let filter='pending';
const say=(t,bad)=>{$('amsg').style.color=bad?'#ff6b6b':'#5fe08f';$('amsg').textContent=t};
$('login').onsubmit=async e=>{e.preventDefault();
  const{error}=await sb.auth.signInWithPassword({email:$('email').value,password:$('pass').value});
  if(error)say('Neizdevās ienākt: pārbaudi e-pastu un paroli (vai apstiprini e-pastu).',true);else show()};
$('signup').onclick=async()=>{if(!$('login').reportValidity())return;
  const{error}=await sb.auth.signUp({email:$('email').value,password:$('pass').value,options:{emailRedirectTo:location.href}});
  say(error?'Kļūda: '+error.message:'Konts izveidots! Atver e-pastu un apstiprini saiti, tad ienāc.',!!error)};
$('logout').onclick=async e=>{e.preventDefault();await sb.auth.signOut();show()};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));load()});
async function show(){const{data:{user}}=await sb.auth.getUser();
  $('auth').hidden=!!user;$('panel').hidden=!user;if(user){$('who').textContent=user.email;load()}}
async function load(){
  const{data,error}=await sb.from('bookings').select('*').eq('status',filter).order('booking_date');
  const rows=$('rows');
  if(error){rows.innerHTML='<p class="muted">Neizdevās ielādēt.</p>';return}
  if(!data.length){rows.innerHTML='<p class="muted">Šeit nav pieteikumu. (Ja tev jābūt pieejai, ienāc ar Rihardsworkshop@gmail.com.)</p>';return}
  rows.innerHTML='';
  data.forEach(b=>{const el=document.createElement('div');el.className='bk '+b.status;
    el.innerHTML=`<div><b>${fmt(b.booking_date)} plkst. ${esc(b.booking_time)}</b> — ${esc(b.service)}<br>${esc(b.name)} · <a href="tel:${esc(b.phone)}">${esc(b.phone)}</a><br><span class="muted">${esc(b.vehicle)}${b.model?', '+esc(b.model):''}${b.note?' · '+esc(b.note):''}</span></div><div class="acts"></div>`;
    const acts=el.querySelector('.acts');
    const add=(t,c,fn)=>{const x=document.createElement('button');x.textContent=t;x.className=c;x.onclick=fn;acts.appendChild(x)};
    if(b.status!=='approved')add('Apstiprināt','ok',()=>setStatus(b.id,'approved'));
    if(b.status!=='rejected')add(b.status==='approved'?'Atcelt vizīti':'Noraidīt','no',()=>setStatus(b.id,'rejected'));
    if(b.status==='rejected')add('Dzēst','gray',async()=>{if(confirm('Dzēst pavisam?')){await sb.from('bookings').delete().eq('id',b.id);load()}});
    rows.appendChild(el)})}
async function setStatus(id,status){const{error}=await sb.from('bookings').update({status}).eq('id',id);if(error)alert('Neizdevās saglabāt.');load()}
show();
