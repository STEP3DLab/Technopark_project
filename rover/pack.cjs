// Run with Node.js to bundle the offline edition after editing the course.
const fs = require('fs')
process.chdir(__dirname)
const read = (p) => fs.readFileSync(p, 'utf8')
const inline = (path, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path).toString('base64')
const logo = inline('mark.svg', 'image/svg+xml')
const surface = inline('mars.webp', 'image/webp')
const css = read('style.css').replace('mars.webp', surface)
let src = read('index.html'),
  scripts = []
src = src
  .replace(/<script defer src="([^"]+)"><\/script>\n/g, (_, p) => {
    const text = read(p).replaceAll('mark.svg', logo)
    scripts.push('<script>\n' + text.replace(/<\/script/gi, '<\\/script') + '\n</script>')
    return ''
  })
  .replace('mark.svg', logo)
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
const license = '<!--\n' + read('vendor/three-LICENSE.txt') + '\n' + '\n-->'
fs.writeFileSync(
  'Mars-RGSU.html',
  src.replace('</body>', () => license + '\n' + scripts.join('\n') + '\n</body>'),
)
