#!/usr/bin/env node
'use strict'

const fs=require('node:fs')
const path=require('node:path')
const readline=require('node:readline')
const {Session,check,library,show}=require('../src/runtime')
const {host,readLine}=require('../src/host')
const {executable}=require('../tools/bundle')
const {version}=require('../package.json')
const root=path.resolve(__dirname,'..')
const read=p=>fs.readFileSync(p,'utf8')
const say=s=>console.log(s)
const explain=e=>e.explain?.()||e.message
const error=e=>{console.error(explain(e));process.exitCode=1}
const usage='Kindly '+version+"\n  kindly                           Start an interactive terminal\n  kindly new hello                 Create hello/main.kindly with a test\n  kindly run [file.kindly] [-- …]  Run a file, default main.kindly\n  kindly file.kindly               Run a script directly\n  kindly eval 'say 2 plus 3'       Try a line\n  kindly check [file.kindly]       Check syntax, functions and call counts\n  kindly test [file.kindly]        Run test blocks only\n  kindly build [file.kindly]       Bundle into one executable Node.js file\n  kindly guide [topic]             Read the manual, or use guide list\n  kindly examples [name]           List or print examples\n  kindly example name              Run an example\n  kindly --version                 Show the version"
const starter='set scores to [40, 90, 70, 90]\nsort scores highest first\nsay "Top three", take(scores, 3)\n\ntest "scores go from highest to lowest"\n  set scores to [2, 10, 4]\n  sort scores highest first\n  expect scores is [10, 4, 2]\nend\n'
const examples=()=>fs.readdirSync(path.join(root,'examples')).filter(p=>p.endsWith('.kindly')).map(p=>p.slice(0,-7)).sort()
function example(name) {
  if(!examples().includes(name)) throw Error('Choose a program from kindly examples.')
  return path.join(root,'examples',name+'.kindly')
}
function guide(name='start') {
  const topics=['start','sorting','language','files','testing','terminal','std','examples']
  if(name==='list') return say(topics.join('   '))
  if(name==='examples') return say(examples().join('\n'))
  if(name==='std') {
    let group=''
    for(const f of library.values()) {
      if(group!==f.group) {group=f.group; say('\n'+group)}
      say('  '+f.signature.padEnd(32)+f.description)
    }
    return
  }
  if(library.has(name)) {
    const f=library.get(name)
    return say(f.signature+'\n'+f.description+'\n\n  say '+f.example)
  }
  if(!topics.includes(name)) throw Error('Try kindly guide list, or kindly guide followed by a function name.')
  say(read(path.join(root,'docs','guide',name+'.md')).trim())
}
function repl() {
  const io=host(), tty=process.stdin.isTTY && process.stdout.isTTY
  let session=new Session(io), history=[], lines=[], depth=0
  const prompt=()=>depth?'   ...  ':'kindly> '
  function line(input) {
    const v=input.trim()
    try {
      if(v==='.exit' || v==='.quit') return false
      if(v==='.cancel') {lines=[]; depth=0; return true}
      if(!depth && v.startsWith('.')) {
        const [command,...rest]=v.split(/\s+/), arg=rest.join(' ')
        switch(command) {
          case '.help': say('.guide sorting   .guide std   .examples   .example leaderboard\n.vars   .save file.kindly   .load file.kindly   .reset   .cancel   .exit'); break
          case '.guide': guide(arg||'start'); break
          case '.examples': guide('examples'); break
          case '.example': say(read(example(arg))); break
          case '.vars': for(const [k,x] of session.global.vars) say(k+' = '+show(x)); break
          case '.reset': session=new Session(io); history=[]; break
          case '.save':
            if(!arg.endsWith('.kindly')) throw Error('Choose a new file ending in .kindly.')
            fs.writeFileSync(arg,history.join('\n')+'\n',{flag:'wx'}); say('Saved '+arg); break
          case '.load': {
            const code=read(arg)
            session.run(code,arg)
            history.push(code.trimEnd()); break
          }
          default: throw Error('Try .help for terminal commands.')
        }
        return true
      }
      if(!v && !depth) return true
      lines.push(input)
      if(/^(?:if|for|while|repeat|to|test)\b/i.test(v)) depth++
      if(/^end(?:\s*#.*)?$/i.test(v) && depth>0) depth--
      if(depth) return true
      const program=lines.join('\n')
      lines=[]
      session.run(program,'<terminal>',true)
      history.push(program)
    } catch(e) {console.error(explain(e))}
    return true
  }
  if(!tty) {
    let v
    while((v=readLine())!==null && line(v)) {}
    if(depth) error(Error('Add “end” to finish this block.'))
    return
  }
  say('Kindly '+version+'   ·   .help for commands   ·   .exit to leave')
  const rl=readline.createInterface({input:process.stdin,output:process.stdout,prompt:prompt()})
  rl.on('line',v=>{
    rl.pause()
    process.stdin.setRawMode(false)
    const more=line(v)
    if(!more) return rl.close()
    process.stdin.setRawMode(true)
    rl.resume()
    rl.setPrompt(prompt())
    rl.prompt()
  })
  rl.on('SIGINT',()=>{lines=[];depth=0;say('');rl.setPrompt(prompt());rl.prompt()})
  rl.prompt()
}
function main(argv) {
  let [verb,...args]=argv
  if(!verb || verb==='terminal' || verb==='repl') return repl()
  if(verb==='--version'||verb==='-V') return say('Kindly '+version)
  if(['-h','--help','help'].includes(verb)) return say(usage)
  if(verb==='guide') return guide(args[0])
  if(verb==='examples') return args.length?say(read(example(args[0]))):guide('examples')
  if(verb==='new') {
    if(args.length!==1) throw Error('Try kindly new hello.')
    fs.mkdirSync(args[0])
    fs.writeFileSync(path.join(args[0],'main.kindly'),starter,{flag:'wx'})
    return say('Created '+path.join(args[0],'main.kindly')+'. Enter that folder and run kindly test, then kindly run.')
  }
  if(verb.endsWith('.kindly')) {args.unshift(verb);verb='run'}
  if(!['run','check','test','build','example','eval'].includes(verb)) throw Error(usage)
  const file=verb==='example'?example(args.shift()):verb==='eval'?'<command>':
    args.length && args[0]!=='--' && args[0]!=='-o'?args.shift():'main.kindly'
  if(args[0]==='--') args.shift()
  const source=verb==='eval'?args.shift():file==='-'?fs.readFileSync(0,'utf8'):read(file)
  if(typeof source!=='string') throw Error('Give kindly eval a quoted instruction.')
  const session=new Session(host(args))
  if(verb==='check') {check(source,file);return say('Checked '+file+'.')}
  if(verb==='test') {
    const reports=session.tests(source,file)
    if(!reports.length) throw Error('No tests found. Add a test "name" block.')
    for(const r of reports) say((r.passed?'PASS ':'FAIL ')+r.name+(r.passed?'':'\n'+explain(r.error)))
    const passed=reports.filter(r=>r.passed).length
    say(passed+' of '+reports.length+' passed.')
    if(passed!==reports.length) process.exitCode=1
    return
  }
  if(verb==='build') {
    check(source,file)
    const out=args.length===0?path.basename(file,'.kindly')+'.cjs':
      args[0]==='-o' && args.length===2?args[1]:null
    if(!out) throw Error('Try kindly build main.kindly -o hello.cjs')
    fs.writeFileSync(out,executable(source,path.basename(file)),{flag:'wx',mode:0o755})
    return say('Built '+out+'. Run it with Node.js 18 or newer.')
  }
  session.run(source,file,verb==='eval')
}
try {main(process.argv.slice(2))} catch(e) {error(e)}
