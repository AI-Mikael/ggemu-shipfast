import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { siteConfig } from '#/lib/site-config'

export function ThirdPartyScripts({ pathname }: Readonly<{ pathname: string }>) {
  return (
    <>
      <SiteAnalytics pathname={pathname} />
      <GoogleAdsense disabled={isGamePlayPath(pathname)} />
    </>
  )
}

export function isGamePlayPath(pathname: string) {
  return /^\/(?:[^/]+\/)?games\/[^/]+\/(?:play|download)\/?$/.test(pathname)
}

const key = '1upcat.analytics.v1'
const lifetime = 180 * 86400000
const labels = {
  en: ['Optional cookies', 'Google Analytics counts visits. Microsoft Clarity records clicks, scrolling and session replays to improve the site. Play either way. Change your choice in the footer within 180 days.', 'Reject all', 'Allow both', 'Settings', 'Save', 'Privacy', 'Cookie settings', 'Your browser privacy signal keeps analytics off.'],
  'zh-CN': ['可选 Cookie', 'Google Analytics 统计访问，Microsoft Clarity 记录点击、滚动和会话回放，用于改进网站。拒绝也能玩。选择保留 180 天，可在页脚更改。', '全部拒绝', '全部允许', '设置', '保存', '隐私政策', 'Cookie 设置', '已按浏览器隐私偏好关闭统计。'],
  ja: ['任意の Cookie', 'Google Analytics で訪問数を測定し、Microsoft Clarity でクリックやスクロールを記録・再生してサイトを改善します。拒否しても遊べます。設定は180日間保存され、フッターで変更できます。', 'すべて拒否', '両方許可', '設定', '保存', 'プライバシー', 'Cookie 設定', 'ブラウザの設定により計測はオフです。'],
}

function readChoice() {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null')
    if (v && [0,1,2,3].includes(v.mask) && v.until > Date.now() && v.until <= Date.now() + lifetime) return Number(v.mask)
  } catch { /* Storage unavailable: keep analytics off. */ }
  return -1
}

function clearCookies(pattern: RegExp) {
  try {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0]
      if (!pattern.test(name)) continue
      for (const domain of ['', '; Domain=1upcat.com', '; Domain=' + location.hostname]) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure' + domain
      }
    }
  } catch { /* Cookies may be disabled. */ }
}

function load(src: string) {
  const tag = document.createElement('script')
  tag.async = true
  tag.src = src
  document.head.appendChild(tag)
}

let running = 0
function applyChoice(value: number) {
  const mask = Math.max(0,value)
  const gaId = siteConfig.GOOGLE_ANALYTICS_ID.trim() || 'G-EMNH7N3052'
  const w = window as any
  const removed = running & ~mask
  if (!(mask & 1)) {
    if (removed & 1) {
      w['ga-disable-' + gaId] = true
      w.gtag('consent','update',{ analytics_storage:'denied' })
    }
    clearCookies(/^_ga($|_)/)
  }
  if (!(mask & 2)) {
    if (removed & 2) {
      w.clarity('consentv2',{ ad_Storage:'denied', analytics_Storage:'denied' })
      w.clarity('stop')
    }
    clearCookies(/^_cl(ck|sk)$/)
  }
  if (removed && !isGamePlayPath(location.pathname)) {
    location.reload()
    return
  }
  if ((mask & 1) && !(running & 1)) {
    w['ga-disable-' + gaId] = false
    w.dataLayer = w.dataLayer || []
    w.gtag = w.gtag || function () { w.dataLayer.push(arguments) }
    w.gtag('consent','default',{ analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied' })
    w.gtag('js',new Date())
    w.gtag('config',gaId,{ allow_google_signals:false, allow_ad_personalization_signals:false, cookie_expires:15552000, cookie_update:false })
    load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId))
  }
  if ((mask & 2) && !(running & 2)) {
    w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments) }
    w.clarity('consentv2',{ ad_Storage:'denied', analytics_Storage:'granted' })
    load('https://www.clarity.ms/tag/101p32irm2i')
  }
  running = mask
}

function SiteAnalytics({ pathname }: { pathname: string }) {
  const [slot,setSlot] = useState<HTMLElement | null>(null)
  const [footer,setFooter] = useState<HTMLElement | null>(null)
  const [choice,setChoice] = useState(-1)
  const [custom,setCustom] = useState(false)
  const [draft,setDraft] = useState(0)
  const [locked,setLocked] = useState(false)
  const lang = pathname.split('/')[1]
  const locale = lang === 'zh-CN' || lang === 'ja' ? lang : 'en'
  const t = labels[locale]
  useEffect(() => {
    if (!['1upcat.com','www.1upcat.com'].includes(location.hostname)) return
    const blocked = (navigator as any).globalPrivacyControl === true || navigator.doNotTrack === '1'
    setLocked(blocked)
    function sync() {
      const value = blocked ? 0 : readChoice()
      setChoice(value)
      setDraft(Math.max(0,value))
      setCustom(false)
      applyChoice(value)
    }
    function onStorage(e: StorageEvent) { if (!e.key || e.key === key) sync() }
    sync()
    window.addEventListener('storage',onStorage)
    window.addEventListener('pageshow',sync)
    return () => {
      window.removeEventListener('storage',onStorage)
      window.removeEventListener('pageshow',sync)
    }
  },[pathname])
  useEffect(() => {
    if (isGamePlayPath(pathname) || !['1upcat.com','www.1upcat.com'].includes(location.hostname)) return
    const node = document.createElement('div')
    node.id = 'oneup-cookie-panel'
    // The routed layout can replace the server-rendered main after the shell mounts.
    let target: HTMLElement | null = null
    function attach() {
      const header = document.querySelector('main header')
      const next = document.querySelector<HTMLElement>('footer[data-hydrated]')
      if (!header || !next) return
      if (node.previousElementSibling !== header) header.after(node)
      if (next !== target) {
        target = next
        setSlot(node)
        setFooter(next)
      }
    }
    const watcher = new MutationObserver(() => {
      if (!node.isConnected || !target?.isConnected) attach()
    })
    watcher.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-hydrated'],
    })
    const frame = requestAnimationFrame(attach)
    return () => {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      node.remove()
      setSlot(null)
      setFooter(null)
    }
  },[pathname])
  function save(mask: number) {
    try { localStorage.setItem(key, JSON.stringify({ mask, until: Date.now()+lifetime })) } catch { /* Session only */ }
    setChoice(mask)
    setCustom(false)
    setDraft(mask)
    applyChoice(mask)
  }
  if (!slot || !footer || isGamePlayPath(pathname)) return null
  const button = 'btn btn-sm btn-outline min-h-10'
  return <>
    {createPortal(<div className="text-center py-2 text-sm">
      <button type="button" className="underline cursor-pointer p-2" onClick={() => {
        setCustom(true)
        requestAnimationFrame(() => { slot.scrollIntoView({block:'center'}); slot.querySelector('button')?.focus({preventScroll:true}) })
      }}>{t[7]}</button>
    </div>,footer)}
    {(choice < 0 || custom) && createPortal(<section aria-label={t[0]} className="bg-base-200 text-base-content border-b border-base-300">
      <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center gap-3 text-sm">
        <p style={{flex:'1 1 440px'}}><strong>{t[0]}. </strong>{locked ? t[8] : t[1]} <a className="underline" href={'/'+locale+'/privacy-policy'}>{t[6]}</a></p>
        {custom && !locked && <div className="flex flex-wrap gap-3">
          {['Google Analytics','Microsoft Clarity'].map((name,i) => <label key={name} className="flex gap-2 items-center cursor-pointer py-2">
            <input type="checkbox" checked={!!(draft & (1<<i))} onChange={() => setDraft(draft ^ (1<<i))} />{name}
          </label>)}
        </div>}
        <div className="flex flex-wrap items-center gap-2">
          {locked ? <button className={button} onClick={()=>setCustom(false)}>OK</button> : <>
            <button className={button} onClick={()=>save(0)}>{t[2]}</button>
            <button className={button} onClick={()=>save(3)}>{t[3]}</button>
            <button className={button} onClick={()=>custom ? save(draft) : setCustom(true)}>{custom ? t[5] : t[4]}</button>
          </>}
        </div>
      </div>
    </section>,slot)}
  </>
}

function GoogleAdsense({ disabled }: Readonly<{ disabled: boolean }>) {
  const client = siteConfig.GOOGLE_ADSENSE_CLIENT.trim()

  if (disabled || !client) {
    return null
  }

  return (
    <script
      async
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        client,
      )}`}
    />
  )
}
