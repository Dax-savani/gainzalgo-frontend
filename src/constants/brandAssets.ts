/**
 * Brand / chart asset authorization and availability status.
 *
 * Assessment work reconstructs the public three-bar symbol from verified
 * SVG geometry measurements supplied for this revision.
 */
export const brandAssetStatus = {
  symbolGeometry: {
    source: 'Verified website SVG measurements (viewBox 5.59 5.12 20.82 21.76)',
    authorization:
      'Geometry reconstructed in code for the technical assessment. Confirm redistribution rights with the client before production branding release.',
    bundledAsset: false,
    componentReady: true,
  },
  wordmark: {
    source: 'Verified Inter 22/700 watermark measurements',
    authorization:
      'Text wordmark rendered with locally licensed Inter (SIL OFL). Confirm “GainzAlgo” trademark usage with the client for production. Developer-supplied assessment assets authorize UI use in this trial build.',
    bundledAsset: false,
    componentReady: true,
    renderInPhase02: true,
  },
  chartBackground: {
    urls: [
      'https://gainzalgo.com/charts/bg-default.webp',
      'https://gainzalgo.com/charts/bg-default.jpg',
    ],
    localPath: 'assets/chart/bg-default.webp',
    localJpgPath: 'assets/chart/bg-default.jpg',
    authorization:
      'Developer provided the official bg-default assets for this assessment revision.',
    availability: 'bundled_locally' as const,
    runtime:
      'JPG is embedded as a WebView CSS data-URI (cover, 100% opacity) because Android WebView transparency over a native ImageBackground is unreliable. OHLC overlays the same WebView surface with a transparent container so the texture continues without a second independently scaled image. WebP remains on disk as the authorized twin asset but is not dual-bundled into the HTML payload.',
    phase02Action: 'Embed authorized texture inside chart HTML; keep canvas transparent.',
  },
  launcherIconAndSplash: {
    preserved: true,
    note: 'Existing Android icon and splash composition unchanged until authorization and final composition are established.',
  },
} as const;
