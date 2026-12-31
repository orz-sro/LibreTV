'use client';

import { useEffect, useRef } from 'react';
import { useFocusTrap } from './use-focus-trap';

const SHORTCUT_GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: '播放控制',
    items: [
      { keys: ['Space'], label: '播放 / 暂停' },
      { keys: ['←', '→'], label: '快退 / 快进 5 秒' },
      { keys: ['↑', '↓'], label: '音量增减 10%' },
      { keys: ['F'], label: '进入 / 退出全屏' },
      { keys: ['Alt', '← / →'], label: '切换上一集 / 下一集' },
    ],
  },
  {
    title: '跳过片段标记',
    items: [
      { keys: ['Shift', 'I'], label: '标记当前位置为片头结束' },
      { keys: ['Shift', 'O'], label: '标记当前位置为片尾开始' },
      { keys: ['Shift', 'S'], label: '记录中段跳过起点' },
      { keys: ['Shift', 'E'], label: '记录中段跳过终点' },
    ],
  },
  {
    title: '其他',
    items: [
      { keys: ['?'], label: '打开 / 关闭本快捷键面板' },
      { keys: ['Esc'], label: '关闭弹窗' },
    ],
  },
];

/** 播放页快捷键速查弹窗（按 `?` 或点击顶栏图标唤起） */
export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, panelRef);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="快捷键速查"
        className="w-full max-w-md rounded-2xl border border-line bg-surface/95 backdrop-blur-md shadow-2xl p-5 animate-slide-up outline-none"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="inline-block w-1 h-4 rounded-full bg-accent" aria-hidden />
            <h2 className="text-base font-semibold text-content">快捷键速查</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="p-1.5 rounded-lg text-muted hover:text-content hover:bg-hover transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="text-[11px] font-medium text-faint uppercase tracking-wider mb-2">
                {group.title}
              </h3>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li key={item.label} className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-muted">{item.label}</span>
                    <span className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k, idx) => (
                        <span key={k} className="inline-flex items-center gap-1">
                          {idx > 0 && <span className="text-faint text-[10px]">+</span>}
                          <kbd className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded border border-line bg-chip text-[11px] font-mono text-content shadow-sm">
                            {k}
                          </kbd>
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-4 pt-3 border-t border-line text-[11px] text-faint text-center">
          移动端观看时，长按画面可临时 3 倍速播放
        </p>
      </div>
    </div>
  );
}
