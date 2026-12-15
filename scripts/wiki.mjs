import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const dir='wiki';
const names=readdirSync(dir).filter(n=>n.endsWith('.md')).sort();
const files=new Map(names.map(name=>[name,readFileSync(join(dir,name),'utf8').replaceAll('\r\n','\n')]));
for (const name of ['Home.md','_Sidebar.md','_Footer.md']) assert.ok(files.has(name),name);
const sidebar=files.get('_Sidebar.md');
const github='https://github.com/ncepuee/TableView';
const pages=new Map();
for(const [name,body] of files) {
  if (!name.startsWith('_')) {
    assert.ok(sidebar.includes(']('+name+')'),'Missing navigation for '+name);
    assert.ok(files.has(name.endsWith('-ZH.md')?name.replace('-ZH.md','.md'):name.replace('.md','-ZH.md')),'Missing translation for '+name);
  }
  assert.doesNotMatch(body,/(?:[a-z]:[\\/](?!\/)|\/(?:Users|home)\/|192\.168\.|github_pat_|gh[pousr]_[a-z0-9]{24,}|BEGIN [A-Z ]*PRIVATE KEY)/i);
  const deployed=body.replace(/\]\(([^)]+)\)/g,(link,target)=>{
    if(target.startsWith('https://')) return link;
    assert.ok(files.has(target),name+' references '+target);
    const page=target==='_Sidebar.md'?'Home':target.slice(0,-3);
    return ']('+github+'/wiki/'+page+')';
  });
  pages.set(name,deployed);
}
const [mode,folder]=process.argv.slice(2);
if(mode){
  assert.ok(['--sync','--compare'].includes(mode)&&folder,'Use --sync or --compare and a Wiki checkout');
  const git=resolve(folder,'.git');
  assert.ok(existsSync(git)&&existsSync(join(git,'config')),'Expected a standalone Wiki clone');
  assert.ok(readFileSync(join(git,'config'),'utf8').includes(github+'.wiki.git'),'Unexpected Wiki target');
  for(const [name,content] of pages){
    const dest=join(folder,name);
    if(mode==='--sync')writeFileSync(dest,content);
    assert.equal(readFileSync(dest,'utf8').replaceAll('\r\n','\n'),content,name);
  }
}
console.log('Verified '+pages.size+' Wiki files, language pairs and navigation.');
