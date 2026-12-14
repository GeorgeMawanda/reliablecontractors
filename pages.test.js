const test = require('node:test')
const assert = require('node:assert/strict')
test('Pages forwards quotes only to Render and preserves the save status',async t=>{
  const {onRequest}=await import('./functions/api/quotes.js')
  const submit=body=>onRequest({request:new Request('https://example.org/api/quotes',{method:'POST',headers:{'content-type':'application/json','content-length':String(body.length),'cookie':'private=1'},body})})
  let status=201
  const mock=t.mock.method(global,'fetch',async(url,options)=>{
    assert.equal(url,'https://reliable-contractors.onrender.com/api/quotes')
    assert.equal(new Headers(options.headers).has('cookie'),false)
    assert.equal(await new Response(options.body).text(),'{}')
    return new Response('test',{status})
  })
  assert.equal((await submit('x'.repeat(24001))).status,413)
  assert.equal(mock.mock.callCount(),0)
  for(status of [201,400,429,503]) assert.equal((await submit('{}')).status,status)
})
