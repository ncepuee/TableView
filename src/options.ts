import { PluginSettingTab, Setting, requireApiVersion, type SettingDefinitionItem, type SettingDefinitionControl } from 'obsidian';
import { cn } from './locale';
import type TableView from './main';
import type { Preferences } from './settings';

type Key = Exclude<keyof Preferences,'tables'|'displays'|'noteStyles'|'tablePresets'>;
type Row = SettingDefinitionControl<Key>;

function choices(): Row[] {
  const zh = cn();
  const positions = {left: zh ? '左对齐' : 'Left', center: zh ? '居中' : 'Center', right: zh ? '右对齐' : 'Right'};
  return [
    { name: zh ? '界面语言' : 'Language',
      control:{type:'dropdown',key:'locale',defaultValue:'auto',options:{
        auto:zh ? '跟随 Obsidian' : 'Follow app language', zh:'简体中文', en:'English'
      }}},
    { name: zh ? '线条样式' : 'Rule style', desc: zh ? '两种样式都保留表头下的细线，并去除竖线和数据行网格。' :
      'Both styles keep a thin header rule and remove vertical and inner grid lines.',
      control:{type:'dropdown', key:'preset', defaultValue:'ieee', options: {
        ieee: zh ? 'IEEE TIE · 双线' : 'IEEE TIE · Double',
        classic: zh ? '通用三线表 · 单线' : 'Classic · Single'
      }}},
    { name: zh ? '应用范围' : 'Apply to', desc: zh ? '鼠标移到表格右上方，可单独选择原生样式或三线表。用 cssclasses 中的 table-view 指定笔记，table-view-off 排除笔记。' :
      'Hover over a table to choose its style. Use table-view in cssclasses to opt in or table-view-off to opt out.',
      control:{type:'dropdown',key:'scope',defaultValue:'all',options:{
        all: zh ? '全部笔记' : 'All notes', marked: zh ? '仅指定笔记' : 'Marked notes only', off: zh ? '暂停排版' : 'Paused'
      }}},
    { name: zh ? '整表位置' : 'Table position',
      desc: zh ? '默认居中。铺满正文宽度时整表位置不变。题注旁的铅笔可单独设置某张表。' :
        'Full-width tables fill the line. Override a single table using its caption pencil.',
      control:{type:'dropdown',key:'align',defaultValue:'center',options:positions}},
    { name: zh ? '表内文字与数值' : 'Data cell alignment',
      desc: zh ? '只改变数据列的显示，表头始终居中。' : 'Headers remain centered.',
      control:{type:'dropdown',key:'cells',defaultValue:'markdown',options:{
        markdown:zh ? '保留原列对齐' : 'Use Markdown alignment', ...positions
      }}},
    { name: zh ? '显示题注编辑按钮' : 'Show caption pencil',
      desc: zh ? '直接编辑当前题注，打印时隐藏。' : 'Edit the caption beside the button. Hidden in print.',
      control:{type:'toggle',key:'pencil',defaultValue:true}},
    { name: zh ? '表格字体' : 'Typography',
      control:{type:'dropdown',key:'type',defaultValue:'readable',options:{
        readable:zh ? '论文 · 舒适阅读' : 'Academic · Reading',
        compact:zh ? '论文 · 8 磅稿样' : 'Academic · 8 pt',
        theme:zh ? '跟随主题' : 'Use theme font'
      }}},
    { name: zh ? '居中显示题注' : 'Center captions',
      desc: zh ? '可直接修改正文中的题注，或在编辑模式运行“编辑表格题注与对齐方式”命令。' :
      'Edit captions in the note or run “Edit table caption and alignment” in editing mode.',
      control:{type:'toggle',key:'captions',defaultValue:true}},
    { name: zh ? '铺满正文宽度' : 'Fill text width',
      desc: zh ? '关闭时，表格按内容宽度居中。' : 'When off, tables are centered at their natural width.',
      control:{type:'toggle',key:'fullWidth',defaultValue:false}}
  ];
}

function sample(setting: Setting) {
  setting.settingEl.addClass('tv-sample-row');
  const box = setting.controlEl.createDiv({cls: 'tv-sample'});
  box.createDiv({text:'TABLE I', cls:'tv-example-label'});
  box.createDiv({text:'Saturday Bakery Menu', cls:'tv-example-label tv-small-caps'});
  const table = box.createEl('table');
  const head = table.createEl('thead').createEl('tr');
  for (const text of ['Item', 'Price', 'Portion']) head.createEl('th',{text});
  const body = table.createEl('tbody');
  for (const row of [['Rye loaf', '6.30', '1 loaf'], ['Lemon tart', '2.40', '1 slice']]) {
    const tr = body.createEl('tr');
    row.forEach((text,i) => tr.createEl('td',{text,attr:{align:['left','right','center'][i]!}}));
  }
}

export class Options extends PluginSettingTab {
  constructor(private readonly owner: TableView) { super(owner.app,owner); }

  getSettingDefinitions(): SettingDefinitionItem[] {
    return [{name:cn() ? '排版预览' : 'Preview',render:sample}, ...choices()];
  }

  async setControlValue(key: string, value: unknown) {
    await this.owner.change(key,value);
    if (requireApiVersion('1.13.0')) this.update();
    else this.legacy();
  }

  // Older hosts call display directly, before declarative controls were available.
  display() { this.legacy(); }

  private legacy() {
    this.containerEl.empty();
    sample(new Setting(this.containerEl));
    for (const row of choices()) {
      const setting = new Setting(this.containerEl).setName(row.name);
      if (row.desc) setting.setDesc(row.desc);
      const control = row.control;
      const value = this.owner.settings[control.key];
      if (control.type === 'dropdown') {
        setting.addDropdown(d => d.addOptions(control.options).setValue(String(value))
          .onChange(v => this.setControlValue(control.key,v)));
      } else if (control.type === 'toggle') {
        setting.addToggle(t => t.setValue(value === true).onChange(v => this.setControlValue(control.key,v)));
      }
    }
  }
}
