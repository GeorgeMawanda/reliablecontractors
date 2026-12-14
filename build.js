const fs = require('node:fs')
fs.mkdirSync('public',{recursive:true})
for (const file of fs.readdirSync('.')) {
  if (/^(?:[a-z]+\.html|site\.js|style\.css|villa\.png|concepts\.png|plans\.png)$/.test(file)) fs.copyFileSync(file,'public/'+file)
}

for (const asset of ["structure.webp","office.webp","courtyard.webp","kitchen.webp","house.webp","team.webp","manrope.woff2","manrope-license.txt"]) fs.copyFileSync(asset,"public/"+asset)
