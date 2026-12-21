# What the colors told us

**Gold flagged a higher chance of a large move in either direction. The tests did not establish a profitable buy or sell rule.** On 43,080 Binance BTCUSDT perpetual hourly bars from January 2022 through November 2026, Crayon colored 816 bars. It left **98.11%** untouched. There were 659 gold, 87 pink and 70 mint candles.

## What happened after gold?

Start at the **next open**. Count a move if any of the next 12 closes is at least 5% above or below that price. Wicks do not count. The all-hours column includes gold hours and overlapping windows. The earlier 2020–21 histories were replayed after freezing the published rules.

| Hourly perpetual | Visible gold | All eligible hours | Gold vs earlier hours with similar ATR |
| --- | ---: | ---: | ---: |
| BTC 2022–Nov 2026 | 64/659 · **9.71%** | 1,569/42,555 · 3.69% | 62/656 vs 39/656 |
| ETH 2022–Nov 2026 | 102/655 · **15.57%** | 3,377/42,555 · 7.94% | 97/648 vs 72/648 |
| BTC 2020–21 | 53/249 · **21.29%** | 1,836/17,019 · 10.79% | 49/242 vs 39/242 |
| ETH 2020–21 | 68/205 · **33.17%** | 3,306/17,019 · 19.43% | 65/199 vs 56/199 |

For BTC in 2022–26, **595 of 659** gold candles saw no further 5% move by this definition. Of the other 64, 33 went up and 31 down. The full range-shock condition occurred 667 times, including eight candles where pink or mint took visual priority. Across those 667 shocks, 33 went up and 33 down.

### How much is already in volatility?

For each gold candle, find the closest uncolored ATR(14)/close reading on the same asset within the prior year. Require a relative difference of at most 5% and at least 12 bars between closes. Each reading includes its own candle. Outcomes play no role in the match. A control can repeat. BTC had 647 distinct controls for 656 matches.

| Matched sample | Pairs | Gold | Matched | Difference in percentage points, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| BTC 1h, 2022–Nov 2026 | 656 | 9.45% | 5.95% | +3.51 [0.66, 6.59] |
| All 49 perpetuals 1h, same period | 26,293 | 28.51% | 23.46% | +5.05 [3.33, 6.91] |
| BTC and ETH 1h, 2020–21 | 441 | 25.85% | 21.54% | +4.31 [−1.36, 9.79] |
| 44 stocks and ETFs 1D, 2022–Nov 2026 | 447 | 64.65% | 57.05% | +7.61 [−0.42, 14.93] |

The stock window spans 12 trading bars. The stock and earlier crypto intervals include zero. A different simple baseline also performed well. The first cross of ATR/price to 1.5 times its earlier 500-bar median, with a 12-bar cooldown, preceded 21 moves in 264 BTC events (7.95%). The full shock rule's advantage over that baseline was +1.94 points [−1.18, 4.93]. Across 49 contracts it was +0.22 points [−2.00, 2.68]. A volatility warning has limited value as a directional forecast.

## How early was the warning?

A separate event study identifies fresh drops. A close must be at least 5% below the highest open of its last 12 bars, including its own. The previous 12 closes must not have crossed their corresponding thresholds. Begin at bar index 527. Count only warnings on the 12 bars **before** the crossing.

- BTC had 105 fresh drops in 2022–Nov 2026. **68** had a prior range shock. These warning windows covered 17.01% of eligible hours. In 46 cases the drop from an open immediately following a warning to the crossing close was still at least 2.5%.
- Only **8** had a prior pink failure. On the upside, 66 of 115 fresh rises had a prior shock and four had a prior mint failure.
- On earlier BTC data the shock caught **33 of 101** fresh drops. The 68/105 figure varies with the period. It is the fraction of drops preceded by a shock, never the probability of a drop after seeing gold.

### Comparing 15m, 1h and 4h on the same clock

For a low-interruption BTC chart, **1h is a useful starting point**. In this comparison 15m highlighted almost four times as many candles and caught 11 additional drops. The 4h view was quieter and missed more events.

| Chart | Colored closes | Further 5% either way | Fresh drops with a prior color | Eligible hours with a prior color | Median lead on those drops |
| --- | ---: | ---: | ---: | ---: | ---: |
| BTC 15m | 3,033 | 240 · 7.91% | 78/95 | 47.86% | 7.1h |
| BTC 1h | 791 | 91 · 11.50% | 67/95 | 18.99% | 4h |
| BTC 4h | 199 | 19 · 9.55% | 25/95 | 4.45% | 3h |
| ETH 15m | 2,916 | 427 · 14.64% | 138/203 | 47.83% | 6.25h |
| ETH 1h | 766 | 139 · 18.15% | 98/203 | 16.82% | 4h |
| ETH 4h | 188 | 36 · 19.15% | 25/203 | 3.27% | 3h |

All charts start after 514 four-hour bars, on March 27, 2022, and end before December 2026. Each colored close uses its own interval. For the forward test, use every 15-minute close over the next **12 hours** starting from the next open. The comparison includes all three colors. For example, 700 of the 791 BTC 1h colors had no qualifying move. The baseline on all hourly boundaries was 4.14% for BTC and 8.82% for ETH. Some forward windows overlap.

For drop coverage, use the same hourly drop definition above. Require a color to have closed 1–12 hours before the crossing. Lead measures time from the first such color to that crossing, which can happen well after a decline began. On BTC 1h, a further 2.5% fall remained after a color in 45 of the 95 cases. There are 95 drops here versus 105 above because the shared warmup is longer. These are descriptive comparisons and do not select a trading strategy.

### Dec 4, 2026 · BTCUSDT perpetual

These are UTC **close times** from the [Binance archive](https://data.binance.vision/data/futures/um/daily/klines/BTCUSDT/15m/BTCUSDT-15m-2026-12-04.zip). This example influenced development. December 2026 was excluded from performance scoring.

| Close | Chart | Information available |
| --- | --- | --- |
| 13:00 | 1h | The built-in Data Window gave 52,547.8 as the minimum reach for a possible failed rally on the next candle. The eventual high was unknown. |
| 13:45 | 15m | A gold candle reached **52,775**. Its unusually large range was known. A failed rally still needed confirmation. |
| 14:00 | 15m | The next candle closed at 51,863, below the first low of 51,966.6. The second candle turned pink. |
| 14:00 | 1h | The one-hour rejection turned pink. Price had already fallen **1.73%** from 52,775. |
| 15:00 | 1h | A close at 51,466.3 broke the rejection low of 51,717.1. This was the first follow-through. |
| 16:00 | 4h | The four-hour candle closed at 51,120. Only then did it qualify. |

The [rules](README.md#failed-rallies-and-selloffs) contain no instrument price or date. Of 911 first nearby-test readings in the hourly BTC study, 443 reached their target on the next candle and only 77 completed the failure. This is why the optional next-test value stays off the chart.

**A miss on Nov 21.** A pink 08:00 candle rejected 58,649.7. A later wick passed 57,711.2, but the next three closes were 57,773.5, 57,991.5 and 57,908.6. The test expired. By 13:00 BTC had closed above the original high at 58,832.4. [Nov 21 archive](https://data.binance.vision/data/futures/um/daily/klines/BTCUSDT/15m/BTCUSDT-15m-2026-11-21.zip)

## Did direction pay?

For pink, measure the signed change in the falling direction. For mint, measure the rising direction. Enter at the next open, exit five bars later and include modeled costs and funding. One basis point (bp) is 0.01%.

| Five-bar test | Events | Mean net bp | 95% interval in bp |
| --- | ---: | ---: | ---: |
| BTC 1h pink or mint | 157 | −24.66 | [−54.59, +4.05] |
| BTC 1h after follow-through | 107 | −8.98 | [−44.54, +27.59] |
| 37 perpetuals 1h pink or mint | 5,001 | +0.12 | [−26.25, +25.08] |
| 37 perpetuals 1h after follow-through | 3,844 | +7.82 | [−21.51, +37.69] |

Only 36.31% of the 157 BTC observations were positive. Counts after follow-through use a different starting set. The earlier BTC and ETH five-hour averages were −16.98 and +15.77 bp. The signs varied by instrument.

**Why there are no dots.** On six additional spot pairs, ordinary confirmed swings averaged −20.37, −18.83, −22.42 and −10.86 bp after costs over five bars at 15m, 1h, 4h and 1D respectively. A separate candidate required a range shock closing outside the prior swing window in the direction of the previous 12/25 EMA order. The mean was −8.96 bp for 289 BTC hourly cases, −10.05 bp for 9,336 hourly cases across 37 contracts and −40.98 bp for 240 daily equity cases. Neither marker is in the public scripts.

**Cold Ribbon is lagging context.** In a separate 2024–Nov 2026 spot comparison, using every 15m bull regime produced 8,660 round trips across six pairs. Taking the first matching start per prior daily bull phase and holding until the phase ended produced 108. Their annualized geometric growth estimates were −61.23% and +9.02% after assumed costs. The previous daily order alone yielded +11.27%. Turnover and holding periods changed together. The daily option filters notifications only.

## Data and limits

- [Binance public archives](https://github.com/binance/binance-public-data) supplied UTC 15m bars and [funding history](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Get-Funding-Rate-History). [Yahoo Finance](https://finance.yahoo.com/quote/SPY/history/) supplied daily equity data. Equity signals use quoted bars and returns use opens scaled by the adjusted-close ratio.
- The 37 perpetuals included BTC, ETH, SOL, BNB, XRP, LINK, ADA, DOGE, LTC and two extensions of 16 and 12 contracts. The range study added XTZ, BAT, CHZ, KAVA, QTUM, SNX, YFI, ANKR, ZRX, GRT, ENS and DYDX after fixing the rule. Data end at each instrument's last available history. The additional 12 contributed 2,146 moves after 6,550 shocks (32.76%) against 17.37% of eligible hours.
- Directional returns use signed open-to-open log changes, less 10 bp per side in crypto or 5 bp in stocks via two log cost factors. Funding is the signed sum strictly after entry through exit, rounded to its scheduled hour. Directional samples skip overlapping holds. The return proxy excludes borrow, sizing, leverage, order-book impact and actual execution. Results describe observations rather than a funded account.
- Intervals use 10,000 synchronized circular block resamples of 30 calendar days for crypto and 20 trading dates for equities. Matches are grouped by the gold event date. Reused controls, instrument selection, shared shocks, warmup, alternate holding periods and repeated comparisons limit inference. No adjustment was made for searching across ideas. All results are historical.

## Reproduce the BTC and ETH checks

From the repository root with a recent Node.js, npm and Python 3 installed, run the following commands.

```sh
npm --prefix tests ci --ignore-scripts
npm --prefix tests test
npm --prefix tests run test:btc
npm --prefix tests run audit:btc
npm --prefix tests run audit:eth
npm --prefix tests run audit:earlier
node tests/timing.mjs
node tests/timing.mjs --eth
```

The first test runs offline and skips BTC examples until the fixture exists. The archive commands verify downloads against the checked-in SHA-256 manifests. The last two commands reuse the downloaded data for the common 12-hour comparison. Add `--records` to include individual events and misses as JSON. The earlier check covers January 2020 through December 2021. The two main audits cover January 2022 through November 2026. They replay Crayon using [PineTS](https://github.com/LuxAlgo/PineTS), a separate runtime. The cross-market comparisons use independent historical calculations. Live feeds and loaded history can differ.
