"""Build the GitHub Pages entry and, optionally, the self-contained edition.
Run python3 _src/pack.py [path-to-offline.html] from the site directory.
The page is a generated asset. Make changes in _src/page.html and the individual
stylesheets and scripts. Static assets are versioned with the worker.
"""
import sys,base64,hashlib,re,gzip
from pathlib import Path
root=Path(__file__).resolve().parent.parent
def read(name):return (root/name).read_text()
def data(name):
 ext=name.rsplit('.',1)[1]
 mime={'woff2':'font/woff2','png':'image/png','svg':'image/svg+xml','webp':'image/webp'}[ext]
 return 'data:'+mime+';base64,'+base64.b64encode((root/name).read_bytes()).decode()
def encode(s):
 return s.replace('</script',r'<\/script')
def render(offline):
 html=read('_src/page.html')
 css='\n'.join(read(name+'.css') for name in ['style','studio','cover'])
 js='\n;\n'.join(read(name+'.js') for name in ['speed','data','studio','app','cover','director'])
 embed=''
 if offline:
  html=re.sub(r'<(?:link rel="preload"|meta property="og:image"|source )[^>]*>','',html)
  css=css.replace('url(_src/pre.webp)','none')
  for name in ['assets/three.min.js','assets/head.js','models.js?v=4']:
   embed+='<script type="text/plain" id="embedded-'+name+'">'+encode(read(name.split('?')[0]))+'</script>\n'
  embed+='<!--\n'+read('assets/three-LICENSE.txt').replace('--','—')+'\n-->'
 else:
  for full,small in [('products','projects'),('scalp','scan')]:
   # Type selection in supporting browsers, WebP fallback on older ones.
   css=re.sub(r'background:url\(assets/'+full+r'\.webp\)([^;}]*)(?=[;}])',lambda m:m[0]+';background-image:image-set(url(assets/'+small+'.avif) type("image/avif"),url(assets/'+full+'.webp) type("image/webp"))',css)
  css=css.replace('url(_src/pre.webp)','url('+data('_src/pre.webp')+')')
  css+='\n.big .artwork:not(.preview) .product{background-image:url(assets/products.webp)}\n'
 css=css.replace('url(assets/manrope.woff2)','url('+data('assets/text.woff2')+')')
 html=html.replace('<!--css-->','<style>'+css+'</style>')
 html=html.replace('<!--scripts-->',embed+'<script>'+encode(js)+'</script>')
 for f in ['mark.svg','qr.png']+(['hero.webp','products.webp','scalp.webp'] if offline else []):
  html=html.replace('assets/'+f,data('assets/'+f))
 # When the weight is embedded, keep the corresponding font license too.
 html=html.replace('</body>','<!--\n'+read('assets/manrope-OFL.txt').replace('--','—')+'\n-->\n</body>')
 return html
online=render(False)
worker=read('_src/cache.js')
digest=hashlib.sha256((online+worker+read('models.js')).encode())
for path in sorted((root/'assets').iterdir()):
 if path.is_file():digest.update(path.read_bytes())
version=digest.hexdigest()[:14]
h=online.replace('__RELEASE__',version)
(root/'index.html').write_text(h)
(root/'sw.js').write_text(worker.replace('__RELEASE__',version))
print(version,len(h.encode()),'gzip',len(gzip.compress(h.encode(),compresslevel=6)))
if len(sys.argv)>1:
 html=render(True).replace('__RELEASE__',version)
 assert 'src="assets/' not in html and 'url(assets/' not in html
 Path(sys.argv[1]).write_text(html)
 print('offline',len(html.encode()))
