import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { unzipSync } from 'fflate';
const json = path => JSON.parse(readFileSync(path));
const m = json('manifest.json');
assert.match(m.id,/^[a-z]+(-[a-z]+)*$/);
assert.doesNotMatch(m.id,/obsidian|plugin$/);
assert.match(m.version,/^\d+\.\d+\.\d+$/);
assert.equal(m.id,'table-view');
if (process.env.GITHUB_REF_TYPE==='tag') assert.equal(process.env.GITHUB_REF_NAME,m.version);
assert.ok(m.author && m.name && m.description.length <= 250 && m.description.endsWith('.'));
assert.equal(m.isDesktopOnly,true);
assert.equal(json('versions.json')[m.version],m.minAppVersion);
for(const path of ['package.json','package-lock.json']) assert.equal(json(path).version,m.version);
for(const path of ['README.md','LICENSE','README_CN.md']) assert.ok(readFileSync(path,'utf8').trim());
const zip=unzipSync(readFileSync('dist/'+m.id+'-'+m.version+'.zip'));
assert.equal(Object.keys(zip).length,4);
for(const file of ['main.js','styles.css','manifest.json','LICENSE']) {
  const expected=readFileSync(file);
  assert.ok(expected.length);
  assert.equal(Buffer.compare(zip[m.id+'/'+file],expected),0);
  assert.equal(Buffer.compare(readFileSync('dist/'+m.id+'/'+file),expected),0);
}
for(const line of readFileSync('dist/SHA256SUMS.txt','utf8').trim().split('\n')) {
  const [sha,path]=line.split('  ');
  assert.equal(createHash('sha256').update(readFileSync('dist/'+path)).digest('hex'),sha);
}
const css=readFileSync('styles.css','utf8');
assert.doesNotMatch(css,/:has\s*\(|!\s*important\b|\btext-indent\s*:/i,'Check the community review CSS restrictions');
const js=readFileSync('main.js','utf8');
assert.doesNotMatch(js,/\.(?:createElement|createDocumentFragment)\s*\(/,'Use Obsidian element helpers in the plugin');
assert.doesNotMatch(js,/\b(?:node:fs|node:child_process|XMLHttpRequest|fetch\(|eval\(|navigator\.clipboard|process\.env|require\("electron")/);
assert.doesNotMatch(js,/[A-Za-z]:[\\/]/);
console.log('Verified manifest, version, ZIP contents, runtime boundaries and SHA-256 for '+m.id+' '+m.version);
