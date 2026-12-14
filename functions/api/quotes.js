export async function onRequest({request}) {
  const reply = (status, message) => new Response(message, {
    status, headers: {'Cache-Control':'no-store','Content-Type':'text/plain'}
  })
  if (request.method !== 'POST') return reply(405,'POST required')
  if (request.headers.get('content-type') !== 'application/json') return reply(415,'Expected JSON')
  const length = Number(request.headers.get('content-length'))
  if (!length || !request.body) return reply(400,'Missing request')
  if (length > 24000) return reply(413,'Too large')
  try {
    const response = await fetch('https://reliable-contractors.onrender.com/api/quotes', {
      method:'POST', redirect:'manual', headers:{'Content-Type':'application/json'}, body:await request.arrayBuffer()
    })
    if (response.status === 201) return reply(201,'Saved')
    if ([400,413,415,429].includes(response.status)) return reply(response.status,'Check request')
    return reply(503,'Quote service unavailable')
  } catch (error) { console.error(error.message)
    return reply(502,'Delivery unconfirmed')
  }
}
