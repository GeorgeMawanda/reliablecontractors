const test = require('node:test')
const assert = require('node:assert/strict')
const createServer = require('./server')
test('site and quote delivery', async t => {
  const env = {}
  const queries=[]
  const db={query:async(sql,args)=>{queries.push({sql,args});return {rows:[{id:1}]}}}
  let payload
  const server = createServer(async (_,options)=>{
    payload = JSON.parse(options.body)
    return {ok:true}
  },env,db)
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const get = (path,options)=>fetch('http://127.0.0.1:'+server.address().port+path,options)
  assert.equal(await (await get('/health')).text(),'ok')
  assert.match(await (await get('/contact.html')).text(),/Send Request/)
  assert.equal((await get('/server.js')).status,404)
  const post = body=>get('/api/quotes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  assert.equal((await post({})).status,400)
  const quote={type:'other',client:'Test',phone:'0700000000',site:'Kampala',details:'Test project'}
  assert.equal((await post(quote)).status,201)
  Object.assign(env,{RESEND_API_KEY:'mock',QUOTE_FROM:'test@example.org',QUOTE_TO:'office@example.org'})
  assert.equal((await post(quote)).status,201)
  assert.deepEqual(queries[1].args[0].client,'Test')
  assert.match(queries.at(-1).sql,/UPDATE quotes/)
  assert.match(payload.text,/Test project/)
  assert.deepEqual(payload.to,[env.QUOTE_TO])
})
