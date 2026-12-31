'use strict'
const {Session,check,library}=kindlyLoad('./runtime')
const $=id=>document.getElementById(id)
const source=$('source'), log=$('log'), command=$('command')
const make=(tag,value,cls='')=>{
  const el=document.createElement(tag)
  el.textContent=value
  el.className=cls
  return el
}
let current='', file='', dirty=false, counter=0, session, prior=[], pos=0
const files=new Map()
function status(message,cls='') {
  $('status').textContent=message
  $('status').className=cls
}
function clear() {log.replaceChildren();counter=0}
function print(s,cls='') {
  if(++counter>2000) {
    if(counter===2001) log.append(make('div','Output limited to 2,000 lines. Clear to continue.','info'))
    return
  }
  log.append(make('div',s.length>30000?s.slice(0,30000)+'…':s||'\u00a0',cls))
  log.scrollTop=log.scrollHeight
}
const io={
  say:print,
  ask(question) {
    const answer=window.prompt(question)
    if(answer===null) throw Error('Input canceled.')
    print(question+' '+answer,'cmd')
    return answer
  },
  read(k) {if(!files.has(k)) throw Error('No file named '+k+' in this tab.');return files.get(k)},
  exists:k=>files.has(k),
  write(k,v,append) { files.set(k,(append?files.get(k)||'':'')+v) }
}
function problem(e) {
  print(e.explain?.()||e.message,'err')
  status(e.at?'Check line '+e.at.line:'Check output','bad')
}
function run(test=false) {
  clear()
  session=new Session(io,300000)
  const start=performance.now()
  try {
    if(test) {
      const results=session.tests(source.value,file)
      if(!results.length) {
        print('Add a test block to this file.\n\ntest "adding"\n  expect 2 plus 2 is 4\nend','info')
        status('No tests')
        return
      }
      for(const t of results) {
        print((t.passed?'✓ ':'× ')+t.name,t.passed?'cmd':'err')
        if(!t.passed) print(t.error.explain?.()||t.error.message,'err')
      }
      const n=results.filter(t=>t.passed).length
      status(n+' of '+results.length+' passed',n===results.length?'ok':'bad')
    } else {
      session.run(source.value,file)
      if(!counter) print('Finished. Use say to show a result.','info')
      status('✓  Finished in '+Math.max(1,Math.round(performance.now()-start))+' ms','ok')
    }
  } catch(e) {problem(e)}
}
function terminal(input) {
  const v=input.trim()
  if(!v) return
  prior.push(v); pos=prior.length
  print('› '+v,'cmd')
  if(v==='.clear') return clear()
  if(v==='.help') return print('Try a line like say 3 plus 4, or type a variable name.\n.vars  ·  .files  ·  .clear  ·  .run  ·  .guide\nUse the editor for blocks.','info')
  if(v==='.guide') return manual()
  if(v==='.files') return print([...files.keys()].join('\n')||'No files in this tab.','info')
  if(v==='.vars') return print([...session.global.vars.keys()].join(', ')||'No variables yet.','info')
  if(v==='.run') return run()
  try {session.run(v,'terminal',true);status('✓  Ready','ok')}
  catch(e) { problem(e) }
}
const keywords=new Set('set let be to say print show if then else end sort by descending ascending highest lowest largest smallest first keep where map for each in while repeat times return give back add is not greater less than at least most and or plus minus divided multiplied modulo yes no true false nothing ask into test expect append write break continue contains starts ends with'.split(' '))
function highlight() {
  const s=source.value
  $('numbers').textContent=Array.from({length:s.split('\n').length},(_,i)=>i+1).join('\n')
  const fragments=document.createDocumentFragment()
  const regex=/#.*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|[\p{L}_][\p{L}\p{M}\d_]*|\d+(?:\.\d+)?/gu
  let last=0
  for(const match of s.matchAll(regex)) {
    const w=match[0], start=match.index
    fragments.append(s.slice(last,start))
    const cls=w[0]==='#'?'comment':/^["']/.test(w)?'str':/^\d/.test(w)?'num':
      s[start+w.length]==='('?'fn':keywords.has(w.toLowerCase())?'kw':''
    fragments.append(cls?make('span',w,cls):w)
    last=start+w.length
  }
  fragments.append(s.slice(last)+'\n')
  $('color').replaceChildren(fragments)
  $('filename').textContent=file+(dirty?' •':'')
  sync()
}
function sync() {
  $('color').style.transform='translate('+-source.scrollLeft+'px,'+-source.scrollTop+'px)'
  $('numbers').style.transform='translateY('+-source.scrollTop+'px)'
  const part=source.value.slice(0,source.selectionStart)
  $('cursor').textContent='Ln '+part.split('\n').length+'   Col '+(part.length-part.lastIndexOf('\n'))
}
function mayReplace(){return !dirty || confirm('Discard changes to '+file+'? Save first to keep a copy.')}
function load(name,code,title,note,category,key='') {
  file=name;current=key;dirty=false
  $('title').textContent=title
  $('note').textContent=note
  $('category').textContent=category
  source.value=code
  source.setSelectionRange(0,0)
  source.scrollTop=source.scrollLeft=0
  highlight();clear()
  session=new Session(io,300000)
  status('Ready')
  $('side').classList.remove('open')
  render()
}
function recipe(p) {
  if(mayReplace()) load(p.name+'.kindly',p.code,p.title,p.note,p.category,p.name)
}
function render() {
  const q=$('filter').value.trim().toLowerCase()
  const list=$('list')
  list.replaceChildren()
  let count=0, section=''
  for (const p of recipes) {
    if(![p.name,p.title,p.category,p.note].join(' ').toLowerCase().includes(q)) continue
    if(section!==p.category) list.append(make('h3',section=p.category))
    const b=make('button',p.title)
    b.setAttribute('aria-current',current===p.name)
    b.onclick=()=>recipe(p)
    list.append(b)
    count++
  }
  if(!count) list.append(make('p','No matches. Try “sort”.'))
  $('total').textContent=count
}
function manual(topic='Start') {
  const page=$('page'), topics=$('topics')
  topics.replaceChildren();page.replaceChildren()
  for(const name of [...Object.keys(guides),'Library']) {
    const b=make('button',name,topic===name?'active':'')
    b.onclick=()=>manual(name)
    topics.append(b)
  }
  if(topic==='Library') {
    let group=''
    for(const f of library.values()) {
      if(group!==f.group) page.append(make('h2',group=f.group))
      page.append(make('h3',f.signature),make('p',f.description),make('pre','say '+f.example))
    }
  } else {
    guides[topic].split(/^\x60\x60\x60\w*\s*$/gm).forEach((text,i)=>{
      if(i%2) page.append(make('pre',text.trim()))
      else for(const row of text.trim().split('\n')) if(row.trim())
        page.append(make(row.startsWith('#')?'h2':'p',row.replace(/^#+ /,'').replaceAll('\x60','')))
    })
  }
  page.scrollTop=0
  if(!$('manual').open) $('manual').showModal()
}
$('guide').onclick=()=>manual()
$('close').onclick=()=>$('manual').close()
$('filter').oninput=render
$('new').onclick=()=>{
  if(mayReplace()) {load('main.kindly','','New program','Start with say "Hello!" and press Run.','Workspace');source.focus()}
}
$('open').onclick=()=>{if(mayReplace()) $('filepick').click()}
$('filepick').onchange=async e=>{
  const f=e.target.files[0]
  if(!f) return
  e.target.value=''
  if(f.size>500000) return alert('Choose a script under 500 KB.')
  load(f.name,await f.text(),f.name,'Press Run when you’re ready.','Local file')
}
$('savefile').onclick=()=>{
  const a=make('a','')
  a.href=URL.createObjectURL(new Blob([source.value],{type:'text/plain;charset=utf-8'}))
  a.download=file.endsWith('.kindly')?file:file+'.kindly'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  dirty=false;highlight()
}
$('run').onclick=()=>run()
$('tests').onclick=()=>run(true)
$('clear').onclick=clear
$('help').onclick=()=>terminal('.help')
$('prompt').onsubmit=e=>{e.preventDefault();terminal(command.value);command.value=''}
command.onkeydown=e=>{
  if(!['ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault()
  pos=Math.max(0,Math.min(prior.length,pos+(e.key==='ArrowUp'?-1:1)))
  command.value=prior[pos]||''
}
source.oninput=()=>{dirty=true;highlight();status('Edited')}
source.onscroll=sync
source.onkeydown=e=>{
  if(e.key==='Tab') {
    e.preventDefault()
    source.setRangeText('  ',source.selectionStart,source.selectionEnd,'end')
    source.oninput()
  }
}
document.addEventListener('selectionchange',sync)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') $('side').classList.remove('open')
  if(!$('manual').open && (e.metaKey||e.ctrlKey) && e.key==='Enter') {e.preventDefault();run()}
})
$('recipes').onclick=()=>$('side').classList.toggle('open')
document.addEventListener('click',e=>{
  if(!e.target.closest('#side,#recipes')) $('side').classList.remove('open')
})
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
recipe(recipes.find(p=>p.name==='leaderboard'))
run()
