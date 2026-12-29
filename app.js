{
const $=s=>document.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const body=document.body,arts=$$('article'),q=$('#q'),res=$('#res'),toc=$('#toc');
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let cur=null,active=null,pin=false;

// Показать раздел по адресу #razdel или #razdel-podrazdel
function route(){
  const id=location.hash.slice(1),el=id?document.getElementById(id):null,art=el?.closest('article');
  body.classList.remove('open');$('#burger').setAttribute('aria-expanded','false');
  body.classList.toggle('at-home',!art);body.classList.toggle('at-page',!!art);
  $$('#menu a').forEach(a=>{const on=a.hash==='#'+(art?art.id:'home');on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  document.title=art?art.dataset.t+' — Памятка ВК':'Памятка ВК';
  if(art!==cur){
    arts.forEach(a=>a.classList.toggle('on',a===art));cur=art;active=null;
    if(art){
      toc.innerHTML=$$('[data-t]',art).map(s=>`<a href="#${s.id}"${s.matches('.item')?' class="sub"':''}>${esc(s.dataset.t)}</a>`).join('');
      const i=arts.indexOf(art),p=arts[i-1],n=arts[i+1];
      $('#pn').innerHTML=(p?`<a href="#${p.id}"><span>Назад</span>${esc(p.dataset.t)}</a>`:'')+(n?`<a class="next" href="#${n.id}"><span>Дальше</span>${esc(n.dataset.t)}</a>`:'');
    }
  }
  if(art&&el!==art){el.scrollIntoView({behavior:'instant'});mark(el);pin=true}
  else if(id!=='main'){pin=false;scrollTo({top:0,behavior:'instant'});spy()}
}
// Отметить подраздел, который сейчас читают
function mark(el){
  body.classList.toggle('focus',document.documentElement.scrollHeight-innerHeight>4);
  if(el===active)return;active=el;
  $$('[data-t]',cur).forEach(s=>{s.classList.toggle('on',s===el);s.classList.toggle('has-on',s!==el&&s.contains(el))});
  $$('a',toc).forEach(a=>{const on=a.hash==='#'+el.id;const up=!on&&!!document.getElementById(a.hash.slice(1))?.contains(el);a.classList.toggle('on',on);a.classList.toggle('up',up);
    if((on||up)&&a.offsetParent&&toc.scrollWidth>toc.clientWidth)toc.scrollTo({left:a.offsetLeft-(toc.clientWidth-a.offsetWidth)/2,behavior:'smooth'});
    if(on){const b=toc.parentElement; if(b.scrollHeight>b.clientHeight)b.scrollTop=a.offsetTop-b.clientHeight/2}});
}
function spy(){
  if(!cur||pin)return;
  const all=$$('[data-t]',cur);if(!all.length)return;
  // Линия чтения: треть экрана, к концу страницы опускается до низа, чтобы очередь дошла до каждого подраздела
  const max=document.documentElement.scrollHeight-innerHeight,z=Math.min(max,innerHeight*.65);
  body.classList.toggle('focus',max>4);
  let el=all[0];const start=el.getBoundingClientRect().top+scrollY+1+scrollY*Math.max(1,innerHeight/Math.max(max,1));
  const line=Math.min(start,innerHeight*(.35+(z>0?.65*Math.max(0,1-(max-scrollY)/z):0)));
  for(const s of all)if(s.getBoundingClientRect().top<line)el=s;
  mark(el);
}
// Открытый по ссылке подраздел остаётся ярким, пока человек сам не начнёт листать
for(const t of['wheel','touchmove','keydown','pointerdown'])addEventListener(t,()=>{pin=false},{passive:true,capture:true});
addEventListener('scroll',()=>requestAnimationFrame(spy),{passive:true});
// Строку подразделов на узком экране можно листать колесом мыши
toc.addEventListener('wheel',e=>{if(toc.scrollWidth>toc.clientWidth&&!e.deltaX){e.preventDefault();toc.scrollLeft+=e.deltaY}},{passive:false});
addEventListener('resize',()=>requestAnimationFrame(spy));
addEventListener('hashchange',route);

// Поиск
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
const blocks=$$('article :is(h1,h2,h3,p,li,tr,pre,dd)').filter(b=>!b.querySelector('p,li')||b.matches('tr')).filter(b=>!(b.tagName==='P'&&b.closest('td'))).map(b=>{
  const s=b.closest('[data-t]:not(article)'),a=b.closest('article');
  const t=b.matches('tr')?[...b.cells].map(c=>c.textContent.trim()).join(' · '):b.textContent.trim().replace(/\s+/g,' ');
  return{b,to:(s||b.closest('section')||a).id,where:a.dataset.t+(s?' / '+s.dataset.t:''),t,n:norm(t),w:b.matches('h1,h2,h3')?0:1}});
let hits=[],sel=-1;
function search(){
  const ws=norm(q.value).split(/\s+/).filter(Boolean).map(w=>w.length>5?w.slice(0,-2):w);
  res.hidden=!q.value.trim();sel=-1;if(res.hidden){hits=[];return}
  hits=blocks.filter(x=>ws.every(w=>x.n.includes(w))).sort((a,b)=>a.w-b.w).slice(0,20);
  res.innerHTML=hits.map((x,i)=>{
    const at=Math.max(0,x.n.indexOf(ws[0])-40),cut=(at?'…':'')+x.t.slice(at,at+150)+(x.t.length>at+150?'…':'');
    const hl=esc(cut).replace(/[\p{L}\p{N}./]+/gu,m=>ws.some(w=>norm(m).includes(w))?`<mark>${m}</mark>`:m);
    return`<a href="#${x.to}" data-i="${i}"><b>${esc(x.where)}</b>${hl}</a>`}).join('')||'<p>Ничего не найдено. Попробуйте одно слово короче.</p>';
}
function go(i){
  const x=hits[i];if(!x)return;res.hidden=true;q.blur();
  if(location.hash==='#'+x.to)route();else{history.pushState(null,'','#'+x.to);route()}
  x.b.scrollIntoView({block:'center',behavior:'instant'});x.b.classList.remove('flash');void x.b.offsetWidth;x.b.classList.add('flash');
}
q.addEventListener('input',search);q.addEventListener('focus',search);
q.addEventListener('keydown',e=>{
  if(e.key==='Escape'){res.hidden=true;q.blur()}
  if(e.key==='Enter')go(Math.max(0,sel));
  if(/^Arrow(Up|Down)$/.test(e.key)&&hits.length){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:hits.length-(sel<0?0:1)))%hits.length;
    $$('a',res).forEach((a,i)=>{a.classList.toggle('on',i===sel);if(i===sel)a.scrollIntoView({block:'nearest'})})}
});
res.addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();go(+a.dataset.i)}});
addEventListener('keydown',e=>{if((e.key==='/'&&!/INPUT/.test(e.target.tagName))||((e.ctrlKey||e.metaKey)&&e.code==='KeyK')){e.preventDefault();q.focus();q.select()}
  if(e.key==='Escape')body.classList.remove('open')});

// Меню, копирование, увеличение картинок
$('#burger').onclick=()=>$('#burger').setAttribute('aria-expanded',body.classList.toggle('open'));
document.addEventListener('click',e=>{
  if(!e.target.closest('.find'))res.hidden=true;
  if(!e.target.closest('#menu,#burger'))body.classList.remove('open');
  const l=e.target.closest('a[href^="#"]');if(l&&l.hash===location.hash&&!res.contains(l))route();
  const c=e.target.closest('.cmd button');if(c)copy(c.previousElementSibling);
  if(e.target.matches('figure img')){const z=$('#zoom');z.querySelector('img').src=e.target.src;z.querySelector('img').alt=e.target.alt;z.showModal()}
});
$('#zoom').onclick=()=>$('#zoom').close();
let tm;function say(t){const x=$('#toast');x.textContent=t;x.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>x.classList.remove('on'),1800)}
async function copy(p){try{await navigator.clipboard.writeText(p.textContent);say('Скопировано')}catch{getSelection().selectAllChildren(p);say('Текст выделен, нажмите Ctrl+C')}}
route();
}
