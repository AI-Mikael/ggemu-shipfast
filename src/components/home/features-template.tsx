import { Link } from '@tanstack/react-router'
import { getI18n } from '#/lib/i18n'
import { useEffect, useRef, useState } from 'react'

import {
  GameCardPreviewVideo,
  gameCardPreviewHandlers,
} from '#/components/game-card-preview'
import { SiteLayout } from '#/components/site-layout'
import type { Locale, PublicGame } from '#/lib/ggemu'

import { HomeFaqSection, HomeLatestBlogPostsSection } from './shared'
import { RecentPlayedGamesSection } from './recent-played-games'
import { HomeSearchOverlay } from './search-overlay'
import type { FeaturePlatformGames, FeatureSection, HomeTemplateProps } from './types'

export const FEATURE_NEW_ARRIVAL_LIMIT = 7
export const FEATURE_PLATFORM_LIMIT = 8
export const FEATURE_PLATFORMS = [
  'Arcade',
  'FLASH',
  'HTML5',
  'Famicom',
  'Game Boy Advance',
] as const
export const FEATURE_SECTION_LIMIT = 10

export function FeaturesHomeTemplate({
  featureSections,
  filterOptions,
  games,
  isLoading,
  lang,
  latestBlogPosts,
  pagination,
  t,
}: HomeTemplateProps) {
  const sections = featureSections ?? getFeatureSections({ newArrival: games })
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  return (
    <SiteLayout
      headerActions={
        <button
          aria-label={t.search}
          className="btn btn-sm btn-ghost border border-base-300 px-3"
          onClick={() => setIsSearchOpen(true)}
          type="button"
        >
          <i className="ri-search-line text-lg" />
          <span className="hidden sm:inline">{t.search}</span>
        </button>
      }
      locale={lang}
    >
      <RecentPlayedGamesSection lang={lang} />

      <section className="overflow-hidden bg-base-100 text-base-content">
        <div
          className={`mx-auto flex max-w-7xl flex-col gap-5 px-4 py-4 sm:px-6 lg:px-8 ${isLoading ? 'opacity-60' : ''}`}
        >
          {sections.map((section) => (
            <FeatureGamesSection
              games={section.games}
              hasHeroCard={section.hasHeroCard}
              isSingleRow={section.isSingleRow}
              key={section.title}
              lang={lang}
              title={section.title}
            />
          ))}
        </div>
      </section>
      <HomeLatestBlogPostsSection blogPosts={latestBlogPosts} lang={lang} />
      <HomeFaqSection lang={lang} />
      <HomeSearchOverlay
        filterOptions={filterOptions}
        gameTotal={pagination.total}
        isOpen={isSearchOpen}
        lang={lang}
        onClose={() => setIsSearchOpen(false)}
        t={t}
      />
    </SiteLayout>
  )
}

export function getFeatureSections({
  newArrival,
  platformGames = [],
}: {
  newArrival: Array<PublicGame>
  platformGames?: Array<FeaturePlatformGames>
}): Array<FeatureSection> {
  return [
    {
      title: 'New Arrival',
      games: newArrival.slice(0, FEATURE_NEW_ARRIVAL_LIMIT),
      hasHeroCard: true,
    },
    ...platformGames.map((platform) => ({
      title: platform.title,
      games: platform.games.slice(0, FEATURE_PLATFORM_LIMIT),
      hasHeroCard: false,
      isSingleRow: true,
    })),
  ]
}

function FeatureGamesSection({
  games,
  hasHeroCard,
  isSingleRow = false,
  lang,
  title,
}: {
  games: Array<PublicGame>
  hasHeroCard: boolean
  isSingleRow?: boolean
  lang: Locale
  title: string
}) {
  const row = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ previous: false, next: false })
  const t = getI18n(lang).home

  useEffect(() => {
    const el = row.current
    if (!el) return
    function sync() {
      if (!el) return
      const previous = el.scrollLeft > 1
      const next = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setEdges(old => old.previous === previous && old.next === next ? old : { previous, next })
    }
    const observer = new ResizeObserver(sync)
    observer.observe(el)
    el.addEventListener('scroll', sync)
    sync()
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', sync)
    }
  }, [games.length, hasHeroCard, isSingleRow])

  function page(direction: number) {
    const el = row.current
    if (!el) return
    const gap = parseFloat(getComputedStyle(el).columnGap)
    el.scrollBy({
      left: direction * (el.clientWidth + gap),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  if (!games.length) return null

  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-center gap-3">
        <h2 className="text-xl font-semibold leading-none text-base-content">{title}</h2>
        {(edges.previous || edges.next) && (
          <div className="ml-auto flex gap-1">
            <button type="button" className="btn btn-xs btn-ghost" aria-label={title + ' · ' + t.previous} disabled={!edges.previous} onClick={() => page(-1)}>
              <i aria-hidden="true" className="ri-arrow-left-s-line text-lg" />
            </button>
            <button type="button" className="btn btn-xs btn-ghost" aria-label={title + ' · ' + t.next} disabled={!edges.next} onClick={() => page(1)}>
              <i aria-hidden="true" className="ri-arrow-right-s-line text-lg" />
            </button>
          </div>
        )}
      </div>
      <div
        ref={row}
        className={`grid grid-flow-col gap-3 overflow-x-auto snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [--cols:2] sm:[--cols:3] md:[--cols:4] lg:[--cols:5] ${hasHeroCard || !isSingleRow ? 'grid-rows-2' : 'grid-rows-1'}`}
        style={{ gridAutoColumns: 'calc((100% + 0.75rem) / var(--cols) - 0.75rem)' }}
      >
        {games.map((game, index) => (
          <FeatureGameCard
            game={game}
            isHeroCard={hasHeroCard && index === 0}
            key={game._id ?? game.url_slug ?? index}
            lang={lang}
          />
        ))}
      </div>
    </section>
  )
}

function FeatureGameCard({
  game,
  isHeroCard,
  lang,
}: {
  game: PublicGame
  isHeroCard: boolean
  lang: Locale
}) {
  const gameId = game.url_slug || game._id || ''
  const gameName = game.name?.trim() || 'Game'
  const keywords = game.keywords?.trim()

  return (
    <Link
      className={`group relative w-full min-w-0 snap-start overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-sm transition duration-200 hover:z-10 hover:border-primary/40 hover:shadow-lg ${isHeroCard ? 'col-span-2 row-span-2 min-h-0' : 'aspect-[4/3]'}`}
      {...gameCardPreviewHandlers}
      params={{ gameId, locale: lang }}
      search={{}}
      to="/$locale/games/$gameId"
    >
      {game.game_cover ? (
        <img
          alt={gameName}
          className="h-full w-full object-cover"
          loading="lazy"
          src={game.game_cover}
        />
      ) : (
        <div className="grid h-full w-full place-items-center bg-base-300 text-sm font-semibold text-base-content/50">
          Retro
        </div>
      )}

      <GameCardPreviewVideo src={game.game_video} />

      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 px-3 pb-3 pt-10 text-sm font-black leading-tight text-white">
        <span className="line-clamp-2">{gameName}</span>
        {keywords ? (
          <span className="mt-1 line-clamp-2 max-h-0 text-xs font-medium leading-snug text-white/80 opacity-0 transition-all duration-200 group-hover:max-h-[2.75em] group-hover:opacity-100">
            {keywords}
          </span>
        ) : null}
      </span>
    </Link>
  )
}

function sortFeatureGames(games: Array<PublicGame>, key: keyof PublicGame) {
  return [...games]
    .sort((left, right) => getFeatureScore(right, key) - getFeatureScore(left, key))
    .slice(0, FEATURE_SECTION_LIMIT)
}

function getFeatureScore(game: PublicGame, key: keyof PublicGame) {
  const value = game[key]

  return typeof value === 'number' ? value : 0
}
