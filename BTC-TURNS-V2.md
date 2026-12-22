# BTC Turns v2 · archived comparison

For current rules, timing and costs, see the [current replay](BTC-TURNS.md).

[BTC Turns](tests/fixtures/btc-turns-v2.pine) marks a price where a Bitcoin move reversed. A **rose dot above** the candle marks a rejected high. A higher high breaks the level. A **mint dot below** marks a reclaimed low. A lower low breaks it. The dot stays in the history even if it fails.

On TradingView, use standard time candles with BTC or XBT as the base currency. The indicator stays blank on other assets. Keep [Cold Ribbon](cold-ribbon.pine) for trend context and remove other dot studies to avoid duplicates. No inputs are required.

**Read the dot at the close of the candle it appears on.** A dot can appear at the extreme's close or one close later. It is never shifted back. No preview appears on an open bar. The dot sits a little beyond the wick to keep it visible. The Data Window gives the exact **Tested price** and **Bars since extreme** (0 or 1). The optional alerts are **BTC high rejected** and **BTC low reclaimed**. [Pine's close confirmation](https://www.tradingview.com/pine-script-docs/concepts/repainting/) avoids signals that disappear as an open candle changes.

## How selective is it?

Binance BTCUSDT USDⓈ-M perpetual, January 2025 through November 2026 UTC. The previous study is [Crayon in Turns mode](crayon.pine). A hold means no strictly higher high or lower low during the next hour on 5m or the next seven days on 1D.

| Chart | Dots | Level held | Held and moved farther | Median move already gone | Local turns found |
| --- | ---: | ---: | ---: | ---: | ---: |
| 5m previous | 10,201 | 4,690 (46.0%) | 1,492 | 0.19% | 2,267 / 4,958 |
| 5m BTC Turns | 168 | 112 (66.7%) | 72 | 0.70% | 112 / 4,958 |
| 1D previous | 33 | 19 (57.6%) | 9 | 4.25% | 18 / 49 |
| 1D BTC Turns | 40 | 25 (62.5%) | 11 | 4.63% | 23 / 49 |

**5m is deliberately sparse.** One dot every 4.2 days on average, with none in September 2025. Of 74 highs, 58 held. Of 94 lows, 54 held. Of 168 decisions, 99 came on the extreme candle. Among 143 levels shared with the previous script, 102 printed at the same time and 41 took one more close. It caught 77 of 1,335 larger turns, down from 743.

**Daily is still uncertain.** Eleven of 20 highs and 14 of 20 lows held. Of 40 decisions, 23 came on the extreme day. Of 23 shared levels, two printed sooner, 19 at the same time and two later. It caught 13 of 22 larger turns, up from 12. It missed the January 14, 2026 high at 97,932.10. Forty dots are too few to establish a reliable improvement.

**How much comes from waiting?** Randomly thinning the old 5m dots to the new counts by month and side gives an expected 45.7% hold rate. Matching the new dots to older ones with similar volatility and distance already traveled gives 98 holds in 168 comparisons (58.3%). Those matches had 71 holds with further movement against 72 for BTC Turns. Much of the apparent improvement comes from the distance price has already moved.

A further move means at least 0.5% on 5m or 5% on 1D in the indicated direction from the decision close during the hold window. A local turn is a strict high or low with that much movement on **both** sides over 12 five-minute bars or seven daily bars each way. Larger turns use 1% over four hours or 10% over 14 days each way. A hit requires the exact extreme and side. These labels use future prices only for scoring. Matching uses the closest previous-script dot in the same year and direction more than an hour away, by Euclidean distance in log pre-wick ATR as a fraction of price and log distance from the wick. Matching allows reuse, with 143 distinct controls.

## What happened after costs?

| Recent sample | Win rate | Mean return | Reversed | No overlapping trades |
| --- | ---: | ---: | ---: | ---: |
| 5m previous | 25.7% | −0.204% | −0.196% | −0.201% |
| 5m BTC Turns | 36.3% | −0.176% | −0.224% | −0.168% |
| 1D previous | 45.5% | −1.059% | +0.660% | −0.760% |
| 1D BTC Turns | 45.0% | −0.401% | +0.002% | −0.051% |

The simulation goes long after a low and short after a high. It enters at the open five minutes after the signal close on 5m, one hour later on 1D. It exits an hour or seven days after entry. Each fill costs an assumed 0.10% of notional including slippage. Historical funding uses the underlying contract's opening price at settlement as a proxy for the mark. Fills require nonzero volume. The reversed trade pays costs too. The last column skips signals during an existing trade. Means are per unleveraged trade. Overlapping outcomes share price history.

Over the entire January 2020 to November 2026 sample, BTC Turns averaged −0.245% on 5m and +0.360% on 1D. The inverse averaged −0.155% and −0.761%. Daily performance changed sign in the recent period. **Neither direction demonstrated a reliable trading edge.** The script places no orders.

## Rule and timing

All thresholds use the 14-bar average true range (ATR) known before the extreme. Read the high rule in reverse for a low.

- **5m** requires a new eight-hour high following a rise of at least two ATRs and 2% of the previous close from the lowest low in that window. The close must retreat by at least one ATR and 0.5% of the previous close. It must also fall below the highest close in the first six hours of the window, or retreat at least two ATRs and close below the preceding close. The next 48 bars cannot print another high.
- **Daily** requires a new seven-day high after a rise of at least two ATRs. A retreat of at least half an ATR must close below both previous closes. A retreat of at least 1.5 ATRs on the extreme candle also qualifies.
- **Second chance** requires an intact extreme and a close past the opposite end of its candle with the original minimum retreat. Intraday charts also require a close through the original reference close. Conflicting calls and adjacent dots are suppressed.

Other intraday charts use eight hours rounded up to whole bars, bounded to 8–480 bars. The newest quarter is excluded from the reference closes and same-side calls rest for half a window. Daily and higher intervals use seven chart bars. Performance shown here applies only to 5m and 1D.

For example, on December 4, 2026, BTC Turns printed the 52,775 high at the 13:35 UTC close of 52,439.60 on 5m. The previous study also caught it, along with an opposing low just five minutes earlier. BTC Turns dropped that low. On December 19 the 47,400 high failed within an hour. Both examples fall outside the table.

The first daily draft required a second-day reversal to clear both pre-extreme closes as well. That missed the December 5 low at 40,797.10. The simpler rule confirmed on the December 6 candle at 46,403.60, already 13.74% above the low. It caught more local turns in both 2015–19 Bitstamp spot and 2020–24 Binance perpetual data, at the cost of about two percentage points of level survival in each. This change was made after inspecting recent results. The recent period is not an untouched test.

## Reproduce the replay

The [aggregate rows](tests/results/btc-turns.csv) come from both Pine sources under PineTS. The [download script](tests/btc.py) checks hashes and timestamps for 727,488 native 5m candles and 7,578 funding records from [Binance public data](https://github.com/binance/binance-public-data). Daily candles use the same prices grouped at midnight UTC. The replay checks every marker against its wick, lag and alert. It processes 30,000 bars at a time with 600 prior bars of overlap. It requires a full forward window in each period and omits simulated trades without an exit inside it. Full-period counts can therefore differ from the sum of shorter periods.

Use Node.js and Python 3 from the repository root.

```sh
cd tests
npm ci
npm run test:btc
npm run audit:btc-turns-v2
node btc-turns-audit.mjs --controls
node btc-turns-audit.mjs --events > btc-turns-events.csv
```

The last command exports individual recent BTC Turns decisions. Times are UTC. The decision time is the candle close. The extreme time is its candle's open. The historical study used 2020–23 for design, 2024 for comparison and 2025 through November 2026 for recent evaluation. The previous work had already examined recent BTC prices, and several alternatives were explored. All results are retrospective. Live data, exchange, session boundaries and available chart history can differ.
