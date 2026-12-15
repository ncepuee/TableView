import { ClassicLevel } from 'classic-level';
import { randomBytes, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { basename, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { unzipSync } from 'fflate';

const [binary, asar] = process.argv.slice(2);
if (!binary || !existsSync(binary)) throw Error('Pass the path of an Obsidian executable and optionally its versioned app bundle.');
const base = realpathSync(mkdtempSync(join(tmpdir(), 'tableview-qa-')));
const profile = join(base, 'profile');
const vault = join(base, 'Test 库');
const config = join(vault, '.obsidian');
const plugins = join(config, 'plugins');
const qa = join(plugins, 'tableview-qa');
const manifest = JSON.parse(readFileSync('manifest.json'));
const target = join(plugins, manifest.id);
for (const folder of [profile, qa, target]) mkdirSync(folder, {recursive: true});
const json = (file, data) => writeFileSync(file, JSON.stringify(data));
const id = randomBytes(8).toString('hex');
const version = asar ? basename(asar).match(/^obsidian-(\d+\.\d+\.\d+)\.asar$/)?.[1] : process.env.TABLEVIEW_TEST_VERSION || '';
if (asar && !version) throw Error('Use a versioned Obsidian app bundle.');
if (asar) copyFileSync(asar, join(profile, basename(asar)));
const zip = unzipSync(readFileSync('dist/table-view-' + manifest.version + '.zip'));
for (const name of ['main.js', 'styles.css', 'manifest.json', 'LICENSE']) {
  writeFileSync(join(target, name), zip[manifest.id + '/' + name]);
}
json(join(qa, 'manifest.json'), {...manifest, id:'tableview-qa', name:'TableView QA'});
copyFileSync('tests/desktop/probe.cjs', join(qa,'main.js'));
json(join(config,'community-plugins.json'), [manifest.id, 'tableview-qa']);
json(join(config,'app.json'), {defaultViewMode:'preview', livePreview:true, showInlineTitle:false, propertiesInDocument:'hidden'});
json(join(profile,'obsidian.json'), {updateDisabled:true, vaults:{[id]:{path:vault,ts:Date.now(),open:true}}});
const prefs = new ClassicLevel(join(profile, 'Local Storage', 'leveldb'));
const put = (key, value) => prefs.put('_app://obsidian.md\x00\x01' + key, '\x01' + value);
await put('enable-plugin-' + id, 'true');
await put('most-recently-installed-version', version || manifest.minAppVersion);
await put('language', version ? 'zh' : 'en');
await prefs.close();
copyFileSync('examples/TableView.md', join(vault,'Example.md'));
for(const locale of ['EN','ZH']) {
  const file='Preview-'+locale+'.md';
  copyFileSync(join('examples',file),join(vault,file));
}
writeFileSync(join(vault,'Review.md'), '**TABLE I**  \nOriginal title\n\n| Name | Value |\n| --- | ---: |\n| A | 1 |\n');
writeFileSync(join(vault,'Legacy.md'), '**表1  参数表** %%tv-align:right%%\n\n| 名称 | 值 |\n|---|---:|\n| 数量 | 50 |\n');
const same='| Name | Value |\n| :--- | ---: |\n| A | 1.00 |\n';
writeFileSync(join(vault,'Modes.md'),'A paragraph.\n\n'+same+'\nAnother paragraph.\n\n'+same+'\n**表3  参数**\n\n| Item | Symbol |\n| --- | --- |\n| X | Y |\n');
copyFileSync(join(vault,'Modes.md'),join(vault,'RuleChoices.md'));
const longText='First section\n\n'+same+'\n'+Array.from({length:100},(_,i)=>'Paragraph '+i+'.\n\n').join('')+same+'\n';
writeFileSync(join(vault,'Long.md'),longText);
const scrolled='First\n\n'+same+'\n'+Array.from({length:145},(_,i)=>'Paragraph '+i+' with sample text.\n\n').join('')+
  '**表 II**\n**试售菜单**\n\n'+same+'\n'+Array.from({length:55},(_,i)=>'Later text '+i+'.\n\n').join('');
for (const mode of ['source','preview']) writeFileSync(join(vault,'Scrolled-'+mode+'.md'),scrolled);
writeFileSync(join(vault,'Roman.md'),'**表 I**\n**周六菜单**\n\n'+same+'\n**表 II**\n**第 $n_2$ 批面包数量**\n\n'+same+'\nAnother section.\n\n'+same);
writeFileSync(join(vault,'Empty.md'),'An empty note.\n');
writeFileSync(join(vault,'Plain.md'), 'Plain paragraph\n\n| Name | Result |\n| --- | ---: |\n| A | 1 |\n');
writeFileSync(join(vault,'Off.md'), '---\ncssclasses: [table-view-off]\n---\n\n| Name | Result |\n| --- | ---: |\n| A | 1 |\n');
const wide = '| '+Array.from({length:14},(_,i)=>'Metric-'+(i+1)).join(' | ')+' |\n|'+ '---:|'.repeat(14)+'\n|'+ '123.456|'.repeat(14)+'\n';
writeFileSync(join(vault,'Wide.md'), 'A regular sentence.\n\n'+wide);
const noteHash = () => createHash('sha256').update(readFileSync(join(vault,'Example.md'))).digest('hex');
const before = noteHash();
console.log('Isolated test folder', base);
for (const phase of ['first','restart']) {
  json(join(base,'phase.json'), phase);
  const report = join(base, phase + '.json');
  const app = spawn(resolve(binary), ['--user-data-dir=' + profile, '--disable-gpu', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion'], {windowsHide:true,stdio:['ignore','ignore','pipe']});
  let error = '';
  app.stderr.on('data', data => error = (error + data).slice(-1400));
  try {
    for (let i=0; !existsSync(report); i++) {
      if (i >= 330 || app.exitCode !== null) throw Error('Missing test report. ' + error);
      await delay(500);
    }
    const results = JSON.parse(readFileSync(report));
    console.log(JSON.stringify(results,null,2));
    if (!results.ok || results.version !== (version || manifest.minAppVersion) || noteHash() !== before) {
      throw Error('Host version, assertions or original file integrity check failed.');
    }
    for (let i=0; i<20 && app.exitCode === null; i++) await delay(250);
  } finally {
    if (app.exitCode === null && app.signalCode===null) {
      app.kill();
      for (let i=0; i<30 && app.exitCode===null && app.signalCode===null; i++) await delay(200);
    }
  }
}
console.log('Original Markdown SHA-256:', before);
