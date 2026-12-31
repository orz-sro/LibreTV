'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icon';

/**
 * 全站统一的状态呈现：加载中 / 空态 / 错误态。
 * 统一使用圆角双弧渐变 SVG 细环，匹配 LibreTV 品牌霓虹蓝→粉配色。
 */

/** ArtPlayer `icons.loading` 共享 HTML：毛玻璃深色圆环 + 霓虹渐变缓冲弧 */
export const PLAYER_LOADING_HTML =
  '<div class="ltv-player-loader" role="status" aria-label="缓冲中">' +
  '<svg class="ltv-loader-ring" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">' +
  '<defs><linearGradient id="ltv-art-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">' +
  '<stop offset="0%" stop-color="#00ccff"/><stop offset="100%" stop-color="#ff3c78"/>' +
  '</linearGradient></defs>' +
  '<circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="3"/>' +
  '<path d="M20 4a16 16 0 0 1 16 16" fill="none" stroke="url(#ltv-art-grad)" stroke-width="3" stroke-linecap="round"/>' +
  '<path d="M20 36a16 16 0 0 1-11.3-4.7" fill="none" stroke="rgba(0,204,255,0.45)" stroke-width="2.5" stroke-linecap="round"/>' +
  '</svg></div>';

const SPINNER_SIZE = {
  sm: 'w-4 h-4',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
} as const;

export function Spinner({
  size = 'md',
  tone = 'default',
  className,
}: {
  size?: keyof typeof SPINNER_SIZE;
  /** onDark：播放器遮罩等深色背景之上 */
  tone?: 'default' | 'onDark';
  className?: string;
}) {
  const gradId = `ltv-sp-${useId().replace(/:/g, '')}`;
  const isSmall = size === 'sm';
  const strokeWidth = isSmall ? 3.5 : 3;
  const trackColor = tone === 'onDark' ? 'rgba(255,255,255,0.16)' : 'rgba(var(--c-line), 0.7)';

  return (
    <span
      className={cn('inline-flex items-center justify-center shrink-0', SPINNER_SIZE[size], className)}
      aria-hidden
    >
      <svg
        className={cn('w-full h-full ltv-loader-ring', isSmall && 'ltv-loader-ring-sm')}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={tone === 'onDark' ? '#33d6ff' : '#00ccff'} />
            <stop offset="100%" stopColor={tone === 'onDark' ? '#ff5c8d' : '#ff3c78'} />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="16" fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
        <path
          d="M20 4a16 16 0 0 1 16 16"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {!isSmall && (
          <path
            d="M20 36a16 16 0 0 1-11.3-4.7"
            fill="none"
            stroke={tone === 'onDark' ? 'rgba(51,214,255,0.45)' : 'rgba(0,204,255,0.35)'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}
      </svg>
    </span>
  );
}

/** 加载中：spinner + 可选文案（替代各处「纯文字 加载中...」） */
export function LoadingState({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-10', className)}>
      <Spinner size="md" />
      {label && <p className="text-sm text-muted">{label}</p>}
    </div>
  );
}

export function EmptyState({
  icon = 'link',
  title,
  description,
  action,
  /** boxed：虚线框引导（列表为空）；plain：单行文字（筛选无结果等） */
  variant = 'boxed',
  className,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
  variant?: 'boxed' | 'plain';
  className?: string;
}) {
  if (variant === 'plain') {
    return <p className={cn('text-center text-xs text-faint py-6', className)}>{title}</p>;
  }
  return (
    <div className={cn('border border-dashed border-line rounded-lg p-6 text-center', className)}>
      <Icon name={icon} className="w-6 h-6 mx-auto text-faint mb-2" />
      <p className="text-sm text-muted">{title}</p>
      {description && <p className="text-xs text-faint mt-1 leading-relaxed">{description}</p>}
      {action && <div className="mt-3 flex items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = '重试',
  tone = 'default',
  className,
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  tone?: 'default' | 'onDark';
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-8 text-center', className)}>
      <Icon name="alert" className={cn('w-6 h-6', tone === 'onDark' ? 'text-white/80' : 'text-danger')} />
      <p className={cn('text-sm break-words max-w-md', tone === 'onDark' ? 'text-white/80' : 'text-muted')}>
        {message}
      </p>
      {onRetry && (
        <button
          className={cn('btn-ghost btn-sm', tone === 'onDark' && '!bg-white/10 !text-white !border-white/20')}
          onClick={onRetry}
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
