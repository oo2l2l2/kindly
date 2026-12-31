'use strict'
// Regenerate the reference, cookbook and self-contained offline Studio.
const fs=require('node:fs')
const path=require('node:path')
const {bundle}=require('./bundle')
const {library}=require('../src/runtime')
const {version}=require('../package.json')
const read=p=>fs.readFileSync(p,'utf8')
const save=(p,s)=>fs.writeFileSync(p,s)
process.chdir(path.join(__dirname,'..'))
let std='# Standard library\n\nUse any of these '+library.size+' functions directly. For a worked example type `kindly guide` followed by the function name. Library functions return new values and leave the arguments intact.\n'
let group=''
for(const f of library.values()) {
  if(group!==f.group) std+='\n## '+(group=f.group)+'\n'
  std+='\n### `'+f.signature+'`\n\n'+f.description+'\n\n```kindly\nsay '+f.example+'\n```\n'
}
save('docs/guide/std.md',std)
const order=['Sorting','Basics','Text','Tools','Numbers','Play']
const recipes=fs.readdirSync('examples').filter(p=>p.endsWith('.kindly')).map(file=>{
  const [head,note,...lines]=read('examples/'+file).trimEnd().split(/\r?\n/)
  const [category,title]=head.slice(2).split(' | ')
  return {name:file.slice(0,-7),title,category,note:note.slice(2),code:lines.join('\n')}
}).sort((a,b)=>order.indexOf(a.category)-order.indexOf(b.category) ||
  Number(b.name==='leaderboard')-Number(a.name==='leaderboard')||a.title.localeCompare(b.title,'en'))
let cookbook='# Cookbook\n\nChoose one of '+recipes.length+' recipes. `kindly examples leaderboard` shows the code. `kindly example leaderboard` runs it. The journal example appends a note to disk. The text sorter creates a new output file if input exists. Run them in a practice folder.\n'
group=''
for(const p of recipes) {
  if(group!==p.category) cookbook+='\n## '+(group=p.category)+'\n\n'
  cookbook+='- ['+p.title+']('+p.name+'.kindly) · '+p.note+'\n'
}
save('examples/README.md',cookbook)
const guides={}
for(const name of ['Start','Sorting','Language','Files','Testing','Terminal'])
  guides[name]=read('docs/guide/'+name.toLowerCase()+'.md')
const data='const recipes='+JSON.stringify(recipes)+', guides='+JSON.stringify(guides)+';'
let studio=read('studio/template.html').replace('Kindly 0.1.0','Kindly '+version)
for(const [key,v] of Object.entries({STYLE:read('studio/style.css'),BUNDLE:bundle(),DATA:data,APP:read('studio/app.js')}))
  studio=studio.replace('/* '+key+' */',()=>v.replace(/<\/script/gi,'<\\/script'))
save('Kindly.html',studio)
console.log('Built Kindly.html and guides with '+recipes.length+' examples and '+library.size+' functions.')
