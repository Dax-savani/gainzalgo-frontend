# GainzAlgo Frontend

Expo (React Native) Android assessment client for GainzAlgo. Provides a live BTC/USDT chart, historical Replay, and configurable alerts. Companion API: [gainzalgo-backend](https://github.com/Dax-savani/gainzalgo-backend).

This is a **technical assessment build**, not an official GainzAlgo production product affiliation.

## Overview

This repository contains only the mobile application. Market data comes from Binance public APIs. Email verification and transactional alert delivery are handled by the separate backend service.

Primary capabilities:

- Real-time trading chart (website-inspired mobile UI)
- Historical candle Replay (plus aggregate-trade Replay for fine intervals)
- Configurable trading alerts (email, Discord, HTTPS webhook)

No login or signup is required. Installations are registered anonymously with the backend for email verification.

## Features

- Live BTC/USDT candlestick chart with volume
- Supported timeframes: 1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 1d, 1w
- Chart types: Candles, Bars, Area
- Pan, pinch zoom, price-axis scaling, and crosshair OHLC inspection
- Real-time updates over Binance WebSocket with reconnect + gap recovery
- Website-style Replay toolbar: play/pause, step, jump to historical end, speeds, intervals, hide/show
- Aggregate-trade Replay for fine intervals (**not** raw individual exchange ticks)
- BUY/SELL markers and MA 20 / MA 44 lines from a **demo SMA 20/44** crossover strategy (see [SMA 20/44 strategy](#sma-2044-strategy))
- Drawing tools: Cross, Horizontal line, Trend line, Vertical line (**session-only**)
- Alerts UI with This chart / All alerts / Destinations
- Email ownership verification via the backend
- Discord and generic HTTPS webhook destinations
- SecureStore for webhook secrets; AsyncStorage for non-secret alert config

See [USER_GUIDE.md](./USER_GUIDE.md) for end-user instructions (Replay, Discord, email).

## Data Provider

Market data is provided by **Binance Spot** public endpoints. No private Binance API key is required.

| Use | Endpoint |
| --- | --- |
| Historical candles | `GET https://data-api.binance.vision/api/v3/klines` |
| Aggregate trades | `GET https://data-api.binance.vision/api/v3/aggTrades` |
| Live klines | `wss://data-stream.binance.vision/ws/btcusdt@kline_<interval>` |

## Technology Stack

- React Native / Expo SDK 58 / TypeScript
- Zustand
- Lightweight Charts v5 (Apache-2.0, locally bundled)
- React Native WebView
- Expo SecureStore / AsyncStorage
- Expo Navigation Bar / Status Bar

## Getting Started

**Prerequisites:** Node.js 20+, npm, Android emulator or a **development build** (dev client). Expo Go alone is not the submission target.

```bash
git clone https://github.com/Dax-savani/gainzalgo-frontend.git
cd gainzalgo-frontend
npm ci
```

Environment file:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Set the public email backend URL:

```bash
EXPO_PUBLIC_EMAIL_API_URL=https://gainzalgo-mobile.onrender.com
```

Start Expo (dev client):

```bash
npx expo start --dev-client --clear
```

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_EMAIL_API_URL` | Public HTTPS origin of [gainzalgo-backend](https://github.com/Dax-savani/gainzalgo-backend) (no trailing slash) |

Fallback (also embedded via `app.config.js` `extra.emailApiUrl`): `https://gainzalgo-mobile.onrender.com`

Email API timeout: **60 seconds** (Render cold starts).

Do not put Brevo keys, database URLs, signing secrets, or installation tokens in this app.

## Android production / assessment APK

Package identifier: `com.gainzalgo.mobile.trial`  
Display name: GainzAlgo  
App version: see `app.json` → `expo.version` (current revised assessment target: **0.2.0**, Android `versionCode` **2**)  
EAS project: `@savani/gainzalgo-mobile-trial` — id in `app.json` → `extra.eas.projectId` (do not create a second Expo project)

Installable **APK** profiles (standalone; do not require Metro or Expo Go at runtime):

```bash
# Assessment / internal APK
eas build --profile assessment --platform android

# Equivalent preview APK
eas build --profile preview --platform android
```

Configure `EXPO_PUBLIC_EMAIL_API_URL` in EAS env if overriding the profile defaults. Production profile currently emits an **AAB** (`app-bundle`), not an APK. Signing stays on the existing EAS Android credentials for this package.

Native keyboard resize: `android.softwareKeyboardLayoutMode = "resize"`.

## Implementation Approach

- REST klines bootstrap history; WebSocket kline streams drive live updates with reconnect handling
- One intended Binance subscription per active timeframe session
- Lightweight Charts is bundled locally and rendered inside a WebView bridge
- Zustand manages chart preferences, Replay, drawings, and alert draft/saved state
- Live and Replay series are isolated; **Replay never sends external alerts**
- Completed-candle SMA 20/44 evaluation with client-side deduplication
- Discord/webhook secrets in SecureStore; email via the backend only after verification
- Draft destinations do not activate live delivery until Save

## SMA 20/44 strategy

The only strategy in this app is a **demonstration** simple-moving-average crossover. It is **not** the proprietary GainzAlgo V2 Alpha strategy.

- **Calculation:** MA 20 and MA 44 are arithmetic **simple moving averages (SMA)** of candle **close** prices (not EMA). The chart draws both lines (show / color / thickness are configurable in indicator settings — appearance only).
- **Crossover:** BUY when MA 20 crosses above MA 44 (previous MA 20 ≤ previous MA 44 and current MA 20 > current MA 44). SELL is the mirror cross below. Equal averages alone never fire a signal.
- **Completed candles only:** signals and alerts evaluate closed candles. The in-progress candle may move the visual MA lines, but it never confirms BUY/SELL markers or live alerts until that candle closes. The first possible signal needs at least **45** closed candles (44-bar SMA plus one prior bar).
- **Available-bar windows (no invented prices):** SMA uses the chronological sequence of **valid** OHLC bars the app holds after parse/normalize. Invalid rows are dropped; duplicate timestamps collapse to one bar (latest wins). The engine does **not** forward-fill missing intervals or invent placeholder closes. If a market gap leaves fewer wall-clock intervals than bars in the window, the average is still the mean of the last N *available* closes — standard bar-based SMA, not a calendar-gap model. REST/WebSocket gap recovery merges real klines when they arrive; unresolved gaps do not fabricate alert input.
- **Replay:** MA lines and BUY/SELL markers both use the **visible Replay candle series** (including aggregate-trade reconstructions), never future bars or live final OHLC while Replay is showing a reconstructed path. **Replay never sends external alerts.**
- **Email timeframes:** email alerts support all chart intervals (**1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 1d, 1w**). Daily/weekly are sent as lowercase `1d` / `1w`. Discord and webhook use the same intervals. Provider acceptance is not confirmation of inbox delivery; duplicate API responses are skipped, not shown as new successes.
- **Strategy id:** `sma_20_44` (webhook `strategyLabel`: `SMA 20/44`). Alerts saved by older builds under the legacy `demo-ema-9-21` strategy are migrated on load and **disarmed** (email/Discord/webhook channels turned off) — review and re-enable them after upgrading.
- **Market data source:** Binance Spot public REST/WebSocket klines. No exchange API key is required.

## Alerts notes

- Single BTC/USDT rule (honest assessment scope)
- Foreground-only monitoring
- Alert timeframe must match the active chart timeframe for evaluation
- Provider acceptance ≠ confirmed recipient delivery
- Manual Discord/webhook test sends should be performed carefully (they hit real endpoints)

## Known Limitations

- Single instrument: BTC/USDT
- Demo strategy is SMA 20/44, **not** proprietary GainzAlgo V2 Alpha
- Email, Discord, and webhook alerts support every chart timeframe (1D/1W normalized to 1d/1w for email)
- Alert evaluation is foreground-only
- Single alert rule
- Drawings are **session-only** (not persisted across restarts)
- Aggregate-trade Replay ≠ raw exchange ticks
- Email depends on backend/Brevo availability and quotas
- Binance endpoints may vary by network or region
- Branding assets are supplied for this assessment; do not assume broader redistribution rights beyond the assessment brief

## Testing

```bash
npm ci
npm run bundle:chart
npx tsc --noEmit
npm test
npx expo-doctor
```

Production JS bundle smoke check (no APK):

```bash
npx expo export --platform android --output-dir dist-android-smoke --dump-sourcemap false
```

## Attribution / licensing

- Bundled Lightweight Charts: Apache-2.0 — see `assets/chart/LIGHTWEIGHT_CHARTS_LICENSE` and `NOTICE`
- GainzAlgo logo / wordmark / chart background: supplied for assessment UI parity; confirm redistribution rights before public reuse outside the assessment

## Related Repository

Backend: [https://github.com/Dax-savani/gainzalgo-backend](https://github.com/Dax-savani/gainzalgo-backend)
