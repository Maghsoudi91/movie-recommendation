'use strict'
const $=q=>document.querySelector(q),main=$('main'),dlg=$('dialog'),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';')
const initial={en:false,auto:true,online:true,from:2000,min:90,max:150,minRating:0,order:['personal','mind','true','revenge','new','best'],hide:[],items:{},prefGenres:[],avoidGenres:[],eras:['2000+'],runtimes:['med','feat'],vibes:[],onboarded:false,mood:'all'}
let S=structuredClone(initial),recent={},last=0,translations={},persistent=true
try{
 let raw=localStorage.fk3?JSON.parse(localStorage.fk3):null
 if(raw){S={...structuredClone(initial),...raw};if(!Array.isArray(S.prefGenres))S.prefGenres=[];if(!S.mood)S.mood='all'}
 last=+localStorage.last3||0;translations=JSON.parse(localStorage.fa3||'{}')||{}
}catch{persistent=false}
const db=new Map(),t=(a,b)=>S.en?b:a,num=n=>S.en?String(n):String(n).replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[c]),title=m=>!S.en&&(fa[m[0]]?.[0]||translations[m[0]]?.[0])||m[1],item=k=>S.items[k]||{},nf=n=>n.toLocaleString(S.en?'en':'fa')
let page='home',query='',genre='',sort='match',limit=36,focused='',busy=false,timer,loaded=false,results=[],pool=[],weights={},tab='all',wizStep=1,wizDraft={genres:[],from:2000,min:90,max:150,favs:new Set()}
const genres={Action:'اکشن',Adventure:'ماجراجویی',Animation:'پویانمایی',Biography:'زندگی‌نامه',Comedy:'کمدی',Crime:'جنایی',Documentary:'مستند',Drama:'درام',Family:'خانوادگی',Fantasy:'فانتزی',History:'تاریخی',Horror:'ترسناک',Music:'موسیقی',Musical:'موزیکال',Mystery:'معمایی',Romance:'عاشقانه','Sci-Fi':'علمی‌تخیلی',Sport:'ورزشی',Thriller:'هیجانی',War:'جنگی',Western:'وسترن',News:'خبری'}
const moods=[
 {id:'all',fa:'✨ همه حال‌وهواها',en:'✨ All moods',rx:null},
 {id:'mind',fa:'🧠 فکری و عمیق',en:'🧠 Mind-bending',rx:/Sci-Fi|Mystery|Drama/},
 {id:'thrill',fa:'⚡ پرتنش و اکشن',en:'⚡ Tense & action',rx:/Action|Thriller|Crime/},
 {id:'real',fa:'📖 زندگی‌نامه، تاریخی و مستند',en:'📖 Bio, history & doc',rx:/Biography|History|Documentary/},
 {id:'mystery',fa:'🕵️ معمایی و پیچیده',en:'🕵️ Mystery & twist',rx:/Mystery|Crime|Thriller/},
 {id:'fun',fa:'😄 سبک و سرگرم‌کننده',en:'😄 Fun & light',rx:/Comedy|Adventure|Animation|Family/},
 {id:'drama',fa:'🎭 درام و احساسی',en:'🎭 Emotional drama',rx:/Drama|Romance|Music/}
]
const labels=()=>({home:t('خانه','Home'),browse:t('کاوش','Explore'),library:t('کتابخانه من','My library'),personal:hasPersonalTaste()?t('پیشنهاد ویژه برای تو','Picked for you'):t('محبوب برای شروع','Popular picks'),mind:t('ذهن، زمان و تنهایی','Mind, time & solitude'),true:t('از دل واقعیت','True stories'),revenge:t('انتقام و عدالت','Revenge & justice'),new:t('تازه‌های سینما','New releases'),best:t('بالاترین امتیازهای IMDb','Top IMDb ratings')})
const paths={plus:'M12 5V19M5 12H19',check:'M4 12L10 18L21 6',x:'M5 5L19 19M19 5L5 19',left:'M15 5L8 12L15 19',right:'M9 5L16 12L9 19',sliders:'M3 7H7M11 7H21M3 17H13M17 17H21M7 4V10H11V4ZM13 14V20H17V14Z',refresh:'M21 4V10H15M3 20V14H9M21 10A9 9 0 0 0 4 7M3 14A9 9 0 0 0 20 17',info:'M12 21A9 9 0 1 1 12 3A9 9 0 1 1 12 21M12 11V16M12 8V8.1',star:'M10 2Q10 12 2 13Q10 13 10 22Q11 13 19 13Q10 12 10 2ZM19 2V8M16 5H22',chart:'M4 20V10M10 20V4M16 20V13M22 20V8'}
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="'+paths[k]+'"/></svg>'}
function toast(s){clearTimeout(timer);let b=$('#toast');b.textContent=s;b.hidden=false;timer=setTimeout(()=>b.hidden=true,3800)}
function save(){try{localStorage.fk3=JSON.stringify(S);persistent=true}catch{persistent=false;alert(t('ذخیره نشد. از تنظیمات پشتیبان بگیر.','Storage unavailable. Export a backup.'))}}
function head(){
 document.title=t('روشنا (آزمایشی)','Roshana (Beta)');document.documentElement.dir=S.en?'ltr':'rtl';document.documentElement.lang=S.en?'en':'fa'
 $('header').innerHTML='<b class="row"><svg viewBox="0 0 40 40"><path fill="#24ebd4" d="M5 5Q5 1 10 3L36 17Q40 20 36 23L10 37Q5 39 5 34Z"/><path fill="black" d="M13 13L26 20L13 27Z"/></svg>'+t('روشنا','Roshana')+' <span class="beta-badge">'+t('آزمایشی','Beta')+'</span></b><nav>'+['home','browse','library'].map(k=>'<button class="'+(page===k?'on':'')+'" onclick="go(\''+k+'\')">'+labels()[k]+'</button>').join('')+'</nav><div class="tools"><input id="q" type="search" value="'+E(query)+'" placeholder="'+t('جستجوی فیلم… (/)','Search… (/)')+'"><button title="'+t('شروع مجدد شناخت سلیقه','Taste quiz')+'" onclick="openWizard()">'+t('✨ سلیقه','✨ Taste')+'</button><button title="'+t('آمار سلیقه من','Taste stats')+'" onclick="openStats()">'+icon('chart')+'</button><button onclick="language()">'+t('EN','فا')+'</button>'+[['refresh',t('به‌روزرسانی','Update'),'updates()'],['sliders',t('تنظیمات','Settings'),'settings()']].map(([k,n,f])=>'<button title="'+n+'" aria-label="'+n+'" onclick="'+f+'">'+icon(k)+'</button>').join('')+'</div>'
 let delay;$('#q').oninput=e=>{query=e.target.value;if(page==='browse'){let pending=readFilters();if(pending)filters=pending}else if(page!=='library'){genre='';filters=emptyFilters();page='browse'}limit=36;document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',i===(page==='home'?0:page==='browse'?1:2)));clearTimeout(delay);delay=setTimeout(()=>{if(loaded){render();scrollTo(0,0)}},260)}
}
function language(){S.en=!S.en;save();head();render()}
function go(p){if(!loaded)return;if(p!==page)filters=emptyFilters();page=p;query=genre='';limit=36;tab='all';head();render();scrollTo(0,0)}
function train(){
 weights={}
 const hints={mind:['Sci-Fi','Mystery'],twist:['Mystery','Thriller'],real:['Biography','Documentary','History'],fast:['Action','Adventure'],calm:['Drama','Music'],dark:['Crime','Thriller'],light:['Comedy','Animation','Family']}
 for(let v of S.vibes||[])for(let g of hints[v]||[])weights[g]=(weights[g]||0)+1.2
 for(let g of (S.prefGenres||[]))weights[g]=(weights[g]||0)+3.5
 for(let g of (S.avoidGenres||[]))weights[g]=(weights[g]||0)-6
 for(let [k,v] of Object.entries(S.items)){
  let m=db.get(k);if(!m)continue
  for(let g of m[4].split(','))weights[g]=(weights[g]||0)+(v.fav?2.5:0)+(v.dislike?-4:0)+(v.rate?(v.rate-6)/1.5:0)
 }
}
const hasPersonalTaste=()=>Object.values(weights).some(v=>v>0)
function match(m){
 let gs=m[4].split(','),base=0,hasW=Object.keys(weights).length>0
 if(hasW){
  for(let g of gs)base+=Math.min(18,Math.max(-8,(weights[g]||0)*3.1))
  base=Math.min(34,base)
 }else{
  base=(m[5]||6)*2.1
 }
 let pop=Math.min(12,Math.log10((m[6]||0)+1)*1.95)
 let qual=((m[5]||5)-5)*4.2+(m[7]!=null?(m[7]-60)*0.08:0)
 return Math.min(99,Math.max(12,Math.round(38+base+pop+qual)))
}
function reason(m){
 let gs=m[4].split(',').filter(g=>weights[g]>0).sort((a,b)=>weights[b]-weights[a])
 if(gs.length){
  let names=gs.slice(0,2).map(g=>S.en?g:genres[g]||g).join(t(' و ',' & '))
  return t('بر اساس علاقه تو به '+names+' پیشنهاد شده.','Picked for your love of '+names+'.')
 }
 return t('این پیشنهاد بر اساس امتیاز IMDb و محبوبیت جهانی انتخاب شده. از دکمه «✨ سلیقه» برای شخصی‌سازی استفاده کن.','Based on IMDb rating and global popularity. Tap "✨ Taste" to personalize.')
}
function pic(m,badge=true){
 let k=m[0],src=local.has(k)?'posters/'+k+'.jpg':S.online?'https://images.metahub.space/poster/medium/'+k+'/img':''
 return '<div class="pic"><strong dir="auto">'+E(title(m))+'</strong>'+(src?'<img loading="lazy" alt="" src="'+src+'" data-alt="'+(S.online&&/^\/[\w.-]+$/.test(m[10])?'https://image.tmdb.org/t/p/w342'+m[10]:'')+'" onerror="fallback(this)">':'')+(badge&&hasPersonalTaste()?'<small>'+num(match(m))+t('٪ تطابق','% match')+'</small>':'')+'</div>'
}
function fallback(img){if(img.dataset.alt){img.src=img.dataset.alt;img.dataset.alt=''}else img.remove()}
function card(m){
 let k=m[0],v=item(k),w=v.watch
 return '<div class="card"><div class="card-vote"><button class="vote-btn like '+(v.fav?'on':'')+'" title="'+t('دوست داشتم','Like')+'" onclick="voteCard(\''+k+'\',\'fav\',event)">👍</button><button class="vote-btn dislike '+(v.dislike?'on':'')+'" title="'+t('نپسندیدم','Dislike')+'" onclick="voteCard(\''+k+'\',\'dislike\',event)">👎</button></div><button class="film-open" onclick="details(\''+k+'\')">'+pic(m)+'<b dir="auto">'+E(title(m))+'</b><span class="meta"><span>'+num(m[2])+'</span><span dir="ltr">'+(m[5]?'IMDb ★ '+num(m[5]):'—')+(v.rate?' · '+t('من ','Me ')+num(v.rate):'')+'</span></span></button><button title="'+t('فهرست تماشا','Watchlist')+'" class="mark '+(w?'on':'')+'" onclick="toggle(\''+k+'\',\'watch\')">'+icon(w?'check':'plus')+'</button></div>'
}
function voteCard(k,f,ev){
 ev?.stopPropagation()
 let a=S.items[k]??={};a[f]=!a[f]
 if(f==='fav'&&a.fav){a.dislike=false;a.seen=true;a.watch=false}
 if(f==='dislike'&&a.dislike){a.fav=false}
 save();train()
 let pos=[...document.querySelectorAll('.scroll')].map(x=>x.scrollLeft)
 render()
 document.querySelectorAll('.scroll').forEach((x,i)=>x.scrollLeft=pos[i]||0)
 toast(f==='fav'?(a.fav?t('👍 به علاقه‌مندی‌ها اضافه شد','👍 Liked'):t('حذف شد','Removed')):(a.dislike?t('👎 دیگر پیشنهاد نمی‌شود','👎 Hidden from picks'):t('بازگردانده شد','Restored')))
}
function hero(m){
 let k=m[0],w=item(k).watch,hasBg=local.has(k),bgStyle=hasBg?'style="background-image:url(posters/'+k+'.jpg);background-size:auto 95%;background-position:left center"':''
 let kick=hasPersonalTaste()?t('پیشنهاد اختصاصی امشب برای تو','Tonight’s personalized pick'):t('پیشنهاد محبوب برای شروع','Popular starter pick')
 let desc=S.en?(m[11]||'').split(/(?<=\.) /).slice(0,2).join(' ').slice(0,260):(fa[k]?.[1]||(m[11]||'').split(/(?<=\.) /).slice(0,2).join(' ').slice(0,240))
 return '<section class="hero" '+bgStyle+'><article><div class="row">'+icon('star')+kick+(hasPersonalTaste()?' · '+num(match(m))+t('٪ تطابق تخمینی','% estimated match'):'')+'</div><h1>'+E(title(m))+'</h1>'+metadata(m)+'<p dir="auto">'+E(desc)+'</p><div class="actions"><button class="primary" onclick="details(\''+k+'\')">'+icon('info')+t('معرفی فیلم','View details')+'</button><button onclick="toggle(\''+k+'\',\'watch\')">'+icon(w?'check':'plus')+(w?t('در فهرست من','In watchlist'):t('بعداً می‌بینم','Watch later'))+'</button><button class="tonight" onclick="surpriseMe()">🎲 '+t('امشب چی ببینم؟','Surprise me')+'</button>'+(!hasPersonalTaste()?'<button class="btn" onclick="openWizard()">✨ '+t('شخصی‌سازی سلیقه','Personalize')+'</button>':'')+'</div></article></section>'
}
function moodBar(){
 return '<div class="mood-bar">'+moods.map(x=>'<button class="mood-chip '+(S.mood===x.id?'on':'')+'" onclick="setMood(\''+x.id+'\')">'+t(x.fa,x.en)+'</button>').join('')+'</div>'
}
function setMood(id){S.mood=id;save();render()}
function metadata(m){return '<div class="meta"><span class="imd">IMDb</span><b>'+num(m[5]||'—')+'</b>'+(m[7]!=null?' · <span dir="ltr" title="Rotten Tomatoes">🍅 '+num(m[7])+'%</span>':'')+' · '+num(m[2])+(m[3]?' · '+num(m[3])+t(' دقیقه',' min'):'')+' · '+E(m[4].split(',').map(g=>S.en?g:genres[g]||g).join(t('، ', ', ')))+'</div>'}
function fits(m){
 let v=item(m[0]);if(v.seen||v.dislike)return false
 if((S.avoidGenres||[]).some(g=>m[4].split(',').includes(g)))return false
 if((S.minRating||0)>0&&(m[5]||0)<S.minRating)return false
 if(m[2]<S.from)return false
 if(Array.isArray(S.runtimes)&&S.runtimes.length){
  let rs=wizRuntimes.filter(r=>S.runtimes.includes(r[0]))
  if(rs.length&&!rs.some(r=>m[3]>=r[1]&&m[3]<=r[2]))return false
 }else if(m[3]<S.min||m[3]>S.max)return false
 return true
}
function shelf(k,a){
 return !a.length?'':'<div class="shelf"><div class="row between"><h2>'+labels()[k]+'</h2><div class="arrows">'+[1,-1].map(d=>'<button title="'+(d===1?t('بعدی','Next'):t('قبلی','Previous'))+'" onclick="slide(this,'+d+')">'+icon((S.en?d:-d)>0?'right':'left')+'</button>').join('')+'</div></div><div class="scroll">'+a.map(card).join('')+'</div></div>'
}
function slide(el,d){let r=el.closest('.shelf').lastChild;r.scrollBy({left:d*(S.en?1:-1)*r.clientWidth*.85,behavior:'smooth'})}
function home(){
 let moodObj=moods.find(x=>x.id===S.mood)||moods[0]
 let a=pool.filter(m=>fits(m)&&(!moodObj.rx||moodObj.rx.test(m[4])))
 
 let scores=new Map(a.map(m=>[m,match(m)]))
 a.sort((x,y)=>scores.get(y)-scores.get(x)||y[6]-x[6])
 // Dynamic hero from top personalized matches (preferring local posters for crisp art!)
 let heroFilm=a.find(m=>local.has(m[0]))||a[0]||null
 let rest=a.filter(m=>m!==heroFilm)
 let pick=test=>rest.filter(test).sort((x,y)=>Number(local.has(y[0]))-Number(local.has(x[0]))||scores.get(y)-scores.get(x)).slice(0,18)
 let rows={
  personal:pick(()=>true),
  mind:pick(m=>/Sci-Fi|Mystery/.test(m[4])),
  true:pick(m=>/Biography|History/.test(m[4])),
  revenge:pick(m=>/revenge|vengeance|vigilante|justice/i.test(m[11])||['tt0328107','tt1197624','tt0364569','tt2911666','tt7888964'].includes(m[0])),
  new:rest.filter(m=>m[6]>500||recent[m[0]]).sort((x,y)=>y[2]-x[2]||y[6]-x[6]).slice(0,18),
  best:rest.filter(m=>m[6]>=25000).sort((x,y)=>y[5]-x[5]).slice(0,18)
 }
 return (heroFilm?hero(heroFilm):'')+moodBar()+'<div class="wrap">'+(S.order.filter(k=>!S.hide.includes(k)).map(k=>shelf(k,rows[k])).join('')||t('از تنظیمات، بخش‌ها یا محدودیت‌ها را تغییر بده.','Adjust your filters or sections.'))+'</div>'
}
const norm=s=>String(s).toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s‌.,:-]/g,'')
function options(obj,current){return Object.entries(obj).map(([k,v])=>'<option value="'+k+'" '+(k===current?'selected':'')+'>'+v+'</option>').join('')}
function browse(){
 let lib=page==='library',rx=moods.find(x=>x.id===filters.mood)?.rx,q=norm(query),a=[],sorts={match:hasPersonalTaste()?t('تطابق','Match'):t('پیشنهادی','Recommended'),popular:t('بیشترین رأی','Most votes'),rating:t('امتیاز IMDb','IMDb rating'),rt:t('منتقدان','Tomatometer'),new:t('جدیدترین','Newest'),short:t('کوتاه‌ترین','Shortest'),mine:t('نمره من','My rating')}
 for(let m of lib?Object.keys(S.items).map(k=>db.get(k)).filter(Boolean):db.values()){
  if(lib&&!(tab==='all'?Object.values(item(m[0])).some(Boolean):item(m[0])[tab]))continue
  if(genre&&!m[4].split(',').includes(genre))continue
  if(!lib&&!pass(m,rx))continue
  if(q&&!searchIn(m,q,lib?'all':filters.role))continue
  a.push(m)
 }
 let ranks=sort==='match'?new Map(a.map(m=>[m,match(m)])):null
 let score=m=>sort==='match'?ranks.get(m):sort==='mine'?item(m[0]).rate||0:sort==='short'?-(m[3]||99999):m[{rating:5,popular:6,new:2,rt:7}[sort]]??-1
 a.sort((x,y)=>score(y)-score(x)||y[6]-x[6]);if(q)a.sort((x,y)=>Number(norm(y[1])===q||norm(title(y))===q)-Number(norm(x[1])===q||norm(title(x))===q));results=a
 let tabs={all:t('همه','All'),fav:t('علاقه‌مندی‌ها','Favorites'),seen:t('دیده‌شده','Seen'),watch:t('بعداً می‌بینم','Watchlist'),note:t('یادداشت‌ها','Notes'),rate:t('نمره‌ها','Rated')}
 return '<div class="wrap"><div class="row between"><h2>'+labels()[page]+' · '+nf(a.length)+'</h2><button class="accent" onclick="randomMovie()">'+t('انتخاب شانسی','Surprise me')+'</button></div>'+(lib?'<div class="settings">'+Object.entries(tabs).map(([k,n])=>'<button class="'+(tab===k?'primary':'btn')+'" onclick="tab=\''+k+'\';limit=36;render()">'+n+'</button>').join('')+'</div>':'')+'<div class="settings"><select aria-label="Genre" onchange="syncFilterDraft();genre=this.value;limit=36;render()">'+options({'':t('همه ژانرها','All genres'),...Object.fromEntries(Object.keys(genres).map(g=>[g,S.en?g:genres[g]]))},genre)+'</select><select aria-label="Sort" onchange="syncFilterDraft();sort=this.value;limit=36;render()">'+options(sorts,sort)+'</select></div>'+(lib?'':panel())+'<div class="grid">'+a.slice(0,limit).map(card).join('')+'</div>'+(a.length>limit?'<button class="btn" style="margin:24px 0" onclick="more()"> '+t('نمایش بیشتر','Show more')+'</button>':!a.length?(lib?'<div>'+t('این فهرست هنوز خالی است.','This list is empty.')+(q?' <button class="primary" style="margin-inline-start:10px" onclick="page=\'browse\';filters=emptyFilters();head();render()">'+t('جست‌وجو در همه فیلم‌ها','Search all movies')+'</button>':'')+'</div>':packDone+brokenPacks.length<TOTAL_PACKS?t('جست‌وجو با تکمیل بانک تکرار می‌شود.','Search will refresh as the archive finishes loading.'):t('نتیجه‌ای پیدا نشد. سال یا مدت را تغییر بده.','No results. Try changing year or duration.')):'')+'</div>'
}
function more(){$('.grid').insertAdjacentHTML('beforeend',results.slice(limit,limit+36).map(card).join(''));limit+=36;if(limit>=results.length)$('.grid').nextElementSibling.remove()}
function randomMovie(){let a=results.filter(m=>!item(m[0]).seen&&!item(m[0]).dislike);if(!a.length)a=results;if(a.length)details(a[Math.floor(Math.random()*a.length)][0])}
function render(){
 if(!loaded)return
 train()
 main.innerHTML=(page==='home'?home():browse())+'<footer>'+nf(db.size)+t(' فیلم  ·  نسخهٔ آزمایشی  ·  امتیاز منتقدان از آرشیو Rotten Tomatoes تا ۲۰۲۰',' films  ·  Beta  ·  Rotten Tomatoes archive through 2020')+'<div class="load-note"></div></footer>'
 bindFX();progress()
}
function toggle(k,f){
 let a=S.items[k]??={};a[f]=!a[f];if(f==='fav'&&a.fav){a.dislike=false;a.seen=true;a.watch=false}if(f==='dislike'&&a.dislike){a.fav=false;a.watch=false}if(f==='seen'&&a.seen)a.watch=false;save()
 let pos=[...document.querySelectorAll('.scroll')].map(x=>x.scrollLeft);render();document.querySelectorAll('.scroll').forEach((x,i)=>x.scrollLeft=pos[i]||0);if(dlg.open&&focused===k)details(k)
}
function modal(name,html){
 dlg.innerHTML='<div class="row between"><b class="accent">'+name+'</b><button aria-label="'+t('بستن','Close')+'" onclick="dlg.close()">'+icon('x')+'</button></div>'+html
 if(!dlg.open){dlg.showModal();dlg.scrollTop=0}
}
dlg.onclick=e=>{if(e.target===dlg&&!dlg.matches(':hover'))dlg.close()}
function getSimilar(m){
 let gs=new Set(m[4].split(','))
 return pool.filter(x=>x[0]!==m[0]&&x[5]>=6.5&&x[4].split(',').some(g=>gs.has(g)))
  .map(x=>({x,s:x[4].split(',').filter(g=>gs.has(g)).length*3+(x[8]&&x[8]===m[8]?4:0)+Math.max(0,3-Math.abs(x[2]-m[2])/10)+x[5]*0.35}))
  .sort((a,b)=>b.s-a.s).slice(0,6).map(o=>o.x)
}
function details(k){
 focused=k;let m=db.get(k);if(!m)return;let v=item(k),persian=fa[k]||translations[k],summary=(!S.en&&persian?.[1])||m[11].split(/(?<=\.) /).slice(0,2).join(' ')
 let sims=getSimilar(m)
 let simHtml=sims.length?'<div class="sim-wrap"><h3>'+t('فیلم‌های مشابه','Similar movies')+'</h3><div class="sim-grid">'+sims.map(x=>'<button class="sim-card" onclick="details(\''+x[0]+'\')">'+pic(x,false)+'<b dir="auto">'+E(title(x))+'</b></button>').join('')+'</div></div>':''
 modal(hasPersonalTaste()?num(match(m))+t('٪ تطابق تخمینی','% estimated match'):t('معرفی فیلم','Movie details'),'<div class="row detail">'+pic(m,false)+'<div><h1 dir="auto">'+E(title(m))+'</h1>'+(title(m)!==m[1]?'<div class="muted">'+E(m[1])+'</div>':'')+metadata(m)+'<p dir="auto">'+E(summary||t('خلاصه موجود نیست.','No synopsis available.'))+'</p>'+(!S.en&&!persian&&summary&&S.online?'<button class="btn" onclick="translateMovie(this)">ترجمهٔ آنلاین به فارسی</button>':'')+'<div class="muted">'+t('کارگردان','Director')+' · '+credits(m,8)+'<br>'+t('بازیگران','Cast')+' · '+credits(m,9)+'</div><p class="accent">'+reason(m)+'</p></div></div><div class="actions">'+Object.entries({fav:t('👍 دوست داشتم','👍 Like'),dislike:t('👎 نپسندیدم','👎 Dislike'),seen:t('دیده‌ام','Seen'),watch:t('بعداً می‌بینم','Watchlist')}).map(([f,n])=>'<button class="'+(v[f]?'on':'')+'" onclick="toggle(\''+k+'\',\''+f+'\')">'+n+'</button>').join('')+'<div class="rate-box"><span class="muted">'+t('نمره من','Rate')+'</span><input id="rRange" type="range" min="0" max="10" step="0.1" value="'+(v.rate||0)+'" oninput="$(\'#rNum\').value=this.value;record(\'rate\',+this.value)"><input id="rNum" type="number" min="0" max="10" step="0.1" value="'+(v.rate||'')+'" placeholder="7.8" oninput="let x=Math.min(10,Math.max(0,+this.value||0));$(\'#rRange\').value=x;record(\'rate\',x)"></div><button onclick="shareMovie(\''+k+'\')">🔗 '+t('اشتراک','Share')+'</button><a target="_blank" rel="noopener noreferrer" href="https://www.imdb.com/title/'+k+'/">IMDb ↗</a></div><textarea maxlength="8000" rows="3" oninput="record(\'note\',this.value)" placeholder="'+t('یادداشت شخصی… (ذخیره خودکار)','Personal notes… (autosaved)')+'">'+E(v.note)+'</textarea>'+simHtml)
 if(trioBack){let b=document.createElement('button');b.textContent=t('بازگشت به سه انتخاب','Back to shortlist');b.className='accent';b.onclick=()=>{focused='';let saved=trioBack;trioBack=null;dlg.innerHTML=saved;dlg.scrollTop=0};dlg.prepend(b)}
}
function shareMovie(k){
 let m=db.get(k);if(!m)return
 let txt=title(m)+' ('+m[2]+') · '+location.origin+location.pathname+'?film='+encodeURIComponent(k)
 navigator.clipboard?.writeText(txt).then(()=>toast(t('لینک فیلم کپی شد!','Movie link copied!'))).catch(()=>toast(txt))
}
function record(f,value){(S.items[focused]??={})[f]=value;save()}
dlg.onclose=()=>{trioBack=null;if(focused){focused='';if(page!=='home')render();else train()}}
async function translateMovie(b){
 let k=focused,m=db.get(k);b.disabled=true;b.textContent='در حال ترجمه…'
 try{
  let a=await Promise.all([m[1],m[11].split(/(?<=\.) /).slice(0,2).join(' ')].map(async s=>(await (await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=fa&dt=t&q='+encodeURIComponent(s),{signal:AbortSignal.timeout(18000)})).json())[0].map(x=>x[0]).join('')))
  translations[k]=a;try{localStorage.fa3=JSON.stringify(translations)}catch{}if(focused===k)details(k)
 }catch{b.textContent='ترجمه در دسترس نیست؛ تلاش دوباره';b.disabled=false}
}

/* === Cold-Start Interactive 5-Step Onboarding Wizard (NO scroll jump!) === */
const wizGenreList=['Drama','Crime','Thriller','Sci-Fi','Mystery','Biography','Action','History','Comedy','Adventure','Romance','Animation','Documentary','War','Fantasy','Horror','Musical']
const wizEras=[['any',1900,'همه سال‌ها','Any'],['1970+',1970,'از ۱۹۷۰','1970+'],['1990+',1990,'از ۱۹۹۰','1990+'],['2000+',2000,'از ۲۰۰۰','2000+'],['2010+',2010,'از ۲۰۱۰','2010+'],['2020+',2020,'از ۲۰۲۰','2020+']]
const wizRuntimes=[['short',0,94,'کوتاه (زیر ۹۵)','Short (<95m)'],['med',90,125,'متوسط (۹۰ تا ۱۲۵)','Medium (90-125m)'],['feat',120,155,'سینمایی (۱۲۰ تا ۱۵۵)','Feature (120-155m)'],['long',150,999,'بلند (+۱۵۰)','Long (150m+)']]
const wizVibes=[['mind','فکری و فلسفی','Mind-bending'],['twist','پیچ‌خورده و معمایی','Plot twist'],['real','مبتنی بر واقعیت','True story'],['fast','پرشتاب و آدرنالینی','Fast-paced'],['calm','آرام و شاعرانه','Slow & poetic'],['dark','تاریک و جدی','Dark & gritty'],['light','سبک و سرگرم‌کننده','Light & fun']]
let wizInitFavs=new Set(),wizInitDislikes=new Set(),trioBack=null
function openWizard(){
 wizStep=1
 wizInitFavs=new Set(Object.entries(S.items).filter(([,v])=>v.fav).map(([k])=>k))
 wizInitDislikes=new Set(Object.entries(S.items).filter(([,v])=>v.dislike).map(([k])=>k))
 wizDraft={
  genres:[...(S.prefGenres||[])],
  avoid:[...(S.avoidGenres||[])],
  eras:new Set(S.eras?.length?S.eras:['2000+']),
  rts:new Set(S.runtimes?.length?S.runtimes:['med','feat']),
  minRating:S.minRating||0,
  vibes:new Set(S.vibes||[]),
  favs:new Set(wizInitFavs),
  dislikes:new Set(wizInitDislikes)
 }
 renderWizard()
}
function renderWizard(){
 let total=5,dots='<div class="wiz-steps">'+Array.from({length:total},(_,i)=>'<div class="wiz-dot '+(wizStep>=i+1?'on':'')+'"></div>').join('')+'</div>'
 let body=''
 if(wizStep===1){
  body='<h2>'+t('۱. ژانرهای محبوبت (چندانتخابی)','1. Favorite genres (multi-select)')+'</h2><div class="wiz-genres">'+wizGenreList.map(g=>'<button data-g="'+g+'" aria-pressed="'+(wizDraft.genres.includes(g)?'true':'false')+'" class="wiz-chip wlove '+(wizDraft.genres.includes(g)?'on':'')+'" onclick="toggleWizArr(wizDraft.genres,\''+g+'\',this,wizDraft.avoid,\'.wavoid\')">'+(S.en?g:genres[g]||g)+'</button>').join('')+'</div>'+
       '<h3 style="margin:14px 0 6px;font-size:15px;color:#ff8a96">'+t('ژانرهایی که دوست نداری (اختیاری)','Genres to avoid (optional)')+'</h3><div class="wiz-genres">'+['Horror','Musical','Romance','Documentary','Western','Animation','War'].map(g=>'<button data-g="'+g+'" aria-pressed="'+(wizDraft.avoid.includes(g)?'true':'false')+'" class="wiz-chip avoid wavoid '+(wizDraft.avoid.includes(g)?'on':'')+'" onclick="toggleWizArr(wizDraft.avoid,\''+g+'\',this,wizDraft.genres,\'.wlove\')">'+(S.en?g:genres[g]||g)+'</button>').join('')+'</div>'
 }else if(wizStep===2){
  body='<h2>'+t('۲. بازه سال و مدت فیلم (چندانتخابی)','2. Era & runtime (multi-select)')+'</h2>'+
       '<p class="muted">'+t('می‌تونی چند گزینه رو همزمان انتخاب کنی!','Select one or more options!')+'</p>'+
       '<div class="settings">'+wizEras.map(([id,,faL,enL])=>'<button class="wiz-chip '+(wizDraft.eras.has(id)?'on':'')+'" onclick="toggleWizSet(wizDraft.eras,\''+id+'\',this)">'+t(faL,enL)+'</button>').join('')+'</div>'+
       '<h3 style="margin:14px 0 6px;font-size:15px;color:var(--c)">'+t('مدت فیلم (چندانتخابی)','Runtime (multi-select)')+'</h3>'+
       '<div class="settings">'+wizRuntimes.map(([id,,,faL,enL])=>'<button class="wiz-chip '+(wizDraft.rts.has(id)?'on':'')+'" onclick="toggleWizSet(wizDraft.rts,\''+id+'\',this)">'+t(faL,enL)+'</button>').join('')+'</div>'
 }else if(wizStep===3){
  body='<h2>'+t('۳. کیفیت امتیاز و حال‌وهوای داستان','3. Rating bar & story vibes')+'</h2>'+
       '<div class="settings">'+[[0,'داستان مهم‌تر از امتیازه','Story over score'],[6,'IMDb ۶+','6+'],[6.5,'IMDb ۶.۵+','6.5+'],[7,'IMDb ۷+','7+'],[7.5,'IMDb ۷.۵+','7.5+']].map(([v,faL,enL])=>'<button data-v="'+v+'" class="wiz-chip wrate '+(wizDraft.minRating===v?'on':'')+'" onclick="wizDraft.minRating='+v+';document.querySelectorAll(\'.wrate\').forEach(b=>b.classList.toggle(\'on\',+b.dataset.v==='+v+'))">'+t(faL,enL)+'</button>').join('')+'</div>'+
       '<h3 style="margin:14px 0 6px;font-size:15px;color:var(--c)">'+t('حال‌وهوای مورد علاقه‌ات (چندانتخابی)','Favorite vibes (multi-select)')+'</h3>'+
       '<div class="wiz-genres">'+wizVibes.map(([id,faL,enL])=>'<button class="wiz-chip '+(wizDraft.vibes.has(id)?'on':'')+'" onclick="toggleWizSet(wizDraft.vibes,\''+id+'\',this)">'+t(faL,enL)+'</button>').join('')+'</div>'
 }else if(wizStep===4){
  let picks=pool.filter(m=>m[2]>=1995&&(!wizDraft.genres.length||m[4].split(',').some(g=>wizDraft.genres.includes(g)))).sort((x,y)=>(Number(local.has(y[0]))-Number(local.has(x[0])))||(y[6]-x[6])).slice(0,30)
  body='<h2>'+t('۴. فیلم‌هایی که دیدی و دوست داشتی','4. Movies you loved (or disliked)')+'</h2><p class="muted" id="wizCount">'+t('کلیک = 👍 دوست داشتم · دکمه 👎 = نپسندیدم ('+num(wizDraft.favs.size)+' لایک / '+num(wizDraft.dislikes.size)+' دیسلایک)','Tap = 👍 like · 👎 = dislike ('+wizDraft.favs.size+' liked / '+wizDraft.dislikes.size+' disliked)')+'</p><div class="wiz-grid">'+picks.map(m=>{let k=m[0],f=wizDraft.favs.has(k),d=wizDraft.dislikes.has(k);return '<div class="wiz-movie '+(f?'on':d?'disliked':'')+'" data-k="'+k+'" onclick="toggleWizFav(\''+k+'\',this)">'+pic(m,false)+(f?'<span class="wiz-check">👍</span>':d?'<span class="wiz-check no">👎</span>':'')+'<button class="vote-btn dislike" style="position:absolute;top:6px;inset-inline-start:6px;z-index:3" onclick="toggleWizDislike(\''+k+'\',this.parentElement,event)">👎</button><b dir="auto">'+E(title(m))+'</b></div>'}).join('')+'</div>'
 }else{
  body='<h2>'+t('۵. خلاصه پروفایل سلیقه تو','5. Your taste profile summary')+'</h2>'+
       '<div class="stats-grid">'+
        '<div class="stat-box"><strong>'+num(wizDraft.genres.length)+'</strong><span>'+t('ژانر محبوب','Genres')+'</span></div>'+
        '<div class="stat-box"><strong>'+num(wizDraft.favs.size)+'</strong><span>'+t('فیلم محبوب','Liked')+'</span></div>'+
        '<div class="stat-box"><strong>'+num(wizDraft.avoid.length)+'</strong><span>'+t('ژانر حذفی','Avoided')+'</span></div>'+
        '<div class="stat-box"><strong>'+num(wizDraft.minRating||'—')+'</strong><span>'+t('حداقل IMDb','Min IMDb')+'</span></div>'+
       '</div>'+
       '<p class="muted">'+t('این آرشیو محلی شامل '+nf(db.size)+' فیلم است (سریال‌ها در این فایل آفلاین وجود ندارند). هر زمان با دکمه «✨ سلیقه» می‌توانی تنظیمات را تغییر دهی.','Local archive contains '+nf(db.size)+' movies (TV series are not in this offline pack). Redo anytime via "✨ Taste".')+'</p>'
 }
 let foot='<div class="wiz-foot"><button class="btn" onclick="skipWizard()">'+t('فعلاً رد شو','Skip')+'</button><div class="row">'+(wizStep>1?'<button class="btn" onclick="wizStep--;renderWizard()">'+t('قبلی','Back')+'</button>':'')+(wizStep<total?'<button class="primary" onclick="wizStep++;renderWizard()">'+t('بعدی','Next')+'</button>':'<button class="primary" onclick="finishWizard()">'+t('شروع تجربه شخصی من','Launch my feed')+'</button>')+'</div></div>'
 modal(t('✨ شناخت دقیق سلیقه سینمایی','✨ Personalize your cinema feed'),'<div class="wiz-wrap">'+dots+body+foot+'</div>')
}
function toggleWizArr(arr,val,btn,otherArr,otherSel){
 let i=arr.indexOf(val)
 if(i>=0){arr.splice(i,1);btn.classList.remove('on');btn.setAttribute('aria-pressed','false')}
 else{
  arr.push(val);btn.classList.add('on');btn.setAttribute('aria-pressed','true')
  if(otherArr){
   let j=otherArr.indexOf(val)
   if(j>=0){otherArr.splice(j,1);if(otherSel)dlg.querySelectorAll(otherSel+'[data-g="'+val+'"]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false')})}
  }
 }
}
function toggleWizSet(set,val,btn){
 if(set.has(val))set.delete(val);else set.add(val)
 btn.classList.toggle('on',set.has(val))
}
function updateWizCount(){
 let el=$('#wizCount');if(!el)return
 el.textContent=t('کلیک = 👍 دوست داشتم · دکمه 👎 = نپسندیدم ('+num(wizDraft.favs.size)+' لایک / '+num(wizDraft.dislikes.size)+' دیسلایک)','Tap = 👍 like · 👎 = dislike ('+wizDraft.favs.size+' liked / '+wizDraft.dislikes.size+' disliked)')
}
function setWizCardBadge(card,type){
 card.classList.remove('on','disliked')
 card.querySelector('.wiz-check')?.remove()
 if(type==='like'){card.classList.add('on');card.insertAdjacentHTML('beforeend','<span class="wiz-check">👍</span>')}
 else if(type==='dislike'){card.classList.add('disliked');card.insertAdjacentHTML('beforeend','<span class="wiz-check no">👎</span>')}
 updateWizCount()
}
function toggleWizFav(k,card){
 if(wizDraft.favs.has(k)){wizDraft.favs.delete(k);setWizCardBadge(card,null)}
 else{wizDraft.favs.add(k);wizDraft.dislikes.delete(k);setWizCardBadge(card,'like')}
}
function toggleWizDislike(k,card,ev){
 ev.stopPropagation()
 if(wizDraft.dislikes.has(k)){wizDraft.dislikes.delete(k);setWizCardBadge(card,null)}
 else{wizDraft.dislikes.add(k);wizDraft.favs.delete(k);setWizCardBadge(card,'dislike')}
}
function skipWizard(){S.onboarded=true;save();dlg.close();render()}
function finishWizard(){
 S.prefGenres=[...wizDraft.genres]
 S.avoidGenres=[...wizDraft.avoid]
 S.eras=[...wizDraft.eras]
 S.runtimes=[...wizDraft.rts]
 S.vibes=[...wizDraft.vibes]
 S.minRating=wizDraft.minRating||0
 let minY=2000;if(S.eras.length)minY=Math.min(...wizEras.filter(e=>S.eras.includes(e[0])).map(e=>e[1]))
 let minR=0,maxR=999
 if(S.runtimes.length){
  let rs=wizRuntimes.filter(r=>S.runtimes.includes(r[0]));if(!rs.length)rs=wizRuntimes.filter(r=>['med','feat'].includes(r[0]))
  minR=Math.min(...rs.map(r=>r[1]));maxR=Math.max(...rs.map(r=>r[2]))
 }
 S.from=minY;S.min=minR;S.max=maxR
 // Persist explicit removals (R02) without touching notes/ratings/watch status
 for(let k of wizInitFavs){if(!wizDraft.favs.has(k)&&S.items[k])S.items[k].fav=false}
 for(let k of wizInitDislikes){if(!wizDraft.dislikes.has(k)&&S.items[k])S.items[k].dislike=false}
 for(let k of wizDraft.favs){S.items[k]={...(S.items[k]||{}),seen:true,fav:true,dislike:false}}
 for(let k of wizDraft.dislikes){S.items[k]={...(S.items[k]||{}),dislike:true,fav:false}}
 S.onboarded=true;save();dlg.close();render()
 toast(t('✨ صفحه اول دقیقاً بر اساس سلیقه تو چیده شد!','✨ Your homepage is now personalized!'))
}

/* === Taste Analytics Modal === */
function openStats(){
 let entries=Object.entries(S.items)
 let seen=entries.filter(([,v])=>v.seen).length
 let favs=entries.filter(([,v])=>v.fav).length
 let watch=entries.filter(([,v])=>v.watch).length
 let rated=entries.map(([,v])=>v.rate).filter(Boolean)
 let avg=rated.length?(rated.reduce((a,b)=>a+b,0)/rated.length).toFixed(1):'—'
 let favEntries=entries.filter(([,v])=>v.fav===true)
 let gc={}
 for(let [k] of favEntries){
  let m=db.get(k);if(!m)continue
  for(let g of m[4].split(','))if(g)gc[g]=(gc[g]||0)+1
 }
 let topG=Object.entries(gc).sort((a,b)=>b[1]-a[1]).slice(0,6)
 let denom=Math.max(1,favEntries.length)
 modal(t('📊 آمار سلیقه سینمایی من','📊 My taste analytics'),
  '<div class="stats-grid">'+
   '<div class="stat-box"><strong>'+num(seen)+'</strong><span>'+t('دیده‌شده','Seen')+'</span></div>'+
   '<div class="stat-box"><strong>'+num(favs)+'</strong><span>'+t('علاقه‌مندی','Favorites')+'</span></div>'+
   '<div class="stat-box"><strong>'+num(watch)+'</strong><span>'+t('برای بعد','Watchlist')+'</span></div>'+
   '<div class="stat-box"><strong>'+num(avg)+'</strong><span>'+t('میانگین نمره من','Avg rating')+'</span></div>'+
  '</div>'+
  '<h3>'+t('ژانرهای محبوب تو','Your top genres')+'</h3>'+
  (topG.length?topG.map(([g,c])=>'<div class="bar-row"><span>'+(S.en?g:genres[g]||g)+'</span><div class="bar-track"><div class="bar-fill" style="width:'+Math.round(c/denom*100)+'%"></div></div><span title="'+num(c)+' '+t('از','of')+' '+num(favEntries.length)+'">'+num(c)+'/'+num(favEntries.length)+'</span></div>').join(''):'<p class="muted">'+t('هنوز فیلمی را نپسندیده‌ای. با 👍 روی فیلم‌های محبوبت شروع کن!','You have not liked any movies yet. Tap 👍 on favorites to begin!')+'</p>')+
  '<hr><div class="settings"><button class="primary" onclick="openWizard()">✨ '+t('بازآرایی سلیقه','Redo taste quiz')+'</button></div>'
 )
}

function settings(){
 modal(t('تنظیمات روشنا','Roshana settings'),'<h2>'+t('پیشنهادهای خانه','Home recommendations')+'</h2><div class="settings">'+Object.entries({from:t('از سال','From year'),min:t('حداقل دقیقه','Min minutes'),max:t('حداکثر دقیقه','Max minutes')}).map(([f,n])=>'<label>'+n+' <input type="number" id="'+f+'" value="'+S[f]+'"></label>').join('')+'<button class="primary" onclick="bounds()">'+t('اعمال','Apply')+'</button></div><p class="muted">'+t('این محدودیت‌ها روی جست‌وجو و کتابخانه اعمال نمی‌شوند.','Search and library are unrestricted.')+'</p>'+S.order.map((k,i)=>'<div class="row between"><label><input type="checkbox" '+(!S.hide.includes(k)?'checked':'')+' onchange="visibilityRow(\''+k+'\',this.checked)"> '+labels()[k]+'</label><div><button onclick="move('+i+',-1)">↑</button><button onclick="move('+i+',1)">↓</button></div></div>').join('')+'<hr><div class="settings"><button class="btn" onclick="openWizard()">✨ '+t('شناخت مجدد سلیقه','Taste quiz')+'</button><button class="btn" onclick="backup()">'+t('گرفتن پشتیبان','Export backup')+'</button><button class="btn" onclick="$(\'#restore\').click()">'+t('بازیابی پشتیبان','Restore backup')+'</button><input hidden id="restore" type="file" accept=".json" onchange="restore(this.files[0])"><button class="accent" onclick="updates()">'+t('اینترنت و به‌روزرسانی','Network & updates')+'</button></div>')
}
function bounds(){let values=['from','min','max'].map(k=>+$('#'+k).value),[from,min,max]=values;if(!values.every(Number.isInteger)||from<1870||from>2100||min<0||max<min||max>100000)return alert(t('بازه معتبر نیست.','Invalid range.'));Object.assign(S,{from,min,max});save();render();dlg.close()}
function visibilityRow(k,visible){S.hide=S.hide.filter(v=>v!==k);if(!visible)S.hide.push(k);save();render()}
function move(i,d){let a=S.order,j=i+d;if(!a[j])return;[a[i],a[j]]=[a[j],a[i]];save();settings();render()}
function backup(){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:3,S,recent,translations,last})],{type:'application/json'}));a.download='Roshana-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function restore(file){
 if(!file)return
 try{let v=JSON.parse(await file.text()),x=v.S
  if(v.version!==3||!['from','min','max'].every(k=>Number.isInteger(x[k]))||!Array.isArray(x.order)||x.order.length!==6||new Set(x.order).size!==6||!x.order.every(k=>initial.order.includes(k))||!Array.isArray(x.hide)||!Object.keys(x.items).every(k=>/^tt\d+$/.test(k)&&x.items[k]&&typeof x.items[k]==='object')||!Object.entries(v.recent).every(([k,m])=>/^tt\d+$/.test(k)&&m[0]===k&&Array.isArray(m)&&[1,4,8,9,10,11].every(i=>typeof m[i]==='string')&&[2,3,5,6].every(i=>Number.isFinite(m[i])))||!Object.values(v.translations).every(x=>Array.isArray(x)&&x.every(y=>typeof y==='string')))throw Error()
  if(!confirm(t('اطلاعات فعلی با پشتیبان جایگزین شود؟','Replace current profile with this backup?')))return
  localStorage.rec3=await packRecent(v.recent);localStorage.fa3=JSON.stringify(v.translations);localStorage.last3=+v.last||0;localStorage.fk3=JSON.stringify(x);location.reload()
 }catch{alert(t('فایل معتبر نیست یا فضای ذخیره کافی نیست.','Invalid file or insufficient storage.'))}
}
function updates(){
 modal(t('به‌روزرسانی بانک فیلم‌ها','Update catalog'),'<div id="updatebox"><h2>'+nf(db.size)+t(' فیلم',' movies')+'</h2><div class="settings"><label><input type="checkbox" '+(S.online?'checked':'')+' onchange="S.online=this.checked;save();updates();render()"> '+t('اتصال آنلاین برای پوسترها، ترجمه و آپدیت','Allow online posters, translation & updates')+'</label><label><input type="checkbox" '+(S.auto?'checked':'')+' onchange="S.auto=this.checked;save()"> '+t('هنگام ورود، روزی یک‌بار','Check on launch, once a day')+'</label></div><p>'+t('تازه‌ها و فیلم‌های محبوب با شناسهٔ IMDb از طریق سینِمتا دریافت می‌شوند. این بررسی همهٔ تغییرات IMDb را پوشش نمی‌دهد.','Cinemeta supplies new and popular titles by IMDb ID. This check covers a subset of IMDb.')+'</p><button class="primary" '+(busy||!S.online?'disabled':'')+' onclick="update(true)">'+icon('refresh')+t('همین حالا به‌روز کن','Update now')+'</button><p id="status">'+E(statusMsg||(last?t('آخرین بررسی موفق ','Last successful check ')+new Date(last).toLocaleString(S.en?'en':'fa'):t('بانک پایه · دسامبر ۲۰۲۶','Base catalog · December 2026')))+'</p><hr><b>'+t('ورود مستقیم داده‌های IMDb','Direct IMDb import')+'</b><p class="muted">'+t('برای بررسی کامل‌تر، هر دو فایل را دانلود و با هم انتخاب کن. حدود ۲۵۰ مگابایت دانلود.','Download and select both files. About 250 MB.')+'</p><div class="settings"><a class="btn" href="https://datasets.imdbws.com/title.basics.tsv.gz">title.basics.tsv.gz ↓</a><a class="btn" href="https://datasets.imdbws.com/title.ratings.tsv.gz">title.ratings.tsv.gz ↓</a><input type="file" multiple accept=".gz" style="max-width:100%" onchange="importIMDb([...this.files])"></div></div>')
}
let statusMsg=''
function status(s){statusMsg=s;if(dlg.open&&$('#status'))$('#status').textContent=s;else toast(s)}
function refreshPool(){pool=Array.from(db.values()).filter(m=>m[6]>2000||local.has(m[0])||recent[m[0]])}
async function commit(add){
 let next={...recent,...add}
 localStorage.rec3=await packRecent(next);recent=next;for(let m of Object.values(add))db.set(m[0],m)
 last=Date.now();localStorage.last3=last;refreshPool();render()
}
async function update(manual=false){
 if(busy||!S.online||!loaded)return
 busy=true;status(t('در حال بررسی تازه‌ها…','Checking releases…'))
 try{
  let feeds=await Promise.allSettled(['year','popular','top'].map(async f=>{
   let r=await fetch('https://v3-cinemeta.strem.io/catalog/movie/'+f+'.json',{signal:AbortSignal.timeout(35000)})
   if(!r.ok)throw Error();return (await r.json()).metas
  }))
  let add={},count=0,valid=0
  for(let x of feeds.flatMap(f=>f.value||[])){
   let k=x.imdb_id||x.id,y=parseInt(x.year||x.releaseInfo),d=db.get(k)
   if(!/^tt\d{7,12}$/.test(k)||!x.name||!y||y>new Date().getFullYear()+1||x.type!=='movie'||add[k]||x.released&&Date.parse(x.released)>Date.now())continue
   valid++
   if(d&&d[11]&&d[8]&&d[3])continue
   if(!d)count++
   add[k]=[k,d?.[1]||x.name,y,d?.[3]||parseInt(x.runtime)||0,d?.[4]||(x.genre||x.genres||[]).join(','),d?.[5]||parseFloat(x.imdbRating)||0,d?.[6]||0,d?.[7]??null,d?.[8]||(x.director||[]).join(', '),d?.[9]||(x.cast||[]).slice(0,4).join(', '),d?.[10]||'',d?.[11]||String(x.description||'').slice(0,850)]
  }
  if(!valid)throw Error()
  await commit(add);status(t('فیلم‌های جدید افزوده‌شده · ','New titles added · ')+nf(count))
 }catch(e){console.warn(e);status(e.name==='QuotaExceededError'?t('فضای ذخیره مرورگر کافی نیست.','Storage full.'):t('اتصال به منبع برقرار نشد. بانک قبلی در دسترس است.','Source unavailable. Previous catalog retained.'))}
 finally{busy=false;if(dlg.open&&$('#updatebox'))updates()}
}
async function lines(file,fn){
 let s=file.stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TextDecoderStream()).getReader(),tail=''
 while(true){let {value,done}=await s.read();if(done)break
  let a=(tail+value).split('\n');tail=a.pop();for(let l of a)fn(l)}
 if(tail)fn(tail)
}
async function importIMDb(files){
 if(busy)return alert(t('کمی صبر کن.','Please wait.'))
 let b=files.find(f=>f.name.includes('basics')),r=files.find(f=>f.name.includes('ratings'))
 if(!b||!r)return alert(t('هر دو فایل را با هم انتخاب کن.','Select both files.'))
 busy=true
 try{
  let cut=new Date().getFullYear()-1,meta=new Map(),add={}
  status(t('در حال خواندن فیلم‌ها…','Reading titles…'))
  await lines(b,l=>{if(!l.includes('\tmovie\t'))return;let [id,type,n,o,h,y,e,m,g]=l.split('\t');if(type==='movie'&&/^tt\d+$/.test(id)&&h==='0'&&+y>=cut&&+y<=cut+1&&!g.includes('Adult'))meta.set(id,[id,n,+y,+m||0,g==='\\N'?'':g])})
  status(t('در حال تطبیق امتیازها…','Matching ratings…'))
  await lines(r,l=>{let k=l.split('\t',1)[0];if(!meta.has(k))return;let [,a,c]=l.split('\t'),m=db.get(k);if(!(+a>0&&+a<=10&&+c>0)||m&&m[5]===+a)return;add[k]=[...meta.get(k),+a,+c,...(m?m.slice(7):[null,'','','',''])]})
  if(!meta.size)throw Error()
  await commit(add);status(t('فیلم به‌روز شده · ','Titles updated · ')+nf(Object.keys(add).length))
 }catch(e){status(t('ورود ناموفق؛ فایل‌ها و فضای ذخیره مرورگر را بررسی کن.','Import failed. Check files and storage.'))}
 finally{busy=false;if(dlg.open&&$('#updatebox'))updates()}
}
function bytesOf(b){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(b)
 let text=atob(b),arr=new Uint8Array(text.length)
 for(let i=0;i<text.length;i++)arr[i]=text.charCodeAt(i)
 return arr
}
async function packRecent(obj){
 let bytes=new Uint8Array(await new Response(new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
 let text=''
 for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return btoa(text)
}

/* === Clean Keyboard Shortcut & Subtle Hover FX (NO background canvas!) === */
function initFX(){
 addEventListener('keydown',e=>{
  if(e.key==='/'&&!dlg.open&&document.activeElement.tagName!=='INPUT'&&document.activeElement.tagName!=='TEXTAREA'){
   e.preventDefault();$('#q')?.focus()
  }
 })
}
function bindFX(){if(matchMedia('(prefers-reduced-motion: reduce), (hover:none)').matches)return;
 let heroEl=$('.hero')
 if(heroEl){
  heroEl.onmousemove=e=>{
   let r=heroEl.getBoundingClientRect()
   heroEl.style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%')
   heroEl.style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(1)+'%')
  }
 }
 document.querySelectorAll('.card').forEach(el=>{
  el.onmousemove=e=>{
   let r=el.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5
   el.style.transform='perspective(700px) rotateY('+(px*8)+'deg) rotateX('+(-py*8)+'deg) translateY(-4px)'
  }
  el.onmouseleave=()=>{el.style.transform=''}
 })
}

const TOTAL_PACKS=70
async function loadPack(i){
 let r=await fetch('packs/'+i+'.gz')
 if(!r.ok)throw Error('pack '+i)
 let records=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
 for(let m of records)db.set(m[0],m)
}
const emptyFilters=()=>({year:0,mins:0,max:0,rating:0,role:'all',unseen:false,mood:'all',votes:0})
let panelOpen=!matchMedia("(max-width:780px)").matches,filters=emptyFilters(),packDone=0,brokenPacks=[],readyFilter=false
const finiteInput=value=>Number(String(value).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace('٫','.').trim())
function panel(){
 const field=(k,caption,w=4)=>'<label>'+caption+'<input autocomplete="off" inputmode="'+(k==='rating'?'decimal':'numeric')+'" id="f-'+k+'" placeholder="—" maxlength="'+w+'" value="'+(filters[k]||'')+'"></label>'
 const menu=(k,name,obj)=>'<label>'+name+'<select id="f-'+k+'">'+options(obj,filters[k])+'</select></label>'
 const active=[filters.year,filters.mins,filters.max,filters.rating,filters.votes,filters.unseen,filters.role!=='all',filters.mood!=='all'].filter(Boolean).length
 return '<details class="filterbox" '+(panelOpen?'open':'')+' ontoggle="panelOpen=this.open"><summary>'+icon('sliders')+t('فیلترهای بیشتر','More filters')+(active?' · '+num(active):'')+'<span class="muted" id="progress"></span></summary><form class="finder"  onsubmit="applyFilters(event)"><div class="filterrow">'+field('year',t('سال میلادی','Year'))+field('mins',t('از دقیقه','Min runtime'))+field('max',t('تا دقیقه','Max runtime'))+field('rating',t('حداقل IMDb','Min IMDb'))+field('votes',t('حداقل رأی','Min votes'),8)+menu('role',t('جست‌وجو در','Search in'),{all:t('همه','All'),title:t('عنوان','Title'),director:t('کارگردان','Director'),actor:t('بازیگر','Cast')})+menu('mood',t('حال‌وهوا','Mood'),Object.fromEntries(moods.map(x=>[x.id,t(x.fa,x.en)])))+'</div><div class="filterrow"><button class="primary">'+t('اعمال فیلترها','Apply')+'</button><button type="button" class="btn" onclick="quickYear()">'+num(new Date().getFullYear())+'</button><label class="inline"><input id="f-unseen" type="checkbox" '+(filters.unseen?'checked':'')+'>'+t('فقط ندیده‌ها','Unwatched only')+'</label><button type="button" class="accent" onclick="resetSearch()">'+t('پاک کردن همه','Reset all')+'</button></div></form></details>'
}
function quickYear(){$('#f-year').value=new Date().getFullYear();$('.finder').requestSubmit()}
function readFilters(){
 let x=emptyFilters()
 for(let k of Object.keys(x)){
  let el=$('#f-'+k);if(!el)return false
  x[k]=typeof x[k]==='number'?finiteInput(el.value):k==='unseen'?el.checked:el.value
  if(typeof x[k]==='number'&&(!Number.isFinite(x[k])||x[k]<0||k!=='rating'&&!Number.isInteger(x[k])))return false
 }
 if(x.year&&(x.year<1870||x.year>new Date().getFullYear()+1)||x.max&&x.max<x.mins||x.rating>10)return false
 return x
}
function applyFilters(e){e?.preventDefault();let x=readFilters();if(!x)return toast(t('سال، مدت و امتیاز را بررسی کن','Check year, runtime and rating'));filters=x;limit=36;if(matchMedia('(max-width:780px)').matches)panelOpen=false;render()}
function resetSearch(){filters=emptyFilters();sort='match';go('browse')}
function pass(m,rx){
 let f=filters
 if(f.year&&m[2]!==f.year||f.mins&&m[3]<f.mins||f.max&&(!m[3]||m[3]>f.max)||f.rating&&m[5]<f.rating||f.votes&&m[6]<f.votes||f.unseen&&item(m[0]).seen||rx&&!rx.test(m[4]))return false
 return true
}
const personAliases=[
 ['نولان','christophernolan'],['کریستوفرنولان','christophernolan'],
 ['فینچر','davidfincher'],['دیویدفینچر','davidfincher'],
 ['اسکورسیزی','martinscorsese'],['مارتیناسکورسیزی','martinscorsese'],
 ['تارانتینو','quentintarantino'],['کوئنتینتارانتینو','quentintarantino'],
 ['ویلنوو','denisvilleneuve'],['دنیسویلنوو','denisvilleneuve'],
 ['اسپیلبرگ','stevenspielberg'],['استیوناسپیلبرگ','stevenspielberg'],
 ['کوبریک','stanleykubrick'],['هیچکاک','alfredhitchcock'],
 ['فرهادی','asgharfarhadi'],['اصغرفرهادی','asgharfarhadi'],
 ['کیارستمی','abbaskiarostami'],['عباسکیارستمی','abbaskiarostami'],
 ['دیکاپریو','leonardodicaprio'],['لئوناردودیکاپریو','leonardodicaprio'],
 ['بردپیت','bradpitt'],['آلپاچینو','alpacino'],['دنیرو','robertdeniro'],
 ['جیلنهال','jakegyllenhaal'],['تامهاردی','tomhardy'],['هاردی','tomhardy'],
 ['مککانهی','matthewmcconaughey'],['مورگانفریمن','morganfreeman'],
 ['دنزلواشنگتن','denzelwashington'],['کریستینبیل','christianbale'],
 ['واکینفینیکس','joaquinphoenix'],['گاسلینگ','ryangosling'],
 ['تامهنکس','tomhanks'],['تامکروز','tomcruise'],['کیانوریوز','keanureeves']
]
function expandAliases(q){
 let out=[q]
 for(let [faA,enA] of personAliases){if(q===faA||faA.includes(q)||q.includes(faA))out.push(enA)}
 return out
}
function syncFilterDraft(){
 let x=readFilters()
 if(x)filters=x
 else{
  for(let k of ['year','mins','max','rating','votes']){let el=$('#f-'+k);if(el&&el.value!==''){let n=finiteInput(el.value);if(Number.isFinite(n)&&n>=0)filters[k]=n}}
  let r=$('#f-role'),md=$('#f-mood'),u=$('#f-unseen')
  if(r)filters.role=r.value;if(md)filters.mood=md.value;if(u)filters.unseen=u.checked
 }
}
function searchIn(m,q,role){
 let qs=expandAliases(q)
 return (role==='all'||role==='title')&&[m[1],fa[m[0]]?.[0],translations[m[0]]?.[0],m[0]].some(x=>x&&norm(x).includes(q))||
 (role==='all'||role==='director')&&qs.some(t=>norm(m[8]||'').includes(t))||(role==='all'||role==='actor')&&qs.some(t=>norm(m[9]||'').includes(t))
}
function credits(m,idx){
 let names=(m[idx]||'').split(', ').filter(Boolean)
 return names.map((x,j)=>'<button class="credit" onclick="filmography('+idx+','+j+')">'+E(x)+'</button>').join(' ')||'—'
}
function filmography(i,j){
 let value=db.get(focused)[i].split(', ')[j];focused='';dlg.close();filters=emptyFilters();filters.role=i===8?'director':'actor';query=value;page='browse';genre='';limit=36;sort='popular';head();render();scrollTo(0,0)
}
let tonightMood='all',tonightLimit=0,offered=new Set()
function surpriseMe(){
 tonightMood=S.mood;tonightLimit=0;offered.clear();tonight()
}
function tonight(){
 let rx=moods.find(x=>x.id===tonightMood)?.rx
 let list=pool.filter(m=>fits(m)&&(!rx||rx.test(m[4]))&&(!tonightLimit||m[3]&&m[3]<=tonightLimit))
 let ranked=list.map(m=>[m,match(m)]).sort((a,b)=>b[1]-a[1]||b[0][6]-a[0][6]).map(x=>x[0])
 let available=ranked.filter(x=>!offered.has(x[0]))
 if(!available.length){offered.clear();available=ranked}
 let recentSet=new Set(),chosen=[]
 for(let m of available){let g=m[4].split(',')[0];if(recentSet.has(g))continue;chosen.push(m);recentSet.add(g);if(chosen.length===3)break}
 for(let m of available){if(chosen.length===3)break;if(!chosen.includes(m))chosen.push(m)}
 chosen.forEach(m=>offered.add(m[0]))
 let box='<div class="filterrow mini"><select aria-label="'+t('حال‌وهوا','Mood')+'" onchange="tonightMood=this.value;offered.clear();tonight()">'+options(Object.fromEntries(moods.map(x=>[x.id,t(x.fa,x.en)])),tonightMood)+'</select><select aria-label="'+t('فرصت','Time')+'" onchange="tonightLimit=+this.value;offered.clear();tonight()">'+options({'0':t('زمان طبق تنظیمات خانه','Home time range'),'100':t('تا ۱۰۰ دقیقه','Up to 100 min'),'120':t('تا دو ساعت','Up to 2 hours'),'150':t('تا ۱۵۰ دقیقه','Up to 150 min')},String(tonightLimit))+'</select></div>'
 modal(t('امشب چی ببینم؟','Tonight’s shortlist'),box+(chosen.length?'<div class="trio">'+chosen.map(m=>'<button onclick="fromTrio(\''+m[0]+'\')">'+pic(m,false)+'<b dir="auto">'+E(title(m))+'</b><small>'+num(m[2])+' · '+num(m[3])+t(' دقیقه',' min')+' · ★ '+num(m[5])+'</small><small class="accent">'+E(m[4].split(',').map(g=>S.en?g:genres[g]||g).join(' · '))+'</small></button>').join('')+'</div>'+(available.length>3?'<button class="btn" onclick="tonight()">'+t('سه انتخاب دیگر','Next three')+'</button>':''):'<p>'+t('انتخابی مطابق تنظیمات خانه پیدا نشد. زمان یا حال‌وهوا را تغییر بده.','No picks match your home settings. Try a different mood or duration.')+'</p>'))
}
function fromTrio(k){trioBack=dlg.innerHTML;details(k);dlg.scrollTop=0}
function progress(){
 let p=$('#progress')||$('footer .load-note')
 if(!p)return
 let loading=packDone+brokenPacks.length<TOTAL_PACKS
 p.textContent=(loading?t('در حال تکمیل آرشیو · ','Loading catalog · ')+num(Math.floor(packDone/TOTAL_PACKS*100))+'%':brokenPacks.length?t('آرشیو ناقص است. برای تلاش دوباره صفحه را تازه کن.','Partial catalog. Reload to retry.'):t('آرشیو آماده است','Catalog ready'))+' · '+nf(db.size)
}
function openShared(){
 let id=new URLSearchParams(location.search).get('film')
 if(id&&db.has(id)&&!readyFilter){readyFilter=true;details(id)}
}
async function boot(){
 try{if(localStorage.rec3)recent=await new Response(new Blob([bytesOf(localStorage.rec3)]).stream().pipeThrough(new DecompressionStream('gzip'))).json()}catch{persistent=false}
 initFX();head()
 await loadPack(0);packDone=1
 for(let m of Object.values(recent))db.set(m[0],m)
 refreshPool();loaded=true;head();render();openShared()
 if(!persistent)toast(t('ذخیره‌سازی مرورگر فعال نیست.','Browser storage unavailable.'))
 if(S.online&&S.auto&&Date.now()-last>86400000)update()
 for(let i=1;i<TOTAL_PACKS;i++){
  try{await loadPack(i);packDone++;openShared()}catch{brokenPacks.push(i)}
  progress()
 }
 for(let m of Object.values(recent))db.set(m[0],m)
 refreshPool()
 if(page!=='home'){
  const pending=readFilters()
  if(pending&&JSON.stringify(pending)!==JSON.stringify(filters)){toast(t('آرشیو آماده شد؛ اعمال فیلترها را بزن.','Catalog ready. Apply filters.'));return}
  render()
 }
 progress()
}
boot().catch(e=>{console.error(e);main.innerHTML='<div style="padding:10vw;text-align:center"><h2>'+t('اتصال به بانک فیلم‌ها برقرار نشد.','Could not load catalog.')+'</h2><button class="primary" onclick="location.reload()">'+t('تلاش مجدد','Retry')+'</button></div>'})
