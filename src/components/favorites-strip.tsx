'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  favoriteIdOf,
  removeFavorite,
  toggleFavorite,
  upsertFavorite,
  type FavoriteEntry,
} from '@/lib/db';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { SmartImage } from './smart-image';
import { useToast } from './toast';

/** 全站共享单次收藏 ID 集合订阅：避免 50 张卡片各自发起 50 次 IndexedDB 查询 */
const FavoriteIdsContext = createContext<Set<string>>(new Set());

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const rows = useLiveQuery(() => db.favorites.toCollection().primaryKeys(), []);
  const ids = new Set<string>(rows ?? []);
  return <FavoriteIdsContext.Provider value={ids}>{children}</FavoriteIdsContext.Provider>;
}

/** 可复用的收藏按钮（卡片角标 / Hero 横幅共用，零重复 DB 订阅） */
export function FavoriteButton({
  title,
  cover,
  rating,
  isTv,
  variant = 'icon',
  className,
}: {
  title: string;
  cover?: string;
  rating?: string;
  isTv?: boolean;
  variant?: 'icon' | 'button';
  className?: string;
}) {
  const id = favoriteIdOf(title);
  const favoriteIds = useContext(FavoriteIdsContext);
  const saved = Boolean(id && favoriteIds.has(id));
  const { toast } = useToast();

  const onToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void toggleFavorite({ title, cover, rating, isTv }).then((added) => {
      toast(added ? `已收藏「${title}」` : `已取消收藏「${title}」`, added ? 'success' : 'info');
    });
  };

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={saved}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-all border',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50',
          saved
            ? 'bg-pink-500/20 border-pink-400/50 text-pink-200 hover:bg-pink-500/30'
            : 'bg-white/10 border-white/20 text-white hover:bg-white/20 backdrop-blur-sm',
          className
        )}
      >
        <HeartIcon filled={saved} className="w-4 h-4" />
        {saved ? '已收藏' : '收藏'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={saved}
      aria-label={saved ? `取消收藏 ${title}` : `收藏 ${title}`}
      title={saved ? '取消收藏' : '加入收藏 / 想看'}
      className={cn(
        'w-7 h-7 rounded-full flex items-center justify-center transition-all backdrop-blur-sm border border-white/15',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60',
        saved
          ? 'bg-pink-500/90 text-white border-pink-300/40 shadow-sm'
          : 'bg-black/60 text-white/90 hover:bg-black/80 hover:text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100',
        className
      )}
    >
      <HeartIcon filled={saved} className="w-3.5 h-3.5" />
    </button>
  );
}

function HeartIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
      />
    </svg>
  );
}

/** 首页「我的收藏 / 想看」横排栏：空时返回 null，不占首屏空间 */
export function FavoritesStrip({ onPick }: { onPick: (title: string) => void }) {
  const favorites = useLiveQuery(
    () => db.favorites.orderBy('addedAt').reverse().limit(20).toArray(),
    []
  );

  if (!favorites || favorites.length === 0) return null;

  return (
    <section aria-label="我的收藏" className="mb-7 animate-fade-in">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-block w-1 h-4 rounded-full bg-pink-500" aria-hidden />
          <h2 className="text-sm font-semibold text-content">我的收藏</h2>
          <span className="text-[11px] text-faint tabular-nums">{favorites.length}</span>
        </div>
        <span className="text-[11px] text-faint hidden sm:inline">点击立即搜索</span>
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-thin snap-x snap-mandatory">
        {favorites.map((item) => (
          <FavoriteCard key={item.id} item={item} onPick={onPick} />
        ))}
      </div>
    </section>
  );
}

function FavoriteCard({ item, onPick }: { item: FavoriteEntry; onPick: (title: string) => void }) {
  const imageProxyMode = useAppStore((s) => s.imageProxyMode);
  const customImageProxy = useAppStore((s) => s.customImageProxy);
  const { toast } = useToast();
  const [imgFailed, setImgFailed] = useState(false);

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    void removeFavorite(item.id).then(() => {
      toast(`已移除「${item.title}」`, 'info', {
        action: {
          label: '撤销',
          onClick: () => {
            void upsertFavorite(item).then(() => toast('已恢复收藏', 'success'));
          },
        },
      });
    });
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onPick(item.title)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(item.title);
        }
      }}
      className="relative shrink-0 w-[114px] sm:w-[130px] snap-start card group cursor-pointer hover:-translate-y-0.5 hover:border-pink-400/40 hover:shadow-lg hover:shadow-pink-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      <div className="relative aspect-[2/3] bg-chip overflow-hidden">
        {item.cover && !imgFailed ? (
          <SmartImage
            url={item.cover}
            mode={imageProxyMode}
            customProxy={customImageProxy}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.05]"
            onExhausted={() => setImgFailed(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-chip">
            <HeartIcon filled className="w-7 h-7 text-pink-400/60" />
          </div>
        )}
        {item.rating && (
          <span className="absolute bottom-1.5 left-1.5 tag bg-black/70 text-rating font-medium">
            ★ {item.rating}
          </span>
        )}
      </div>
      <div className="p-2">
        <div className="text-xs font-medium text-content truncate" title={item.title}>
          {item.title}
        </div>
      </div>
      <button
        type="button"
        onClick={handleRemove}
        aria-label={`取消收藏 ${item.title}`}
        title="移除收藏"
        className={cn(
          'absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center',
          'bg-black/60 text-white/85 hover:bg-black/85 hover:text-white',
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
