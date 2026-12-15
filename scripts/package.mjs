import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { zipSync } from 'fflate';

const {id, version} = JSON.parse(readFileSync('manifest.json'));
const dir = join('dist',id);
mkdirSync(dir,{recursive:true});
const files = {};
const checks = [];
for (const name of ['main.js','manifest.json','styles.css','LICENSE']) {
  copyFileSync(name,join(dir,name));
  const data = readFileSync(name);
  files[id+'/'+name] = data;
  checks.push(createHash('sha256').update(data).digest('hex')+'  '+id+'/'+name);
}
const zip = zipSync(files,{level:9,mtime:new Date(2020,0,1)});
const filename = id+'-'+version+'.zip';
writeFileSync(join('dist',filename),zip);
checks.push(createHash('sha256').update(zip).digest('hex')+'  '+filename);
writeFileSync('dist/SHA256SUMS.txt',checks.join('\n')+'\n');
console.log(checks.join('\n'));
