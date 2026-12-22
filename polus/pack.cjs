// Run with Node.js to bundle the offline edition after editing the course.
const fs = require('fs')
process.chdir(__dirname)
const read = (p) => fs.readFileSync(p, 'utf8')
const inline = (path, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path).toString('base64')
const logo = inline('mark.svg', 'image/svg+xml')
const surface = inline('pole.webp', 'image/webp')
const css = (read('style.css')+'\n'+read('orbit.css'))
  .replaceAll('missions.webp', inline('missions.webp', 'image/webp'))
  .replaceAll('pole.webp', surface)
  .replaceAll('fork.webp', inline('fork.webp', 'image/webp'))
let src = read('index.html').replaceAll('?v=orbit16', ''),
  scripts = []
src = src
  .replace(/<script defer src="([^"]+)"><\/script>\n/g, (_, p) => {
    const text = read(p)
      .replaceAll('mark.svg', logo)
      .replaceAll('ridge.webp', () => inline('ridge.webp', 'image/webp'))
      .replaceAll('grit.webp', () => inline('grit.webp', 'image/webp'))
    scripts.push('<script>\n' + text.replace(/<\/script/gi, '<\\/script') + '\n</script>')
    return ''
  })
  .replace('<link rel="stylesheet" href="orbit.css">','')
  .replace('mark.svg', logo)
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
scripts.unshift('<script>' + read('mobot-data.js') + '\n' + read('museum.js') + '</script>')
const license =
  '<!--\n' + read('vendor/three-LICENSE.txt') + read('vendor/unbounded-LICENSE.txt') + '\n' + '\n-->'
fs.writeFileSync(
  'Polus-7.html',
  src.replace('</body>', () => license + '\n' + scripts.join('\n') + '\n</body>'),
)
