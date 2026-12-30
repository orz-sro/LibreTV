'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

// —— Toast —— 替代旧版 3 秒/条串行队列，支持并行堆叠与自动过期；
// 支持可选操作按钮（如「撤销」），用于轻量破坏性操作的即时回退。

export type ToastType = 'error' | 'success' | 'info' | 'warning';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  /** 操作按钮，例如删除后的「撤销」；点击后该条提示立即消失 */
  action?: ToastAction;
  /** 展示时长（ms）；带 action 的操作默认 6000，普通提示默认 3000 */
  duration?: number;
}

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
  action?: ToastAction;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

const TYPE_STYLES: Record<ToastType, { border: string; dot: string; text: string }> = {
  error: {
    border: 'border-danger/35',
    dot: 'bg-danger',
    text: 'text-danger',
  },
  success: {
    border: 'border-success/35',
    dot: 'bg-success',
    text: 'text-success',
  },
  info: {
    border: 'border-accent/35',
    dot: 'bg-accent',
    text: 'text-accent',
  },
  warning: {
    border: 'border-warning/35',
    dot: 'bg-warning',
    text: 'text-warning',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const timersRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = 'info', options?: ToastOptions) => {
      const id = ++idRef.current;
      const duration = options?.duration ?? (options?.action ? 5500 : 2800);
      setItems((prev) => {
        if (prev.some((t) => t.message === message && t.type === type)) return prev;
        return [...prev.slice(-2), { id, message, type, action: options?.action }];
      });
      timersRef.current.set(
        id,
        setTimeout(() => {
          timersRef.current.delete(id);
          setItems((prev) => prev.filter((t) => t.id !== id));
        }, duration)
      );
    },
    []
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 inset-x-4 sm:left-auto sm:right-5 z-[100] flex flex-col gap-2 items-center sm:items-end pointer-events-none">
        {items.map((t) => {
          const style = TYPE_STYLES[t.type];
          return (
            <div
              key={t.id}
              // 读屏可见：错误用 alert（立即朗读），其余用 status（礼貌播报）
              role={t.type === 'error' ? 'alert' : 'status'}
              className={cn(
                'px-3.5 py-2.5 rounded-xl border shadow-xl text-content text-xs sm:text-sm max-w-sm w-full sm:w-auto animate-slide-up',
                'bg-surface/90 backdrop-blur-md flex items-center gap-2.5 pointer-events-auto',
                style.border
              )}
            >
              <span className={cn('w-2 h-2 rounded-full shrink-0', style.dot)} aria-hidden />
              <span className="leading-snug flex-1 min-w-0">{t.message}</span>
              {t.action && (
                <button
                  className={cn(
                    'shrink-0 font-medium underline underline-offset-2 hover:opacity-80 transition-opacity',
                    style.text
                  )}
                  onClick={() => {
                    dismiss(t.id);
                    t.action?.onClick();
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <button
                type="button"
                aria-label="关闭提示"
                className="shrink-0 p-0.5 rounded text-faint hover:text-content hover:bg-hover transition-colors"
                onClick={() => dismiss(t.id)}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
