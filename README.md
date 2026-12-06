# GainzAlgo Frontend

Expo (React Native) mobile client for the GainzAlgo technical assessment. Provides a live BTC/USDT chart, historical Replay, and configurable alerts. Companion API: [gainzalgo-backend](https://github.com/Dax-savani/gainzalgo-backend).

## Overview

This repository contains only the mobile application. Market data comes from Binance public APIs. Email verification and transactional alert delivery are handled by the separate backend service.

Primary capabilities:

- Real-time trading chart
- Historical Replay
- Configurable trading alerts (email, Discord, HTTPS webhook)

No login or signup is required.

## Features

- Live BTC/USDT candlestick chart with volume
- Timeframes: 1m, 15m, 1h, 4h, 1D, 1W
- Pan, zoom, and crosshair OHLC inspection
- Real-time updates over Binance WebSocket
- Historical candle Replay with play/pause, step, skip, speeds, and intervals
- Aggregate-trade Replay for fine intervals (not raw individual ticks)
- BUY/SELL markers from a demo EMA 9/21 crossover strategy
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

Binance was chosen for accessible public Spot data, historical klines for Replay, and real-time streaming without an exchange account.

## Technology Stack

- React Native / Expo / TypeScript
- Zustand
- TradingView Lightweight Charts v5 (locally bundled)
- React Native WebView
- Expo SecureStore / AsyncStorage

## Getting Started

**Prerequisites:** Node.js 20+, npm, Expo Go (or an emulator).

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

Start Expo:

```bash
npm start
# or: npx expo start --go --clear
```

On mobile data (device not on the same LAN), use tunnel mode:

```bash
npx expo start --go --tunnel
```

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_EMAIL_API_URL` | Public HTTPS origin of [gainzalgo-backend](https://github.com/Dax-savani/gainzalgo-backend) (no trailing slash) |

Do not put Brevo keys, database URLs, or signing secrets in this app.

Deployed assessment backend: `https://gainzalgo-mobile.onrender.com`

## Android APK Build

```bash
eas build --profile preview --platform android
```

Configure `EXPO_PUBLIC_EMAIL_API_URL` in the EAS environment for the `preview` profile. The preview profile builds an installable **APK**.

## Implementation Approach

- REST klines bootstrap history; WebSocket kline streams drive live updates with reconnect handling
- Lightweight Charts is bundled locally and rendered inside a WebView bridge
- Zustand manages chart, Replay, and alert draft state
- Live and Replay series are isolated; Replay never sends external alerts
- Completed-candle EMA 9/21 evaluation with client-side deduplication
- Discord/webhook secrets in SecureStore; email via the backend only after verification

## Known Limitations

- Single instrument: BTC/USDT
- Demo strategy is EMA 9/21, not proprietary GainzAlgo V2 Alpha
- Alert evaluation is foreground-only
- Aggregate-trade Replay ≠ raw exchange ticks
- Email depends on backend/Brevo availability and quotas
- Binance endpoints may vary by network or region

## Testing

```bash
npm ci
npm run bundle:chart
npx tsc --noEmit
npm test
npx expo-doctor
```

## Attribution

Uses [TradingView Lightweight Charts](https://www.tradingview.com/) (Apache-2.0). License and NOTICE files are under `assets/chart/`. An accessible TradingView link is available from the strategy information menu.

## Related Repository

Backend: [https://github.com/Dax-savani/gainzalgo-backend](https://github.com/Dax-savani/gainzalgo-backend)
