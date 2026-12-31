'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, removeHistory, upsertHistory, type HistoryEntry } from '@/lib/db';
import { buildWatchUrl, cn, formatRelativeTime, formatTime } from '@/lib/utils';
import { resolveSource, useAppStore } from '@/lib/store';
import { SmartImage } from './smart-image';
import { useToast } from './toast';

/** 首页「继续观看」横条最多展示的最近记录数 */
const MAX_CONTINUE_ITEMS = 12;

/**
 * 首页「继续观看」横排卡片栏：
 * 直接订阅 IndexedDB `db.history`（零网络请求、跨页实时更新）；
 * 无观看记录时返回 null，不占任何首屏空间。
 */
export function ContinueWatching() {
  const rawHistory = useLiveQuery(
    () => db.history.orderBy('timestamp').reverse().limit(40).toArray(),
    []
  );

  // 按归一化片名去重：同一部片换源看过多次时只保留最新那一条
  const history = (() => {
    if (!rawHistory) return undefined;
    const seen = new Set<string>();
    const out: HistoryEntry[] = [];
    for (const item of rawHistory) {
      const key = item.title.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(item);
      if (out.length >= MAX_CONTINUE_ITEMS) break;
    }
    return out;
  })();

  if (!history || history.length === 0) return null;

  return (
    <section aria-label="继续观看" className="mb-7 animate-fade-in">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-block w-1 h-4 rounded-full bg-accent" aria-hidden />
          <h2 className="text-sm font-semibold text-content">继续观看</h2>
          <span className="text-[11px] text-faint tabular-nums">{history.length}</span>
        </div>
        <span className="text-[11px] text-faint hidden sm:inline">点击接着上次播放</span>
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-thin snap-x snap-mandatory">
        {history.map((item) => (
          <ContinueCard key={`${item.sourceKey}_${item.vodId}`} item={item} />
        ))}
      </div>
    </section>
  );
}

function ContinueCard({ item }: { item: HistoryEntry }) {
  const imageProxyMode = useAppStore((s) => s.imageProxyMode);
  const customImageProxy = useAppStore((s) => s.customImageProxy);
  const customAPIs = useAppStore((s) => s.customAPIs);
  const envSources = useAppStore((s) => s.envSources);
  const { toast } = useToast();
  const [imgFailed, setImgFailed] = useState(false);

  const source = resolveSource({ customAPIs, envSources }, item.sourceKey);
  const hasPercent =
    item.playbackPosition > 10 && item.duration > 0 && item.playbackPosition < item.duration * 0.95;
  const percent = hasPercent ? Math.min(100, Math.round((item.playbackPosition / item.duration) * 100)) : 0;

  const href = buildWatchUrl({
    sourceKey: item.sourceKey,
    vodId: item.vodId,
    index: item.episodeIndex,
    title: item.title,
    sourceUrl: source?.url ?? item.sourceUrl,
    detail: source?.detail,
  });

  const handleRemove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void removeHistory(item.sourceKey, item.vodId).then(() => {
      toast('已从继续观看移除', 'info', {
        action: {
          label: '撤销',
          onClick: () => {
            void upsertHistory({
              sourceKey: item.sourceKey,
              sourceUrl: item.sourceUrl,
              vodId: item.vodId,
              title: item.title,
              pic: item.pic,
              episodeIndex: item.episodeIndex,
              totalEpisodes: item.totalEpisodes,
              playbackPosition: item.playbackPosition,
              duration: item.duration,
              timestamp: item.timestamp,
            }).then(() => toast('已恢复', 'success'));
          },
        },
      });
    });
  };

  return (
    <div className="relative shrink-0 w-[114px] sm:w-[130px] snap-start card group hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5">
      <Link
        href={href}
        onClick={() => {
          upsertHistory({ ...item, timestamp: Date.now() }).catch(() => {});
        }}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60"
      >
        <div className="relative aspect-[2/3] bg-chip overflow-hidden">
          {item.pic && !imgFailed ? (
            <SmartImage
              url={item.pic}
              mode={imageProxyMode}
              customProxy={customImageProxy}
              alt={item.title}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
              onExhausted={() => setImgFailed(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-chip">
              <svg className="w-7 h-7 text-faint" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 4v16m10-16v16M7 8h10M7 12h10" />
              </svg>
            </div>
          )}

          {/* 底部渐变遮罩，衬托集数与进度条 */}
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />

          {/* 悬停播放指示 */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
            <span className="w-9 h-9 rounded-full bg-accent/90 text-on-accent flex items-center justify-center shadow-lg">
              <svg className="w-4 h-4 translate-x-0.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </div>

          {/* 集数 / 进度角标 */}
          <div className="absolute inset-x-1.5 bottom-2 flex items-center justify-between gap-1 text-[10px] text-white/95 pointer-events-none">
            <span className="truncate font-medium">
              {item.totalEpisodes > 1 ? `第 ${item.episodeIndex + 1} 集` : hasPercent ? formatTime(item.playbackPosition) : '继续播放'}
            </span>
            {hasPercent && <span className="shrink-0 tabular-nums text-white/80">{percent}%</span>}
          </div>

          {/* 底部进度细条 */}
          {hasPercent && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
              <div
                className="h-full bg-accent"
                style={{ width: `${percent}%` }}
              />
            </div>
          )}
        </div>

        <div className="p-2">
          <div className="text-xs font-medium text-content truncate" title={item.title}>
            {item.title}
          </div>
          <div className="text-[10px] text-faint mt-0.5 truncate">
            {formatRelativeTime(item.timestamp)}
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={handleRemove}
        aria-label={`移除 ${item.title}`}
        title="从继续观看移除"
        className={cn(
          'absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center',
          'bg-black/60 text-white/85 hover:bg-black/80 hover:text-white',
          'opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity'
        )}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
