import { siteConfig } from '#/lib/site-config'

export function ThirdPartyScripts({ pathname }: Readonly<{ pathname: string }>) {
  return (
    <>
      <SiteAnalytics />
      <GoogleAdsense disabled={isGamePlayPath(pathname)} />
    </>
  )
}

export function isGamePlayPath(pathname: string) {
  return /^\/(?:[^/]+\/)?games\/[^/]+\/(?:play|download)\/?$/.test(pathname)
}

function SiteAnalytics() {
  const analyticsId = siteConfig.GOOGLE_ANALYTICS_ID.trim() || 'G-EMNH7N3052'
  const setupScript = `
    (function (w, d) {
      if (!['1upcat.com', 'www.1upcat.com'].includes(w.location.hostname) || w.__oneUpStats) return;
      if (w.navigator.globalPrivacyControl === true || w.navigator.doNotTrack === '1') return;
      w.__oneUpStats = true;
      function load(src) {
        var tag = d.createElement('script');
        tag.async = true;
        tag.src = src;
        d.head.appendChild(tag);
      }
      var id = ${JSON.stringify(analyticsId).replace(/</g, '\\u003c')};
      w.dataLayer = w.dataLayer || [];
      w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
      w.gtag('consent', 'default', {
        analytics_storage: 'denied', ad_storage: 'denied',
        ad_user_data: 'denied', ad_personalization: 'denied'
      });
      w.gtag('js', new Date());
      w.gtag('config', id);
      load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id));
      w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); };
      w.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      load('https://www.clarity.ms/tag/101p32irm2i');
    })(window, document);
  `
  return <script dangerouslySetInnerHTML={{ __html: setupScript }} />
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
