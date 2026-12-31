'use strict'

const {parse,fail,KindlyError}=require('./parser')
const {library,sortBy,compare,show,as,number,get,equal,contains,items,text,size,sequence}=require('./library')
const truth=x=>as(x,'boolean')

function located(error,at) {
  if (error instanceof KindlyError) {
    error.at??=at
    throw error
  }
  fail(error instanceof RangeError?'This expression is too large or nested too deeply.':error.message,at)
}
function operate(op,a,b) {
  switch(op) {
    case '=': return equal(a,b)
    case '!=': return !equal(a,b)
    case '>': return compare(a,b)>0
    case '<': return compare(a,b)<0
    case '<=': return compare(a,b)<=0
    case '>=': return compare(a,b)>=0
    case 'contains': return contains(a,b)
    case 'starts with': return text(a).startsWith(text(b))
    case 'ends with': return text(a).endsWith(text(b))
    case '&': return show(a)+show(b)
    case '+': return number(number(a)+number(b))
    case '-': return number(number(a)-number(b))
    case '*': return number(number(a)*number(b))
    case '/': case '%':
      if (number(b)===0) fail('You can’t divide by zero.')
      return number(op==='/'?number(a)/b:number(a)%b)
  }
}
function check(source,file,known=new Map()) {
  const body=parse(source,file)
  const functions=new Map(known), names=new Set()
  for (const s of body) {
    if (s.kind==='to') {
      if (names.has(s.name) || library.has(s.name)) fail('There is already a function called '+s.name+'.',s.at)
      names.add(s.name)
      functions.set(s.name,s)
    }
  }
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit)
    if (!node || typeof node!=='object') return
    if (node.kind==='call') {
      const arity=library.get(node.name)?.count??functions.get(node.name)?.params.length
      if (arity===undefined) fail('Unknown function “'+node.name+'”. Try kindly guide std.',node.at)
      if (arity!==node.args.length) fail(node.name+' needs '+arity+' input(s). You gave '+node.args.length+'.',node.at)
    }
    for (const key in node) if (key!=='at') visit(node[key])
  }
  visit(body)
  return {body,functions}
}
class Scope {
  constructor(parent=null) { this.parent=parent; this.vars=new Map() }
  read(k) {
    if (this.vars.has(k)) return this.vars.get(k)
    if (this.parent) return this.parent.read(k)
    fail('I don’t know “'+k+'” yet. Try “set '+k+' to 1” or put text in quotes.')
  }
  set(k,v) { this.vars.set(k,v) }
  bind(k,v,fn) {
    const old=this.vars.get(k), had=this.vars.has(k)
    this.set(k,v)
    try { return fn() }
    finally { if (had) this.set(k,old); else this.vars.delete(k) }
  }
}
class Session {
  constructor(io={},limit=10000000) {
    this.global=new Scope()
    this.functions=new Map()
    this.limit=limit
    this.io={say:console.log,...io}
  }
  tick(at) {
    if (--this.left<0) fail('Step limit reached. Check that your loop eventually stops.',at)
  }
  eval(e,scope) {
    const run=node=>this.eval(node,scope)
    try {
      switch(e.kind) {
        case 'literal': return e.value
        case 'variable': return scope.read(e.name)
        case 'list': return e.items.map(run)
        case 'record': return Object.fromEntries(e.items.map(([k,v])=>[k,run(v)]))
        case 'get': return get(run(e.base),run(e.index))
        case 'unary': return e.op==='-'?-number(run(e.arg)):!truth(run(e.arg))
        case 'binary': {
          const a=run(e.left)
          if (e.op==='and') return truth(a) && truth(run(e.right))
          if (e.op==='or') return truth(a) || truth(run(e.right))
          return operate(e.op,a,run(e.right))
        }
        case 'call': {
          const args=e.args.map(run), builtin=library.get(e.name)
          if (builtin) {
            const value=builtin.fn(...args,this.io)
            return typeof value==='number'?number(value):value
          }
          const fn=this.functions.get(e.name)
          if (fn.params.length!==args.length) fail('Check the number of inputs for '+e.name+'.')
          if (this.depth>=200) fail('Too many nested calls. Check the stopping condition in '+e.name+'.')
          const local=new Scope(this.global)
          fn.params.forEach((k,i)=>local.set(k,args[i]))
          this.depth++
          try { return this.execute(fn.body,local)?.value??null }
          finally { this.depth-- }
        }
      }
    } catch (err) { located(err,e.at) }
  }
  execute(body,scope,echo=false) {
    const run=e=>this.eval(e,scope)
    for (const s of body) {
      this.tick(s.at)
      try {
        switch(s.kind) {
          case 'to': case 'test': break
          case 'say': this.io.say(s.args.map(run).map(show).join(' ')); break
          case 'expression': {
            const value=run(s.value)
            if (echo && value!==null) this.io.say(show(value))
            break
          }
          case 'set': scope.set(s.name,run(s.value)); break
          case 'ask': {
            if (!this.io.ask) fail('This runner has no keyboard input.')
            scope.set(s.name,this.io.ask(show(run(s.value))))
            break
          }
          case 'write': case 'append': {
            if (!this.io.write) fail('This runner has no file storage.')
            this.io.write(text(run(s.path)),show(run(s.value)),s.kind==='append')
            break
          }
          case 'add': {
            const old=scope.read(s.name), value=run(s.value)
            scope.set(s.name,Array.isArray(old)?[...old,value]:operate('+',old,value))
            break
          }
          case 'sort': scope.set(s.name,sortBy(scope.read(s.name),s.keys)); break
          case 'keep': case 'map': {
            const input=items(scope.read(s.name)), local=new Scope(scope)
            const value=input[s.kind==='keep'?'filter':'map']((item,i)=>{
              this.tick(s.at)
              local.set('it',item)
              local.set('index',i+1)
              const v=this.eval(s.value,local)
              return s.kind==='keep'?truth(v):v
            })
            scope.set(s.name,value)
            break
          }
          case 'expect': if (!truth(run(s.value))) fail('This expectation was false.'); break
          case 'if': {
            const flow=this.execute(truth(run(s.value))?s.body:s.other||[],scope)
            if (flow) return flow
            break
          }
          case 'for': case 'repeat': case 'while': {
            const seq=s.kind==='for'?sequence(run(s.value)):null
            const count=seq?seq.length:s.kind==='repeat'?size(run(s.value)):Infinity
            for(let i=0;i<count;i++) {
              this.tick(s.at)
              if (s.kind==='while' && !truth(run(s.value))) break
              const step=()=>this.execute(s.body,scope)
              const flow=s.kind==='while'?step():scope.bind(s.name||'index',seq?seq[i]:i+1,step)
              if (flow?.kind==='break') break
              if (flow?.kind==='return') return flow
            }
            break
          }
          case 'break': case 'continue': return {kind:s.kind}
          case 'return': return {kind:'return',value:run(s.value)}
        }
      } catch(err) { located(err,s.at) }
    }
  }
  run(source,file='<input>',echo=false) {
    const program=check(source,file,this.functions)
    this.functions=program.functions
    this.depth=0
    this.left=this.limit
    this.execute(program.body,this.global,echo)
  }
  tests(source,file='<input>') {
    const {body,functions}=check(source,file)
    return body.filter(s=>s.kind==='test').map(test=>{
      const session=new Session(this.io,this.limit)
      session.functions=functions
      session.left=session.limit
      session.depth=0
      try {
        session.execute(test.body,session.global)
        return {name:test.name,passed:true}
      } catch(error) {return {name:test.name,passed:false,error}}
    })
  }
}

module.exports={Session,check,KindlyError,library,show}
