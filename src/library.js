'use strict'

const {fail} = require('./parser')
const list = Array.isArray
const record = x => typeof x==='object' && x!==null && !list(x)
const type = x => x===null?'nothing':list(x)?'list':record(x)?'record':
  ({string:'text',boolean:'boolean',number:'number'})[typeof x]
function as(x,expected) {
  if (type(x)!==expected) fail('I need '+expected+' here. I got '+type(x)+'.')
  return x
}
function number(x) {
  if (!Number.isFinite(x)) fail(typeof x==='number'?'This calculation has no finite result.':'I need a number. Try number("42") to convert text.')
  return x
}
function integer(x) {
  if (!Number.isSafeInteger(x)) fail('Use a whole number within the safe integer range.')
  return x
}
function size(x) {
  if (integer(x)<0) fail('Use a count of zero or more.')
  return x
}
const text = x=>as(x,'text')
const items = x=>as(x,'list')
const sequence = x=>list(x)?x:Array.from(text(x))
const fields = x=>Object.keys(as(x,'record'))
const show = x=>x===null?'nothing':typeof x==='object'?JSON.stringify(x):String(x)
function equal(a,b) {
  if (a===b) return true
  if (a===null || b===null || typeof a!=='object' || typeof b!=='object' || list(a)!==list(b)) return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k) && equal(a[k],b[k]))
}
function get(x,k) {
  if (record(x)) {
    if (!Object.hasOwn(x,text(k))) fail('There is no field named “'+k+'”. Fields here include '+(fields(x).join(', ')||'none')+'.')
    return x[k]
  }
  const seq=sequence(x)
  if (integer(k)<1 || k>seq.length) fail('Position '+k+' is outside this '+type(x)+'. Positions start at 1. Length is '+seq.length+'.')
  return seq[k-1]
}
const collator = new Intl.Collator('en',{numeric:true,sensitivity:'base'})
function compare(a,b) {
  if (typeof a!=='number' && typeof a!=='string' || typeof a!==typeof b)
    fail('Compare two numbers or two texts. For records, sort by a field.')
  return typeof a==='number'? a-b : collator.compare(a,b)
}
// Sort a copy and validate every key before publishing the new list.
function sortBy(values,keys=[{field:null}]) {
  const result=items(values).slice()
  const pick=(row,key)=>key.field===null?row:get(as(row,'record'),key.field)
  for (const key of keys) {
    let kind
    for (const row of result) {
      const value=pick(row,key)
      if ((!['string','number'].includes(typeof value)) || (kind && typeof value!==kind))
        fail('Sort a list of numbers or texts. For records try “sort rows by name”. Each key needs one type.')
      kind=typeof value
    }
  }
  return result.sort((a,b)=>{
    for (const key of keys) {
      const n=compare(pick(a,key),pick(b,key))
      if (n) return key.desc?-n:n
    }
    return 0
  })
}
function contains(x,v) {
  if (record(x)) return Object.hasOwn(x,text(v))
  if (list(x)) return x.some(y=>equal(y,v))
  return text(x).includes(text(v))
}
function csv(data) {
  const s=text(data).replace(/^\uFEFF/,'')
  if (!s) return []
  const rows=[]
  let row=[], value='', quoted=false, closed=false
  for (let i=0;i<s.length;i++) {
    const c=s[i]
    if (quoted) {
      if (c!=='"') value+=c
      else if (s[i+1]==='"') {value+='"'; i++}
      else {quoted=false; closed=true}
    } else if (c===',' || c==='\r' || c==='\n') {
      row.push(value); value=''; closed=false
      if (c!==',') {
        rows.push(row); row=[]
        if (c==='\r' && s[i+1]==='\n') i++
      }
    } else if (closed) fail('Expected a comma or line break after a quoted CSV field.')
    else if (c==='"') {
      if (value) fail('A CSV quote must start a field.')
      quoted=true
    } else value+=c
  }
  if (quoted) fail('Close the last quoted CSV field.')
  if (row.length || value || closed) rows.push([...row,value])
  const names=rows.shift()
  if (names.includes('') || names.length!==new Set(names).size) fail('Give every CSV column a different, nonempty heading.')
  return rows.map((r,i)=>{
    if (r.length!==names.length) fail('CSV row '+(i+2)+' needs '+names.length+' fields.')
    return Object.fromEntries(names.map((name,j)=>[name,r[j]]))
  })
}
function toCSV(rows) {
  const names=[...new Set(items(rows).flatMap(fields))]
  if (!rows.length) return ''
  if (!names.length || names.includes('')) fail('CSV needs named fields.')
  function quote(v) {
    const s=v===null?'':show(v)
    return /[",\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s
  }
  return [names,...rows.map(r=>names.map(k=>Object.hasOwn(r,k)?r[k]:''))]
    .map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n'
}

const library=new Map()
function define(group,signature,example,description,fn) {
  const [name,params]=signature.slice(0,-1).split('(')
  const count=params?params.split(',').length:0
  library.set(name,{name,group,signature,count,example,description,fn})
}
const add=group=>(...args)=>define(group,...args)
const lists=add('Lists')
lists('count(value)','count(["a", "b"])','Count items, characters or fields.',x=>record(x)?fields(x).length:sequence(x).length)
lists('first(value)','first([9, 4])','Get position 1.',x=>get(x,1))
lists('last(value)','last("hello")','Get the final item.',x=>get(x,sequence(x).length))
lists('take(list, amount)','take([7, 8, 9], 2)','Keep the first few items.',(x,n)=>items(x).slice(0,size(n)))
lists('drop(list, amount)','drop([7, 8, 9], 2)','Skip the first few items.',(x,n)=>items(x).slice(size(n)))
lists('range(start, finish)','range(5, 1)','Count up or down, including both ends.',(a,b)=>{
  const n=Math.abs(integer(a)-integer(b))+1
  if (n>1000000) fail('Use a range of at most one million numbers.')
  return Array.from({length:n},(_,i)=>a+(a>b?-i:i))
})
lists('sorted(list)','sorted(["part10", "part2"])','Sort a copy, smallest first.',x=>sortBy(x))
lists('ranked(rows, field)','ranked([{n: 1}, {n: 3}], "n")','Sort records by one field, highest first.',(x,k)=>sortBy(x,[{field:text(k),desc:true}]))
lists('reverse(value)','reverse([3, 1])','Reverse a list or text.',x=>list(x)?x.slice().reverse():sequence(x).reverse().join(''))
lists('unique(list)','unique([2, 4, 2])','Keep the first of each distinct value.',x=>{
  if (items(x).every(v=>typeof v!=='object')) return [...new Set(x)]
  const out=[]
  for (const v of x) if (!contains(out,v)) out.push(v)
  return out
})
lists('combine(left, right)','combine([1], [2, 3])','Join two lists.',(x,y)=>items(x).concat(items(y)))
lists('flatten(list)','flatten([[1, 2], [3]])','Remove one level of lists.',x=>items(x).flat())
lists('chunks(list, width)','chunks(range(1, 5), 2)','Split into smaller lists.',(x,n)=>{
  if (integer(n)<1) fail('Use a positive chunk width.')
  return Array.from({length:Math.ceil(items(x).length/n)},(_,i)=>x.slice(i*n,i*n+n))
})
lists('position(list, item)','position(["a", "b"], "b")','Find the first position, or 0 if absent.',(x,y)=>items(x).findIndex(v=>equal(v,y))+1)
lists('without(list, item)','without([3, 2, 3], 3)','Remove every match.',(x,y)=>items(x).filter(v=>!equal(v,y)))
lists('shuffle(list)','shuffle(range(1, 5))','Make a randomly reordered copy.',x=>{
  const a=items(x).slice()
  for (let i=a.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
})
lists('pick(list)','pick(["heads", "tails"])','Choose one item at random.',x=>get(x,1+Math.floor(Math.random()*items(x).length)))
const records=add('Records')
records('keys(record)','keys({city: "Rome"})','List field names.',fields)
records('values(record)','values({x: 3, y: 4})','List field values.',x=>Object.values(as(x,'record')))
records('has(record, key)','has({x: 3}, "x")','Check whether a field exists.',(r,k)=>Object.hasOwn(as(r,'record'),text(k)))
records('lookup(record, key, fallback)','lookup({}, "color", "blue")','Read a field or use a default.',(r,k,d)=>Object.hasOwn(as(r,'record'),text(k))?r[k]:d)
records('put(record, key, value)','put({x: 1}, "x", 8)','Return a record with a field added or replaced.',(r,k,v)=>({...as(r,'record'),[text(k)]:v}))
records('merge(left, right)','merge({x: 1}, {y: 2})','Combine fields, preferring the right side.',(x,y)=>({...as(x,'record'),...as(y,'record')}))
records('column(rows, key)','column([{x: 4}, {x: 8}], "x")','Collect one field from each row.',(x,k)=>items(x).map(r=>get(as(r,'record'),text(k))))
records('group(rows, key)','group([{team: "red"}], "team")','Collect records under each field value.',(x,k)=>{
  const result=Object.create(null)
  for (const r of items(x)) (result[show(get(as(r,'record'),text(k)))]??=[]).push(r)
  return result
})
records('tally(list)','tally(["a", "b", "a"])','Count occurrences by their printed text.',x=>{
  const result=Object.create(null)
  for (const v of items(x)) { const k=show(v); result[k]=(result[k]||0)+1 }
  return result
})
const strings=add('Text')
strings('upper(text)','upper("hello")','Change to capital letters.',x=>text(x).toUpperCase())
strings('lower(text)','lower("MOON")','Change to lowercase.',x=>text(x).toLowerCase())
strings('title(text)','title("red sky")','Capitalize the start of each word.',x=>text(x).toLowerCase().replace(/(^|\s)\p{L}/gu,s=>s.toUpperCase()))
strings('trim(text)','trim(" hello ")','Remove spaces from both ends.',x=>text(x).trim())
strings('split(text, separator)','split("a,b,c", ",")','Cut text at each separator.',(x,y)=>text(y)===''?sequence(text(x)):text(x).split(y))
strings('join(list, separator)','join([1, 2], " + ")','Connect items with text.',(x,y)=>items(x).map(show).join(text(y)))
strings('words(text)','words("blue   moon")','Split on whitespace.',x=>text(x).trim().split(/\s+/).filter(Boolean))
strings('lines(text)','lines("one\\ntwo")','Split on line breaks.',x=>text(x).split(/\r\n?|\n/))
strings('replace(text, old, new)','replace("tea time", "tea", "lunch")','Replace every literal match.',(x,a,b)=>text(x).split(text(a)).join(text(b)))
strings('piece(text, start, amount)','piece("orange", 2, 3)','Read characters from position 1 or later.',(x,i,n)=>{
  if(integer(i)<1) fail('Positions start at 1.')
  return sequence(text(x)).slice(i-1,i-1+size(n)).join('')
})
strings('repeat_text(text, times)','repeat_text("*", 3)','Repeat a piece of text.',(x,n)=>{
  if(text(x).length*size(n)>10000000) fail('Make the repeated text shorter.')
  return x.repeat(n)
})
strings('pad(text, width)','pad("7", 3)','Add leading zeroes.',(x,n)=>{
  if(size(n)>1000000) fail('Use a smaller width.')
  return text(x).padStart(n,'0')
})
strings('slug(text)','slug("Blue Sky!")','Turn a title into a short filename stem.',x=>text(x).toLowerCase().replace(/[^\p{L}\d]+/gu,'-').replace(/^-|-$/g,''))
const math=add('Numbers')
const numeric=x=>items(x).map(number)
const sum=x=>numeric(x).reduce((a,b)=>a+b,0)
function sample(x) {if (!items(x).length) fail('Give me at least one number.'); return numeric(x)}
math('sum(list)','sum([1, 2, 3])','Add up numbers.',sum)
math('average(list)','average([5, 7])','Find the mean.',x=>sum(sample(x))/x.length)
math('min(list)','min([7, 2, 10])','Find the smallest number.',x=>sample(x).reduce((a,b)=>Math.min(a,b)))
math('max(list)','max([7, 2, 10])','Find the largest number.',x=>sample(x).reduce((a,b)=>Math.max(a,b)))
math('median(list)','median([4, 7, 1, 9])','Find the middle, averaging the central pair if needed.',x=>{
  const a=sample(x).sort((a,b)=>a-b), m=Math.floor(a.length/2)
  return a.length%2?a[m]:(a[m-1]+a[m])/2
})
math('product(list)','product(range(1, 5))','Multiply numbers together.',x=>numeric(x).reduce((a,b)=>a*b,1))
math('round(value)','round(3.7)','Round to the nearest whole number.',x=>Math.round(number(x)))
math('floor(value)','floor(2.9)','Round down.',x=>Math.floor(number(x)))
math('ceil(value)','ceil(1.1)','Round up.',x=>Math.ceil(number(x)))
math('abs(value)','abs(-3)','Distance from zero.',x=>Math.abs(number(x)))
math('sqrt(value)','sqrt(25)','Take a square root.',x=>Math.sqrt(number(x)))
math('power(base, exponent)','power(2, 8)','Raise a number to a power.',(x,y)=>number(x)**number(y))
math('clamp(value, low, high)','clamp(150, 0, 100)','Stay inside an inclusive interval.',(x,a,b)=>{
  if(number(a)>number(b)) fail('The lower limit must come first.')
  return Math.max(a,Math.min(b,number(x)))
})
math('fixed(value, places)','fixed(9.5, 2)','Format a number as text with decimal places.',(x,n)=>{
  if(size(n)>100) fail('Use at most 100 decimal places.')
  return number(x).toFixed(n)
})
math('random(low, high)','random(1, 6)','Pick an integer, including both limits.',(a,b)=>{
  if(integer(a)>integer(b)) fail('The lower limit must come first.')
  return a+Math.floor(Math.random()*(b-a+1))
})
const data=add('Data and files')
data('type(value)','type([2])','Name the type of a value.',type)
data('text(value)','text(123)','Turn a value into printable text.',show)
data('number(value)','number("12.5")','Read a number from text.',x=>{
  if (typeof x==='number') return x
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text(x).trim())) fail('I can’t read this as a number.')
  return number(Number(x))
})
data('json(value)','json({ready: yes})','Encode a value as JSON.',x=>JSON.stringify(x))
data('parse_json(text)','parse_json("[1, 2]")','Read a JSON value.',x=>{
  text(x)
  try {return JSON.parse(x,(_,v)=>typeof v==='number'?number(v):v)}
  catch {fail('Check the JSON. Use double quotes for keys and text, and finite numbers.')}
})
data('csv(rows)','csv([{name: "Jo", points: 5}])','Write a CSV table with a header.',toCSV)
data('parse_csv(text)','parse_csv("name,age\\nJo,12")','Read a CSV table. Cells start as text.',csv)
data('today()','today()','Get today’s date in UTC.',()=>new Date().toISOString().slice(0,10))
data('now()','now()','Get an ISO date and time in UTC.',()=>new Date().toISOString())
data('read(path)','read("notes.txt")','Read UTF-8 text from the working folder.',(p,io)=>io.read(text(p)))
data('exists(path)','exists("notes.txt")','Check whether a file exists.',(p,io)=>io.exists(text(p)))
data('arguments()','arguments()','Get the list of command line arguments.',io=>io.args??[])

module.exports={library,sortBy,compare,show,as,number,get,equal,contains,items,text,size,sequence}
