import { MarkdownView, Modal, Notice, Setting, setIcon } from 'obsidian';
import { findTables } from './captions';
import { excluded } from './note-style';
import { commandNames, cn } from './locale';
import { DisplayDraft, displayKeys, noteKey, resolveRules, type DisplayChoice } from './settings';
import type TableView from './main';

export class DisplayDialog extends Modal {
  constructor(private owner: TableView, private view: MarkdownView, private done: () => void, private key?: string) {
    super(owner.app);
  }

  onOpen() {
    const zh = cn();
    const file = this.view.file;
    const source = this.view.getViewData();
    const tables = findTables(source);
    if (!file || !tables.length) {
      new Notice(zh ? '这篇笔记中没有普通 Markdown 表格。' : 'No Markdown tables found in this note.');
      this.close();
      return;
    }
    const path = file.path;
    const keys = displayKeys(path,tables);
    const note = noteKey(path);
    const cursor = this.view.getMode()==='source' ? this.view.editor.getCursor().line : this.view.previewMode.getScroll();
    let index = this.key ? keys.indexOf(this.key) : tables.findIndex(t=>cursor<=t.end);
    if (this.key && index<0) {
      new Notice(zh?'这张表已变化，请重新选择。':'The table changed. Select it again.');
      this.close();
      return;
    }
    if (index<0) index=tables.length-1;
    const prefs = this.owner.settings;
    const blocked = excluded(this.view,prefs);
    this.setTitle(commandNames['choose-display']());
    const root = this.contentEl;
    root.addClass('tv-display-dialog');
    const draft = new DisplayDraft(prefs,note);
    const label = {
      ieee:zh?'IEEE TIE · 双线':'IEEE TIE · Double',
      classic:zh?'通用三线表 · 单线':'Classic · Single'
    };
    const native = zh?'Obsidian 原生':'Obsidian default';
    const paper = zh?'Table View 三线表':'Table View academic';
    const createChoice = (name: string, cls:string, entries: Record<string,string>) => {
      const row = new Setting(root).setName(name);
      const select = row.controlEl.createEl('select',{cls:'dropdown '+cls,attr:{'aria-label':name}});
      for (const [value,text] of Object.entries(entries)) {
        select.createEl('option',{value,text});
      }
      return select;
    };
    const initial = draft.get(note);
    const base = createChoice(zh?'本篇默认':'Note default','tv-note-mode',{
      '':zh?'跟随全局':'Follow global', native,
      ...label
    });
    // An existing academic override without its own rules still follows the global lines.
    if (initial.mode==='paper' && !initial.preset) {
      base.createEl('option',{value:'paper',text:zh?'三线表 · 跟随全局线型':'Academic · Global rules'});
    }
    base.value = initial.mode==='paper' ? initial.preset ?? 'paper' : initial.mode;
    const uniform = new Setting(root).setName(zh?'统一全篇':'Apply to all tables');
    uniform.settingEl.addClass('tv-display-uniform');
    uniform.addToggle(toggle=>{
      toggle.toggleEl.addClass('tv-uniform');
      toggle.setValue(!!initial.uniform).onChange(enabled=>{
        draft.set(note,{...draft.get(note),uniform:enabled});
        refresh();
      });
    });
    const picker = root.createEl('label',{cls:'tv-display-picker'});
    picker.createSpan({text:zh?'目标表格':'Table'});
    const grid = createChoice(zh?'本表显示':'This table','tv-table-mode',{
      '':zh?'跟随本篇':'Follow note',native,paper
    });
    const rules = new Setting(root).setName(zh?'表格样式':'Table style');
    rules.settingEl.addClass('tv-display-rules');
    const choices = (['','ieee','classic'] as const).map(preset=>{
      const text = preset ? label[preset] : (zh?'自动':'Auto');
      const button = rules.controlEl.createEl('button',{cls:'tv-rule-choice',attr:{type:'button'}});
      button.dataset.preset=preset;
      const sample=button.createSpan({cls:'tv-rule-sample',attr:{'aria-hidden':'true'}});
      if (!preset) setIcon(sample,'rotate-ccw');
      button.createSpan({text});
      button.onclick=()=>{
        if (draft.get(note).uniform) {
          base.value=preset;
          changeDefault();
          return;
        }
        const key = keys[index]!;
        const mode = preset ? 'paper' : draft.get(key).mode;
        draft.set(key,{mode,preset:preset || undefined});
        refresh();
      };
      return {button,preset};
    });
    const caption = new Setting(root).setName(zh?'表格题注':'Caption');
    caption.settingEl.addClass('tv-display-caption');
    const edit = caption.controlEl.createEl('button',{cls:'tv-caption-action'});
    const remove = caption.controlEl.createEl('button',{cls:'tv-remove-action',text:zh?'移除题注':'Remove caption'});
    const route = (deleting:boolean)=>{
      if (this.view.file?.path!==path || this.view.getViewData()!==source) {
        new Notice(zh?'笔记已变化，请重新打开窗口。':'This note changed. Reopen the dialog.');
        return;
      }
      const key = keys[index];
      if (key) this.owner.edit(this.view,key,deleting,draft);
    };
    edit.onclick=()=>route(false);
    remove.onclick=()=>route(true);
    const hint = root.createEl('p',{cls:'tv-display-hint',attr:{'aria-live':'polite'}});
    const refresh = () => {
      const defaults = draft.get(note);
      const table = draft.get(keys[index]!);
      const all = !!defaults.uniform;
      grid.disabled = all;
      grid.value = all ? '' : table.mode;
      const mode = grid.value || defaults.mode || 'paper';
      const effective = resolveRules(defaults,table) ?? prefs.preset;
      const count = all ? keys.filter(k=>draft.get(k).mode).length : 0;
      uniform.setDesc(all
        ? (zh?'暂时忽略 '+count+' 张表的单独设置，关闭后恢复。':'Temporarily ignore '+count+' individual choices. Turn off to restore them.')
        : (zh?'让所有表格使用本篇默认样式。':'Use the note default for every table.'));
      const selection = all ? defaults : table;
      const selected = selection.mode==='paper' ? selection.preset ?? '' : '';
      for (const {button,preset} of choices) {
        button.disabled=!preset && mode==='native';
        button.setAttribute('aria-pressed',String(mode!=='native' && selected===preset));
      }
      rules.setDesc(all ? (zh?'应用于整篇笔记。':'Applies to all tables in this note.') :
        mode==='native' ? (zh?'选择线型即可启用。':'Choose rules to use Table View.') :
        (zh?'自动沿用默认线型。':'Auto uses note or global rules.'));
      const style=mode==='native'?native:label[effective];
      const target=all ? (zh?'整篇笔记':'All tables') : (zh?'第 '+(index+1)+' 张表':'Table '+(index+1));
      hint.setText(blocked ? (zh?'当前笔记不在排版范围内。启用排版后，保存的选择才会生效。':
        'Formatting is paused or excluded for this note. Your choices apply when enabled.') :
        (zh?target+'将使用 '+style+'。保存样式不会改动笔记原文。':
        target+' will use '+style+'. Saving styles leaves the note unchanged.'));
    };
    const select = (i:number) => {
      index=i;
      const c=tables[index]!.caption;
      caption.setDesc(c ? c.label+'　'+c.title : (zh?'当前表格没有题注。':'No caption for this table.'));
      edit.setText(c ? (zh?'编辑题注':'Edit caption') : (zh?'添加题注':'Add caption'));
      remove.hidden=!c;
      refresh();
    };
    const options = picker.createEl('select',{cls:'dropdown tv-display-target'});
    tables.forEach((t,i)=>options.createEl('option',{value:String(i),
      text:(i+1)+' · '+(t.caption ? t.caption.label+' '+t.caption.title : t.header.replace(/\s+/g,' ')).slice(0,80)}));
    options.value=String(index);
    options.onchange=()=>select(Number(options.value));
    const changeDefault=()=>{
      const prev=draft.get(note);
      const value=base.value;
      const explicit=value==='classic' || value==='ieee';
      const mode=explicit?'paper':value as DisplayChoice;
      const preset=explicit?value:mode==='paper'?undefined:prev.preset;
      draft.set(note,{mode,preset,uniform:prev.uniform});
      refresh();
    };
    base.onchange=changeDefault;
    grid.onchange=()=>{
      const key=keys[index]!;
      const mode=grid.value as DisplayChoice;
      draft.set(key,{mode,preset:mode?draft.get(key).preset:undefined});
      refresh();
    };
    select(index);
    const error = root.createDiv({cls:'tv-error',attr:{role:'alert'}});
    new Setting(root)
      .addButton(btn=>btn.setButtonText(zh?'取消':'Cancel').onClick(()=>this.close()))
      .addButton(btn=>btn.setButtonText(zh?'保存':'Save').setCta().onClick(async()=>{
        if (this.view.file?.path!==path || this.view.getViewData()!==source || !this.view.containerEl.isConnected) {
          error.setText(zh?'笔记已改变，请关闭后重新选择。':'This note changed. Reopen the dialog.');
          return;
        }
        btn.setDisabled(true);
        if (!draft.size || await this.owner.saveDisplays(draft)) this.close();
        else btn.setDisabled(false);
      }));
  }

  onClose() { this.contentEl.empty(); this.done(); }
}
