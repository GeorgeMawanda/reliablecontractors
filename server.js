const http = require('node:http')
const fs = require('node:fs/promises')
const mime = {webp:'image/webp',woff2:'font/woff2',txt:'text/plain',html:'text/html',js:'text/javascript',css:'text/css',png:'image/png'}
const files = new Set('structure.webp office.webp courtyard.webp kitchen.webp house.webp team.webp manrope.woff2 manrope-license.txt index.html delivery.html about.html commercial.html contact.html faq.html planning.html renovations.html residential.html services.html site.js style.css villa.png plans.png concepts.png'.split(' '))


function database(url) {
  if (!url) return null
  const pool = new (require('pg').Pool)({connectionString:url,max:4,connectionTimeoutMillis:5000})
  pool.on('error',()=>console.error('Database connection interrupted'))
  return pool
}

function createServer(send = fetch, env = process.env, db = database(env.DATABASE_URL)) {
  let attempts = []
  return http.createServer(async (req,res) => {
    const finish = (code,msg) => res.writeHead(code,{'Content-Type':'text/plain','Cache-Control':'no-store'}).end(msg)
    try {
      const path = req.url.split('?')[0]
      if (req.method === 'GET') {
        if (path === '/health') return finish(200,'ok')
        const file = path === '/' ? 'index.html' : path.slice(1)
        if (!files.has(file)) return finish(404,'Not found')
        const data = await fs.readFile(__dirname + '/' + file)
        return res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]}).end(data)
      }
      if (path !== '/api/quotes' || req.method !== 'POST') return finish(404,'Not found')
      if (req.headers['content-type'] !== 'application/json') return finish(415,'Expected JSON')
      let data = req.body
      if (data === undefined) {
      let size = 0
      const chunks = []
      for await (const chunk of req) {
        size += chunk.length
        if (size > 24000) return finish(413,'Too large')
        chunks.push(chunk)
      }
      try { data = JSON.parse(Buffer.concat(chunks).toString()) }
      catch { return finish(400,'Invalid JSON') }
      } else if (Buffer.byteLength(JSON.stringify(data)) > 24000) return finish(413,'Too large')
      const fields = ['type','client','phone','site','budget','start','details']
      for (const field of fields) {
        const value = data?.[field] ?? ''
        if (typeof value !== 'string' || value.length > (field === 'details' ? 4000 : 150)
          || (!['budget','start'].includes(field) && !value.trim())) return finish(400,'Check fields')
      }
      if (!['other','residential','commercial','renovations'].includes(data.type)
        || !/^[+0-9 ().-]+$/.test(data.phone) || !/^\d{7,15}$/.test(data.phone.replace(/\D/g,''))) return finish(400,'Check phone or type')
      const {RESEND_API_KEY,QUOTE_FROM,QUOTE_TO} = env
      if (!db) return finish(503,'Database unavailable')
      attempts = attempts.filter(t => t > Date.now()-60000)
      if (attempts.length >= 10) return finish(429,'Try later')
      attempts.push(Date.now())

      const quote = Object.fromEntries(fields.map(k=>[k,data[k] || '']))
      await db.query("CREATE TABLE IF NOT EXISTS quotes (id bigserial PRIMARY KEY, created_at timestamptz DEFAULT now(), request jsonb NOT NULL, email_sent boolean DEFAULT false)")
      const {rows:[{id}]} = await db.query("INSERT INTO quotes(request) VALUES ($1) RETURNING id",[quote])
      if (!RESEND_API_KEY || !QUOTE_FROM || !QUOTE_TO) return finish(201,'Saved')
      try {
      const response = await send('https://api.resend.com/emails',{
        method:'POST',signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({from:QUOTE_FROM,to:[QUOTE_TO],subject:'Website enquiry - '+data.type,
          text:fields.map(k => k+': '+(data[k] || 'Unspecified')).join('\n')})
      })
      if (response.ok) await db.query('UPDATE quotes SET email_sent=true WHERE id=$1',[id])
      } catch { console.error('Quote saved. Email status unconfirmed.') }
      return finish(201,'Saved')
    } catch { if (!res.headersSent) finish(502,'Request failed') }
  })
}
module.exports = createServer
if (require.main === module) createServer().listen(process.env.PORT || 3000,'0.0.0.0')
