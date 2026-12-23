'use strict'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const root=document.documentElement, page=$('#page'), reader=$('#reader'), source=$('#source'), raw=$('#raw')
const files=new Map(), media=matchMedia('(prefers-color-scheme:dark)')
let prefs={size:19,width:'740',theme:'light',font:'serif',sidebar:true}
let doc, guide, mode='read', art, heads=[], positions=[], matches=[], which=-1, imageID=0, toastTimer, scrollLock
const paths={
 panel:'M5 3h14q3 0 3 3v12q0 3-3 3H5q-3 0-3-3V6q0-3 3-3ZM9 3v18M5 7h1m-1 4h1',
 doc:'M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM14 2v6h6M8 12h8m-8 4h6',
 book:'M12 6c-3-2-6-2.5-10-2v15c4-.5 7 0 10 2 3-2 6-2.5 10-2V4c-4-.5-7 0-10 2v15',
 split:'M5 3h14q3 0 3 3v12q0 3-3 3H5q-3 0-3-3V6q0-3 3-3Zm7 0v18',
 code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
 folder:'M2 18V6a2 2 0 0 1 2-2h5l3 3h7q2 0 2 2v2M2 18l2-7h19l-2.5 8q-.3 1-2 1H4q-2 0-2-2Z',
 find:'M17.5 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5.5 5.5',
 down:'m5 9 7 7 7-7',up:'m5 15 7-7 7 7',close:'M6 6l12 12M6 18 18 6',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',more:'M4 12h.1m7.9 0h.1m7.9 0h.1',
 print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM18 11h.2',
 copy:'M9 8h12v14H9zM5 17H3V2h12v2',
 reload:'M20 10a8.5 8.5 0 1 0-1 7M20 4v6h-6',
 clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6v6l4 2'
}
function icon(name){
 return '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(name==='more'?3.6:1.7)+'"><path d="'+paths[name]+'"/></svg>'
}
all('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon))
all('button[title]').forEach(b=>b.setAttribute('aria-label',b.title))
function el(tag,text,cls){
 let node=document.createElement(tag)
 if(text!=null) node.textContent=text
 if(cls)node.className=cls
 return node
}
function post(kind,value='',extra={}){
 window.webkit.messageHandlers.mdview.postMessage({kind,id:doc?.id||'',value,...extra})
}
function notice(s){
 const t=$('#toast');t.textContent=s;t.hidden=false
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3000)
}
function settings(){
 root.dataset.theme=prefs.theme==='auto'?(media.matches?'dark':'light'):prefs.theme
 root.dataset.font=prefs.font
 root.style.setProperty('--size',prefs.size+'px')
 root.style.setProperty('--width',prefs.width+'px')
 document.body.classList.toggle('noside',!prefs.sidebar)
 $('#size').textContent=prefs.size+' px'
 all('.choices button').forEach(b=>b.classList.toggle('on',Object.keys(b.dataset).some(k=>prefs[k]===b.dataset[k])))
 post('settings',JSON.stringify(prefs),{sidebar:String(prefs.sidebar)})
}
media.addEventListener('change',settings)
function escapeHTML(s){
 return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
}
// Raw HTML stays inert. Math is typeset after parsing so TeX never enters HTML as markup.
const md=new marked.Renderer()
md.html=s=>escapeHTML(s)
md.image=(href,title,alt)=>'<img alt="'+escapeHTML(alt)+'" data-path="'+escapeHTML(href)+'">'
md.link=(href,title,label)=>'<a href="#" data-link="'+escapeHTML(href)+'">'+label+'</a>'
md.code=(s,lang)=>'<pre><code data-lang="'+escapeHTML((lang||'').split(/\s/)[0])+'">'+escapeHTML(s)+'</code></pre>\n'
marked.use({extensions:[{
 name:'formula',level:'inline',start(s){return s.indexOf('$')},
 tokenizer(s){
   let m=/^\$\$([\s\S]+?)\$\$/.exec(s)||/^\$(?![\s$])((?:\\.|[^$\\\n])+?)\$(?!\d)/.exec(s)
   if(m)return {type:'formula',raw:m[0],tex:m[1],display:m[0].startsWith('$$')}
 },
 renderer(t){return '<span class="tex" data-display="'+t.display+'">'+escapeHTML(t.tex)+'</span>'}
}]})
function highlight(code,lang){
 try{
  if(code.length<130000 && lang && hljs.getLanguage(lang))
    return hljs.highlight(code,{language:lang,ignoreIllegals:true}).value
 }catch{}
 return escapeHTML(code)
}
function render(){
 const text=doc.text
 raw.innerHTML=highlight(text,'markdown')
 try{
   page.innerHTML=marked.parse(text,{renderer:md,gfm:true,mangle:false,headerIds:false})
 }catch(error){
   page.replaceChildren(el('pre',text));notice('Formatting unavailable. Showing plain text.')
 }
 if(doc.id==='guide'){art ||= landscape();page.prepend(art)}
 if(!text.trim())page.replaceChildren(el('p','This file is empty.','fallback'))
 all('#page .tex').forEach(t=>{
   const math=t.textContent
   try{katex.render(math,t,{displayMode:t.dataset.display==='true',throwOnError:false,trust:false,maxSize:24,maxExpand:800,strict:'ignore'})}catch{t.textContent=math}
 })
 all('#page a').forEach(a=>a.title=a.dataset.link)
 all('#page img').forEach(img=>{
   const path=img.dataset.path, remote=/^https?:\/\//i.test(path)
   const fallback=el(remote?'a':'span',img.alt||path,'fallback')
   fallback.title=path
   if(remote){fallback.dataset.link=path;fallback.href='#';fallback.append(' ↗')}
   img.after(fallback);img.onload=()=>fallback.remove()
   if(!remote){
     img.id='picture'+(++imageID)
     if(/^data:image\/(png|jpeg|webp|gif);base64,/i.test(path))img.src=path
     else post('image',path,{token:img.id})
   }
 })
 all('#page pre>code').forEach(code=>{
   const lang=code.dataset.lang||'', str=code.textContent
   const bar=el('div',null,'codehead'), copy=el('button')
   copy.innerHTML=icon('copy')+'Copy'
   copy.onclick=()=>{post('copy',str);copy.textContent='Copied';setTimeout(()=>copy.innerHTML=icon('copy')+'Copy',1250)}
   bar.append(el('span',lang||'Plain text'),copy)
   code.before(bar);code.innerHTML=highlight(str,lang)
 })
 all('#page table').forEach(t=>{let wrap=el('div',null,'tablewrap');t.before(wrap);wrap.append(t)})
 const words=(text.match(/\S+/g)||[]).length
 $('#count').textContent=words.toLocaleString()+(words===1?' word':' words')
 $('#duration').textContent=Math.max(1,Math.ceil(words/220))+' min read'
 heads=all('#page h1,#page h2,#page h3,#page h4,#page h5,#page h6')
 const outline=$('#outline'),slugger=new marked.Slugger()
 outline.replaceChildren()
 const depth=heads.reduce((min,h)=>Math.min(min,+h.tagName[1]),6)
 const starts=[...text.matchAll(/^ {0,3}#{1,6}[ \t]+|^.+\n(?:=+|-+)\s*$/gm)].map(m=>m.index)
 heads.forEach((h,i)=>{
   h.id='h-'+slugger.slug(h.textContent)
   const title=h.textContent||'Untitled'
   const b=el('button')
   b.append(el('span',title));b.title=title
   b.style.paddingLeft=(27+Math.min(4,+h.tagName[1]-depth)*12)+'px'
   b.onclick=()=>jump(i)
   outline.append(b)
 })
 if(!heads.length)outline.append(el('small','No headings in this file'))
 positions=heads.map((h,i)=>(starts[i]??0)/Math.max(1,text.length))
}
function view(){return mode==='source'?source:reader}
function fraction(p){return p.scrollTop/Math.max(1,p.scrollHeight-p.clientHeight)}
function scrollToFraction(p,f){p.scrollTop=f*Math.max(0,p.scrollHeight-p.clientHeight)}
function progress(){
 const p=view(), f=fraction(p),pct=Math.min(100,Math.max(0,Math.round(f*100)))
 $('#pct').textContent=pct+'%';$('progress').value=pct
 if(doc)doc.pos=f
 let i=0
 if(pct===100)i=heads.length-1
 else if(mode==='source'){while(i+1<positions.length&&positions[i+1]<=f)i++}
 else{const top=p.getBoundingClientRect().top+58;while(i+1<heads.length&&heads[i+1].getBoundingClientRect().top<=top)i++}
 const b=$('#outline').children[i],prev=$('#outline .current')
 if(b!==prev){
   prev?.classList.remove('current')
   if(b?.tagName==='BUTTON'){
     b.classList.add('current')
     const nav=$('#outline'),y=b.getBoundingClientRect().top-nav.getBoundingClientRect().top
     if(y<0)nav.scrollTop+=y
     else if(y+33>nav.clientHeight)nav.scrollTop+=y+33-nav.clientHeight
   }
 }
}
for(const pane of [reader,source]){
 pane.onscroll=()=>{
   if(mode==='split' && scrollLock!==pane){
     const other=pane===reader?source:reader
     scrollLock=other;scrollToFraction(other,fraction(pane))
     requestAnimationFrame(()=>scrollLock=null)
   }
   if(pane===view()) progress()
 }
}
new ResizeObserver(progress).observe(page)
function jump(i){
 if(i<0)return
 if(i===0 && (heads[0]===page.firstElementChild || doc.id==='guide')){view().scrollTop=0;return}
 if(mode==='source'){
   const line=raw.querySelectorAll('.hljs-section')[i]
   if(line)source.scrollTop+=line.getBoundingClientRect().top-source.getBoundingClientRect().top-34
   else source.scrollTop=positions[i]*raw.scrollHeight
 }
 else reader.scrollTop+=heads[i].getBoundingClientRect().top-reader.getBoundingClientRect().top-34
 progress()
}
function anchor(s){
 try{s=decodeURIComponent(s)}catch{}
 const i=heads.findIndex(h=>h.id==='h-'+s||h.textContent===s)
 if(i>=0)jump(i);else if(!s)view().scrollTop=0;else notice('Heading not found')
}
function setMode(name,pos=fraction(view())){
 mode=name;root.dataset.mode=name
 all('#modes button').forEach(b=>{b.classList.toggle('on',b.dataset.act===name);b.setAttribute('aria-pressed',String(b.dataset.act===name))})
 scrollToFraction(source,pos);scrollToFraction(reader,pos);progress()
 if(!$('#find').hidden)search()
}
function list(){
 const box=$('#files');box.replaceChildren()
 for(let f of files.values()){
   const item=el('div',null,'file'+(f===doc?' selected':''))
   const b=el('button'),close=el('button')
   b.innerHTML=icon('doc');b.append(el('span',f.name));b.title=f.path||f.name
   b.onclick=()=>select(f)
   close.innerHTML=icon('close');close.title='Close '+f.name
   close.onclick=()=>closeFile(f)
   item.append(b,close);box.append(item)
 }
 const selected=$('#files .selected')
 if(selected){
   const dy=selected.getBoundingClientRect().top-box.getBoundingClientRect().top
   if(dy<0)box.scrollTop+=dy
   else if(dy+selected.offsetHeight>box.clientHeight)box.scrollTop+=dy+selected.offsetHeight-box.clientHeight
 }
}
function select(f,updated=false){
 if(!updated)dismiss()
 doc=f;files.set(f.id,f);post('active')
 $('#filename').textContent=f.name;$('#filename').title=f.path||f.name
 for(const cmd of ['reveal','reload'])$('[data-act="'+cmd+'"]').disabled=f.id==='guide'
 const pos=f.pos||0
 list();render();setMode(mode,pos)
 if(f.anchor){anchor(f.anchor);f.anchor=''}
 if(!updated)view().focus({preventScroll:true})
}
function closeFile(f){
 files.delete(f.id);post('forget','',{id:f.id})
 if(!files.size){if(f.id==='guide')post('quit');else select(guide)}
 else if(f===doc)select([...files.values()].pop())
 else list()
}
function clearMarks(){
 for(const mark of matches){
   const parent=mark.parentNode
   if(parent){mark.replaceWith(document.createTextNode(mark.textContent));parent.normalize()}
 }
 matches=[];which=-1;$('#hits').textContent=''
}
function search(){
 clearMarks()
 const q=$('#find input').value
 if(!q)return
 const tree=document.createTreeWalker(view(),NodeFilter.SHOW_TEXT)
 const nodes=[]
 while(tree.nextNode())if(!tree.currentNode.parentElement.closest('.codehead,.katex-mathml'))nodes.push(tree.currentNode)
 const re=new RegExp(q.replace(/[.*+?^$()|[\]\\]/g,'\\$&'),'gi')
 for(const node of nodes){
   const str=node.data,frag=document.createDocumentFragment()
   let prev=0
   for(const m of str.matchAll(re)){
     const mark=el('mark',m[0])
     frag.append(str.slice(prev,m.index),mark);matches.push(mark)
     prev=m.index+m[0].length
     if(matches.length>=3000)break
   }
   if(prev){frag.append(str.slice(prev));node.replaceWith(frag)}
   if(matches.length>=3000)break
 }
 move(1)
}
function move(dir){
 if(!matches.length){$('#hits').textContent='No results';return}
 matches[which]?.classList.remove('hit')
 which=(which+dir+matches.length)%matches.length
 const cur=matches[which];cur.classList.add('hit');const p=view()
 p.scrollTop+=cur.getBoundingClientRect().top-p.getBoundingClientRect().top-p.clientHeight/2
 const wide=cur.closest('.tablewrap,pre code')
 if(wide)wide.scrollLeft+=cur.getBoundingClientRect().left-wide.getBoundingClientRect().left-wide.clientWidth/2
 $('#hits').textContent=(which+1)+' / '+matches.length+(matches.length===3000?'+':'')
}
function dismiss(){
 all('.popover').forEach(p=>p.hidden=true)
 clearMarks()
}
function action(name){
 if(['style','more','find'].includes(name)){
   const p=$('#'+name),show=p.hidden||name==='find'
   dismiss();p.hidden=!show
   if(name==='find'){$('#find input').focus();$('#find input').select();search()}
   return
 }
 if(['plus','minus','reset'].includes(name)){
   const f=fraction(view())
   prefs.size=name==='reset'?19:Math.max(14,Math.min(32,prefs.size+(name==='plus'?1:-1)))
   settings();scrollToFraction(view(),f);return
 }
 if(name==='prev'||name==='next'){if($('#find').hidden)action('find');else move(name==='next'?1:-1);return}
 dismiss()
 switch(name){
  case 'read':case 'source':case 'split':setMode(name);view().focus({preventScroll:true});break
  case 'sidebar':prefs.sidebar=!prefs.sidebar;settings();break
  case 'collapse':$('#outline').hidden=!$('#outline').hidden;$('[data-act=collapse]').innerHTML=icon($('#outline').hidden?'up':'down');break
  case 'copy':post('copy',doc.text);notice('Markdown copied');break
  case 'close':closeFile(doc);break
  case 'guide':select(guide);break
  case 'forward':case 'back':{
    const a=[...files.values()];select(a[(a.indexOf(doc)+(name==='forward'?1:-1)+a.length)%a.length]);break
  }
  case 'reload':case 'reveal':if(doc.id!=='guide')post(name);break
  case 'print':case 'open':post(name);break
 }
}
$('#find input').oninput=search
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){dismiss();view().focus({preventScroll:true})}
 if(e.key==='Enter'&&!$('#find').hidden){e.preventDefault();move(e.shiftKey?-1:1)}
 if(e.metaKey&&e.key==='+'){e.preventDefault();action('plus')}
})
document.addEventListener('mousedown',e=>{if(!e.target.closest('.popover,[data-act],#page,#raw'))dismiss()})
document.addEventListener('click',e=>{
 const b=e.target.closest('button'),a=e.target.closest('a')
 if(a){
   e.preventDefault()
   let path=a.dataset.link||''
   if(path.startsWith('#'))anchor(path.slice(1));else post('link',path,{anchor:path.split('#')[1]||''})
 }else if(b?.dataset.act)action(b.dataset.act)
 else if(b?.closest('.choices')){
   const f=fraction(view());Object.assign(prefs,b.dataset);settings();scrollToFraction(view(),f)
 }else if(!e.target.closest('.popover') && $('#find').hidden)dismiss()
})
window.receive=(kind,data)=>{
 switch(kind){
 case 'init':
   try{Object.assign(prefs,JSON.parse(data.settings))}catch{}
   settings()
   guide={name:'Welcome.md',id:'guide',text:data.text};select(guide);break
 case 'file':{
   const existing=files.get(data.id)
   if(existing)data.pos=existing.pos
   select(data,data.update);break
 }
 case 'command':action(data.name);break
 case 'notice':notice(data.text);break
 case 'image':{const img=document.getElementById(data.token);if(img)img.src=data.url;break}
 }
}
post('ready')
