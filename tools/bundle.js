'use strict'
const fs=require('node:fs')
const path=require('node:path')

// Wrap the same CommonJS modules for the terminal and offline browser.
function bundle(includeHost=false) {
  const files=['parser','library','runtime']
  if(includeHost) files.push('host')
  const modules=files.map(name=>{
    const code=fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8')
    return '"./'+name+'":function(module,require){\n'+code+'\n}'
  })
  return 'const kindlyLoad = (()=>{\nconst modules={\n'+modules.join(',\n')+
    '\n},cache=new Map();\nfunction load(key){\n'+
    (includeHost?'if(key.startsWith("node:"))return require(key);\n':'')+
    'if(!cache.has(key)){const m={exports:{}};modules[key](m,load);cache.set(key,m.exports)}\n'+
    'return cache.get(key)}\nreturn load})()\n'
}
function executable(source,file) {
  return '#!/usr/bin/env node\n"use strict";\n'+bundle(true)+
    'const {Session}=kindlyLoad("./runtime"),{host}=kindlyLoad("./host");\n'+
    'try{new Session(host(process.argv.slice(2))).run('+JSON.stringify(source)+','+JSON.stringify(file)+
    ')}catch(e){console.error(e.explain?.()||e.message);process.exitCode=1}\n'
}
module.exports={bundle,executable}
