'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'package.js'), 'utf8');

function runExporter(sourceText = source, extra = {}) {
  const window = {};
  const context = {
    window, TextEncoder, Uint8Array, DataView, Blob, Date, atob, URL,
    document: { baseURI: 'https://example.test/course/index.html' },
    fetch: () => { throw new Error('Unexpected network request'); }, ...extra
  };
  vm.runInNewContext(sourceText, context, { filename: 'package.js' });
  return { api: context.window.SafetyPackage, context };
}

// A separate implementation (Python's standard library) verifies the archive,
// its CRC-32 values and exact bytes. The temporary artifact is removed on return.
function verifyZip(bytes, expected, inspectManifest = false) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rgsu-package-check-'));
  try {
    const archive = path.join(tmp, 'course.zip');
    fs.writeFileSync(archive, bytes);
    const input = { expected: Object.fromEntries(Object.entries(expected).map(([name, data]) => [name, Buffer.from(data).toString('base64')])), manifest: inspectManifest };
    const python = `
import base64, json, sys, zipfile, xml.etree.ElementTree as ET
request=json.load(sys.stdin)
with zipfile.ZipFile(sys.argv[1]) as z:
 assert z.testzip() is None, 'CRC mismatch'
 names=z.namelist()
 assert len(names)==len(set(names)), 'Duplicate ZIP entries'
 assert set(names)==set(request['expected']), (names, list(request['expected']))
 for info in z.infolist():
  assert info.compress_type==zipfile.ZIP_STORED
  assert info.flag_bits & 0x800, 'UTF-8 flag must be set'
  assert z.read(info.filename)==base64.b64decode(request['expected'][info.filename]), info.filename
 if request['manifest']:
  assert 'imsmanifest.xml' in names
  ns={'i':'http://www.imsproject.org/xsd/imscp_rootv1p1p2','a':'http://www.adlnet.org/xsd/adlcp_rootv1p2'}
  doc=ET.fromstring(z.read('imsmanifest.xml'))
  assert doc.tag=='{'+ns['i']+'}manifest'
  assert doc.find('i:metadata/i:schema',ns).text=='ADL SCORM'
  assert doc.find('i:metadata/i:schemaversion',ns).text=='1.2'
  organizations=doc.find('i:organizations',ns)
  org=doc.find('i:organizations/i:organization',ns)
  assert organizations.attrib['default']==org.attrib['identifier']
  item=org.find('i:item',ns)
  assert item.find('a:masteryscore',ns) is None, 'A numeric mastery override would lose the critical-question gate'
  resources=doc.findall('i:resources/i:resource',ns)
  assert len(resources)==1
  resource=resources[0]
  assert item.attrib['identifierref']==resource.attrib['identifier']
  assert resource.attrib['type']=='webcontent'
  assert resource.attrib['{'+ns['a']+'}scormtype']=='sco'
  assert resource.attrib['href']=='index.html'
  declared=[f.attrib['href'] for f in resource.findall('i:file',ns)]
  assert len(declared)==len(set(declared))
  assert set(declared)==set(names)-{'imsmanifest.xml','INSTRUCTOR.txt'}
  for name in declared:
   assert name in names and not name.startswith('/') and '..' not in name.split('/') and ':' not in name
 print(json.dumps({'entries':len(names),'bytes':sum(i.file_size for i in z.infolist())}))
`;
    return JSON.parse(execFileSync('python3', ['-c', python, archive], { input: JSON.stringify(input), encoding: 'utf8' }));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

function coursePayload() {
  const { api } = runExporter();
  return Object.fromEntries(Array.from(api.FILES, name => [name, fs.readFileSync(path.join(root, name)).toString('base64')]));
}

test('ZIP records, CRC-32, nested paths, UTF-8 names and empty files are independently readable', async () => {
  const { api } = runExporter();
  const expected = {
    'known.txt': Buffer.from('123456789'),
    'assets/схема.svg': Buffer.from('<svg><text>РГСУ</text></svg>'),
    'empty.txt': Buffer.alloc(0),
    'binary.bin': Buffer.from([0, 1, 2, 127, 128, 254, 255])
  };
  const blob = api.zip(Object.entries(expected).map(([name, data]) => ({ name, data })));
  assert.equal(blob.type, 'application/zip');
  const bytes = Buffer.from(await blob.arrayBuffer());
  assert.equal(bytes.readUInt32LE(14), 0xcbf43926); // Standard CRC-32 test vector.
  assert.equal(verifyZip(bytes, expected).entries, 4);
  const empty = Buffer.from(await api.zip([]).arrayBuffer());
  assert.equal(verifyZip(empty, {}).entries, 0);
});

test('SCORM export from embedded files has a valid XML resource graph and no network dependency', async () => {
  const payload = coursePayload();
  const { api } = runExporter(source, { window: { SAFETY_PACKAGED_FILES: payload } });
  const blob = await api.createScorm();
  const expected = Object.fromEntries(Object.entries(payload).map(([name, encoded]) => [name, Buffer.from(encoded, 'base64')]));
  expected['imsmanifest.xml'] = Buffer.from(api.manifest());
  // Read the known instructor text from the emitted archive, then independently
  // verify the whole archive with Python; its content is asserted separately.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rgsu-instructor-check-'));
  try {
    const archive = path.join(tmp, 'course.zip');
    fs.writeFileSync(archive, Buffer.from(await blob.arrayBuffer()));
    const instructor = execFileSync('python3', ['-c', 'import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read("INSTRUCTOR.txt"))', archive]);
    assert.match(instructor.toString('utf8'), /общего профиля ключевых вопросов 5, для специальных — 6/);
    expected['INSTRUCTOR.txt'] = instructor;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const summary = verifyZip(Buffer.from(await blob.arrayBuffer()), expected, true);
  assert.equal(summary.entries, api.FILES.length + 2);
});

test('hosted export reads only the declared files under the current course URL', async () => {
  const requested = [];
  const { api } = runExporter(source, {
    fetch: async (url, options) => {
      requested.push(url);
      assert.equal(options.credentials, 'same-origin');
      const parsed = new URL(url);
      assert.equal(parsed.origin, 'https://example.test');
      assert.ok(parsed.pathname.startsWith('/course/'));
      const data = fs.readFileSync(path.join(root, parsed.pathname.slice('/course/'.length)));
      return { ok: true, arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) };
    }
  });
  const blob = await api.createScorm();
  assert.ok(blob.size > 1000);
  assert.deepEqual(requested.sort(), Array.from(api.FILES, name => 'https://example.test/course/' + name).sort());
});

test('hosted export surfaces missing assets instead of silently delivering a broken package', async () => {
  const { api } = runExporter(source, { fetch: async () => ({ ok: false }) });
  await assert.rejects(api.createScorm(), /Course file unavailable/);
});

test('standalone builder preserves script order and portable exporter file names', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rgsu-standalone-check-'));
  try {
    const { api } = runExporter();
    for (const name of [...Array.from(api.FILES), 'build.py']) {
      const target = path.join(tmp, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(root, name), target);
    }
    execFileSync('python3', [path.join(tmp, 'build.py')], { encoding: 'utf8' });
    const html = fs.readFileSync(path.join(tmp, 'dist/course.html'), 'utf8');
    assert.ok(!/<script\b[^>]*\bsrc=/i.test(html), 'Standalone must not require external scripts');
    assert.ok(!/<link\b[^>]*rel="stylesheet"/i.test(html), 'CSS must be embedded');
    const scripts = Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi), match => match[1]);
    assert.equal(scripts.length, 9, 'Payload, content, assessment, LMS, package, privacy lab, comics data, comics player and app');
    assert.match(scripts[6], /SafetyComicsContent/);
    assert.match(scripts[7], /SafetyComicPlayer/);
    assert.match(scripts[0], /SAFETY_PACKAGED_FILES/);
    assert.match(scripts[1], /COURSE_DATA/);
    assert.match(scripts[2], /SafetyAssessment/);
    assert.match(scripts[3], /SafetyLMS/);
    assert.match(scripts[4], /SafetyPackage/);
    assert.match(scripts[5], /PrivacyLab/);
    scripts.forEach((script, i) => {
      assert.doesNotThrow(() => new vm.Script(script, { filename: 'inline-' + i + '.js' }));
      assert.doesNotMatch(script, /<\/(?:script|body|html)/i, 'Embedded HTML exports must not resemble the containing document boundary');
    });
    const context = { window: {}, TextEncoder, Uint8Array, DataView, Blob, Date, atob, URL,
      fetch: () => { throw new Error('Standalone SCORM export must not fetch'); } };
    vm.runInNewContext(scripts[0], context);
    vm.runInNewContext(scripts[4], context);
    assert.ok(JSON.stringify(Array.from(context.window.SafetyPackage.FILES)) === JSON.stringify(Array.from(api.FILES)), 'Do not replace exporter archive paths with data URLs');
    assert.equal(context.window.SAFETY_STANDALONE, true);
    assert.ok(Object.values(context.window.SAFETY_PACKAGED_FILES).every(v => typeof v === 'string'));
    assert.ok((await context.window.SafetyPackage.createScorm()).size > 1000);
    assert.ok(html.includes('data:image/svg+xml;base64,'), 'Standalone illustrations must be embedded');
    assert.ok(scripts[6].includes('data:image/webp;base64,'), 'Comic artwork must be available offline');
    vm.runInNewContext(scripts[6], context);
    assert.equal(context.window.SafetyComicsContent.episodes.length, 6);
    for (const episode of context.window.SafetyComicsContent.episodes) {
      const name = 'assets/comics/' + episode.id + '.webp';
      assert.ok(episode.art === 'data:image/webp;base64,' + context.window.SAFETY_PACKAGED_FILES[name], 'Comic art must resolve from the exact embedded archive bytes: ' + episode.id);
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
