'use strict'
const {Session}=require('../src/runtime')
const assert=require('node:assert/strict')
const {performance}=require('node:perf_hooks')
const n=100000
let seed=123
const input=Array.from({length:n},()=> (seed=seed*16807%2147483647)%100000)
const expected=input.slice().sort((a,b)=>a-b)
const times=[]
for(let i=0;i<9;i++) {
  const s=new Session()
  s.global.set('values',input)
  const t=performance.now()
  s.run('sort values')
  times.push(performance.now()-t)
  assert.deepEqual(s.global.read('values'),expected)
}
times.sort((a,b)=>a-b)
console.log(n+' numbers · median of 9 verified runs · '+times[4].toFixed(2)+' ms · '+process.version+' '+process.platform+'/'+process.arch)
