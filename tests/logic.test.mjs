import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findTables, captionEdit, removeCaption, replaceCaption, roman, labelKind, isHeader, parseCaption } from '../src/captions.ts';
import { gridAt, splitRow, markdown, visibleRows, stats, numeric, fromTSV, excelText, blankGrid } from '../src/grid.ts';
import { DisplayDraft, resolveRules, preferences, bodyClasses, tableKey, updateTableStyle, displayKeys, noteKey, resolveDisplay } from '../src/settings.ts';

const source = readFileSync('examples/TableView.md','utf8');
const rows = source.split(/\r?\n/);
const tables = findTables(source);
const grid = gridAt(rows,tables[0]);

test('detect both caption styles in the sample',()=>{
  assert.equal(tables.length,2);
  assert.equal(tables[0].caption.label,'TABLE I');
  assert.equal(tables[1].caption.label,'表 2');
  assert.equal(tables[1].caption.title,'周末订单统计');
});
test('safe when a paragraph refers to a table',()=>{
  for (const text of ['Table I shows two methods','表2说明如下','**Discussion**','We use Table I','### Table I']) {
    assert.equal(findTables(text+'\n\n|A|\n|---|\n|B|')[0].caption,undefined);
  }
});
test('English number and Chinese section number validation',()=>{
  assert.equal(labelKind('TABLE XII'),'en');
  assert.equal(labelKind('表 2-1'),'zh');
  assert.equal(labelKind('表一'),'zh');
  assert.equal(labelKind('TABLE I\nparagraph'),undefined);
  assert.equal(roman(49),'XLIX');
  assert.equal(roman(0),'0');
});
test('table alignment markers and edge pipes',()=>{
  assert.equal(isHeader('A | B',':---|:--:'),true);
  assert.equal(isHeader('| A | B |','|---|'),false);
  assert.equal(isHeader('A','---'),false);
  assert.equal(isHeader('| A |','|---|'),true);
});
test('skip code blocks, math, comments and frontmatter',()=>{
  const sample='|x|y|\n|-|-|\n|a|b|';
  for (const [begin,end] of [['---','---'],['~~~yaml','~~~'],['\x60\x60\x60','\x60\x60\x60'],['$$','$$'],['%%','%%'],['<!--','-->']]) {
    assert.equal(findTables(begin+'\n'+sample+'\n'+end+'\n\n'+sample).length,1);
  }
});
test('English caption editing changes only the selected prefix',()=>{
  const edit=captionEdit(tables[0],'TABLE VI','Items sold');
  assert.equal(edit.from.line,tables[0].caption.start);
  assert.equal(edit.to.line,tables[0].line);
  assert.equal(edit.text,'**TABLE VI**  \nItems sold\n\n');
  assert.equal(captionEdit(tables[0],'bad','Title'),undefined);
  assert.equal(captionEdit(tables[0],'TABLE I','bad\nTitle'),undefined);
});
test('Chinese captions round trip with no space before number',()=>{
  const edit=captionEdit(tables[1],'表1','本周菜单');
  assert.equal(parseCaption([edit.text.trim()],0).title,'本周菜单');
});
test('blank table and alignment survive conversion',()=>{
  const blank=blankGrid(5,8,false);
  const md=markdown(blank);
  assert.deepEqual(gridAt(md.split('\n'),findTables(md)[0]),blank);
});
test('protect escaped pipes in links',()=>{
  assert.deepEqual(splitRow('| [[abc\\|a]] | X\\|Y |'),['[[abc\\|a]]','X\\|Y']);
});
test('sort a copy numerically and preserve original precision',()=>{
  const copy=JSON.stringify(grid);
  assert.deepEqual(visibleRows(grid.rows,'',{col:2,direction:1}).map(r=>r[2]),['1.80','2.40','6.30','11.50']);
  assert.equal(JSON.stringify(grid),copy);
  assert.equal(visibleRows(grid.rows,'LeMON taRt').length,1);
  assert.deepEqual(stats(grid.rows,2),{count:4,min:1.8,max:11.5,mean:5.5});
});
test('summary ignores units, blank cells and unavailable values',()=>{
  assert.equal(numeric('−1.23e+2'),-123);
  assert.equal(numeric('1,000.4'),1000.4);
  for (const value of ['','—','10 V','8%','1,00','1e999','Infinity']) assert.equal(numeric(value),undefined);
  assert.equal(stats([['A'],['B']],0),undefined);
});
test('quoted spreadsheet data, embedded line breaks and pipes',()=>{
  const g=fromTSV('Name\tValue\r\n"A|B"\t2.0\r\n"line1\nline2"\t-3\r\n');
  assert.deepEqual(g.rows,[['A\\|B','2.0'],['line1<br>line2','-3']]);
  assert.equal(g.align[1],'---:');
  assert.equal(findTables(markdown(g)).length,1);
});
test('reject malformed or oversized data',()=>{
  for (const value of ['x','A\tB\nC','A\tB\n"unclosed\t2','x'.repeat(200001)]) assert.equal(fromTSV(value),undefined);
});
test('spreadsheet copy protects leading formula signs',()=>{
  const g=fromTSV('A\tB\n=2+3\t-20\n@foo\t+12');
  assert.equal(excelText(g),"A\tB\n'=2+3\t-20\n'@foo\t+12");
  assert.ok(!markdown(g).includes("'=2"));
});
test('settings fallback, scope and style classes',()=>{
  assert.deepEqual(preferences({preset:'bad',fullWidth:'bad'}),preferences(null));
  assert.deepEqual(bodyClasses(preferences({scope:'off',captions:false})),['tv-ieee','tv-readable','tv-align-center','tv-cells-markdown','tv-pencils']);
  assert.ok(bodyClasses(preferences({preset:'classic',scope:'marked'})).includes('tv-marked'));
});
test('legacy positions are readable and removed by a save without reformatting the caption',()=>{
  for (const caption of ['**表1  参数表**','__表 1：参数表__','**TABLE I**  \nParameters']) {
    const note = caption+' %%tv-align:center%%\n\n| 名称 | 值 |\n|---|---:|\n| 数量 | 50 |\n';
    const target=findTables(note)[0];
    assert.equal(target.caption.align,'center');
    const edit=captionEdit(target,target.caption.label,target.caption.title,note.split('\n'));
    assert.equal(replaceCaption(note,note,edit),note.replace(' %%tv-align:center%%',''));
    assert.equal(captionEdit(target,'TABLE II','New title').text,'**TABLE II**  \nNew title\n\n');
  }
});
test('ordinary notes are never reformatted on alignment changes',()=>{
  for(const caption of ['**表1   参数表**','__表 1：参数表__','TABLE I  \nParameters %%unrelated%%','表 1']) {
    const text=caption+'\n\n| 名称 | 值 |\n|---|---:|\n| 数量 | 50 |\n';
    const t=findTables(text)[0];
    const edit=captionEdit(t,t.caption.label,t.caption.title,text.split('\n'));
    assert.equal(replaceCaption(text,text,edit),text);
  }
});
test('reading mode preserves CRLF and refuses stale edits',()=>{
  const text=source.replace(/\r?\n/g,'\r\n');
  const edit=captionEdit(tables[0],'TABLE II','New caption');
  const result=replaceCaption(text,source,edit);
  assert.ok(result.includes('**TABLE II**  \r\nNew caption\r\n\r\n|'));
  assert.equal(result.slice(result.indexOf('| Item')), text.slice(text.indexOf('| Item')));
  assert.throws(()=>replaceCaption('changed'+text,source,edit));
});
test('alignment and button defaults handle older settings',()=>{
  const prefs=preferences({preset:'classic'});
  assert.equal(prefs.align,'center');
  assert.equal(prefs.cells,'markdown');
  assert.equal(prefs.pencil,true);
  assert.ok(!bodyClasses(preferences({pencil:false})).includes('tv-pencils'));
});
test('single-table alignment stays in preferences, scoped to the note and number',()=>{
  const key=tableKey('Folder/Example.md','表 1');
  assert.equal(tableKey('Folder/Example.md','表1'),key);
  assert.notEqual(tableKey('Other/Example.md','表1'),key);
  assert.equal(tableKey('A.md','TABLE I'),tableKey('A.md','table  i'));
  const saved=updateTableStyle({},'Folder/Example.md',undefined,'表1',{cells:'center'});
  assert.deepEqual(preferences({tables:saved}).tables,{[key]:{cells:'center'}});
  const moved=updateTableStyle(saved,'Folder/Example.md','表1','表 2',{align:'right',cells:'markdown'});
  assert.deepEqual(moved,{[tableKey('Folder/Example.md','表2')]:{align:'right',cells:'markdown'}});
  assert.deepEqual(updateTableStyle(moved,'Folder/Example.md','表2','表2',{}),{});
  assert.equal(saved[key].cells,'center');
  assert.ok(!JSON.stringify(moved).includes('Example.md'));
});
test('malformed per-table preferences cannot alter table display',()=>{
  const key=tableKey('A.md','TABLE I');
  const tables={bad:{cells:'left'},[key]:{align:'center',cells:'bad',extra:'text'}};
  assert.deepEqual(preferences({tables}).tables,{[key]:{align:'center'}});
  assert.deepEqual(preferences({tables:{[key]:{align:'unknown'}}}).tables,{});
});
test('old and invalid language choices follow Obsidian while explicit overrides persist',()=>{
  for (const locale of [undefined,'fr',null,'zh-Hans',1]) assert.equal(preferences({locale}).locale,'auto');
  for (const locale of ['auto','zh','en']) assert.equal(preferences({locale}).locale,locale);
  assert.equal(preferences({locale:'en',cells:'center'}).cells,'center');
});
test('display choices for native and academic tables have note and table scope',()=>{
  const note=noteKey('A.md');
  const [first,second]=displayKeys('A.md',tables);
  const displays = preferences({displays:{[note]:'native',[second]:'paper'}}).displays;
  assert.equal(resolveDisplay(displays,note,first),'native');
  assert.equal(resolveDisplay(displays,note,second),'paper');
  assert.equal(resolveDisplay({},note,first),'');
  assert.notEqual(first,displayKeys('B.md',tables)[0]);
  assert.deepEqual(preferences({displays:{bad:'paper',[note]:'unknown'}}).displays,{});
});
test('identical uncaptioned headers are independent across prose and data edits',()=>{
  const grid='| Name | Value |\n| -- | --: |\n| A | 1 |';
  const text=grid+'\n\n'+grid;
  const keys=data=>displayKeys('A.md',findTables(data));
  const two=keys(text);
  assert.notEqual(two[0],two[1]);
  assert.deepEqual(two,keys('Intro\n\n'+text.replace('A | 1','D | 42').replace('Name | Value','Name   |   Value')));
  assert.deepEqual(two,keys('**表1  参数**\n\n'+text));
  assert.ok(!JSON.stringify(two).includes('Name'));
});
test('switching the display style preserves existing paper alignments',()=>{
  const key=tableKey('A.md','表1');
  const setting={tables:{[key]:{align:'right',cells:'center'}},align:'left',cells:'markdown'};
  const next=preferences({...setting,displays:{[noteKey('A.md')]:'native'}});
  assert.deepEqual(next.tables,setting.tables);
  assert.deepEqual(preferences({...next,displays:{}}),preferences(setting));
});
test('Chinese Roman labels and two bold lines round-trip, including inline formulas',()=>{
  for (const r of ['I','II','III','IV','V','Ⅵ']) {
    const cap='**表 '+r+'**\n**参数 $m_1$（$\\text{s}^{-1}$）**';
    const text='前文\n\n'+cap+'\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n后文\n';
    const target=findTables(text)[0];
    assert.equal(target.caption.label,'表 '+r);
    assert.equal(target.caption.title,'参数 $m_1$（$\\text{s}^{-1}$）');
    assert.equal(replaceCaption(text,text,captionEdit(target,'表 '+r,target.caption.title,text.split('\n'))),text);
    const changed=captionEdit(target,'表 VII','参数 $m_2$',text.split('\n'));
    assert.equal(changed.text,'**表 VII**\n**参数 $m_2$**\n\n');
    assert.equal(replaceCaption(text,text,removeCaption(target)),text.replace(cap+'\n\n',''));
  }
  assert.equal(parseCaption(['表 II 列出了结果。'],0),undefined);
  assert.equal(parseCaption(['**表 III　今日菜单**'],0).title,'今日菜单');
});
test('removal requires a caption, keeps CRLF, and refuses a stale snapshot',()=>{
  const text='摘要\r\n\r\n**表1　数据**\r\n\r\n| A |\r\n|---|\r\n| 42 |\r\n';
  const remove=removeCaption(findTables(text)[0]);
  const result=replaceCaption(text,text,remove);
  assert.equal(result,text.replace('**表1　数据**\r\n\r\n',''));
  assert.equal(removeCaption(findTables(result)[0]),undefined);
  assert.throws(()=>replaceCaption('changed'+text,text,remove));
});
test('note presets and temporary uniform display never discard table choices',()=>{
  const note=noteKey('A.md'),[key]=displayKeys('A.md',tables);
  const displays={[key]:'paper',[note]:'native'};
  const raw={noteStyles:{[note]:{uniform:true,preset:'classic'},bad:{uniform:'yes',preset:'unknown'}},displays};
  const p=preferences(raw);
  assert.deepEqual(p.noteStyles,{[note]:{uniform:true,preset:'classic'}});
  assert.equal(resolveDisplay(p.displays,note,key,p.noteStyles[note]),'native');
  assert.equal(resolveDisplay(p.displays,note,key,{uniform:false}),'paper');
  assert.deepEqual(p.displays,displays);
  assert.deepEqual(preferences({noteStyles:{[note]:{uniform:'bad',preset:'bad'}}}).noteStyles,{});
});

test('rule changes stay local to a draft and keep unrelated settings on save',()=>{
  const note=noteKey('A.md'),[first,second]=displayKeys('A.md',tables);
  const before=preferences({displays:{[first]:'paper'},noteStyles:{[note]:{preset:'classic'}}});
  const draft=new DisplayDraft(before,note);
  assert.deepEqual(before.tablePresets,{});
  draft.set(first,{mode:'paper',preset:'ieee'});
  draft.set(second,{mode:'paper',preset:'classic'});
  draft.set(note,{mode:'paper',preset:'classic',uniform:true});
  assert.equal(resolveRules(draft.get(note),draft.get(first)),'classic');
  draft.set(note,{...draft.get(note),uniform:false});
  assert.equal(resolveRules(draft.get(note),draft.get(first)),'ieee');
  assert.equal(draft.size,3);
  const saved=draft.apply({...before,cells:'center'});
  assert.equal(saved.cells,'center');
  assert.deepEqual(saved.tablePresets,{[first]:'ieee',[second]:'classic'});
  assert.deepEqual(before.tablePresets,{});
  assert.deepEqual(preferences(JSON.parse(JSON.stringify(saved))),saved);
  const updated=new DisplayDraft(saved,note);
  updated.set(first,{mode:'paper'});
  updated.set(second,{mode:''});
  assert.equal(resolveRules(updated.get(note),updated.get(first)),'classic');
  const reset=updated.apply(saved);
  assert.deepEqual(reset.tablePresets,{});
  assert.equal(reset.displays[second],undefined);
  assert.equal(reset.displays[first],'paper');
});

test('native or inherited rule choices respect the note mode and ignore invalid settings',()=>{
  const key=noteKey('B.md');
  assert.deepEqual(preferences({tablePresets:{bad:'ieee',[key]:'unknown'}}).tablePresets,{});
  assert.equal(resolveRules({mode:'native',preset:'classic'},{mode:'paper'}),undefined);
  assert.equal(resolveRules({mode:'native'},{mode:'paper',preset:'ieee'}),'ieee');
  assert.equal(resolveRules({mode:'paper',preset:'classic'},{mode:'',preset:'ieee'}),'classic');
  assert.equal(resolveRules({mode:'',uniform:true},{mode:'paper',preset:'ieee'}),undefined);
});
