# Daily Asset Brief ⚡

A free, open-source mobile-first financial dashboard for your morning briefing. Track stocks, crypto, commodities, and your personal portfolio — all in one clean dark-mode web app you can install on your iPhone or Android home screen.

**Deploy your own instance in one click — see [Deploy Your Own](#deploy-your-own) below.**

---

## Features

- **Morning Brief** — Daily snapshot of your watchlist, indices, stocks, crypto, and commodities, with live prices and % change
- **Portfolio Tracker** — Add and edit holdings; see real-time P&L, the latest session's change, cost basis, and allocation. Buying more of a holding averages the cost
- **Price Charts** — Line or candlestick charts from 1 day to 1 year
- **Fundamentals Panel** — Tap any asset to see its trading range, market cap, dividends, P/E, price/book, current ratio, debt/equity, free cash flow, margins, and more
- **Search & Watchlist** — Find any Yahoo Finance ticker with ⌘K and star it
- **News Feed** — Toggle between portfolio-specific news and broad market news
- **Top Movers** — The day's biggest gainers and losers across the US stock market
- **Your Currency** — Show prices and portfolio values in USD, EUR, GBP, or JPY, including for stocks quoted in other currencies
- **Light & Dark Themes** — Or follow your system setting
- **Backup** — Export your portfolio and watchlist to a file and import it on another device
- **No API Key Required** — Prices from Yahoo Finance, exchange rates from the European Central Bank via [Frankfurter](https://frankfurter.dev)
- **PWA Ready** — Install to your iPhone or Android home screen like a native app

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack) |
| UI | React 19 |
| Language | TypeScript 6 |
| Styling | Tailwind CSS 4 |
| Charts | [Lightweight Charts](https://github.com/tradingview/lightweight-charts), [Recharts](https://recharts.org) |
| Data fetching | [SWR](https://swr.vercel.app) |
| Data | [yahoo-finance2 v4](https://github.com/gadicc/yahoo-finance2) |
| Runtime | [Bun](https://bun.sh) |
| State | React Context + localStorage |
| Deployment | [Vercel](https://vercel.com) |

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) — install with `curl -fsSL https://bun.sh/install | bash`
- [Node.js](https://nodejs.org) 22 or newer

### Installation

```bash
git clone https://github.com/Michael-Siglap/daily-asset-brief.git
cd daily-asset-brief
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

No `.env` file needed — there are no API keys.

### Build for Production

```bash
bun run build
bun start
```

### Checks

```bash
bun run test       # unit tests
bun run typecheck
bun run lint
```

> TypeScript stays on 6.x for now: the ESLint parser doesn't support TypeScript 7 yet.

---

## Deploy Your Own

The fastest way is Vercel:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Michael-Siglap/daily-asset-brief)

1. Click the button above
2. Vercel auto-detects Next.js — no config needed
3. (Optional) Add a custom domain in **Settings → Domains**

No environment variables required.

### Rate limit

Each server instance lets a visitor (IP address) make up to 120 requests a minute to each API route, or 30 to the news route. After that it answers `429` until the minute is over. Responses served from Vercel's cache don't count. To change the limits, see `lib/rate-limit.ts` and `app/api/news/route.ts`.

Vercel starts more instances as requests come in faster, and each one keeps its own count. So this slows a fast script down, but doesn't stop it: in a test, one got about five times the limit. A strict limit needs a count that all instances share, such as a [Vercel Firewall rule](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting), which Vercel may charge for.

---

## Install as a Mobile App (PWA)

**iPhone / iPad:**

1. Open your deployed URL in Safari
2. Tap the Share button → **Add to Home Screen**
3. Tap **Add** — it launches fullscreen with a black status bar

**Android:**

1. Open in Chrome
2. Tap the menu → **Add to Home Screen**

---

## Project Structure

```text
daily-asset-brief/
├── app/
│   ├── page.tsx              # Morning Brief dashboard
│   ├── market/page.tsx       # Market overview + movers
│   ├── portfolio/page.tsx    # Portfolio tracker
│   ├── news/page.tsx         # News feed
│   └── api/
│       ├── quotes/           # Live prices
│       ├── history/          # Price chart data
│       ├── search/           # Ticker search
│       ├── currency/         # Exchange rates
│       ├── fundamentals/     # P/E, dividends, ratios
│       ├── news/             # Yahoo Finance news
│       └── movers/           # Top gainers & losers
├── components/               # Reusable UI components
├── context/                  # Portfolio, settings and UI state (localStorage)
├── hooks/                    # Data fetching and formatting hooks
└── lib/                      # Portfolio math, currency, market hours, types
```

---

## Default Watchlist

Out of the box the app tracks:

| Category | Symbols |
| --- | --- |
| Indices | S&P 500, NASDAQ, Dow Jones |
| Stocks | AAPL, MSFT, NVDA, TSLA, AMZN |
| Crypto | BTC, ETH, SOL |
| Commodities | Gold, Crude Oil, Silver, Natural Gas |

Users can add any Yahoo Finance-supported ticker to their personal portfolio.

---

## Contributing

Contributions, bug reports, and feature ideas are very welcome. This project is intentionally kept simple so anyone can jump in and improve it — whether you're an experienced developer or vibe coding your way through with AI tools like Claude, Cursor, or Copilot.

### Ideas for improvement

- Sparklines on asset cards
- Dividend calendar view
- Price alerts and push notifications
- Forex and bond support
- Customising the default list of assets
- Better accessibility (focus management in dialogs)

### How to submit changes

1. Fork the repo
2. Create a branch: `git checkout -b my-feature`
3. Make your changes and commit
4. Push and open a Pull Request

No strict style guide — keep it readable and mobile-friendly. If you're unsure about a change, open an issue first to discuss.

---

## License

MIT — free to use, fork, remix, and build on for everyone's benefit.

---

Built with ❤️ by [Michael Siglap](https://github.com/Michael-Siglap) · Powered by Yahoo Finance · Hosted on Vercel
