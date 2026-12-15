import { getLanguage } from 'obsidian';
import type { Preferences, RulePreset } from './settings';

// Each vault has its own plugin module and preference file.
let locale: Preferences['locale'] = 'auto';

export function selectLanguage(value: Preferences['locale']) {
  locale = value;
}

export function cn() {
  return locale === 'zh' || (locale === 'auto' && getLanguage().startsWith('zh'));
}

// Keep persisted keys stable when editing or translating style names.
export function ruleLabels(): Record<RulePreset, string> {
  return cn()
    ? { ieee: '双线三线表', classic: '单线三线表' }
    : { ieee: 'Double-rule table', classic: 'Single-rule table' };
}

export function labelPencil(btn: HTMLButtonElement) {
  const label = btn.getAttribute('data-tv-label') ?? '';
  btn.title = (cn() ? '编辑题注与对齐方式 · ' : 'Edit caption and alignment · ') + label;
  btn.setAttribute('aria-label',btn.title);
}

export const commandNames = {
  'note-style': () => cn() ? '本篇表格样式' : 'Table style for this note',
  'choose-display': () => cn() ? '选择表格显示方式' : 'Choose table display',
  'inspect-tables': () => cn() ? '查看与筛选表格' : 'Inspect and filter tables',
  'insert-table': () => cn() ? '插入论文表格或粘贴 Excel 数据' : 'Insert academic table or paste Excel data',
  'edit-caption': () => cn() ? '编辑表格题注与对齐方式' : 'Edit table caption and alignment',
  'switch-rules': () => cn() ? '切换双线与单线' : 'Switch between double and single rules'
};
