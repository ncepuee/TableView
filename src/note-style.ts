import { MarkdownView, Modal, Setting } from 'obsidian';
import { findTables } from './captions';
import { cn, commandNames } from './locale';
import { DisplayDraft, noteKey, displayKeys, type DisplayChoice, type RulePreset, type Preferences } from './settings';
import type TableView from './main';

export function excluded(view: MarkdownView, prefs: Preferences) {
  const surface = view.containerEl.querySelector(view.getMode()==='preview' ? '.markdown-preview-view' : '.markdown-source-view');
  return prefs.scope==='off' || surface?.classList.contains('table-view-off') ||
    (prefs.scope==='marked' && !surface?.classList.contains('table-view'));
}

export class NoteStyleDialog extends Modal {
  constructor(private owner: TableView, private view: MarkdownView, private done: () => void) {
    super(owner.app);
  }

  onOpen() {
    const file = this.view.file;
    if (!file) { this.close(); return; }
    const zh = cn();
    const path = file.path;
    const id = noteKey(path);
    const prefs = this.owner.settings;
    const source = this.view.getViewData();
    const keys = displayKeys(path,findTables(source));
    const count = keys.filter(key=>prefs.displays[key]).length;
    const root = this.contentEl;
    const current = prefs.noteStyles[id];
    let uniform = !!current?.uniform;
    this.setTitle(commandNames['note-style']());
    root.addClass('tv-note-style');
    root.createDiv({cls:'tv-note-name',text:file.basename+' · '+(zh?keys.length+' 张表':keys.length+' tables')});
    const select = (name:string, cls:string, entries:Record<string,string>, value:string) => {
      const row = new Setting(root).setName(name);
      const input = row.controlEl.createEl('select',{cls:'dropdown '+cls,attr:{'aria-label':name}});
      for (const [id,text] of Object.entries(entries)) input.createEl('option',{value:id,text});
      input.value=value;
      return {row:row.settingEl,input};
    };
    const base = select(zh?'整篇显示':'Note display','tv-note-mode',{
      '':zh?'跟随全局':'Follow global', native:zh?'Obsidian 原生':'Obsidian default', paper:zh?'Table View 三线表':'Table View academic'
    },prefs.displays[id] ?? '').input;
    const rules = select(zh?'线条样式':'Rule style','tv-note-rules',{
      '':zh?'跟随全局':'Follow global', ieee:zh?'IEEE TIE · 双线':'IEEE TIE · Double',classic:zh?'通用三线表 · 单线':'Classic · Single'
    },current?.preset ?? '');
    if (count || uniform) {
      new Setting(root).setName(zh?'统一全篇':'Apply to every table')
        .setDesc(zh?'暂时忽略 '+count+' 张表的单独显示选择，关闭后可恢复。':'Temporarily ignore '+count+' individual display choices. Turn off to restore them.')
        .addToggle(toggle=>{
          toggle.toggleEl.addClass('tv-uniform');
          toggle.setValue(uniform).onChange(value=>{uniform=value;explain();});
        });
    }
    const summary = root.createEl('p',{cls:'tv-display-hint',attr:{'aria-live':'polite'}});
    const explain = () => {
      rules.row.hidden = base.value!=='paper';
      const preset = (base.value==='paper' && rules.input.value) || prefs.preset;
      const style = base.value==='native' ? (zh?'Obsidian 原生':'Obsidian default') :
        preset==='classic' ? (zh?'通用三线表':'classic single rules') : (zh?'IEEE TIE 双线表':'IEEE TIE double rules');
      const affected = keys.length-(uniform?0:count);
      const result = zh ? '本篇采用'+style+'，适用于现有 '+affected+' 张表及以后新增的表格。' :
        'Use '+style+' for '+affected+' existing tables and future tables in this note.';
      summary.setText(excluded(this.view,prefs) ? (zh?'当前笔记不在排版范围内。启用排版后，保存的样式才会生效。':
        'Formatting is paused or excluded here. Saved choices apply when enabled.') : result);
    };
    base.onchange=rules.input.onchange=explain;
    explain();
    const error=root.createDiv({cls:'tv-error',attr:{role:'alert'}});
    new Setting(root)
      .addButton(btn=>btn.setButtonText(zh?'取消':'Cancel').onClick(()=>this.close()))
      .addButton(btn=>btn.setButtonText(zh?'保存':'Save').setCta().onClick(async()=>{
        if (this.view.file?.path!==path || !this.view.containerEl.isConnected || this.view.getViewData()!==source) {
          error.setText(zh?'笔记已变化，请关闭后重新打开设置。':'This note changed. Reopen its settings.');
          return;
        }
        btn.setDisabled(true);
        const mode = base.value as DisplayChoice;
        const preset = mode==='paper' ? (rules.input.value || undefined) as RulePreset|undefined : current?.preset;
        const draft = new DisplayDraft(prefs,id);
        draft.set(id,{mode,uniform,preset});
        if (!draft.size || await this.owner.saveDisplays(draft)) this.close();
        else btn.setDisabled(false);
      }));
  }

  onClose() { this.contentEl.empty(); this.done(); }
}
