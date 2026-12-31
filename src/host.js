'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {fail}=require('./parser')

function readLine() {
  const bytes=[], b=Buffer.alloc(1)
  while(true) {
    let n
    try { n=fs.readSync(0,b,0,1,null) }
    catch(e) {
      if(e.code!=='EAGAIN') throw e
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10)
      continue
    }
    if(!n && !bytes.length) return null
    if(!n || b[0]===10) break
    if(b[0]!==13) bytes.push(b[0])
  }
  return Buffer.from(bytes).toString('utf8')
}
function host(args=[],base=process.cwd()) {
  const root=fs.realpathSync(base)
  function resolve(filename) {
    const parts=filename.split(/[\\/]/)
    if(path.isAbsolute(filename) || !filename || filename.includes(':') || parts.includes('..') || filename.includes('\0'))
      fail('Choose a relative file inside the working folder.')
    let p=root
    for(const part of parts) {
      p=path.join(p,part)
      const entry=fs.lstatSync(p,{throwIfNoEntry:false})
      if(entry?.isSymbolicLink()) fail('Choose a regular file without symbolic links.')
    }
    if(fs.existsSync(p) && !fs.statSync(p).isFile()) fail('Choose a regular file.')
    return p
  }
  return {
    args,
    say(s) { console.log(s) },
    ask(prompt) {
      process.stdout.write(prompt+' ')
      const reply=readLine()
      if(reply===null) fail('I expected an answer, but input ended.')
      return reply
    },
    read(name) {return fs.readFileSync(resolve(name),'utf8')},
    exists(name) {return fs.existsSync(resolve(name))},
    write(name,value,append) {fs.writeFileSync(resolve(name),value,{flag:append?'a':'w'})}
  }
}
module.exports={host,readLine}
