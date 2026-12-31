'use strict'

// Each statement occupies one logical line. Delimiters allow longer expressions.
class KindlyError extends Error {
  constructor(message, at) {
    super(message)
    this.name = 'KindlyError'
    this.at = at
  }
  explain() {
    const a = this.at
    if (!a) return this.message
    return a.file + ':' + a.line + ':' + a.col + '  ' + this.message +
      '\n  ' + a.source + '\n  ' + ' '.repeat(a.col - 1) + '^'
  }
}
function fail(message, at) { throw new KindlyError(message, at) }
const closing = new Map([['(', ')'], ['[', ']'], ['{', '}']])
const token = /\s+|#[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[\p{L}_][\p{L}\p{M}\d_]*|==|!=|>=|<=|[-+*/%&=<>()[\]{},.:]/iuy
function lex(source, file) {
  const lines = [], stack = []
  let row = []
  source.replace(/^\uFEFF/, '').split(/\r\n?|\n/).forEach((s, index) => {
    for (let i = 0; i < s.length;) {
      const at = {file, line: index + 1, col: i + 1, source: s}
      token.lastIndex = i
      const match = token.exec(s)
      if (!match) fail(/["']/.test(s[i]) ? 'Close the text with a matching quote.' :
        'Unexpected character ' + JSON.stringify(s[i]) + '.', at)
      i = token.lastIndex
      const raw = match[0]
      if (/^[\s#]/.test(raw)) continue
      const t = {...at, raw, key: raw.toLowerCase(), type: 'symbol'}
      if (/^["']/.test(raw)) {
        t.type = 'literal'
        try {
          t.value = raw[0] === '"' ? JSON.parse(raw) :
            JSON.parse('"' + raw.slice(1,-1).replace(/\\'|\\.|"/g, x =>
              x === "\\'" ? "'" : x === '"' ? '\\"' : x) + '"')
        } catch { fail('Check the backslashes in this text. Use \\n for a new line.', at) }
      } else if (/^(?:\d|\.\d)/.test(raw)) {
        t.type = 'literal'
        t.value = Number(raw)
        if (!Number.isFinite(t.value)) fail('This number is too large.', at)
      } else if (/^[\p{L}_]/u.test(raw)) t.type = 'word'
      if (closing.has(raw)) stack.push(t)
      if ([')',']','}'].includes(raw) && closing.get(stack.pop()?.raw) !== raw)
        fail('This ' + raw + ' has no matching opening symbol.', t)
      row.push(t)
    }
    if (!stack.length && row.length) {
      lines.push(row)
      row = []
    }
  })
  if (stack.length) fail('Add a closing ' + closing.get(stack.at(-1).raw) + '.', stack.at(-1))
  return lines
}

const ops = [
  ['or',1], ['and',2],
  ['is greater than or equal to',3,'>='], ['is less than or equal to',3,'<='],
  ['is at least',3,'>='], ['is at most',3,'<='], ['is greater than',3,'>'],
  ['is more than',3,'>'], ['is less than',3,'<'], ['is not equal to',3,'!='],
  ['is equal to',3,'='], ['is not',3,'!='], ['is',3,'='], ['equals',3,'='],
  ['==',3,'='], ['=',3], ['!=',3], ['<',3], ['>',3], ['<=',3], ['>=',3],
  ['contains',3], ['starts with',3], ['ends with',3],
  ['&',4], ['+',5], ['-',5], ['plus',5,'+'], ['minus',5,'-'],
  ['multiplied by',6,'*'], ['divided by',6,'/'], ['modulo',6,'%'], ['*',6], ['/',6], ['%',6]
].map(([phrase,prec,op=phrase])=>({words:phrase.split(' '),prec,op}))

const literals = new Map([['true',true],['yes',true],['false',false],['no',false],['nothing',null]])
class Line {
  constructor(tokens) { this.tokens = tokens; this.i = 0 }
  get at() { return this.tokens[this.i] || {...this.tokens.at(-1), col:this.tokens.at(-1).source.length+1, key:''} }
  take() { const t=this.at; this.i++; return t }
  match(...words) {
    if (words.every((w,j)=>this.tokens[this.i+j]?.key === w)) {
      this.i += words.length
      return true
    }
    return false
  }
  need(w) { if (!this.match(w)) fail('Expected “' + w + '” here.',this.at) }
  name(field=false) {
    const t=this.at
    if (t.type !== 'word') fail('Choose a name such as scores or first_name.', t)
    if (!field && (literals.has(t.key) || t.key === 'not')) fail('Choose another name. “'+t.raw+'” has a special meaning.',t)
    this.i++
    return field ? t.raw : t.key
  }
  end() {
    if (this.at.key) fail('I didn’t expect “'+this.at.raw+'” here. Put each instruction on its own line.',this.at)
  }
  sequence(close, read) {
    const items=[]
    if (!this.match(close)) {
      do { items.push(read()) } while(this.match(',') && this.at.key !== close)
      this.need(close)
    }
    return items
  }
  expr(min=1) {
    const at=this.at
    let e
    if (!at.key) fail('Add a value here, such as 3 or "hello".',at)
    if (this.match('(')) { e=this.expr(); this.need(')') }
    else if (this.match('[')) e={kind:'list',items:this.sequence(']',()=>this.expr()),at}
    else if (this.match('{')) {
      const seen = new Set()
      const items=this.sequence('}',()=>{
        const t=this.at
        const name=typeof t.value === 'string' ? this.take().value : this.name(true)
        if (seen.has(name)) fail('This field appears twice.',t)
        seen.add(name)
        this.need(':')
        return [name,this.expr()]
      })
      e={kind:'record',items,at}
    } else if (this.match('-') || this.match('not')) {
      e={kind:'unary',op:at.key,arg:this.expr(at.key==='not'?3:7),at}
    } else if (at.type==='literal' || literals.has(at.key)) {
      this.take()
      e={kind:'literal',value:at.type==='literal'?at.value:literals.get(at.key),at}
    } else if (at.type==='word') {
      const name=this.name()
      if (this.match('(')) e={kind:'call',name,args:this.sequence(')',()=>this.expr()),at}
      else e={kind:'variable',name,at}
    } else fail('Expected a number, text, name, list or record here.',at)
    while (this.at.key) {
      const pos=this.at
      if (this.match('.')) {
        e={kind:'get',base:e,index:{kind:'literal',value:this.name(true),at:pos},at:pos}
      } else if (this.match('[')) {
        e={kind:'get',base:e,index:this.expr(),at:pos}
        this.need(']')
      } else {
        const op=ops.find(o=>o.prec>=min && this.match(...o.words))
        if (!op) break
        e={kind:'binary',op:op.op,left:e,right:this.expr(op.prec+1),at:pos}
      }
    }
    return e
  }
  statement(context) {
    const at=this.at
    const kind=at.key
    this.take()
    switch(kind) {
      case 'say': case 'show': case 'print': {
        const args=[this.expr()]
        while (this.match(',')) args.push(this.expr())
        return {kind:'say',args,at}
      }
      case 'set': case 'let': {
        const name=this.name()
        if (!this.match('=') && !this.match('to') && !this.match('be')) fail('Try “set '+name+' to 10”.',this.at)
        return {kind:'set',name,value:this.expr(),at}
      }
      case 'ask': {
        const value=this.expr()
        this.need('into')
        return {kind,name:this.name(),value,at}
      }
      case 'add': {
        const value=this.expr()
        this.need('to')
        return {kind,name:this.name(),value,at}
      }
      case 'sort': {
        const name=this.name(), keys=[]
        do {
          let field=null
          if (this.match('by')) field=typeof this.at.value==='string'?this.take().value:this.name(true)
          const desc=this.match('descending') || this.match('highest','first') || this.match('largest','first')
          if (!desc && !this.match('ascending') && !this.match('lowest','first')) this.match('smallest','first')
          keys.push({field,desc})
        } while (this.match('then'))
        return {kind,name,keys,at}
      }
      case 'keep': case 'map': {
        const name=this.name()
        this.need(kind==='keep'?'where':'to')
        return {kind,name,value:this.expr(),at}
      }
      case 'if': case 'while': case 'expect': {
        const value=this.expr()
        if (kind==='if') this.match('then')
        return {kind,value,at}
      }
      case 'repeat': {
        const value=this.expr()
        this.need('times')
        return {kind,value,at}
      }
      case 'for': {
        this.need('each')
        const name=this.name()
        this.need('in')
        return {kind,name,value:this.expr(),at}
      }
      case 'to': {
        if (!context.top) fail('Define functions outside other blocks.',at)
        const name=this.name()
        this.need('(')
        const params=this.sequence(')',()=>this.name())
        if (new Set(params).size !== params.length) fail('Give each input a different name.',at)
        return {kind,name,params,at}
      }
      case 'test': {
        if (!context.top || typeof this.at.value!=='string') fail('Start a test outside other blocks with test "name".',at)
        return {kind,name:this.take().value,at}
      }
      case 'return': case 'give':
        if (!context.fn) fail('Use return inside a function.',at)
        if (kind==='give') this.need('back')
        return {kind:'return',value:this.expr(),at}
      case 'break': case 'continue':
        if (!context.loop) fail('Use '+kind+' inside a loop.',at)
        return {kind,at}
      case 'write': case 'append': {
        const value=this.expr()
        this.need('to')
        return {kind,value,path:this.expr(),at}
      }
      case 'else': case 'end': fail('There is no open block for “'+kind+'”.',at)
      default:
        this.i--
        return {kind:'expression',value:this.expr(),at}
    }
  }
}

function parse(source,file='<input>') {
  const lines=lex(source,file)
  let i=0
  function block(context,open,allowElse=false) {
    const result=[]
    while (i<lines.length) {
      const line=new Line(lines[i++])
      if (open && line.match('end')) { line.end(); return {body:result} }
      if (allowElse && line.match('else')) {
        line.end()
        return {body:result,other:block(context,open).body}
      }
      const s=line.statement(context)
      line.end()
      const loop=['for','while','repeat'].includes(s.kind)
      if (loop || ['if','to','test'].includes(s.kind)) {
        const inner={fn:context.fn||s.kind==='to',loop:context.loop||loop}
        Object.assign(s,block(inner,s,s.kind==='if'))
      }
      result.push(s)
    }
    if (open) fail('Add “end” to close this '+open.kind+' block.',open.at)
    return {body:result}
  }
  return block({top:true}).body
}

module.exports={parse,fail,KindlyError}
