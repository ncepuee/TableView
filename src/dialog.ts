import { MarkdownView, Modal, Notice, Setting, type App, type TFile } from 'obsidian';
import { captionEdit, findTables, labelKind, parseCaption, removeCaption, replaceCaption, roman, type TableTarget } from './captions';

import type { Anchor } from './preview';
import type TableView from './main';
import { tableKey, displayKeys, type Alignment, type CellAlignment, type DisplayDraft } from './settings';
import { cn } from './locale';

export class CaptionDialog extends Modal {
  private readonly source: string;
  private readonly path: string | undefined;
  private readonly targets: TableTarget[];
  private index: number;
  private readonly reading: boolean;

  constructor(app: App, private readonly view: MarkdownView, private readonly done: () => void, private readonly owner: TableView, anchor?: Anchor | string,
    private readonly removing=false, private readonly pending?: DisplayDraft) {
    super(app);
    this.reading = view.getMode() === 'preview';
    this.source = view.getViewData();
    this.path = view.file?.path;
    this.targets = findTables(this.source);
    if (typeof anchor==='string') {
      this.index = displayKeys(this.path ?? '',this.targets).indexOf(anchor);
      return;
    }
    if (anchor) {
      const matches=this.targets.filter(t=>t.caption?.label===anchor.label);
      const match=matches.find(t=>t.caption?.start===anchor.start) ?? (matches.length===1?matches[0]:undefined);
      this.index=match?this.targets.indexOf(match):-1;
      return;
    }
    const cursor = view.editor.getCursor().line;
    const current = this.targets.findIndex(t => cursor >= (t.caption?.start ?? t.line) && cursor <= t.end);
    const next = this.targets.findIndex(t => t.line >= cursor);
    this.index = current >= 0 ? current : next >= 0 ? next : this.targets.length - 1;
  }

  onOpen() {
    const zh = cn();
    if (this.index < 0 || (!this.reading && this.view.editor.listSelections().length !== 1)) {
      new Notice(zh ? '请检查表号是否重复，或用单个光标在表格内运行编辑题注命令。' : 'Open a note with a Markdown table and use a single cursor.');
      this.close();
      return;
    }
    if (this.removing) { this.confirmRemoval(); return; }
    this.setTitle(this.targets[this.index]?.caption ? (zh ? '题注与对齐方式' : 'Caption and alignment') : (zh?'添加题注':'Add caption'));
    const root = this.contentEl;
    root.addClass('tv-dialog');
    const drafts = this.targets.map((t, index) => {
      const style = t.caption && this.owner.lookup(tableKey(this.path ?? '',t.caption.label));
      return {
        label: t.caption?.label ?? 'TABLE ' + roman(index + 1),
        title: t.caption?.title ?? '', align: style?.align ?? t.caption?.align, cells: style?.cells
      };
    });
    const picker = new Setting(root).setName(zh ? '目标表格' : 'Table');
    const field = (text: string, cls: string) => {
      const label = root.createEl('label', {cls: 'tv-field'});
      label.createSpan({text});
      return label.createEl('input', {type: 'text', cls});
    };
    const number = field(zh ? '表号' : 'Table number', 'tv-number');
    number.placeholder = zh ? '表 1、表 I 或 TABLE I' : 'TABLE I';
    number.maxLength = 48;
    const title = field(zh ? '表题' : 'Title', 'tv-title');
    title.placeholder = zh ? '输入表题，可包含行内公式' : 'Enter a title, including inline math if needed';
    title.maxLength = 900;
    const names = zh ? {center:'居中',left:'左对齐',right:'右对齐',markdown:'保留原列对齐'} :
      {center:'Center',left:'Left',right:'Right',markdown:'Markdown'};
    const setting = (name: string, cls: string, value: CellAlignment, isCells = false) => {
      const row = new Setting(root).setName(name);
      const control = row.controlEl.createEl('select',{cls:'dropdown '+cls,attr:{'aria-label':name}});
      const inherited = zh ? '跟随全局（'+names[value]+'）' : 'Global ('+names[value]+')';
      control.createEl('option',{text:inherited,value:''});
      const choices: CellAlignment[] = ['center','left','right'];
      if (isCells) choices.push('markdown');
      for (const key of choices) control.createEl('option',{text:names[key],value:key});
      return control;
    };
    const cells = setting(zh?'表内文字与数值':'Data cell alignment','tv-cell-alignment',this.owner.settings.cells,true);
    const align = setting(zh?'整表位置':'Table position','tv-alignment',this.owner.settings.align);
    root.createEl('p',{cls:'tv-hint',text:zh?
      '表头始终居中。对齐设置保存在插件中，选择“跟随全局”可恢复默认值。':
      'Headers stay centered. Alignment is saved in the plugin. Select Global to reset it.'});
    this.explainPending();
    const preview = root.createDiv({cls: 'tv-caption-preview'});
    const error = root.createDiv({cls:'tv-error',attr:{role:'alert'}});
    const update = () => {
      const label = number.value.trim();
      const text = title.value.trim();
      const kind = labelKind(label);
      error.empty();
      preview.empty();
      if (kind === 'zh') preview.createDiv({text: label + '　' + text});
      else {
        preview.createDiv({text: label});
        preview.createDiv({text,cls:'tv-small-caps'});
      }
      drafts[this.index] = {label:number.value,title:title.value,align:(align.value || undefined) as Alignment|undefined,
        cells:(cells.value || undefined) as CellAlignment|undefined};
    };
    const select = (index: number) => {
      this.index = index;
      number.value = drafts[index]!.label;
      title.value = drafts[index]!.title;
      align.value = drafts[index]!.align ?? '';
      cells.value = drafts[index]!.cells ?? '';
      update();
    };
    picker.addDropdown(drop => {
      drop.selectEl.addClass('tv-target');
      for (const [i, target] of this.targets.entries()) {
        const label = target.caption?.label;
        drop.addOption(String(i), (i+1) + ' · ' + (label ? label + ' · ' : '') + target.header.slice(0,64));
      }
      drop.setValue(String(this.index)).onChange(v => select(Number(v)));
    });
    select(this.index);
    number.oninput = title.oninput = update;
    align.onchange=cells.onchange=update;
    let busy=false;
    const save = async () => {
      if (busy) return;
      const target = this.targets[this.index]!;
      const editor = this.view.editor;
      const file=this.view.file;
      if (!file || this.path !== file.path || (this.view.getMode()==='preview')!==this.reading ||
          this.view.getViewData() !== this.source || !this.view.containerEl.isConnected) {
        error.setText(zh ? '笔记已改变。请关闭后重新打开题注编辑器。' : 'The note changed. Close and reopen the dialog.');
        return;
      }
      const position=(align.value || undefined) as Alignment|undefined;
      const cellPosition=(cells.value || undefined) as CellAlignment|undefined;
      const label = number.value.trim();
      const previous = target.caption?.label;
      const lines = this.source.split(/\r?\n/);
      const edit = captionEdit(target,label,title.value,lines);
      if (!edit || !parseCaption(edit.text.trim().split('\n'), 0)) {
        error.setText(zh ? '请填写表题，并使用 TABLE II 或 表 2 这样的表号。' : 'Enter a title and a number such as TABLE II or 表 2.');
        return;
      }
      const key = tableKey(file.path,label);
      const duplicate = (value: string) => this.targets.some(t => t !== target && t.caption &&
        tableKey(file.path,t.caption.label) === value);
      if (duplicate(key)) {
        error.setText(zh?'表号重复。请为这张表选择唯一的表号。':'Choose a unique table number for this note.');
        return;
      }
      const oldLabel = previous && !duplicate(tableKey(file.path,previous)) ? previous : undefined;
      const before = this.owner.lookup(key);
      const changedStyle = before?.align !== position || before?.cells !== cellPosition ||
        (oldLabel && this.owner.lookup(tableKey(file.path,oldLabel)) && oldLabel !== label);
      const changedText = !target.caption || previous !== label || target.caption.title !== title.value.trim() || !!target.caption.align;
      busy = true;
      if (changedText) {
        if (!target.caption && target.line > 0 && lines[target.line-1]?.trim()) edit.text='\n'+edit.text;
        try {
          await this.applyCaption(file,edit);
        } catch {
          busy=false;
          error.setText(zh?'笔记已变化或无法写入，未保存。请关闭后重试。':'The file changed or was not writable. Reopen the dialog.');
          return;
        }
      }
      if (changedStyle && !await this.owner.saveTableStyle(file.path,oldLabel,label,{align:position,cells:cellPosition})) {
        busy=false;
        error.setText(changedText ? (zh?'题注已更新，对齐设置保存失败。请重新打开后重试。':'Caption updated. Reopen to retry saving alignment.') :
          (zh?'无法保存对齐设置，请重试。':'Could not save alignment. Try again.'));
        return;
      }
      if (!await this.savePending(error,changedText)) { busy=false; return; }
      this.close();
      if (!this.reading) editor.focus();
    };
    title.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); void save(); }
    };
    new Setting(root)
      .addButton(btn => btn.setButtonText(zh ? '取消' : 'Cancel').onClick(() => this.close()))
      .addButton(btn => btn.setButtonText(zh ? '保存' : 'Save').setCta().onClick(save));
    title.focus();
  }

  private async applyCaption(file: TFile, edit: NonNullable<ReturnType<typeof captionEdit>>) {
    if (this.reading) {
      await this.app.vault.process(file,data=>replaceCaption(data,this.source,edit));
      return;
    }
    // Updating only the text scrolls Live Preview back to the old caret.
    // Use the blank line immediately above the caption when it is visible.
    // This keeps the title's Markdown delimiters hidden and the table gap intact.
    const { editor, currentMode } = this.view;
    const above = edit.from.line - 1;
    const line = above >= 0 && above >= currentMode.getScroll() && !editor.getLine(above).trim()
      ? above : edit.from.line + edit.text.trimEnd().split('\n').length - 1;
    editor.transaction({changes:[edit],selection:{from:{line,ch:0}}});
  }

  private explainPending() {
    if (this.pending?.size) this.contentEl.createEl('p',{cls:'tv-hint',text:cn()?
      '确认时也会保存刚才选择的表格显示方式。取消将放弃本次更改。':
      'Confirming also saves your pending display choices. Cancel discards these changes.'});
  }

  private async savePending(error: HTMLElement, textChanged: boolean) {
    if (!this.pending?.size || await this.owner.saveDisplays(this.pending)) return true;
    if (textChanged) error.setText(cn()?'题注已更新，显示方式保存失败。请重新打开设置。':'Caption updated. Reopen the display settings to try again.');
    return false;
  }

  private confirmRemoval() {
    const zh = cn();
    const target=this.targets[this.index]!;
    const edit=removeCaption(target);
    if (!edit || !target.caption) { this.close(); return; }
    this.setTitle(zh?'移除表格题注？':'Remove table caption?');
    const root=this.contentEl;
    root.addClass('tv-confirm-remove');
    root.createEl('p',{text:zh?'将从笔记原文中删除以下题注，表格和正文保留。':
      'This deletes the following caption from the note. The table and surrounding text stay in place.'});
    root.createDiv({cls:'tv-remove-preview',text:this.source.split(/\r?\n/).slice(edit.from.line,edit.to.line).join('\n').trim()});
    this.explainPending();
    const error=root.createDiv({cls:'tv-error',attr:{role:'alert'}});
    new Setting(root)
      .addButton(btn=>btn.setButtonText(zh?'取消':'Cancel').onClick(()=>this.close()))
      .addButton(btn=>btn.setClass('mod-warning').setButtonText(zh?'确认移除':'Remove caption').onClick(async()=>{
        const file=this.view.file;
        if (!file || file.path!==this.path || (this.view.getMode()==='preview')!==this.reading ||
            this.view.getViewData()!==this.source || !this.view.containerEl.isConnected) {
          error.setText(zh?'笔记已变化，未移除题注。':'The note changed. No caption was removed.');
          return;
        }
        btn.setDisabled(true);
        try {
          await this.applyCaption(file,edit);
        } catch {
          error.setText(zh?'无法移除题注。请重新打开后检查。':'Unable to remove this caption. Reopen the dialog.');
          btn.setDisabled(false);
          return;
        }
        if (!await this.savePending(error,true)) return;
        this.close();
        if (!this.reading) this.view.editor.focus();
      }));
  }

  onClose() {
    this.contentEl.empty();
    this.done();
  }
}
