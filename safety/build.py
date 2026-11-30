#!/usr/bin/env python3
"""Build a static distribution and a fully self-contained HTML course."""
from pathlib import Path
import base64, json, re, shutil, zipfile

ROOT=Path(__file__).resolve().parent
DIST=ROOT/'dist'
FILES=['index.html','styles.css','content.js','assessment.js','lms.js','app.js','package.js','privacy-lab.js','privacy-lab.css','comics-content.js','comics-player.js','comics.css','assets/comics/accounts.webp','assets/comics/phishing.webp','assets/comics/data.webp','assets/comics/devices.webp','assets/comics/ai.webp','assets/comics/incident.webp','assets/hero-lab.svg','assets/hazard-room.svg','assets/favicon.svg','assets/lesson-start.svg','assets/lesson-space.svg','assets/lesson-electric.svg','assets/lesson-fire.svg','assets/lesson-help.svg','assets/lesson-finish.svg','assets/hero-cyber.svg','assets/cyber-desk.svg','assets/lesson-accounts.svg','assets/lesson-phishing.svg','assets/lesson-data.svg','assets/lesson-devices.svg','assets/lesson-ai.svg','assets/lesson-incident.svg']
DIST.mkdir(exist_ok=True)
for name in FILES:
    target=DIST/name
    target.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(ROOT/name,target)

html=(ROOT/'index.html').read_text()
for name in FILES:
    if name.endswith('.css'):
        css=(ROOT/name).read_text()
        html=re.sub(r'<link rel="stylesheet" href="'+re.escape(name)+r'(?:\?[^"]*)?">',lambda _: '<style>'+css+'</style>',html)
image_data={name:'data:'+('image/svg+xml' if name.endswith('.svg') else 'image/webp')+';base64,'+base64.b64encode((ROOT/name).read_bytes()).decode() for name in FILES if name.endswith(('.svg','.webp'))}
payload={name:base64.b64encode((ROOT/name).read_bytes()).decode() for name in FILES}
flags='<script>window.SAFETY_STANDALONE=true;window.SAFETY_PACKAGED_FILES='+json.dumps(payload,separators=(',',':'))+';</script>'
html=re.sub(r'<script src="content\.js(?:\?[^"]*)?"></script>',lambda m: flags+'\n'+m.group(0),html)
for name in FILES:
    if name.endswith('.js'):
        text=(ROOT/name).read_text()
        if name == 'app.js':
            for path,data in image_data.items():
                text=text.replace(path,data)
        elif name == 'comics-content.js':
            # Reuse the embedded archive bytes so each raster image occurs only once.
            for path in image_data:
                if not path.endswith('.webp'):
                    continue
                expression="'data:image/webp;base64,'+window.SAFETY_PACKAGED_FILES["+json.dumps(path)+"]"
                text=re.sub(r"(['\"])"+re.escape(path)+r"\1",lambda _: expression,text)
        # Keep inline scripts safe for HTML parsing and preview servers that
        # inject before a closing body tag, including HTML export strings.
        text=re.sub(r'</(script|body|html)',lambda match: '<\\/'+match.group(1),text,flags=re.I)
        html=re.sub(r'<script src="'+re.escape(name)+r'(?:\?[^"]*)?"></script>',lambda _: '<script>\n'+text+'\n</script>',html)
for path,data in image_data.items(): html=html.replace('href="'+path+'"','href="'+data+'"')
(DIST/'course.html').write_text(html)
(DIST/'.nojekyll').write_text('')
print(json.dumps({'files':len(FILES)+2,'standalone_bytes':len(html.encode()),'distribution':str(DIST)},ensure_ascii=False))
