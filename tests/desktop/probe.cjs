const { Plugin, apiVersion, getLanguage } = require('obsidian');
const { join, basename, dirname } = require('node:path');
const { writeFileSync, readFileSync, renameSync } = require('node:fs');
const assert = require('node:assert/strict');
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
async function until(name, fn) {
  for (let i=0; i<70; i++) {
    const result = await fn();
    if (result) return result;
    await wait(100);
  }
  throw Error('Timeout: ' + name);
}

module.exports = class TableCheck extends Plugin {
  onload() {
    const base = dirname(this.app.vault.adapter.getBasePath());
    if (!basename(base).startsWith('tableview-qa-')) return;
    const phase = JSON.parse(readFileSync(join(base,'phase.json')));
    const result = {phase,version:apiVersion,platform:process.platform,arch:process.arch,lang:getLanguage(),checks:[]};
    const run = async () => {
      try {
        await this.check(result, base);
        result.ok = true;
      } catch (error) {
        result.failure = String(error.stack || error).slice(0,1100);
      }
      writeFileSync(join(base,'probe.tmp'), JSON.stringify(result));
      renameSync(join(base,'probe.tmp'), join(base,phase+'.json'));
      window.close();
    };
    this.app.workspace.onLayoutReady(() => { window.setTimeout(() => void run(), 420); });
  }

  async check(result,base) {
    const {workspace,vault,plugins} = this.app;
    const host = require('@electron/remote').getCurrentWindow();
    // Keep this temporary test renderer active when another window covers it.
    host.webContents.setBackgroundThrottling(false);
    if (document.visibilityState === 'hidden') {
      if (host.isMinimized()) host.restore();
      host.showInactive();
      await wait(300);
    }
    const leaf=workspace.getLeaf(false);
    const note=vault.getAbstractFileByPath('Example.md');
    const root=()=>leaf.view.containerEl;
    const check = name => result.checks.push(name);
    const active=()=>plugins.getPlugin('table-view');
    await until('plugin',active);
    const sel = {preview:'.markdown-reading-view .el-table > table',source:'.is-live-preview .cm-table-widget table.table-editor'};
    const open=async (mode,file=note) => {
      await leaf.openFile(file,{state:{mode,source:false}});
      await workspace.revealLeaf(leaf);
      if (result.phase==='restart') {
        await wait(600);
        result.restored={mode:leaf.view.getMode?.(),tables:root().querySelectorAll(sel.preview).length,visibility:document.visibilityState};
        await screen('restart',document.body);
      }
      const table = await until('visible '+mode+' '+file.name,()=>Array.from(root().querySelectorAll(sel[mode])).find(t=>t.offsetWidth>0)).catch(async err=>{
        result.viewState = {mode:leaf.view.getMode?.(),file:leaf.view.file?.name, visibility:document.visibilityState,
          clientWidth:root().clientWidth,content:root().innerText.slice(0,140),tables:root().querySelectorAll('table').length};
        await screen('failure',document.body);
        throw err;
      });
      await wait(290);
      return table;
    };
    const style = el => el.ownerDocument.defaultView.getComputedStyle(el);
    const screen = async (name,element,endAt) => {
      const win = require('@electron/remote').getCurrentWindow();
      const rect = element.getBoundingClientRect();
      const height=endAt ? Math.min(rect.height,endAt.getBoundingClientRect().bottom-rect.top+28) : rect.height;
      const screenshot = await win.webContents.capturePage({x:Math.round(rect.x),y:Math.round(rect.y),
        width:Math.floor(rect.width)-(endAt?14:0),height:Math.min(innerHeight - Math.ceil(rect.y),Math.floor(height))});
      writeFileSync(join(base,name+'.png'),screenshot.toPNG());
    };
    const verify = (table,preset='double') => {
      const head=table.tHead.rows[0].cells[0];
      const cells=Array.from(table.querySelectorAll('th,td'));
      const styles=cells.map(c=>style(c));
      assert.equal(style(table).borderTopStyle,preset);
      assert.equal(style(table).borderBottomStyle,preset);
      assert.equal(style(head).borderBottomStyle,'solid');
      assert.equal(style(head).textAlign,'center');
      assert.ok(styles.every(s=>s.borderLeftWidth==='0px' && s.borderRightWidth==='0px' && s.borderTopWidth==='0px'));
      assert.ok(styles.slice(table.tHead.rows[0].cells.length).every(s=>s.borderBottomWidth==='0px'));
      assert.equal(style(table).borderLeftWidth,'0px');
      assert.equal(style(table).borderRightWidth,'0px');
    };
    await wait(720);
    const modesFile=vault.getAbstractFileByPath('Modes.md');
    const rulesFile=vault.getAbstractFileByPath('RuleChoices.md');
    const modeTables=mode=>[...root().querySelectorAll(sel[mode])].filter(t=>t.offsetWidth);
    const displayKey=t=>t.closest('[data-tv-grid]')?.getAttribute('data-tv-grid');
    const modeState=mode=>modeTables(mode).map(t=>[!!displayKey(t),style(t).borderTopStyle,t.closest('[data-tv-mode]')?.getAttribute('data-tv-mode')??'auto']);
    const preview=await open('preview');
    if (result.phase==='restart') {
      verify(preview,'solid');
      assert.equal(active().settings.preset,'classic');
      assert.equal(active().settings.locale,apiVersion==='1.15.1'?'en':'zh');
      assert.ok(this.app.commands.commands['table-view:edit-caption'].name.includes(active().settings.locale==='zh'?'编辑表格题注':'Edit table caption'));
      check('Style and independent UI language survived restart');
      const saved=await open('preview',vault.getAbstractFileByPath('Review.md'));
      assert.ok([...saved.querySelectorAll('tbody td')].every(c=>style(c).textAlign==='center'));
      assert.ok(!leaf.view.getViewData().includes('%%tv-'));
      check('Single-table data alignment survived restart without Markdown markers');
      await open('preview',modesFile);
      const modes=modeState('preview');
      assert.deepEqual(modes.map(row=>row[2]),['native','paper','native']);
      verify(modeTables('preview')[1],'solid');
      assert.ok(!leaf.view.getViewData().includes('%%tv-'));
      check('Mixed table displays persisted after restart');
      await open('preview',rulesFile);
      assert.deepEqual(modeTables('preview').map(t=>style(t).borderTopStyle),['double','double','solid']);
      check('Per-note and per-table rules persist after restart even when the global preset changes');
      return;
    }
    const sample=async(mode,table)=>{
      const scope=table.closest(mode==='preview'?'.markdown-preview-view':'.markdown-source-view');
      const col=scope.querySelector(mode==='preview'?'.el-table':'.cm-content');
      const caption=scope.querySelector('.tv-caption-en');
      result[mode]={
        gap:table.getBoundingClientRect().top-(mode==='preview'?caption:caption.nextElementSibling).getBoundingClientRect().bottom,
        top:style(table).borderTop, head:style(table.rows[0].cells[0]).borderBottom, width:table.offsetWidth,
        font:style(table.rows[0].cells[0]).fontFamily, align:style(table.rows[1].cells[2]).textAlign,
        center:caption&&style(caption).textAlign,zh:!!scope.querySelector('.tv-caption-zh'),
        margins:[table.getBoundingClientRect().x-col.getBoundingClientRect().x,col.getBoundingClientRect().right-table.getBoundingClientRect().right]
      };
      await screen(mode,scope);
    };
    await sample('preview',preview);
    const live=await open('source');
    await sample('source',live);
    for (const lang of ['EN','ZH']) {
      const first=await open('preview',vault.getAbstractFileByPath('Preview-'+lang+'.md'));
      const area=first.closest('.markdown-preview-view');
      const grids=modeTables('preview');
      assert.equal(grids.length,2);
      for (const table of grids) verify(table);
      assert.equal(area.querySelectorAll(lang==='EN'?'.tv-caption-en':'.tv-caption-zh').length,2);
      const footer=Array.from(area.querySelectorAll('p')).find(p=>/fictional|虚构/.test(p.textContent));
      assert.ok(footer);
      await screen('preview-'+lang.toLowerCase(),area,footer);
    }
    check('English and Chinese bakery examples render both captions and tables');
    verify(await open("preview"));
    verify(await open("source"));
    for(const mode of ['preview','source']) {
      assert.ok(Math.abs(result[mode].gap-4)<1,mode+' caption spacing');
      assert.equal(result[mode].center,'center',mode+' English caption');
      assert.ok(result[mode].zh,mode+' Chinese caption');
      assert.equal(result[mode].align,'right');
      assert.ok(Math.abs(result[mode].margins[0]-result[mode].margins[1])<5,'center '+mode);
      check(mode+' outer, header, no cell borders, alignment, captions');
    }
    const command = key=>{assert.ok(this.app.commands.executeCommandById('table-view:'+key),key);};
    const modal = cls=>document.querySelector('.modal '+cls);
    const box = ()=>document.querySelector('.modal');
    const dismiss=async()=>{if(modal('.tv-dialog')) modal('.tv-dialog button:not(.mod-cta)').click(); else {document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));if(box()) active().dialog?.close();};await until('closed modal',()=>!box());};
    const fill=(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));};
    const pick=(el,i)=>{el.selectedIndex=i;el.dispatchEvent(new Event('change',{bubbles:true}));};
    const modeText=await vault.read(modesFile);
    const expectedLabels=lang=>lang.startsWith('zh')
      ? ['双线三线表','单线三线表'] : ['Double-rule table','Single-rule table'];
    const verifyRuleLabels=(container,lang,selector='option')=>{
      const attr=selector==='option'?'value':'data-preset';
      const labels=['ieee','classic'].map(id=>container.querySelector(selector+'['+attr+'="'+id+'"]')?.textContent);
      assert.deepEqual(labels,expectedLabels(lang));
    };
    const setChoice=(cls,value)=>{
      const input=modal(cls);
      assert.ok(input,cls);
      input.value=value;
      input.dispatchEvent(new Event('change',{bubbles:true}));
      assert.equal(input.value,value);
    };
    const fromHover=async (mode,index,expected=index)=>{
      const tables=modeTables(mode);
      const hover=tables[index].querySelector('th');
      hover.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));
      const button=document.querySelector('.tv-display-button');
      assert.ok([...document.querySelectorAll('.tv-display-button')].every(btn=>btn.type==='button'));
      assert.ok(button?.offsetWidth,'missing hover action '+JSON.stringify(modeState(mode)));
      assert.ok(button.querySelector('svg'));
      const rect=button.getBoundingClientRect();
      assert.ok(button.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)),'hover control reachable '+mode);
      // Keep hit testing and click in the same task. A real pointer event
      // during an asynchronous screenshot can retarget the shared button.
      button.click();
      await until('display dialog',()=>modal('.tv-table-mode'));
      assert.equal(modal('.tv-display-target').value,String(expected));
    };
    const saveDisplay=async()=>{
      modal('button.mod-cta').click();
      await until('save table display',()=>!modal('.tv-display-dialog'));
      await wait(240);
      assert.equal(await vault.read(modesFile),modeText);
      assert.equal(leaf.view.getViewData(),modeText);
    };
    const signature=t=>[t,t.rows[0].cells[0],t.rows[1].cells[1]].map(c=>{
      const s=style(c);
      return [s.borderTop,s.borderBottom,s.borderLeft,s.borderRight,s.backgroundColor,s.fontFamily,s.fontSize,s.textAlign,s.padding];
    });
    for (const mode of ['source','preview']) {
      await open(mode,modesFile);
      const list=modeTables(mode);
      assert.equal(list.length,3,mode);
      const keys=list.map(displayKey);
      assert.ok(keys.every(Boolean)&&new Set(keys).size===3,'distinct table identities '+mode+JSON.stringify(modeState(mode)));
      await active().change('scope','off');
      const native=list.map(signature);
      await active().change('scope','all');
      if (mode==='source') {
        await fromHover(mode,0);
        setChoice('.tv-table-mode','native');
        await saveDisplay();
        assert.deepEqual(signature(list[0]),native[0]);
        verify(list[1]);
        verify(list[2]);
        check('Native display on one captionless table preserves a second table with the same header');
        await fromHover(mode,1);
        setChoice('.tv-note-mode','native');
        setChoice('.tv-table-mode','paper');
        setChoice('.tv-display-target','0');
        assert.equal(modal('.tv-table-mode').value,'native');
        setChoice('.tv-table-mode','');
        setChoice('.tv-display-target','1');
        assert.equal(modal('.tv-table-mode').value,'paper');
        await wait(360);
        await screen('display-dialog',box());
        await saveDisplay();
      }
      const current=modeTables(mode);
      assert.deepEqual(signature(current[0]),native[0]);
      verify(current[1]);
      assert.deepEqual(signature(current[2]),native[2]);
      const region=current[0].closest(mode==='preview'?'.markdown-preview-view':'.is-live-preview');
      assert.equal(region.querySelector('.tv-caption-edit').offsetWidth,0,'native caption');
      assert.deepEqual(modeState(mode).map(r=>r[2]),['native','paper','native']);
      await fromHover(mode,0);
      assert.equal(modal('.tv-note-mode').value,'native');
      assert.equal(modal('.tv-table-mode').value,'');
      setChoice('.tv-table-mode','paper');
      await dismiss();
      assert.deepEqual(signature(current[0]),native[0]);
      await wait(300);
      if(mode==='preview') await screen('mixed-display',region);
      check(mode+' note default, table override, native fonts and borders, and cancel');
    }
    command('choose-display');
    await until('command dialog',()=>modal('.tv-note-mode'));
    setChoice('.tv-note-mode','');
    await saveDisplay();
    for(const table of modeTables('preview'))verify(table);
    command('inspect-tables');
    await until('inspector display',()=>modal('.tv-choose-display'));
    pick(modal('.tv-bar select'),1);
    modal('.tv-choose-display').click();
    await until('inspector opens display',()=>modal('.tv-table-mode'));
    assert.equal(modal('.tv-display-target').value,'1');
    setChoice('.tv-note-mode','native');
    await saveDisplay();
    assert.equal(await vault.read(modesFile),modeText);
    check('Display command, reset, and inspector shortcut preserve original Markdown');
    const openDocumentOptions=async()=>{
      if (process.platform==='darwin') {
        // The native macOS menu is outside the renderer. Test the registered
        // file-menu action in a real Obsidian Menu without showing the OS popup.
        const {Menu}=require('obsidian');
        const menu=new Menu();
        const add=menu.addItem.bind(menu);
        let action;
        menu.addItem=build=>add(item=>{
          const setTitle=item.setTitle.bind(item), onClick=item.onClick.bind(item);
          let title='';
          item.setTitle=value=>{title=value;return setTitle(value);};
          item.onClick=fn=>{
            if (/本篇表格样式|Table style for this note/i.test(title)) action=fn;
            return onClick(fn);
          };
          build(item);
        });
        workspace.trigger('file-menu',menu,leaf.view.file,'more-options',leaf);
        assert.equal(typeof action,'function','Missing Table View menu action');
        action();
        await until('macOS note style dialog',()=>modal('.tv-note-style'));
        return;
      }
      const header=root().querySelector('.view-header');
      const actions=[...header.querySelectorAll('.view-action')];
      const more=actions.find(e=>e.querySelector('.lucide-ellipsis,.lucide-more-horizontal')||/more options|更多选项/i.test(e.getAttribute('aria-label')??''))??actions.at(-1);
      assert.ok(more,'Note menu unavailable '+header.innerText.slice(0,80));
      more.click();
      await wait(250);
      const labels=[...document.querySelectorAll('.menu-item-title')];
      const label=labels.find(el=>/本篇表格样式|Table style for this note/i.test(el.textContent));
      assert.ok(label,'Note menu items '+JSON.stringify([actions.map(a=>a.getAttribute('aria-label')),labels.map(e=>e.textContent).slice(-14)]));
      label.closest('.menu-item').click();
      await until('note style dialog',()=>modal('.tv-note-style'));
    };
    const saveNoteStyle=async()=>{
      modal('.tv-note-style button.mod-cta').click();
      await until('note save',()=>!modal('.tv-note-style'));
      await wait(240);
    };
    await openDocumentOptions();
    assert.equal(modal('.tv-note-mode').value,'native');
    assert.ok(modal('.tv-note-name').textContent.includes('3'));
    modal('.tv-uniform').click();
    await wait(260);
    await screen('note-style',box());
    await saveNoteStyle();
    assert.deepEqual(modeState('preview').map(r=>r[2]),['native','native','native']);
    await open('source',modesFile);
    assert.deepEqual(modeState('source').map(r=>r[2]),['native','native','native']);
    await openDocumentOptions();
    setChoice('.tv-note-mode','paper');
    verifyRuleLabels(modal('.tv-note-rules'),result.lang);
    setChoice('.tv-note-rules','classic');
    assert.ok(modal('.tv-display-hint').textContent.includes(expectedLabels(result.lang)[1]));
    await saveNoteStyle();
    for(const table of modeTables('source'))verify(table,'solid');
    assert.equal(active().settings.preset,'ieee');
    for(const table of [await open('preview',modesFile),...modeTables('preview')])verify(table,'solid');
    command('note-style');
    await until('note style command',()=>modal('.tv-note-style'));
    assert.equal(modal('.tv-note-rules').value,'classic');
    assert.ok(modal('.tv-uniform').classList.contains('is-enabled'));
    await wait(250);
    await screen('note-rules',box());
    modal('.tv-uniform').click();
    setChoice('.tv-note-rules','');
    setChoice('.tv-note-mode','native');
    await saveNoteStyle();
    assert.deepEqual(modeState('preview').map(r=>r[2]),['native','paper','native']);
    assert.equal(await vault.read(modesFile),modeText);
    check('Note menu action in both views, document rules and uniform override without deleting individual choices');
    const romanFile=vault.getAbstractFileByPath('Roman.md');
    const romanSource=await vault.read(romanFile);
    const saveTitle=async()=>{
      modal('.tv-dialog button.mod-cta').click();
      await until('save title',()=>!modal('.tv-dialog'));
      await wait(440);
    };
    const dismissEditor=async()=>{
      modal('.tv-dialog button:not(.mod-cta)').click();
      await until('dismiss title',()=>!box());
      await wait(180);
    };
    const chooseRule=rule=>{
      const button=modal('.tv-rule-choice[data-preset="'+rule+'"]');
      assert.ok(button?.offsetWidth && !button.disabled,'available preset '+rule);
      button.click();
      assert.equal(button.getAttribute('aria-pressed'),'true',rule);
    };
    const saveRules=async()=>{
      modal('button.mod-cta').click();
      await until('saved rules',()=>!box());
      await wait(260);
      assert.equal(await vault.read(rulesFile),modeText);
      assert.equal(leaf.view.getViewData(),modeText);
    };
    await open('source',rulesFile);
    await fromHover('source',0);
    verifyRuleLabels(modal('.tv-note-mode'),result.lang);
    verifyRuleLabels(modal('.tv-display-dialog'),result.lang,'.tv-rule-choice');
    check('Generic rule labels appear on note choices, table buttons and summaries');
    assert.equal(modal('.tv-rule-choice[data-preset=""]').getAttribute('aria-pressed'),'true');
    chooseRule('classic');
    assert.equal(modal('.tv-table-mode').value,'paper');
    setChoice('.tv-display-target','1');
    chooseRule('ieee');
    setChoice('.tv-display-target','0');
    assert.equal(modal('.tv-rule-choice[data-preset="classic"]').getAttribute('aria-pressed'),'true');
    await wait(260);
    await screen('table-style',box());
    await saveRules();
    const verifyRuleSet=(mode,expected)=>assert.deepEqual(modeTables(mode).map(t=>style(t).borderTopStyle),expected);
    verifyRuleSet('source',['solid','double','double']);
    await open('preview',rulesFile);
    verifyRuleSet('preview',['solid','double','double']);
    check('Individual single and double rules on identical headers survive target and view changes');
    await fromHover('preview',0);
    setChoice('.tv-note-mode','classic');
    modal('.tv-uniform').click();
    assert.ok(modal('.tv-table-mode').disabled);
    chooseRule('ieee');
    assert.equal(modal('.tv-note-mode').value,'ieee');
    chooseRule('classic');
    assert.equal(modal('.tv-note-mode').value,'classic');
    await wait(250);
    await screen('uniform-style',box());
    await saveRules();
    verifyRuleSet('preview',['solid','solid','solid']);
    command('note-style');
    await until('synced note style',()=>modal('.tv-note-style'));
    assert.equal(modal('.tv-note-rules').value,'classic');
    assert.ok(modal('.tv-uniform').classList.contains('is-enabled'));
    await dismiss();
    await fromHover('preview',1);
    modal('.tv-uniform').click();
    await saveRules();
    verifyRuleSet('preview',['solid','double','solid']);
    check('The display dialog applies uniform rules, syncs with note settings and restores choices');
    await fromHover('preview',0);
    setChoice('.tv-table-mode','native');
    await saveRules();
    const nativeSignature=signature(modeTables('preview')[0]);
    assert.equal(modeState('preview')[0][2],'native');
    await fromHover('preview',0);
    chooseRule('ieee');
    assert.equal(modal('.tv-table-mode').value,'paper');
    await dismiss();
    assert.deepEqual(signature(modeTables('preview')[0]),nativeSignature);
    await fromHover('preview',0);
    setChoice('.tv-table-mode','paper');
    assert.equal(modal('.tv-rule-choice[data-preset="classic"]').getAttribute('aria-pressed'),'true');
    chooseRule('');
    setChoice('.tv-note-mode','ieee');
    await saveRules();
    verifyRuleSet('preview',['double','double','double']);
    check('Choosing rules switches native tables to academic, cancel preserves native, and Auto inherits note rules');
    await fromHover('preview',2);
    chooseRule('classic');
    modal('.tv-caption-action').click();
    await until('caption style draft',()=>modal('.tv-title'));
    await dismissEditor();
    verifyRuleSet('preview',['double','double','double']);
    await fromHover('preview',2);
    chooseRule('classic');
    await wait(260);
    await screen('table-style-caption',box());
    modal('.tv-caption-action').click();
    await until('save caption style',()=>modal('.tv-title'));
    await saveTitle();
    verifyRuleSet('preview',['double','double','solid']);
    assert.equal(await vault.read(rulesFile),modeText);
    check('Caption controls save or discard pending rules and style-only changes preserve the document');
    for(const mode of ['preview','source']){
      await open(mode,romanFile);
      const list=modeTables(mode);
      const region=list[0].closest(mode==='preview'?'.markdown-preview-view':'.is-live-preview');
      const pens=[...region.querySelectorAll('.tv-caption-edit')].filter(b=>b.offsetWidth);
      assert.equal(pens.length,2,mode+' count Chinese Roman caption pencils');
      assert.equal(pens[1].getAttribute('data-tv-label'),'表 II');
      assert.ok(list[1].getBoundingClientRect().top-pens[1].parentElement.getBoundingClientRect().bottom<5);
      if(mode==='preview') await screen('roman-caption',region);
      pens[1].click();
      await until('Roman pencil',()=>modal('.tv-title'));
      assert.equal(modal('.tv-number').value,'表 II');
      assert.equal(modal('.tv-title').value,'第 $n_2$ 批面包数量');
      await dismissEditor();
      await fromHover(mode,1);
      assert.ok(modal('.tv-remove-action').offsetWidth);
      await wait(240);
      if(mode==='preview')await screen('display-edit',box());
      modal('.tv-caption-action').click();
      await until('Roman title',()=>modal('.tv-title'));
      assert.equal(modal('.tv-number').value,'表 II');
      assert.equal(modal('.tv-target').value,'1');
      if(mode==='source'){
        fill(modal('.tv-title'),'订单 $n_2$');
        await saveTitle();
        assert.equal(leaf.view.getViewData(),romanSource.replace('**第 $n_2$ 批面包数量**','**订单 $n_2$**'));
        leaf.view.editor.undo();
        await until('undo Roman',()=>leaf.view.getViewData()===romanSource);
        await leaf.view.save();
        await wait(450);
      }else await dismissEditor();
      await fromHover(mode,0);
      setChoice('.tv-table-mode','native');
      modal('button.mod-cta').click();
      await until('native two-line caption',()=>!box());
      await wait(270);
      const firstCaption=region.querySelector(mode==='source'?'.cm-line.tv-caption-zh':'p.tv-caption-zh');
      assert.ok(firstCaption);
      assert.notEqual(style(firstCaption).textAlign,'center','native Chinese numeral line retains theme styling');
      await fromHover(mode,0);
      setChoice('.tv-table-mode','');
      modal('button.mod-cta').click();
      await until('reset two-line display',()=>!box());
      await wait(250);
      await fromHover(mode,2);
      assert.equal(modal('.tv-remove-action').offsetWidth,0);
      assert.ok(modal('.tv-caption-action').offsetWidth);
      modal('.tv-caption-action').click();
      await until('adding caption',()=>modal('.tv-title'));
      assert.equal(modal('.tv-target').value,'2');
      assert.equal(modal('.tv-title').value,'');
      fill(modal('.tv-number'),'表 III');
      fill(modal('.tv-title'),'周日菜单');
      await saveTitle();
      const added=romanSource.replace('Another section.\n\n','Another section.\n\n**表 III　周日菜单**\n\n');
      if(mode==='source')await leaf.view.save();
      await until('only correct table gained caption',async()=>await vault.read(romanFile)===added&&leaf.view.getViewData()===added);
      await fromHover(mode,2);
      modal('.tv-remove-action').click();
      await until('confirm removal',()=>modal('.tv-confirm-remove'));
      assert.equal(modal('.tv-remove-preview').textContent,'**表 III　周日菜单**');
      modal('.tv-confirm-remove button:not(.mod-warning)').click();
      await until('cancel removal',()=>!box());
      assert.equal(leaf.view.getViewData(),added);
      await fromHover(mode,2);
      modal('.tv-remove-action').click();
      await until('remove action',()=>modal('.tv-confirm-remove .mod-warning'));
      modal('.tv-confirm-remove .mod-warning').click();
      await until('removed caption',()=>!box());
      await wait(360);
      if(mode==='source')await leaf.view.save();
      await until('correct deletion',async()=>await vault.read(romanFile)===romanSource&&leaf.view.getViewData()===romanSource);
      modeTables(mode)[2].querySelector('th').dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));
      const plus=document.querySelector('.tv-add-caption');
      assert.ok(plus?.offsetWidth,'direct add caption');
      plus.click();
      await until('add via plus',()=>modal('.tv-title'));
      assert.equal(modal('.tv-target').value,'2');
      assert.equal(modal('.tv-title').value,'');
      await dismissEditor();
      check(mode+' Chinese Roman two-line captions, inline math, add, edit, confirm or cancel removal and direct plus');
    }
    const empty=vault.getAbstractFileByPath('Empty.md');
    await leaf.openFile(empty,{state:{mode:'source',source:false}});
    await wait(250);
    command('note-style');
    await until('note with no tables',()=>modal('.tv-note-style'));
    assert.ok(modal('.tv-note-name').textContent.includes('0'));
    setChoice('.tv-note-mode','native');
    await saveNoteStyle();
    assert.equal(await vault.read(empty),'An empty note.\n');
    check('A note can choose styles before it has any tables');
    const longFile=vault.getAbstractFileByPath('Long.md');
    const longText=await vault.read(longFile);
    await open('preview',longFile);
    const initialTable = modeTables('preview')[0];
    const topKey = displayKey(initialTable);
    assert.ok(topKey);
    // Reading view lazily measures off-screen paragraphs. Follow the real
    // scroll extent until the target header is visible and ready for a click.
    const scrollToEnd=async last=>{
      const pane=root().querySelector('.markdown-preview-view');
      return until(last?'distant table':'first table again',async()=>{
        pane.scrollTop=last?pane.scrollHeight:0;
        await wait(110);
        const bounds=pane.getBoundingClientRect();
        return modeTables('preview').find(t=>{
          const key=displayKey(t);
          const rect=t.getBoundingClientRect();
          return key&&(last?key!==topKey:key===topKey)&&rect.top>=bounds.top-1&&rect.top+24<bounds.bottom;
        });
      });
    };
    const lastTable=await scrollToEnd(true);
    assert.ok(lastTable);
    await fromHover('preview',modeTables('preview').indexOf(lastTable),1);
    assert.equal(modal('.tv-display-target').value,'1');
    setChoice('.tv-note-mode','native');
    modal('button.mod-cta').click();
    await until('save long note',()=>!modal('.tv-display-dialog'));
    const firstAgain=await scrollToEnd(false);
    assert.equal(firstAgain.dataset.tvMode,'native','a previously viewed table should follow changed note style');
    await fromHover('preview',modeTables('preview').indexOf(firstAgain));
    setChoice('.tv-note-mode','');
    modal('button.mod-cta').click();
    await until('restore long note',()=>!modal('.tv-display-dialog'));
    assert.equal(await vault.read(longFile),longText);
    check('Long note with duplicate headers, scroll away and return after changing the default');
    // Simulate scrolling with the caret at the very start of a long document.
    // A save must never briefly reveal the old caret before returning to the table.
    result.captionScroll={};
    for (const mode of ['source','preview']) {
      const file=vault.getAbstractFileByPath('Scrolled-'+mode+'.md');
      await open(mode,file);
      const view=leaf.view;
      const text=view.getViewData();
      const line=text.split('\n').indexOf('**表 II**');
      const pencil=()=>root().querySelector('.tv-caption-edit[data-tv-label="表 II"]');
      const scroller=root().querySelector(mode==='source'?'.markdown-source-view .cm-scroller':'.markdown-preview-view');
      const position=()=>{
        const button=pencil();
        assert.ok(button?.offsetWidth && button.offsetHeight,mode+' distant pencil must be visible');
        return Math.round(button.getBoundingClientRect().top);
      };
      const goToTable=async()=>{
        if(mode==='source'){
          view.editor.setCursor(0,0);
          view.editor.focus();
          await wait(120);
        }
        view.currentMode.applyScroll(line-8);
        await wait(460);
        if(mode==='preview'){
          // Wait for Reading view to finish restoring and measuring its
          // virtual sections. Use a stable paragraph above the second table
          // so setup is identical before and after removing its caption.
          const anchor='Paragraph 141 with sample text.';
          await until('visible long-note reference paragraph',async()=>{
            const p=Array.from(scroller.querySelectorAll('p')).find(el=>el.textContent===anchor);
            if (!p) {
              const ratio=scroller.scrollTop/scroller.scrollHeight;
              const visibleText=scroller.querySelector('p')?.textContent??'';
              const n=Number(visibleText.match(/^Paragraph (\d+)/)?.[1]);
              if(ratio<0.5) scroller.scrollTop=scroller.scrollHeight*0.69;
              else scroller.scrollTop+=scroller.clientHeight*(n>141?-0.55:0.55);
              return false;
            }
            const offset=()=>p.getBoundingClientRect().top-scroller.getBoundingClientRect().top-40;
            scroller.scrollTop+=offset();
            await wait(240);
            return p.isConnected&&Math.abs(offset())<2&&scroller.scrollTop>2000;
          });
        }
        assert.ok(scroller.scrollTop>2000,mode+' scroll setup');
        if(mode==='source')assert.equal(view.editor.getCursor().line,0);
      };
      await goToTable();
      await until('scrolled caption',pencil);
      const start=position();
      const top=scroller.scrollTop;
      let maxShift=0;
      const track=()=>{maxShift=Math.max(maxShift,Math.abs(scroller.scrollTop-top));};
      scroller.addEventListener('scroll',track);
      pencil().click();
      await until('distant title',()=>modal('.tv-title'));
      assert.equal(modal('.tv-title').value,'试售菜单');
      fill(modal('.tv-title'),'新菜单');
      await saveTitle();
      scroller.removeEventListener('scroll',track);
      track();
      assert.equal(view.getViewData(),text.replace('试售菜单','新菜单'));
      assert.ok(maxShift<=2,mode+' jumped '+maxShift+' px while saving');
      assert.ok(pencil() && Math.abs(position()-start)<=2,mode+' caption moved');
      if(mode==='source'){
        assert.ok(Math.abs(view.editor.getCursor().line-line)<=1);
        assert.ok(!pencil().parentElement.innerText.includes('**'),'keep bold delimiters hidden');
      }
      result.captionScroll[mode]={line:line+1,before:start,after:position(),maxShift};
      check(mode+' editing a distant title preserves the viewport throughout the save');

      // Recreate the same out-of-view caret for removal and insertion.
      await goToTable();
      const table=()=>modeTables(mode).find(t=>t.getBoundingClientRect().top>0);
      const key=displayKey(table());
      assert.ok(key);
      await fromHover(mode,modeTables(mode).indexOf(table()),1);
      modal('.tv-remove-action').click();
      await until('distant removal',()=>modal('.tv-confirm-remove .mod-warning'));
      modal('.tv-confirm-remove .mod-warning').click();
      await until('remove distant caption',()=>!box());
      await wait(400);
      assert.equal(view.getViewData(),text.replace('**表 II**\n**试售菜单**\n\n',''));
      assert.equal(displayKey(table()),key,mode+' remains at table after removal');
      await goToTable();
      table().querySelector('th').dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));
      document.querySelector('.tv-add-caption').click();
      await until('distant addition',()=>modal('.tv-title'));
      fill(modal('.tv-number'),'表 II');
      fill(modal('.tv-title'),'库存量');
      await saveTitle();
      assert.equal(view.getViewData(),text.replace('**表 II**\n**试售菜单**','**表 II　库存量**'));
      assert.ok(pencil() && Math.abs(position()-start)<60,mode+' remains at table after addition');
      assert.equal(displayKey(table()),key);
      if(mode==='source')await view.save();
      await until('added caption persisted',async()=>await vault.read(file)===view.getViewData());
      check(mode+' remove and add a caption through the table actions without jumping to the first table');

      await goToTable();
      const singleStart=position();
      pencil().click();
      await until('single-line caption',()=>modal('.tv-title'));
      fill(modal('.tv-title'),'调整后的库存量');
      pick(modal('.tv-cell-alignment'),1);
      modal('.tv-title').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
      await until('single-line save',()=>!box());
      await wait(440);
      assert.ok(view.getViewData().includes('**表 II　调整后的库存量**'));
      assert.ok(pencil() && Math.abs(position()-singleStart)<=2,mode+' caption moved on Enter');
      assert.ok([...table().querySelectorAll('tbody td')].every(c=>style(c).textAlign==='center'));
      check(mode+' Enter saves a single-line caption and alignment together at the same position');
    }
    const originalFile=await vault.read(note);
    const saveCaption=async()=>{
      modal('button.mod-cta').click();
      await until('closed after save',()=>!modal('.tv-dialog'));
    };
    for (const mode of ['source','preview']) {
      const tab=await open(mode);
      const scope=tab.closest(mode==='source'?'.is-live-preview':'.markdown-preview-view');
      const pencils=Array.from(scope.querySelectorAll('.tv-caption-edit')).filter(b=>b.offsetWidth);
      assert.equal(pencils.length,2,mode+' duplicate or missing buttons');
      const cn=pencils[1];
      assert.ok(cn.getBoundingClientRect().bottom <= scope.querySelectorAll('table')[1].getBoundingClientRect().top+1);
      cn.click();
      await until('direct edit button',()=>modal('.tv-title'));
      assert.equal(modal('.tv-number').value,'表 2');
      assert.equal(modal('.tv-title').value,'周末订单统计');
      if (mode==='source') {
        pick(modal('.tv-alignment'),2);
        pick(modal('.tv-cell-alignment'),1);
        await saveCaption();
        assert.equal(leaf.view.editor.getValue(),originalFile);
        assert.equal(await vault.read(note),originalFile);
        assert.ok(scope.querySelector('[data-tv-position="left"]'));
        const secondGrid=scope.querySelectorAll('table.table-editor')[1];
        assert.ok(parseFloat(style(secondGrid.parentElement).marginLeft)<1);
        assert.ok([...secondGrid.querySelectorAll('tbody td,.table-cell-wrapper')].every(el=>style(el).textAlign==='center'));
        assert.equal(style(scope.querySelector('tbody td')).textAlign,'left');
        await wait(240);
        await screen('cell-alignment',scope);
        check('Live Preview pencil changes just the selected table, leaving the editor and file identical');
        await active().change('pencil',false);
        assert.equal(scope.querySelector('.tv-caption-edit').offsetWidth,0);
        assert.equal(secondGrid.closest('.cm-table-widget').dataset.tvPosition,'left');
        assert.ok(parseFloat(style(secondGrid.parentElement).marginLeft)<1);
        assert.ok([...secondGrid.querySelectorAll('tbody td,.table-cell-wrapper')].every(el=>style(el).textAlign==='center'));
        const readingGrid=(await open('preview')).closest('.markdown-preview-view').querySelectorAll('.el-table > table')[1];
        assert.equal(readingGrid.dataset.tvPosition,'left');
        assert.ok(parseFloat(style(readingGrid).marginLeft)<1);
        assert.ok([...readingGrid.querySelectorAll('tbody td')].every(el=>style(el).textAlign==='center'));
        assert.equal(root().querySelector('.markdown-reading-view .tv-caption-edit').offsetWidth,0);
        await active().change('pencil',true);
        assert.equal(await vault.read(note),originalFile);
        check('Both views keep independent table and cell alignment with hidden pencils');
      } else {
        assert.equal(modal('.tv-cell-alignment').value,'center');
        assert.equal(modal('.tv-alignment').value,'left');
        const secondGrid=scope.querySelectorAll('.el-table > table')[1];
        assert.ok([...secondGrid.querySelectorAll('tbody td')].every(el=>style(el).textAlign==='center'));
        pick(modal('.tv-alignment'),0);
        pick(modal('.tv-cell-alignment'),0);
        await saveCaption();
        assert.equal(style(secondGrid.rows[1].cells[0]).textAlign,'left');
        assert.ok(!scope.querySelector('[data-tv-position],[data-tv-cells]'));
        assert.equal(await vault.read(note),originalFile);
        check('Override persists across views and resets to global without editing Markdown');
      }
      check(mode+' pencil selects the correct second caption');
    }
    const review=vault.getAbstractFileByPath('Review.md');
    await open('preview',review);
    const clickReading=async()=>{
      const btn=await until('reading pencil',()=>root().querySelector('.markdown-reading-view .tv-caption-edit'));
      btn.click();
      await until('reading modal',()=>modal('.tv-title'));
    };
    await clickReading();
    fill(modal('.tv-title'),'Changed value');
    pick(modal('.tv-alignment'),3);
    pick(modal('.tv-cell-alignment'),1);
    const expected=(await vault.read(review)).replace('Original title','Changed value');
    await saveCaption();
    await until('reading save',async()=>await vault.read(review)===expected);
    await until('rendered right alignment',()=>root().querySelector('.markdown-reading-view [data-tv-position="right"]') &&
      root().querySelector('.markdown-reading-view .tv-caption-en')?.textContent.includes('Changed value'));
    const aligned=await until('rendered reading table',()=>root().querySelector(sel.preview));
    assert.ok(parseFloat(style(aligned).marginLeft)>100);
    assert.ok(parseFloat(style(aligned).marginRight)<1);
    assert.ok([...aligned.querySelectorAll('tbody td')].every(cell=>style(cell).textAlign==='center'));
    await clickReading();
    assert.equal(modal('.tv-cell-alignment').value,'center');
    assert.equal(modal('.tv-title').value,'Changed value');
    pick(modal('.tv-alignment'),0);
    pick(modal('.tv-cell-alignment'),0);
    await saveCaption();
    assert.ok(!root().querySelector('.markdown-reading-view [data-tv-position],.markdown-reading-view [data-tv-cells]'));
    assert.equal(await vault.read(review),expected);
    assert.equal((await vault.read(note)),originalFile);
    check('Reading view saves and removes an individual alignment with no table edits');
    await clickReading();
    pick(modal('.tv-cell-alignment'),1);
    await saveCaption();
    assert.equal(await vault.read(review),expected);
    assert.ok([...root().querySelectorAll('.markdown-reading-view tbody td')].every(cell=>style(cell).textAlign==='center'));
    const liveReview=await open('source',review);
    assert.ok([...liveReview.querySelectorAll('tbody td')].every(cell=>style(cell).textAlign==='center'));
    assert.equal(leaf.view.editor.getValue(),expected);
    command('inspect-tables');
    await until('aligned inspector',()=>modal('tbody td'));
    assert.equal(style(modal('tbody td')).textAlign,'center');
    await dismiss();
    check('Reading pencil, combined and independent cell alignment, Live Preview and inspector');
    const legacy=vault.getAbstractFileByPath('Legacy.md');
    const legacyText=await vault.read(legacy);
    await open('preview',legacy);
    await clickReading();
    assert.equal(modal('.tv-alignment').value,'right');
    await saveCaption();
    await until('legacy removed',async()=>await vault.read(legacy)===legacyText.replace(' %%tv-align:right%%',''));
    const migrated=await open('source',legacy);
    assert.ok(parseFloat(style(migrated.parentElement).marginRight)<1);
    assert.ok(!leaf.view.editor.getValue().includes('%%tv-'));
    check('Legacy marker migrated on explicit save, preserving spacing and position');
    const alignment=await open('preview');
    await active().change('align','left');
    assert.ok(parseFloat(style(alignment).marginLeft)<1);
    await active().change('align','right');
    assert.ok(parseFloat(style(alignment).marginRight)<1);
    await active().change('align','center');
    await active().change('cells','center');
    assert.equal(style(alignment.rows[1].cells[2]).textAlign,'center');
    await active().change('align','right');
    await clickReading();
    pick(modal('.tv-alignment'),1);
    pick(modal('.tv-cell-alignment'),2);
    await saveCaption();
    assert.ok(Math.abs(parseFloat(style(alignment).marginLeft)-parseFloat(style(alignment).marginRight))<1);
    assert.ok([...alignment.querySelectorAll('tbody td')].every(c=>style(c).textAlign==='left'));
    await clickReading();
    pick(modal('.tv-cell-alignment'),4);
    await saveCaption();
    assert.equal(style(alignment.rows[1].cells[2]).textAlign,'right');
    await clickReading();
    pick(modal('.tv-cell-alignment'),1);
    await saveCaption();
    assert.ok([...alignment.querySelectorAll('tbody td')].every(c=>style(c).textAlign==='center'));
    await wait(200);
    await screen('centered',alignment.closest('.markdown-preview-view'));
    await clickReading();
    assert.equal(modal('.tv-alignment').value,'center');
    assert.equal(modal('.tv-cell-alignment').value,'center');
    await wait(360);
    await screen('caption-centered',box());
    pick(modal('.tv-cell-alignment'),0);
    pick(modal('.tv-alignment'),0);
    await saveCaption();
    assert.equal(await vault.read(note),originalFile);
    assert.ok(parseFloat(style(alignment).marginRight)<1);
    check('Explicit center, left, Markdown and global alignment choices round-trip with no note changes');
    await active().change('align','center');
    await active().change('cells','markdown');
    assert.equal(style(alignment.rows[1].cells[2]).textAlign,'right');
    await active().change('pencil',false);
    assert.equal(root().querySelector('.markdown-reading-view .tv-caption-edit').offsetWidth,0);
    await active().change('pencil',true);
    check('Global table and cell position, hide and show pencil');
    await open('source');
    const ed=leaf.view.editor;
    const original=ed.getValue();
    const line=original.split('\n').findIndex(v=>v.startsWith('| Rye loaf'));
    ed.setCursor(line,5);
    await wait(200);
    command('edit-caption');
    const title=await until('caption editor',()=>modal('.tv-title'));
    assert.equal(title.value,'Saturday Bakery Menu');
    await wait(380);
    await screen('caption',box());
    fill(title,'Updated bakery menu');
    fill(modal('.tv-number'),'TABLE IX');
    modal('button.mod-cta').click();
    await until('saved caption',()=>ed.getValue().includes('**TABLE IX**  \nUpdated bakery menu'));
    assert.ok(ed.getValue().includes('| Rye loaf |'));
    ed.undo();
    await until('original caption after undo',()=>ed.getValue()===original);
    check('Changed number and title, undid both in one operation');
    command('edit-caption');
    await until('second dialog',()=>modal('.tv-target'));
    pick(modal('.tv-target'),1);
    assert.equal(modal('.tv-number').value,'表 2');
    fill(modal('.tv-title'),'新题注');
    await dismiss();
    assert.equal(ed.getValue(),original);
    check('Switched to Chinese caption and canceled without edits');
    ed.setCursor(8,0);
    await wait(590);
    command('insert-table');
    await until('insertion dialog',()=>modal('.tv-insert'));
    assert.ok(modal('thead').textContent.includes('Parameter'));
    pick(modal('select'),3);
    fill(modal('.tv-paste'),'Method\tTime\nA\t2.50\nB\t3.75');
    modal('.tv-insert').click();
    await until('TSV insert',()=>ed.getValue().includes('| A | 2.50 |'));
    ed.undo();
    await until('undo TSV insert',()=>ed.getValue()===original);
    check('Template, Excel paste, insert and undo');
    await wait(580);
    command('edit-caption');
    const stale=await until('stale caption dialog',()=>modal('.tv-title'));
    fill(stale,'Unwanted change');
    ed.replaceRange('Synthetic change',{line:8,ch:0});
    modal('button.mod-cta').click();
    assert.ok(modal('.tv-error').textContent.length);
    assert.ok(!ed.getValue().includes('Unwanted change'));
    await dismiss();
    ed.undo();
    await until('revert simulated concurrent edit',()=>ed.getValue()===original);
    check('Blocked a stale edit after the note changed');
    await open('preview');
    command('inspect-tables');
    await until('inspector',()=>modal('.tv-grid th button'));
    assert.equal(modal('tbody').rows.length,4);
    modal('th:nth-child(3) button').click();
    assert.equal(modal('tbody').rows[0].cells[2].textContent,'1.80');
    modal('.tv-freeze input').click();
    assert.equal(style(modal('tbody td')).position,'sticky');
    assert.equal(style(modal('thead')).position,'sticky');
    await wait(240);
    await screen('inspector',box());
    fill(modal('input[type=search]'),'Lemon tart');
    assert.equal(modal('tbody').rows.length,1);
    assert.ok(modal('.tv-summary').textContent.includes('2.4'));
    modal('.tv-copy-md').click();
    assert.ok(modal('textarea').value.includes('2.4'));
    assert.ok(!modal('textarea').value.includes('1.80'));
    modal('.tv-copy-excel').click();
    assert.ok(modal('textarea').value.includes('\t2.40\t'));
    await dismiss();
    check('Read-only sorting, filtering, freezing, stats and manual copy in Reading view');
    await wait(240);
    const wide=vault.getAbstractFileByPath('Wide.md');
    for(const mode of ['preview','source']) {
      const table=await open(mode,wide);
      const scroller=table.closest(mode==='preview'?'.el-table':'.cm-table-widget');
      assert.ok(scroller.scrollWidth>scroller.clientWidth,'Wide '+mode);
      scroller.scrollLeft=50;
      assert.ok(scroller.scrollLeft>0,'Scroll '+mode);
      verify(table);
    }
    check('Horizontal scrolling of a 14-column native table in both views');
    const plain=vault.getAbstractFileByPath('Plain.md');
    const off=vault.getAbstractFileByPath('Off.md');
    verify(await open('preview',plain));
    assert.notEqual(style(await open('preview',off)).borderTopStyle,'double');
    await active().change('scope','marked');
    assert.notEqual(style(await open('source',plain)).borderTopStyle,'double');
    const visible=await open('preview');
    verify(visible);
    await active().change('scope','off');
    assert.notEqual(style(visible).borderTopStyle,'double');
    await active().change('scope','all');
    await active().change('captions',false);
    assert.notEqual(style(root().querySelector('p.tv-caption-en')).textAlign,'center');
    await active().change('captions',true);
    await active().change('fullWidth',true);
    assert.ok(Math.abs(visible.offsetWidth-visible.parentElement.clientWidth)<3);
    await active().change('fullWidth',false);
    await active().change('type','compact');
    assert.ok(parseFloat(style(visible).fontSize)<11);
    await active().change('type','readable');
    check('All notes, opt-out, opt-in, pause, caption toggle, width and type');
    await this.app.setting.open();
    await wait(450);
    this.app.setting.openTabById('table-view');
    await wait(720);
    const options = this.app.setting.activeTab.containerEl;
    result.settings = {separateWindow: options.ownerDocument !== document};
    assert.equal(options.querySelectorAll('.tv-sample-row').length,1);
    verifyRuleLabels(options,result.lang);
    if(box()) await screen('settings',box());
    assert.ok(options.querySelector('table'));
    const localeSelect=()=>Array.from(options.querySelectorAll('select')).find(s=>Array.from(s.options).some(o=>o.value==='zh'));
    const locale=apiVersion==='1.15.1'?'en':'zh';
    assert.ok(localeSelect(),'language selector not present');
    const selector=localeSelect();
    selector.value=locale;
    selector.dispatchEvent(new selector.ownerDocument.defaultView.Event('change',{bubbles:true}));
    await until('locale saved',()=>active().settings.locale===locale);
    await wait(300);
    const zh=locale==='zh';
    verifyRuleLabels(options,locale);
    check('Settings keep both style names in the selected language');
    assert.ok(options.innerText.includes(zh?'整表位置':'Table position'),options.innerText.slice(0,250));
    const cmd=this.app.commands.commands['table-view:edit-caption'];
    assert.ok(cmd.name.includes(zh?'编辑表格题注':'Edit table caption'),cmd.name);
    this.app.setting.close();
    await wait(280);
    const editButton=root().querySelector('.markdown-reading-view .tv-caption-edit');
    assert.ok(editButton.title.includes(zh?'编辑题注':'Edit caption'));
    editButton.click();
    await until('localized alignment',()=>modal('.tv-cell-alignment'));
    assert.ok(box().textContent.includes(zh?'表内文字与数值':'Data cell alignment'));
    await dismiss();
    check('Switched language through the actual setting, command palette and pencil labels updated');
    await wait(200);
    check('Settings tab and sample render');
    document.body.classList.replace('theme-light','theme-dark');
    await wait(260);
    verify(visible);
    await screen('dark',visible.closest('.markdown-preview-view'));
    assert.notEqual(style(visible).borderTopColor,'rgb(34, 34, 34)');
    document.body.classList.replace('theme-dark','theme-light');
    check('Dark theme follows foreground');
    const floating=workspace.getLeaf('tab');
    await floating.openFile(note,{state:{mode:'preview'}});
    await wait(400);
    workspace.moveLeafToPopout(floating);
    await wait(650);
    result.popout=[floating.view.getMode?.(),floating.view.containerEl.ownerDocument!==document];
    assert.ok(result.popout[1]);
    const second=await until('new window',()=>floating.view.containerEl.querySelector(sel.preview));
    await wait(300);
    verify(second);
    await active().change('preset','classic');
    verify(second,'solid');
    verify(visible,'solid');
    for (const mode of ['preview','source']) {
      if (mode==='source') {
        await floating.openFile(note,{state:{mode,source:false}});
        await until('live table in popout',()=>floating.view.containerEl.querySelector(sel.source)?.offsetWidth);
      }
      const area=floating.view.containerEl;
      const button=await until(mode+' popout pencil',()=>[...area.querySelectorAll('.tv-caption-edit')].find(b=>b.offsetWidth));
      assert.equal(button.ownerDocument,area.ownerDocument);
      assert.ok(button.querySelector('svg'));
      assert.equal(button.dataset.tvLabel,'TABLE I');
      assert.equal(button.type,'button');
    }
    check('Caption pencils render in the correct popout document in both views');
    floating.detach();
    await wait(250);
    check('Same note in a popout and linked rule changes');
    await plugins.disablePlugin('table-view');
    await wait(250);
    assert.ok(!document.body.classList.contains('tv-all'));
    assert.ok(!root().querySelector('.markdown-reading-view .tv-caption-en'));
    assert.ok(!root().querySelector('.markdown-reading-view button.tv-caption-edit'));
    assert.ok(!this.app.commands.commands['table-view:edit-caption']);
    assert.ok(!document.querySelector('.tv-display-button,[data-tv-grid]'));
    assert.ok(!this.app.commands.commands['table-view:choose-display']);
    await plugins.enablePlugin('table-view');
    await wait(300);
    verify(await until('fresh view after reload',()=>root().querySelector(sel.preview)),'solid');
    assert.equal(style(root().querySelector('.markdown-reading-view .tv-caption-en')).textAlign,'center');
    check('Disabled and re-enabled with no stale commands or markers');
    assert.equal(leaf.view.getViewData(),original);
    await wait(750);
  }
};
