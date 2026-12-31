'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')

// Test the shipped scripts against a small in-memory DOM substitute, offline.
const html=fs.readFileSync(path.join(__dirname,'../Kindly.html'),'utf8')
function studio() {
  class Element {
    constructor() {
      this.style={}
      this.classList={remove(){},toggle(){}}
      this.children=[]
      this.value=this.textContent=''
      this.scrollLeft=this.scrollTop=this.selectionStart=0
    }
    append(...items){this.children.push(...items)}
    replaceChildren(...items){this.children=items}
    setAttribute(k,v){this[k]=v}
    setSelectionRange(x){this.selectionStart=x}
    showModal(){this.open=true}
    close(){this.open=false}
    focus(){}
  }
  const nodes=new Map([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Element()]))
  const get=id=>nodes.get(id)
  const document={getElementById:get,createElement:()=>new Element(),createDocumentFragment:()=>new Element(),addEventListener(){}}
  const context=vm.createContext({document,window:{addEventListener(){},prompt:()=>'Jo'},performance,confirm:()=>true})
  for(const [,s] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(s,context,{timeout:3000})
  return {get,output:()=>get('log').children.map(e=>e.textContent).join('\n')}
}
test('Studio executes the welcome example and keeps its variables',()=>{
  const {get,output}=studio()
  assert.match(output(),/1\. Ada · 96/)
  get('command').value='players[1].name'
  get('prompt').onsubmit({preventDefault(){}})
  assert.ok(output().endsWith('Ada'))
  get('source').value='say 3 plus 1'
  get('source').oninput()
  get('run').onclick()
  assert.equal(output(),'4')
})
test('Studio cookbook, tests, guide and errors',()=>{
  const {get,output}=studio()
  get('filter').value='temperatures'
  get('filter').oninput()
  get('list').children[1].onclick()
  get('tests').onclick()
  assert.match(get('status').textContent,/2 of 2/)
  get('guide').onclick()
  assert.ok(get('manual').open)
  get('topics').children.at(-1).onclick()
  assert.equal(get('page').children.filter(el=>el.textContent.startsWith('say ')).length,66)
  get('new').onclick()
  get('source').value='say 2 / 0'
  get('run').onclick()
  assert.match(output(),/main.kindly:1:/)
})
