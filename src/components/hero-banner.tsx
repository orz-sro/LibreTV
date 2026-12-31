'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/client-api';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { SmartImage } from './smart-image';
import { FavoriteButton } from './favorites-strip';

const HERO_LIST_ID = 'douban_movie_weekly';
const MAX_SLIDES = 5;
const AUTO_INTERVAL_MS = 7000;

/**
 * 首页影院级「热播精选 Hero 横幅」：
 * 复用 `['hot-list', 'douban_movie_weekly']` 缓存（零额外请求），
 * 桌面端展示模糊海报背景 + 右侧高清竖版剧照，支持自动轮播、悬停暂停、收藏与一键搜索。
 */
export function HeroBanner({ onPick }: { onPick: (title: string) => void }) {
  const doubanEnabled = useAppStore((s) => s.doubanEnabled);
  const imageProxyMode = useAppStore((s) => s.imageProxyMode);
  const customImageProxy = useAppStore((s) => s.customImageProxy);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const query = useQuery({
    queryKey: ['hot-list', HERO_LIST_ID],
    queryFn: ({ signal }) => api.hotList(HERO_LIST_ID, signal),
    enabled: doubanEnabled,
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
  });

  const slides = (query.data?.items ?? []).slice(0, MAX_SLIDES);
  const activeIndex = slides.length > 0 ? index % slides.length : 0;
  const active = slides[activeIndex];

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, AUTO_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  if (!doubanEnabled || !active) return null;

  const go = (delta: number) => {
    setIndex((i) => (i + delta + slides.length) % slides.length);
  };

  return (
    <section
      aria-label="热播精选"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative mb-7 rounded-2xl overflow-hidden border border-line/80 bg-card shadow-xl animate-fade-in"
    >
      {/* 模糊海报背景（独立 GPU 图层，避免重绘） */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <SmartImage
          key={`bg-${active.id}`}
          url={active.cover}
          mode={imageProxyMode}
          customProxy={customImageProxy}
          alt=""
          loading="lazy"
          fetchPriority="low"
          className="w-full h-full object-cover scale-125 blur-3xl opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b101a]/95 via-[#0b101a]/65 to-[#0b101a]/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b101a]/95 via-transparent to-[#0b101a]/30" />
      </div>

      {/* 前景内容 */}
      <div className="relative flex items-center justify-between gap-6 sm:gap-10 px-6 sm:px-10 py-6 sm:py-8 min-h-[200px] sm:min-h-[248px]">
        <div className="flex-1 min-w-0 max-w-xl">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 border border-accent/40 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
              <span className="tabular-nums">TOP {activeIndex + 1}</span>
              <span className="opacity-75">· 本周电影榜</span>
            </span>
            {active.rating && (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-rating tabular-nums">
                ★ {active.rating}
              </span>
            )}
            <span className="inline-flex items-center rounded-full bg-white/10 border border-white/10 px-2.5 py-0.5 text-[11px] text-white/75">
              精选推荐
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight line-clamp-2 drop-shadow-md leading-tight">
            {active.title}
          </h2>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onPick(active.title)}
              className="inline-flex items-center gap-2 rounded-full bg-accent hover:bg-accent-hover text-on-accent font-semibold text-xs sm:text-sm px-5 py-2.5 shadow-lg shadow-accent/25 transition-all active:scale-[0.98]"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path d="M8 5v14l11-7z" />
              </svg>
              立即观看
            </button>
            <FavoriteButton
              variant="button"
              title={active.title}
              cover={active.cover}
              rating={active.rating}
              isTv={active.isTv}
            />
          </div>
        </div>

        {/* 右侧高清竖版剧照（双层微倾斜叠卡感，消除单张贴边感） */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          {slides.length > 1 && (
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={`下一部：${slides[(activeIndex + 1) % slides.length].title}`}
              className="hidden md:block w-[92px] aspect-[2/3] rounded-xl overflow-hidden border border-white/10 opacity-50 hover:opacity-80 scale-95 transition-all duration-300 shadow-lg"
            >
              <SmartImage
                key={`next-${slides[(activeIndex + 1) % slides.length].id}`}
                url={slides[(activeIndex + 1) % slides.length].cover}
                mode={imageProxyMode}
                customProxy={customImageProxy}
                alt={slides[(activeIndex + 1) % slides.length].title}
                loading="lazy"
                fetchPriority="low"
                className="w-full h-full object-cover"
              />
            </button>
          )}
          <button
            type="button"
            onClick={() => onPick(active.title)}
            aria-label={`观看 ${active.title}`}
            className="w-[128px] md:w-[152px] aspect-[2/3] rounded-xl overflow-hidden border border-white/20 shadow-2xl ring-1 ring-black/40 transition-transform duration-300 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <SmartImage
              key={`poster-${active.id}`}
              url={active.cover}
              mode={imageProxyMode}
              customProxy={customImageProxy}
              alt={active.title}
              loading="eager"
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </div>

      {/* 左右切换 + 底部进度指示点 */}
      {slides.length > 1 && (
        <div className="relative flex items-center justify-between px-5 sm:px-8 pb-3.5">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="切换推荐影片">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === activeIndex}
                aria-label={`第 ${i + 1} 部：${s.title}`}
                onClick={() => setIndex(i)}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  i === activeIndex ? 'w-6 bg-accent' : 'w-1.5 bg-white/30 hover:bg-white/55'
                )}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="上一部"
              className="w-7 h-7 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white/85 transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="下一部"
              className="w-7 h-7 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white/85 transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
