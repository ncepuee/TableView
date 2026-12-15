import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import './wiki.mjs';

const read=path=>readFileSync(path,'utf8').replaceAll('\r\n','\n');
const {version,minAppVersion}=JSON.parse(read('manifest.json'));
const project='https://github.com/ncepuee/TableView';
const release='docs/releases/'+version+'.md';
const notes=read(release);
for(const name of ['main.js','manifest.json','styles.css']){
  const hash=createHash('sha256').update(readFileSync('dist/table-view/'+name)).digest('hex');
  assert.ok(notes.includes(hash+'  '+name),'Update release checksum for '+name);
}
assert.ok(read('CHANGELOG.md').includes('## '+version+' '));
const used=new Set();
let previous;
for(const name of ['README.md','README_CN.md']){
  const body=read(name);
  const badges=[...body.matchAll(/<img alt="[^"]+" src="(https:[^"]+)"/g)].map(m=>m[1]);
  assert.equal(badges.length,9,'Expected two badge rows');
  if(previous)assert.deepEqual(badges,previous);
  previous=badges;
  for (const marker of [project+'/releases/tag/'+version,'Release-v'+version,'Agent_used%40'+version,'Obsidian_Desktop-'+minAppVersion+'%2B',project+'/wiki','tableview-logo.svg','/stars/ncepuee/TableView']){
    assert.ok(body.includes(marker),name+' missing '+marker);
  }
  for(const match of body.matchAll(/(?:src="|\]\()(docs\/screenshots\/[^")]+\.png)/g))used.add(match[1]);
}
for(const file of readdirSync('docs/screenshots')){
  const path='docs/screenshots/'+file;
  assert.ok(used.has(path),'Unreferenced image '+file);
  const data=readFileSync(path);
  assert.equal(data.subarray(1,4).toString(),'PNG');
  for(let pos=8;pos+8<=data.length;pos+=12+data.readUInt32BE(pos)){
    const chunk=data.toString('ascii',pos+4,pos+8);
    assert.ok(!['eXIf','tEXt','iTXt','zTXt'].includes(chunk),'Review image metadata '+file);
  }
}
for(const folder of ['.','docs','docs/releases','wiki']){
  for(const file of readdirSync(folder).filter(f=>f.endsWith('.md'))){
    const path=join(folder,file);
    const body=read(path);
    for(const match of body.matchAll(/(?:\]\(|(?:href|src)=")([^)"\s]+)/g)){
      const target=match[1].split('#')[0];
      if(!target||target.startsWith('https://'))continue;
      assert.ok(existsSync(join(dirname(path),target)),path+' missing '+target);
    }
  }
}
console.log('Verified bilingual badges, local links, screenshot metadata and release notes.');
