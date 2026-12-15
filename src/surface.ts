import { StateEffect } from '@codemirror/state';
import { ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from '@codemirror/view';
import { editorInfoField, editorLivePreviewField, MarkdownRenderChild, setIcon, type MarkdownPostProcessorContext } from 'obsidian';
import { findTables, type Caption } from './captions';
import { visibleCaptions, type Edit } from './preview';
import { cn, commandNames } from './locale';
import { displayKeys, noteKey, resolveDisplay, resolveRules, tableKey, type Preferences } from './settings';

type DisplayAction = (element: HTMLElement, key: string) => void;
const targets = '.markdown-preview-section > .el-table > table, .cm-content > .cm-table-widget';
const tagged = '.cm-table-widget[data-tv-grid][data-tv-note]';

function indexTables(path: string, source: string) {
  const tables = findTables(source);
  const keys = displayKeys(path,tables);
  return new Map(tables.map((t,i)=>[t.line,{
    key: keys[i]!,
    captionKey: t.caption && tableKey(path,t.caption.label),
    caption: t.caption
  }]));
}

type GridInfo = {key: string; captionKey?: string; caption?: Caption};
const refreshCaptions = StateEffect.define();
const indexed = new WeakMap<HTMLElement,GridInfo>();
function applyAlignment(el: HTMLElement, info: GridInfo | undefined, prefs: Preferences) {
  const saved = info?.captionKey ? prefs.tables[info.captionKey] : undefined;
  const position = saved?.align ?? info?.caption?.align;
  if (position) el.dataset.tvPosition=position;
  else delete el.dataset.tvPosition;
  if (saved?.cells) el.dataset.tvCells=saved.cells;
  else delete el.dataset.tvCells;
}

function refresh(el: HTMLElement, prefs: Preferences) {
  const note = el.dataset.tvNote ?? '';
  const style = prefs.noteStyles[note];
  const key = el.dataset.tvGrid ?? '';
  const mode = resolveDisplay(prefs.displays,note,key,style);
  const preset = resolveRules({mode:prefs.displays[note] ?? '',...style},
    {mode:prefs.displays[key] ?? '',preset:prefs.tablePresets[key]});
  if (mode!=='native' && preset) el.dataset.tvPreset = preset;
  else delete el.dataset.tvPreset;
  if (mode) el.dataset.tvMode = mode;
  else delete el.dataset.tvMode;
  const info=indexed.get(el);
  applyAlignment(el,info,prefs);
  if (el.matches('table')) el.parentElement?.toggleAttribute('data-tv-native',mode==='native');
}

function tag(el: HTMLElement, path: string, info: GridInfo, prefs: Preferences) {
  indexed.set(el,info);
  el.dataset.tvNote = noteKey(path);
  el.dataset.tvGrid = info.key;
  el.toggleAttribute('data-tv-uncaptioned',!info.captionKey);
  refresh(el,prefs);
}

function untag(el: HTMLElement) {
  if (el.matches('table')) el.parentElement?.removeAttribute('data-tv-native');
  indexed.delete(el);
  delete el.dataset.tvPosition;
  delete el.dataset.tvCells;
  delete el.dataset.tvGrid;
  el.removeAttribute('data-tv-uncaptioned');
  delete el.dataset.tvNote;
  delete el.dataset.tvPreset;
  delete el.dataset.tvMode;
}

// Reading view virtualizes paragraphs and tables separately. Bind each section
// to its own source line so a caption still works when its table is off screen.
class ReadingSection extends MarkdownRenderChild {
  constructor(private el: HTMLElement, private path: string, private info: GridInfo,
    private mounted: Set<ReadingSection>, private data: () => Preferences) { super(el); }
  onload() {
    this.mounted.add(this);
    this.apply();
  }
  apply() {
    const settings = this.data();
    if (this.el.matches('table')) {
      tag(this.el,this.path,this.info,settings);
      return;
    }
    const note = noteKey(this.path);
    const mode = resolveDisplay(settings.displays,note,this.info.key,settings.noteStyles[note]);
    if (mode==='native') this.el.removeAttribute('data-tv-caption');
    else this.el.dataset.tvCaption='reading';
  }
  onunload() {
    this.mounted.delete(this);
    if (this.el.matches('table')) untag(this.el);
    else this.el.removeAttribute('data-tv-caption');
  }
}

export class TableSurfaces {
  private readonly views = new Set<EditorView>();
  private readonly mounted = new Set<ReadingSection>();
  private last?: {path:string; text:string; keys:Map<number,GridInfo>; captions:Map<number,GridInfo>};

  constructor(private readonly data: () => Preferences) {}

  reading(el: HTMLElement, ctx: MarkdownPostProcessorContext) {
    const table = el.matches('table') ? el : el.querySelector<HTMLElement>(':scope > table');
    const p = '.tv-caption-en, .tv-caption-zh';
    const child = table ?? (el.matches(p) ? el : el.querySelector<HTMLElement>(':scope > p:is('+p+')'));
    if (!child || !ctx.sourcePath) return;
    const section = ctx.getSectionInfo(child) ?? ctx.getSectionInfo(el);
    if (!section) return;
    const path = ctx.sourcePath;
    const {text,lineStart} = section;
    if (this.last?.path !== path || this.last.text !== text) {
      const keys = indexTables(path,text);
      const captions = new Map<number,GridInfo>();
      for (const grid of keys.values()) if (grid.caption) captions.set(grid.caption.start,grid);
      this.last = {path,text,keys,captions};
    }
    const info = (table ? this.last.keys : this.last.captions).get(lineStart);
    const target = table ?? child.parentElement;
    if (target && info) ctx.addChild(new ReadingSection(target,path,info,this.mounted,this.data));
  }

  live(edit: Edit) {
    const {data,views} = this;
    return ViewPlugin.fromClass(class {
      private frame?: number;
      private path?: string;
      private keys?: Map<number,GridInfo>;

      decorations: DecorationSet;
      constructor(private view: EditorView) {
        views.add(view);
        this.decorations = this.captions();
        this.schedule();
      }
      private index(path: string) {
        if (!this.keys || this.path!==path) {
          this.path = path;
          this.keys = indexTables(path,this.view.state.doc.toString());
        }
        return this.keys;
      }
      private captions() {
        const path = this.view.state.field(editorInfoField,false)?.file?.path;
        const prefs = data();
        const note = noteKey(path ?? '');
        return visibleCaptions(this.view,edit,line=>{
          const grid = path && this.index(path).get(line);
          if (!grid || !grid.caption || !grid.captionKey) return;
          const mode = resolveDisplay(prefs.displays,note,grid.key,prefs.noteStyles[note]);
          return {caption:grid.caption,key:grid.captionKey,native:mode==='native'};
        });
      }
      update(update: ViewUpdate) {
        if (update.docChanged) this.keys = undefined;
        const changed = update.docChanged || update.viewportChanged ||
          update.startState.field(editorLivePreviewField,false) !== update.state.field(editorLivePreviewField,false) ||
          update.startState.field(editorInfoField,false)?.file?.path !== update.state.field(editorInfoField,false)?.file?.path ||
          update.transactions.some(tr=>tr.effects.some(effect=>effect.is(refreshCaptions)));
        if (changed) this.decorations = this.captions();
        if (changed || update.geometryChanged) this.schedule();
      }
      private schedule() {
        const win = this.view.dom.ownerDocument.defaultView;
        if (!win || this.frame !== undefined) return;
        this.frame = win.requestAnimationFrame(() => {
          this.frame = undefined;
          const view = this.view;
          const state = view.state;
          const path = state.field(editorInfoField,false)?.file?.path;
          if (!path || !state.field(editorLivePreviewField,false)) return;
          const widgets = view.contentDOM.querySelectorAll<HTMLElement>(':scope > .cm-table-widget');
          if (!widgets.length) return;
          const keys = this.index(path);
          for (const widget of widgets) {
            const line = state.doc.lineAt(view.posAtDOM(widget)).number-1;
            const key = keys.get(line);
            if (key) tag(widget,path,key,data());
            else untag(widget);
          }
        });
      }
      destroy() {
        views.delete(this.view);
        if (this.frame !== undefined) this.view.dom.ownerDocument.defaultView?.cancelAnimationFrame(this.frame);
        for (const widget of this.view.contentDOM.querySelectorAll<HTMLElement>(':scope > .cm-table-widget')) untag(widget);
      }
    }, {decorations: value => value.decorations});
  }

  refresh(doc: Document) {
    for (const view of this.views) {
      if (view.dom.ownerDocument===doc && view.state.field(editorLivePreviewField,false)) {
        view.dispatch({effects:refreshCaptions.of(null)});
      }
    }
    for (const section of this.mounted) if (section.containerEl.ownerDocument===doc) section.apply();
    for (const el of doc.querySelectorAll<HTMLElement>(tagged)) refresh(el,this.data());
  }

  clear() {
    for (const section of this.mounted) section.unload();
    this.mounted.clear();
    this.last = undefined;
  }
}

// One control per window. Keep the button outside text, selectable cells and drag handles.
export function hoverControl(doc: Document, open: DisplayAction, add: DisplayAction) {
  const win = doc.defaultView!;
  const button = doc.body.createEl('button',{cls:'tv-display-button clickable-icon'});
  const plus = doc.body.createEl('button',{cls:'tv-display-button tv-add-caption clickable-icon'});
  button.type = plus.type = 'button';
  button.hidden = plus.hidden = true;
  setIcon(button,'table-properties');
  setIcon(plus,'plus');
  let current: HTMLElement | null = null;
  let timer: number | undefined;
  const hide = () => {
    win.clearTimeout(timer);
    current = null;
    button.hidden = plus.hidden = true;
  };
  const hover = (event: MouseEvent) => {
    const el = event.target;
    if (!(el instanceof win.Element)) return;
    if (button.contains(el) || plus.contains(el)) { win.clearTimeout(timer); return; }
    const grid = el.closest<HTMLElement>(targets);
    if (!grid?.dataset.tvGrid || !grid.closest('.markdown-reading-view, .is-live-preview') || el.closest('.markdown-embed')) {
      if (current) { win.clearTimeout(timer); timer = win.setTimeout(hide,300); }
      return;
    }
    win.clearTimeout(timer);
    const table = grid.matches('table') ? grid : grid.querySelector('table.table-editor');
    if (!table) return;
    const bounds = table.getBoundingClientRect();
    const pane = grid.closest('.markdown-preview-view,.markdown-source-view')!.getBoundingClientRect();
    const top = Math.max(pane.top+5,bounds.top);
    const left = Math.min(bounds.right+9,pane.right-33,win.innerWidth-32);
    if (top > bounds.bottom-20) { hide(); return; }
    current = grid;
    button.title = commandNames['choose-display']();
    button.setAttribute('aria-label',button.title);
    button.setCssProps({'--tv-top':top+'px','--tv-left':left+'px'});
    button.hidden = false;
    plus.hidden = !grid.hasAttribute('data-tv-uncaptioned') || !doc.body.classList.contains('tv-pencils');
    if (!plus.hidden) {
      plus.title = cn() ? '添加题注' : 'Add caption';
      plus.setAttribute('aria-label',plus.title);
      plus.setCssProps({'--tv-top':(top+28)+'px','--tv-left':left+'px'});
    }
  };
  button.onmousedown = plus.onmousedown = e=>e.preventDefault();
  plus.onclick = () => {
    const grid = current;
    hide();
    if (grid?.isConnected && grid.dataset.tvGrid) add(grid,grid.dataset.tvGrid);
  };
  button.onclick = () => {
    const grid = current;
    hide();
    if (grid?.isConnected && grid.dataset.tvGrid) open(grid,grid.dataset.tvGrid);
  };
  doc.addEventListener('mouseover',hover);
  doc.addEventListener('scroll',hide,true);
  doc.addEventListener('mouseleave',hide);
  win.addEventListener('resize',hide);
  return () => {
    hide();
    doc.removeEventListener('mouseover',hover);
    doc.removeEventListener('scroll',hide,true);
    doc.removeEventListener('mouseleave',hide);
    win.removeEventListener('resize',hide);
    button.remove();
    plus.remove();
    for (const el of doc.querySelectorAll<HTMLElement>(tagged)) untag(el);
  };
}
