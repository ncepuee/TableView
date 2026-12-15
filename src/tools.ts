import { finishRenderMath, MarkdownView, Modal, Notice, renderMath, type App } from 'obsidian';
import { findTables, type TableTarget } from './captions';
import type { Lookup } from './preview';
import { tableKey } from './settings';
import { displayKeys } from './settings';
import { commandNames, cn } from './locale';
import { blankGrid, excelText, fromTSV, gridAt, markdown, stats, visibleRows, type Grid, type Sort } from './grid';

function button(box: HTMLElement, text: string, click: () => void, cls = '') {
  const el = box.createEl('button',{text,cls});
  el.onclick = click;
  return el;
}

function dropdown(box: HTMLElement, label:string, options:string[], change:(idx:number)=>void) {
  const select = box.createEl('select',{cls:'dropdown',attr:{'aria-label':label}});
  options.forEach((text,i) => select.createEl('option',{text,value:String(i)}));
  select.onchange = () => change(select.selectedIndex);
  return select;
}

function cellText(el:HTMLElement, value:string) {
  const parts = value.split(/(\$[^$\n]+\$)/);
  for (const [i,part] of parts.entries()) {
    if (i%2 && part.length < 1024) {
      try { el.appendChild(renderMath(part.slice(1,-1),false)); continue; }
      catch { /* MathJax may not be available. Preserve the original input. */ }
    }
    el.appendText(part.replace(/\\\|/g,'|'));
  }
}

export class TableInspector extends Modal {
  constructor(app:App, private readonly view:MarkdownView, private readonly done:()=>void, private readonly lookup:Lookup, private readonly displayTable:(key:string)=>void) { super(app); }

  onOpen() {
    const zh = cn();
    const source = this.view.getViewData();
    const lines = source.split(/\r?\n/);
    const targets = findTables(source);
    if (!targets.length) {
      new Notice(zh ? '当前笔记没有可查看的普通表格。' : 'No Markdown tables found in this note.');
      this.close();
      return;
    }
    this.setTitle(zh ? '查看表格' : 'Inspect tables');
    this.modalEl.addClass('tv-inspector');
    const root = this.contentEl;
    const bar = root.createDiv({cls:'tv-bar'});
    const cursor = this.view.getMode() === 'source' ? this.view.editor.getCursor().line : -1;
    const start = Math.max(0,targets.findIndex(t=>cursor>=(t.caption?.start ?? t.line) && cursor<=t.end));
    const choose = dropdown(bar,zh?'选择表格':'Choose a table',targets.map((t,i)=>
      (i+1)+' · '+(t.caption ? t.caption.label+' '+t.caption.title : t.header).slice(0,85)
    ),i=>this.show(details,lines,targets[i]!));
    choose.selectedIndex=start;
    const keys=displayKeys(this.view.file?.path ?? '',targets);
    button(bar,commandNames['choose-display'](),()=>this.displayTable(keys[choose.selectedIndex]!),'tv-choose-display');
    const details=root.createDiv({cls:'tv-details'});
    this.show(details,lines,targets[start]!);
  }

  private show(box:HTMLElement, lines:string[], target:TableTarget) {
    box.empty();
    const zh=cn();
    const grid=gridAt(lines,target);
    if (!grid) {
      box.createEl('p',{text:zh?'请检查列数。此视图最多支持 100 列、20,000 个单元格。':'Check row widths. The viewer supports 100 columns and 20,000 cells.'});
      return;
    }
    let sort: Sort | undefined;
    const actions=box.createDiv({cls:'tv-bar'});
    const search=actions.createEl('input',{type:'search',placeholder:zh?'筛选所有列…':'Filter rows…'});
    const frozen=actions.createEl('label',{cls:'tv-freeze'});
    const toggle=frozen.createEl('input',{type:'checkbox'});
    frozen.appendText(zh?'冻结首列':'Freeze first column');
    const area=box.createDiv({cls:'tv-grid tv-sample'});
    const cells = target.caption && this.lookup(tableKey(this.view.file?.path ?? '',target.caption.label))?.cells;
    if (cells) area.setAttribute('data-tv-cells',cells);
    toggle.onchange=()=>area.classList.toggle('tv-frozen',toggle.checked);
    const table=area.createEl('table');
    const head=table.createEl('thead').createEl('tr');
    const body=table.createEl('tbody');
    const footer=box.createDiv({cls:'tv-bar tv-summary'});
    const count=footer.createSpan();
    const column=dropdown(footer,zh?'统计列':'Statistics column',grid.headers.map((v,i)=>v || '#'+(i+1)),()=>summary());
    column.selectedIndex=Math.max(0,grid.headers.findIndex((_,i)=>stats(grid.rows,i)));
    const values=footer.createSpan();
    const out=box.createDiv({cls:'tv-export'});
    let shown=grid.rows;
    let limit=150;
    const more=button(footer,zh?'显示更多':'Show more',()=>{limit+=150;draw();});
    const summary=()=>{
      count.setText(shown.length+' / '+grid.rows.length+(zh?' 行':' rows'));
      const s=stats(shown,column.selectedIndex);
      const number=(n:number)=>String(Number(n.toPrecision(7)));
      values.setText(s ? (zh?'数值 ':'Numeric ')+s.count+(zh?'　均值 ':' · Mean ')+number(s.mean)+
        (zh?'　范围 ':' · Range ')+number(s.min)+' – '+number(s.max) : (zh?'无纯数值':'No plain numbers'));
    };
    const copy=(format:'excel'|'md')=>{
      out.empty();
      const data={...grid, rows:shown};
      const tip=zh?'已选中全部筛选结果。按 Ctrl/Cmd+C 复制。':'All matching rows selected. Press Ctrl/Cmd+C to copy.';
      out.createDiv({text:tip,cls:'tv-hint'});
      const code=out.createEl('textarea',{attr:{'aria-label':tip}});
      code.readOnly=true;
      code.value=format==='md'?markdown(data):excelText(data);
      code.focus();
      code.select();
    };
    button(actions,zh?'复制 Markdown':'Copy Markdown',()=>copy('md'),'tv-copy-md');
    button(actions,zh?'复制到 Excel':'Copy for Excel',()=>copy('excel'),'tv-copy-excel');
    const draw=()=>{
      out.empty();
      shown=visibleRows(grid.rows,search.value,sort);
      head.empty(); body.empty();
      grid.headers.forEach((name,col)=>{
        const active=sort?.col===col ? sort.direction : 0;
        const th=head.createEl('th',{attr:{'aria-sort':active===1?'ascending':active===-1?'descending':'none'}});
        const control=button(th,'',()=>{
          sort=active===-1?undefined:{col,direction:active===1?-1:1};
          limit=150; area.scrollTop=0; draw();
          head.cells[col]?.querySelector('button')?.focus({preventScroll:true});
        });
        cellText(control,name || '#'+(col+1));
        control.createSpan({text:active===1?' ↑':active===-1?' ↓':' ↕',cls:'tv-arrow'});
      });
      for (const row of shown.slice(0,limit)) {
        const tr=body.createEl('tr');
        row.forEach((text,i)=>{
          const mark=grid.align[i]??'';
          const align=mark.endsWith(':')?(mark.startsWith(':')?'center':'right'):'left';
          cellText(tr.createEl('td',{attr:{align}}),text);
        });
      }
      more.hidden=shown.length<=limit;
      summary();
      void finishRenderMath().catch(()=>undefined);
    };
    search.oninput=()=>{limit=150; area.scrollTop=0;draw();};
    draw();
  }

  onClose() { this.contentEl.empty(); this.done(); }
}

export class InsertDialog extends Modal {
  constructor(app: App, private readonly view: MarkdownView, private readonly done:()=>void) { super(app); }
  onOpen() {
    const zh=cn();
    const editor=this.view.editor;
    const cursor=editor.getCursor();
    const original=editor.getValue();
    const file=this.view.file;
    if (editor.somethingSelected() || editor.listSelections().length!==1 || editor.getLine(cursor.line).trim()) {
      new Notice(zh?'请将单个光标放在空行后再插入表格。':'Place one cursor on an empty line before inserting a table.');
      this.close();
      return;
    }
    this.setTitle(zh?'插入论文表格':'Insert academic table');
    const root=this.contentEl;
    const bar=root.createDiv({cls:'tv-bar'});
    const choose=dropdown(bar,zh?'模板':'Template',
      zh?['参数表','方法对比表','空白表格','从 Excel 粘贴']:['Parameters','Comparison','Blank table','Paste from Excel'],()=>refresh());
    const controls=root.createDiv({cls:'tv-bar tv-dimensions'});
    const dimension=(label:string,initial:number,max:number)=>{
      const wrap=controls.createEl('label',{text:label});
      const field=wrap.createEl('input',{type:'number',attr:{min:'1',max:String(max)}});
      field.value=String(initial);field.oninput=()=>refresh();
      return field;
    };
    const cols=dimension(zh?'列数':'Columns',4,30);
    const rows=dimension(zh?'数据行':'Rows',3,100);
    const pasted=root.createEl('textarea',{cls:'tv-paste',placeholder:zh?'粘贴含表头的制表符分隔数据，最多 500 行、40 列。':'Paste tab-separated rows with headers. Up to 500 rows and 40 columns.'});
    pasted.oninput=()=>refresh();
    const preview=root.createDiv({cls:'tv-grid tv-sample'});
    const error=root.createDiv({cls:'tv-error',attr:{role:'alert'}});
    let grid: Grid|undefined;
    const save=button(root,zh?'插入表格':'Insert table',()=>{
      if (!grid) return;
      if (!this.view.containerEl.isConnected || this.view.file!==file || this.view.getMode()!=='source' || editor.getValue()!==original) {
        error.setText(zh?'笔记已改变，请重新打开。':'The note changed. Reopen this dialog.');
        return;
      }
      const before=cursor.line>0 && editor.getLine(cursor.line-1).trim()?'\n':'';
      editor.replaceRange(before+markdown(grid)+'\n\n',{line:cursor.line,ch:0});
      this.close(); editor.focus();
    },'mod-cta tv-insert');
    const refresh=()=>{
      const kind=choose.selectedIndex;
      controls.hidden=kind!==2;
      pasted.hidden=kind!==3;
      grid=undefined;
      if (kind===3) grid=fromTSV(pasted.value);
      else if (kind===2) {
        if (cols.value && rows.value && cols.validity.valid && rows.validity.valid) grid=blankGrid(+cols.value,+rows.value,zh);
      } else {
        grid=blankGrid(4,3,zh);
        grid.headers=kind===0 ? ['Parameter','Symbol','Value','Unit'] :
          zh?['方法','指标 A','指标 B','指标 C']:['Method','Metric A','Metric B','Metric C'];
        grid.align=kind===0?[':---',':---:','---:',':---:']:[':---','---:','---:','---:'];
      }
      preview.empty();
      save.disabled=!grid;
      error.setText(grid?'':zh?'请检查行列数或粘贴格式。':'Check the dimensions or the pasted data.');
      if (!grid) return;
      const table=preview.createEl('table');
      const th=table.createEl('thead').createEl('tr');
      for (const h of grid.headers) th.createEl('th',{text:h});
      const body=table.createEl('tbody');
      for (const row of grid.rows.slice(0,5)) {
        const tr=body.createEl('tr');
        for (const text of row) tr.createEl('td',{text:text || ' '});
      }
      if (grid.rows.length>5) preview.createDiv({text:zh?'仅预览前 5 行':'First 5 rows shown'});
    };
    refresh();
  }
  onClose() { this.contentEl.empty(); this.done(); }
}
