const fs = require('node:fs')
fs.mkdirSync('public',{recursive:true})
for (const file of fs.readdirSync('.')) {
  if (/^(?:[a-z]+\.html|site\.js|style\.css|villa\.png|concepts\.png|plans\.png)$/.test(file)) fs.copyFileSync(file,'public/'+file)
}
