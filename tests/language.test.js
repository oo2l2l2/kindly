'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {Session,library,check,KindlyError}=require('../src/runtime')
const {sortBy}=require('../src/library')
const examples=path.join(__dirname,'..','examples')
const read=p=>fs.readFileSync(p,'utf8')
function run(source,env={}) {
  const log=[],files=new Map([['notes.txt','text']])
  const s=new Session({say:v=>log.push(v),ask:()=>'Rome',read:k=>files.get(k),
    exists:k=>files.has(k),write:(k,v,a)=>files.set(k,(a?files.get(k)||'':'')+v),...env})
  s.run(source,'example.kindly')
  return log.join('\n')
}
const cases=[
  ['math','say 2 plus 4 multiplied by 5 minus 10 divided by 2','17'],
  ['logic','say not 2 is 3 and 7 is at least 5 or false','true'],
  ['skip right branch','say false and missing > 0, true or missing','false true'],
  ['literals','say "x # y", nothing, yes, no # comment','x # y nothing true false'],
  ['unicode','set café to "🍊λ"\nsay café[1], count(café)','🍊 2'],
  ['escaped quotes',"say 'it\\'s \"ok\"'",'it\'s "ok"'],
  ['nested lists','say [[1],\n [3,4],][2][1]','3'],
  ['record comparison','say {x:[1], y:2} is {y:2,x:[1]}','true'],
  ['dynamic keys','set r to {"full name":"Ali"}\nsay r["full name"]','Ali'],
  ['natural order','say sorted(["x10","x1","x2"])','["x1","x2","x10"]'],
  ['stable ties','set a to [{k:"a", i:1},{k:"A", i:2}]\nsort a by k descending\nsay column(a,"i")','[1,2]'],
  ['multiple keys','set a to [{n:"Jo",s:2},{n:"Bea",s:2},{n:"A",s:1}]\nsort a by s descending then by n\nsay column(a,"n")','["Bea","Jo","A"]'],
  ['filter then map','set a to range(1,6)\nkeep a where it modulo 2 is 0\nmap a to it + index\nsay a','[3,6,9]'],
  ['preserve aliases','set a to [3,2]\nset b to a\nsort b\nadd 8 to b\nsay a, b','[3,2] [2,3,8]'],
  ['nested loops','repeat 2 times\nfor each n in [1,2,3]\nif n is 2\ncontinue\nend\nsay index, n\nend\nend','1 1\n1 3\n2 1\n2 3'],
  ['temporary loop name','set index to 7\nrepeat 5 times\nbreak\nend\nsay index','7'],
  ['recursive calls','say fact(5)\nto fact(n)\nif n is 0\nreturn 1\nend\nreturn n * fact(n - 1)\nend','120'],
  ['function scope','set x to 7\nto f()\nadd 2 to x\ngive back x\nend\nsay f(), x','9 7'],
  ['prototypes','say tally(["__proto__", "constructor"])["__proto__"]','1'],
  ['CSV and JSON','set rows to [{a:"a,b",b:"hi\\nthere"}]\nsay parse_csv(csv(rows)) is parse_json(json(rows))','true'],
  ['quoted CSV',"set r to parse_csv('name,note\\n\"a,b\",\"c\"\"d\"')\nsay r[1].name, r[1].note",'a,b c"d'],
  ['plain truth','if 4 is greater than 2 then\nsay "ok"\nelse\nsay "bad"\nend','ok']
]
for (const [label,program,expected] of cases) test(label,()=>assert.equal(run(program),expected))
const errors=[
 ['if true\nsay 1','close this if'],['say (1 + 2','closing'],['say "hello','quote'],
 ['say [1][0]','start at 1'],['say {}.constructor','no field'],['say 1 / 0','zero'],
 ['say fake(1)','Unknown function'],['say sum()','needs 1'],['say 12 + "4"','number'],
 ['say nothing.foo','text'],['break','loop'],['return 1','function'],['say missing','yet'],
 ['say sorted([1,"3"])','one type'],['say parse_csv("x,x")','heading'],
 ['say parse_json("oops")','JSON'],['say sqrt(-1)','finite'],['say 2e999','large'],
 ['say 3 > true','Compare'],['to foo(n,n)\nend','different'],['say {x:1,x:2}','twice']
]
for(const [code,msg] of errors) test('reject '+code,()=>{
  assert.throws(()=>run(code),e=>e instanceof KindlyError && e.explain().includes('example.kindly:1:') && e.message.includes(msg))
})
test('a failed sort leaves the original alone',()=>{
  const s=new Session()
  s.run('set a to [{n:3},{n:2},{}]')
  assert.throws(()=>s.run('sort a by n'),/no field/)
  assert.deepEqual(s.global.read('a'),[{n:3},{n:2},{}])
})
test('an empty infinite loop still stops',()=>assert.throws(()=>new Session({},10).run('while true\nend'),/limit/))
test('checking does not execute side effects',()=>assert.doesNotThrow(()=>check('write "x" to "y"\nsay 1/0')))
test('test blocks run in isolation and skip main',()=>{
  const code='say 1/0\ntest "a"\nset x to 1\nend\ntest "b"\nexpect x is 1\nend\ntest "c"\nexpect true\nend'
  assert.deepEqual(new Session().tests(code).map(t=>t.passed),[true,false,true])
})
test('deterministic sorting comparisons against numeric reference',()=>{
  let seed=73
  for(let i=0;i<100;i++) {
    const a=Array.from({length:i*5},()=>((seed=seed*16807%2147483647)%400)-200)
    assert.deepEqual(sortBy(a),a.slice().sort((a,b)=>a-b))
    assert.deepEqual(sortBy(a,[{field:null,desc:true}]),a.slice().sort((a,b)=>b-a))
  }
})
for(const f of library.values()) test('library · '+f.name,()=>assert.ok(run('say '+f.example).length>0))
for(const p of fs.readdirSync(examples).filter(k=>k.endsWith('.kindly'))) test('cookbook · '+p,()=>{
  const code=read(path.join(examples,p))
  assert.ok(run(code).length>0)
  for(const t of new Session().tests(code,p)) assert.ok(t.passed,t.error?.message)
})
