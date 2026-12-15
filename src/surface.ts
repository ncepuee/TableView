import { ViewPlugin, type EditorView, type ViewUpdate } from '@codemirror/view';
import { editorInfoField, editorLivePreviewField, MarkdownRenderChild, setIcon, type MarkdownPostProcessorContext } from 'obsidian';
import { findTables } from './captions';
import { cn, commandNames } from './locale';
import { displayKeys, noteKey, resolveDisplay, resolveRules, type Preferences } from './settings';

type DisplayAction = (element: HTMLElement, key: string) => void;
const targets = '.markdown-preview-section > .el-table > table, .cm-content > .cm-table-widget';
const tagged = '[data-tv-grid][data-tv-note]';

function indexTables(path: string, source: string) {
  const tables = findTables(source);
  const keys = displayKeys(path,tables);
  return new Map(tables.map((t,i)=>[t.line,{key:keys[i]!,hasCaption:!!t.caption}]));
}

type GridInfo = {key: string; hasCaption: boolean};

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
}

function tag(el: HTMLElement, path: string, info: GridInfo, prefs: Preferences) {
  el.dataset.tvNote = noteKey(path);
  el.dataset.tvGrid = info.key;
  el.toggleAttribute('data-tv-uncaptioned',!info.hasCaption);
  refresh(el,prefs);
}

function untag(el: HTMLElement) {
  delete el.dataset.tvGrid;
  el.removeAttribute('data-tv-uncaptioned');
  delete el.dataset.tvNote;
  delete el.dataset.tvPreset;
  delete el.dataset.tvMode;
}

// Obsidian can cache detached sections when the reader scrolls. Keep display
// changes in sync for the lifetime of each section, including off-screen tables.
class ReadingTable extends MarkdownRenderChild {
  constructor(private table: HTMLElement, private path: string, private key: GridInfo,
    private mounted: Set<HTMLElement>, private data: () => Preferences) { super(table); }
  onload() {
    this.mounted.add(this.table);
    tag(this.table,this.path,this.key,this.data());
  }
  onunload() {
    this.mounted.delete(this.table);
    untag(this.table);
  }
}

export class TableSurfaces {
  private readonly mounted = new Set<HTMLElement>();
  private last?: {path:string; text:string; keys:Map<number,GridInfo>};

  constructor(private readonly data: () => Preferences) {}

  reading(el: HTMLElement, ctx: MarkdownPostProcessorContext) {
    const table = el.matches('table') ? el : el.querySelector<HTMLElement>(':scope > table');
    if (!table) return;
    const section = ctx.getSectionInfo(table) ?? ctx.getSectionInfo(el);
    if (!section || !ctx.sourcePath) return;
    const path = ctx.sourcePath;
    const {text,lineStart} = section;
    if (this.last?.path !== path || this.last.text !== text) {
      this.last = {path,text,keys:indexTables(path,text)};
    }
    const key = this.last.keys.get(lineStart);
    if (key) ctx.addChild(new ReadingTable(table,path,key,this.mounted,this.data));
  }

  live() {
    const data = this.data;
    return ViewPlugin.fromClass(class {
      private frame?: number;
      private path?: string;
      private keys?: Map<number,GridInfo>;

      constructor(private view: EditorView) { this.schedule(); }
      update(update: ViewUpdate) {
        if (update.docChanged) this.keys = undefined;
        if (update.docChanged || update.viewportChanged || update.geometryChanged ||
            update.startState.field(editorLivePreviewField,false) !== update.state.field(editorLivePreviewField,false)) this.schedule();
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
          if (!this.keys || this.path !== path) {
            this.path = path;
            this.keys = indexTables(path,state.doc.toString());
          }
          for (const widget of widgets) {
            const line = state.doc.lineAt(view.posAtDOM(widget)).number-1;
            const key = this.keys.get(line);
            if (key) tag(widget,path,key,data());
            else untag(widget);
          }
        });
      }
      destroy() {
        if (this.frame !== undefined) this.view.dom.ownerDocument.defaultView?.cancelAnimationFrame(this.frame);
        for (const widget of this.view.contentDOM.querySelectorAll<HTMLElement>(':scope > .cm-table-widget')) untag(widget);
      }
    });
  }

  refresh(doc: Document) {
    for (const el of this.mounted) if (el.ownerDocument===doc) refresh(el,this.data());
    for (const el of doc.querySelectorAll<HTMLElement>(tagged)) refresh(el,this.data());
  }

  clear() {
    for (const el of this.mounted) untag(el);
    this.mounted.clear();
    this.last = undefined;
  }
}

// One control per window. Keep the button outside text, selectable cells and drag handles.
export function hoverControl(doc: Document, open: DisplayAction, add: DisplayAction) {
  const win = doc.defaultView!;
  const button = doc.createElement('button');
  button.className = 'tv-display-button clickable-icon';
  button.type = 'button';
  button.hidden = true;
  setIcon(button,'table-properties');
  const plus = button.cloneNode(false) as HTMLButtonElement;
  plus.className = 'tv-display-button tv-add-caption clickable-icon';
  setIcon(plus,'plus');
  doc.body.append(button,plus);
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
