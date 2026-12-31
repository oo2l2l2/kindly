'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const cli=path.resolve(__dirname,'../bin/kindly.js')
function fixture(t) {
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'kindly-'))
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}))
  function go(args,input='',expected=0) {
    const r=spawnSync(process.execPath,args,{encoding:'utf8',input,cwd,timeout:5000})
    assert.equal(r.status,expected,r.stderr)
    return (expected?r.stderr+r.stdout:r.stdout).trim()
  }
  return {cwd,go,run:(a,...rest)=>go([cli,...a],...rest)}
}
test('create, check, test, execute and bundle a fresh project',t=>{
  const {go,run}=fixture(t)
  run(['new','demo'])
  run(['new','demo'],'',1)
  const file='demo/main.kindly'
  run(['check',file])
  assert.match(run(['test',file]),/1 of 1 passed/)
  assert.equal(run([file]),'Top three [90,90,70]')
  run(['build',file,'-o','demo.cjs'])
  assert.equal(go(['demo.cjs']),run([file]))
  run(['build',file,'-o','demo.cjs'],'',1)
})
test('file IO, stdin, arguments and failure messages',t=>{
  const {run,cwd}=fixture(t)
  fs.writeFileSync(path.join(cwd,'note.kindly'),'ask "Name?" into who\nwrite who to "notes.txt"\nappend arguments()[1] to "notes.txt"\nsay read("notes.txt")')
  assert.equal(run(['run','note.kindly','--','!'],'Jo\n'),'Name? Jo!')
  assert.equal(fs.readFileSync(path.join(cwd,'notes.txt'),'utf8'),'Jo!')
  assert.match(run(['eval','say read("../notes")'],'',1),/working folder/)
  assert.match(run(['eval','say 1 / 0'],'',1),/divide by zero/)
  assert.equal(run(['run','-'],'say 7'),'7')
})
test('symlinks are rejected', {skip:process.platform==='win32'},t=>{
  const {run,cwd}=fixture(t)
  fs.symlinkSync(cwd,path.join(cwd,'alias'))
  assert.match(run(['eval','write "x" to "alias/file"'],'',1),/symbolic links/)
})
test('terminal remembers commands, supports blocks, saves and reloads',t=>{
  const {run}=fixture(t)
  const txt=run([],'set score to 2\nrepeat 3 times\nadd 2 to score\nend\nsay score\n.save a.kindly\n.reset\n.load a.kindly\n.exit\n')
  assert.equal(txt,'8\nSaved a.kindly\n8')
  assert.equal(run(['a.kindly']),'8')
})
test('help, guide and cookbook',t=>{
  const {run}=fixture(t)
  assert.match(run(['guide','median']),/median\(list\)/)
  assert.match(run(['examples']),/leaderboard/)
  assert.match(run(['example','leaderboard']),/1\. Ada · 96/)
  assert.match(run(['guide','sorting']),/Sorting records/)
})
test('test failure is visible to automation',t=>{
  const {run}=fixture(t)
  assert.match(run(['test','-'],'test "wrong"\nexpect false\nend\n',1),/FAIL wrong/)
})
