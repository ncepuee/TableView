import { MarkdownView, Notice, Plugin, setTooltip, type Command } from 'obsidian';
import { cn, commandNames, labelPencil, selectLanguage } from './locale';
import { NoteStyleDialog } from './note-style';
import { DisplayDialog } from './display';
import { TableSurfaces, hoverControl } from './surface';
import { CaptionDialog } from './dialog';
import { InsertDialog, TableInspector } from './tools';
import { Options } from './options';
import { findTables } from './captions';
import { captionExtension, markReading, refreshStyle, type Anchor } from './preview';
import { bodyClasses, preferences, updateTableStyle, type Preferences, type TableStyle, type DisplayDraft } from './settings';

export default class TableView extends Plugin {
  settings = preferences(null);
  private readonly docs = new Map<Document, string[]>();
  private readonly surfaces = new TableSurfaces(()=>this.settings);
  private readonly controls = new Map<Document,()=>void>();
  private dialog?: NoteStyleDialog | DisplayDialog | CaptionDialog | InsertDialog | TableInspector;
  private writes = Promise.resolve(true);
  readonly lookup = (key: string) => this.settings.tables[key];
  private running = false;
  private ribbon?: HTMLElement;
  private readonly commandLabels = new Map<Command, () => string>();

  async onload() {
    this.running = true;
    this.settings = await this.readPreferences();
    selectLanguage(this.settings.locale);
    this.addSettingTab(new Options(this));
    const workspace = this.app.workspace;
    this.registerMarkdownPostProcessor((el,ctx) => {
      markReading(el,this.editAt,this.lookup,ctx.sourcePath,ctx);
      this.surfaces.reading(el,ctx);
    });
    this.registerEditorExtension(this.surfaces.live());
    this.registerEditorExtension(captionExtension(this.editAt,this.lookup));
    this.registerEvent(workspace.on('window-open', (_,win) => this.attach(win.document)));
    this.registerEvent(workspace.on('window-close', (_,win) => this.detach(win.document)));
    workspace.onLayoutReady(() => {
      if (!this.running) return;
      this.attach(workspace.containerEl.ownerDocument);
      workspace.iterateAllLeaves(leaf => this.attach(leaf.getContainer().doc));
    });

    const localized = (id: keyof typeof commandNames, options: Omit<Command, 'id'|'name'>) => {
      const label = commandNames[id];
      const command = this.addCommand({...options,id,name:label()});
      this.commandLabels.set(command,label);
    };
    const showTables = () => {
      const view = workspace.getActiveViewOfType(MarkdownView);
      if (!view) { new Notice(cn() ? '请先打开一篇笔记。' : 'Open a note first.'); return; }
      this.dialog?.close();
      this.dialog = new TableInspector(this.app, view, () => { this.dialog = undefined; }, this.lookup, key=>this.displayFor(view,key));
      this.dialog.open();
    };
    this.ribbon = this.addRibbonIcon('table-2', commandNames['inspect-tables'](), showTables);
    localized('inspect-tables',{callback:showTables});
    localized('note-style',{
      checkCallback: checking=>{
        const view = workspace.getActiveViewOfType(MarkdownView);
        if (!view?.file) return false;
        if (!checking) this.noteStyleFor(view);
        return true;
      }
    });
    this.registerEvent(workspace.on('file-menu',(menu,file,_source,leaf)=>{
      const view = leaf?.view instanceof MarkdownView ? leaf.view : workspace.getActiveViewOfType(MarkdownView);
      if (!view || view.file!==file) return;
      menu.addItem(item=>item.setTitle(commandNames['note-style']()).setIcon('table-properties').onClick(()=>{
        if (view.file===file) this.noteStyleFor(view);
      }));
    }));
    localized('choose-display',{
      checkCallback: checking=>{
        const view = workspace.getActiveViewOfType(MarkdownView);
        if (!view) return false;
        if (!checking) this.displayFor(view);
        return true;
      }
    });
    localized('insert-table',{
      checkCallback: checking => {
        const view = workspace.getActiveViewOfType(MarkdownView);
        if (!view || view.getMode() !== 'source') return false;
        if (!checking) {
          this.dialog?.close();
          this.dialog = new InsertDialog(this.app,view,() => { this.dialog = undefined; });
          this.dialog.open();
        }
        return true;
      }
    });
    localized('edit-caption',{
      checkCallback: checking => {
        const view = workspace.getActiveViewOfType(MarkdownView);
        if (!view || view.getMode() !== 'source') return false;
        if (!checking) this.edit(view);
        return true;
      }
    });
    this.registerEvent(workspace.on('editor-menu', (menu, _editor, view) => {
      if (view instanceof MarkdownView && view.getMode() === 'source') {
        menu.addItem(item => item.setTitle(commandNames['choose-display']()).setIcon('table-properties').onClick(() => this.displayFor(view)));
        menu.addItem(item => item.setTitle(commandNames['edit-caption']()).setIcon('table').onClick(() => this.edit(view)));
      }
    }));
    localized('switch-rules',{
      callback: async () => {
        await this.change('preset',this.settings.preset === 'ieee' ? 'classic' : 'ieee');
        new Notice(this.settings.preset === 'ieee' ? 'IEEE TIE' : cn() ? '通用三线表' : 'Classic three-line table');
      }
    });
  }

  private readonly editAt = (node: HTMLElement, anchor: Anchor) => {
    if (!this.running || !node.isConnected) return;
    const view = this.app.workspace.getLeavesOfType('markdown').find(leaf=>leaf.view.containerEl.contains(node))?.view;
    if (view instanceof MarkdownView) this.edit(view,anchor);
  };

  noteStyleFor(view: MarkdownView) {
    this.dialog?.close();
    this.dialog=new NoteStyleDialog(this,view,()=>{this.dialog=undefined;});
    this.dialog.open();
  }

  private displayFor(view: MarkdownView, key?: string) {
    this.dialog?.close();
    this.dialog = new DisplayDialog(this,view,()=>{this.dialog=undefined;},key);
    this.dialog.open();
  }

  edit(view: MarkdownView, anchor?:Anchor|string, remove=false, pending?:DisplayDraft) {
    this.dialog?.close();
    this.dialog = new CaptionDialog(this.app, view, () => { this.dialog = undefined; }, this, anchor, remove, pending);
    this.dialog.open();
  }

  private refreshLanguage() {
    selectLanguage(this.settings.locale);
    for (const [command,label] of this.commandLabels) command.name=this.manifest.name+': '+label();
    if (this.ribbon) setTooltip(this.ribbon,commandNames['inspect-tables'](),{placement:'right'});
    for (const doc of this.docs.keys()) {
      for (const button of doc.querySelectorAll<HTMLButtonElement>('button.tv-caption-edit')) labelPencil(button);
    }
  }

  private async readPreferences() {
    try { return preferences(await this.loadData()); }
    catch {
      new Notice(cn() ? '无法读取表格设置，已使用默认值。' : 'Could not load table preferences. Using defaults.');
      return preferences(null);
    }
  }

  private attach(doc: Document) {
    if (this.docs.has(doc)) return;
    const forGrid = (action: (view: MarkdownView, key: string)=>void) => (node:HTMLElement,key:string) => {
      const view=this.app.workspace.getLeavesOfType('markdown').find(leaf=>leaf.view.containerEl.contains(node))?.view;
      if (view instanceof MarkdownView) action(view,key);
    };
    this.controls.set(doc,hoverControl(doc,forGrid((v,k)=>this.displayFor(v,k)),forGrid((v,k)=>this.edit(v,k))));
    this.apply(doc);
    for (const el of doc.querySelectorAll<HTMLElement>('.markdown-reading-view .markdown-preview-section')) {
      const view=this.app.workspace.getLeavesOfType('markdown').find(leaf=>leaf.view.containerEl.contains(el))?.view;
      if (view instanceof MarkdownView) {
        markReading(el,this.editAt,this.lookup,view.file?.path ?? '',undefined,findTables(view.getViewData()));
        if (view.getMode()==='preview' && el.querySelector('.el-table > table:not([data-tv-grid])')) view.previewMode.rerender(true);
      }
    }
  }

  private apply(doc: Document) {
    const old = this.docs.get(doc) ?? [];
    doc.body.classList.remove(...old);
    const next = bodyClasses(this.settings);
    doc.body.classList.add(...next);
    this.docs.set(doc,next);
    this.surfaces.refresh(doc);
    for (const btn of doc.querySelectorAll<HTMLButtonElement>('button.tv-caption-edit')) refreshStyle(btn,this.lookup);
  }

  private detach(doc: Document) {
    this.controls.get(doc)?.();
    this.controls.delete(doc);
    doc.body.classList.remove(...(this.docs.get(doc) ?? []));
    for (const el of doc.querySelectorAll('.markdown-reading-view :is(.tv-caption-en,.tv-caption-zh)')) {
      el.querySelector(':scope > .tv-caption-edit')?.remove();
      el.classList.remove('tv-caption-en','tv-caption-zh','tv-caption-split');
    }
    this.docs.delete(doc);
  }

  change(key: string, value: unknown) {
    return this.write(current => preferences({...current,[key]:value}));
  }

  saveDisplays(draft: DisplayDraft) {
    return this.write(current => draft.apply(current));
  }

  saveTableStyle(path: string, previous: string | undefined, label: string, style: TableStyle) {
    return this.write(current => {
      const tables = updateTableStyle(current.tables,path,previous,label,style);
      return preferences({...current,tables});
    });
  }

  private write(revise: (settings: Preferences) => Preferences) {
    this.writes = this.writes.then(async () => {
      if (!this.running) return false;
      const revised = revise(this.settings);
      try {
        await this.saveData(revised);
        if (!this.running) return false;
        const changed = revised.locale !== this.settings.locale;
        this.settings = revised;
        if (changed) this.refreshLanguage();
        for (const doc of this.docs.keys()) this.apply(doc);
        return true;
      } catch {
        new Notice(cn() ? '未能保存设置，已保留原值。' : 'Could not save preferences. The last settings are still active.');
        return false;
      }
    });
    return this.writes;
  }

  async onExternalSettingsChange() {
    await this.writes;
    this.settings = await this.readPreferences();
    this.refreshLanguage();
    for (const doc of this.docs.keys()) this.apply(doc);
  }

  onunload() {
    this.running = false;
    this.commandLabels.clear();
    this.surfaces.clear();
    this.dialog?.close();
    for (const doc of this.docs.keys()) this.detach(doc);
  }
}
