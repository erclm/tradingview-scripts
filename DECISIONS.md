# How early are the signals?

[Read the chart](README.md#read-the-colors) · [Cold Ribbon](https://www.tradingview.com/script/GgZ63j90-Cold-Ribbon-Auto-EMA-and-Hull-Trend-Regimes/) · [Crayon](https://www.tradingview.com/script/hmv2KitZ-Crayon-Auto-Candle-Rejections-and-Confirmed-Swings/)

**The faster ribbon can change color on the first opposing swing close. Crayon gets the extreme candle and one more close.** Neither study knows in advance which high or low will hold. Trading each signal failed to show a consistent advantage after costs.

## Cold Ribbon

The earlier **Swing** setting follows the three-ATR trail and confirmed range exits. The slower draft waited for price and both averages to line up. **Structure** can also accept a reversal on a close one prior ATR past the slow average or on a one-bar move of three prior ATRs. Both require the swing to have turned. If it turns against the band and the color holds, the fill disappears on that close.

### How much waiting is left?

For each swing reversal, exclude cases where the band already pointed that way. Count the share of the remaining reversals that changed the band on that close. The clock starts at the **swing reversal**. Price may already have moved substantially from the extreme.

| Additional symbols | Slower draft | Structure | Immediate changes | Median extra bars when delayed |
| --- | ---: | ---: | ---: | ---: |
| Stocks · daily | 41.6% | 77.7% | 6,571 / 8,456 | 3 |
| Stocks · weekly | 39.6% | 73.5% | 1,267 / 1,724 | 4 |
| Perpetuals · 15m | 53.3% | 80.8% | 38,507 / 47,665 | 3 |
| Perpetuals · 1h | 53.9% | 81.0% | 9,387 / 11,585 | 4 |
| Perpetuals · 4h | 52.9% | 81.5% | 2,296 / 2,816 | 4 |

Of the 457 opposing weekly stock swings that opened an outline, 369 eventually changed color before the swing reversed, 80 reversed first and 8 ran out of history. The median in the table covers only eventual changes. The [timing data](tests/results/timing.csv) include those that never qualified. The two modes can start a swing with different colors, so their denominators differ.

### What does waiting avoid?

| Weekly histories | Rose at a 20% decline, Swing / draft / Structure | Short-lived rose changes, Swing / draft / Structure |
| --- | ---: | ---: |
| 201 US stocks, funds and SPX | 791 / 581 / 746 of 861 | 52 / 29 / 43 |
| Second US stock sample | 474 / 320 / 438 of 513 | 12 / 9 / 10 |
| Third US stock sample, code frozen | 896 / 613 / 834 of 966 | 21 / 4 / 11 |
| 47 perpetuals | 51 / 38 / 40 of 115 | 3 / 0 / 0 |

The [weekly comparison](tests/results/weekly-ribbon.csv) starts drawdown counts in 2015 or at eligibility if later. At the first 10% weekly closing decline from the running high, follow the episode to recovery or 52 more weeks. Count the first 20% crossing once, including a band already rose. After timeout require a fresh 52-week high to restart. Allow four more weeks of observation. Structure still missed **70 of 115** crypto crossings through that entire window. Weekly crypto is a weak case for early warnings.

The last column counts teal returning within four weekly closes of a change to rose since 2023, ignoring intervening gray. This measures fast reversals. A brief decline can be real. On the third sample the denominators were 711, 584 and 643 fully observed starts respectively. On the first US sample they were 720, 539 and 633.

From 2023 through December 18, 2026, rose weeks fell from 45 to 31 on QQQ and from 35 to 19 on the listed NVDA share going from Swing to Structure. SPX only moved from 37 to 36. In 2020 QQQ first turned rose on February 28 versus March 27 in the draft. NVDA turned only on March 20, the weekly closing low of that decline. SPX had rebounded 38.6% before turning teal again.

The one-bar exception was considered after seeing QQQ in 2020. Excluding 2020, it added just two immediate 20% detections on the first US sample, from 579 to 581 of 685, over using just the distance and alignment tests. Four-week reversals in either direction rose from 81 to 85. The distance test did most of the work.

### What does strength measure?

On the second daily stock sample, within five bars of first turning full, faded or outline, the band flipped direction **5.7%, 10.4% and 54.0%** of the time. Price closed farther in the original direction **49.5%, 50.4% and 51.3%** of the time. The fill describes agreement and stability. It gives little basis here for forecasting price. Gray covered 11,341 of 290,769 eligible bars. A new gray stretch broke its bounds within five bars 54.0% of the time.

In the [strength table](tests/results/strength.csv), a start is the first close in that color and fill state. The five future bars must be in the sample. The columns along and against count the fraction reaching two decision-time ATRs in either direction. Both can happen. Span is the mean high-to-low range of that window in the same units.

## Crayon

A rose high or mint low dot records a one-ATR reversal from a fresh extreme. On the following candle, price must also close through the far end of the extreme candle. There is no second extra candle and no backdating. The earlier public Pressure display measured volatility. The comparisons here use an intermediate two-extra-candle draft and the older All events turns.

| Second sample | Same close | Next close | Large pivots found, draft → Turns |
| --- | ---: | ---: | ---: |
| Daily stocks | 6,725 | 6,902 | 49.7% → 36.6% |
| Weekly stocks | 1,492 | 1,251 | 48.3% → 34.3% |
| 4h perpetuals | 3,704 | 1,443 | 50.5% → 37.3% |

**The main difference is removing late marks.** On daily stocks, 13,037 [shared extremes](tests/results/common-wicks.csv) signaled at exactly the same time as in the draft. The new rule dropped 5,948 and added 590. Compared with All events, 303 shared extremes arrived earlier, 8,448 at the same time and 184 later.

The [coverage test](tests/results/turns.csv) calls a wick a pivot if it strictly beats the five bars on either side. A large pivot also has at least two pre-wick ATRs of movement on both sides. These are hindsight labels. Only the audit reads later bars. Coverage counts the actual wick, even when the mark belongs on the following candle. On weekly charts from 2015, SPX had 16 high and 17 low dots, QQQ 25 and 18, and NVDA 28 and 13.

### BTC at 52,775

The Binance BTCUSDT perpetual reached 52,775 on December 4, 2026. The [native 5m archive](https://data.binance.vision/?prefix=data/futures/um/daily/klines/BTCUSDT/5m/) and 15m candles show the same high.

| Chart | Earliest confirmed high dot, UTC | Closing price |
| --- | --- | ---: |
| 5m | 13:35, on the extreme candle | 52,439.60 |
| 15m | 14:00, on the next candle | 51,863.00 |
| 1h and 4h | No dot for that high | — |

The 5m chart also gave a low dot at 13:30. The 15m ribbon remained teal until 16:45, when it turned rose at 50,620. The 15m low at 48,850 marked at 19:15 failed later that day. This example was seen during design. It illustrates the timing tradeoff.

### Developing candles and invalidation

With preview enabled, a faint mark can move or disappear. At successive daily closes inside weekly candles, 1,819 of 2,720 first previews in the second stock sample ended the week on the same side. At 15-minute snapshots inside 4h perpetual candles, 4,698 of 7,044 did. Of those, 1,771 and 4,534 respectively retained the same level too. The [preview counts](tests/results/previews.csv) omit incomplete or inconsistent aggregates. They miss changes between sampled closes. Preview never alerts.

A level that survived five bars may simply be far away. For every eligible dot, place a hypothetical level the same distance from a different close in units of the preceding ATR, on the same side, chart, calendar year and band direction. Exclude other marks and starts within five bars. A touch fails this strict test. Average eligible controls for each dot, then weight dots equally. Among 13,542 matched daily stock dots, 64.6% survived versus 67.8% for controls. On 4h perpetuals it was 65.8% versus 70.9%. This [retrospective comparison](tests/results/levels.csv) reuses controls and has access to the full year. It does not establish an unusually reliable price level.

## What if you trade the opposite side?

Buy lows and short highs, then reverse both on the same fills. Each trade lasts five chart bars. Costs apply in both directions. These are overlapping arithmetic returns per signal.

| Chart | Trades | As marked | Inverse | 95% interval for inverse |
| --- | ---: | ---: | ---: | ---: |
| SPX via SPY and QQQ · daily | 301 | −0.361% | +0.161% | −0.203% to +0.545% |
| First stocks · daily | 19,105 | −0.355% | +0.154% | −0.095% to +0.457% |
| Second stocks · daily | 13,627 | −0.220% | +0.020% | −0.256% to +0.422% |
| Second perpetuals · 15m | 79,732 | −0.196% | −0.204% | −0.227% to −0.179% |
| Second perpetuals · 4h | 5,147 | −0.233% | −0.167% | −0.558% to +0.211% |

The [original −0.596% result](INVERSE.md) used different events and log returns. Its inverse was +0.396% after costs. The [current results](tests/results/after-costs.csv) include both sides and double costs. Doubling costs turns the second daily stock inverse negative.

- **Weekly lows.** Many stocks marked lows together during rebounds. In the second sample every signal averaged +2.31% while SPY on those same dates averaged +2.71%. In the third sample, weighting each of 390 weeks once, the marked stocks averaged +0.61%, SPY +0.94% and all eligible peers +0.62%. The [weekly comparisons](tests/results/weekly-dots.csv) include non-overlapping baskets, first alphabetic symbol and one extra session of delay.
- **Fast charts.** Across BTC, ETH and SOL, 43,519 five-minute decisions with a five-minute reaction delay averaged −0.203% as marked and −0.197% inverted. With an hour to act both still lost. The [other intervals](tests/results/other-intervals.csv) also include six shorter US intraday histories. Those fills allow one full extra bar before entry, unlike daily stocks.
- **Three-day perpetuals.** The inverse averaged +4.47% across 907 observations. The median was −1.55%. Removing February and November 2024 after inspection changed the average to −0.91%. Across all three UTC alignments, the [non-overlapping baskets](tests/results/three-day.csv) had intervals spanning zero. These alignments share prices.
- **Following teal.** Holding a dollar of exposure while teal, rebalanced at each review, earned +6.95% and +2.33% of starting capital per year on the two daily stock samples. Passive exposure scaled to time invested earned +9.36% and +4.40%. The 4h perpetual results changed from −5.33% to +6.26% across samples. Doubling costs reduced the latter to +0.01%. The 15m paths exhausted starting capital. The [long-only comparison](tests/results/long-teal.csv) reports additive returns, exposure, fees, double-cost stress and drawdown. Target resets exposure. Human holds the original quantity and skips entries already invalid at execution.

## What was checked

- **US.** Yahoo Finance chart histories from 2015 through December 18, 2026, plus earlier initialization. The first sample has 137 listed stocks, 63 funds and SPX. The second and third samples score single [historical S&P 500 membership intervals](https://github.com/fja05680/sp500/blob/master/S%26P%20500%20Ticker%20Intervals.csv) through December 4, with later prices for exits. The second retained 148 of 219 names. The third was frozen after publication and retained 297 of 436 names, excluding 119 unavailable, 18 identity concerns and 2 short histories. With 40 weekly bars of initialization, 146 and 293 remained for the drawdown comparison. Missing delistings, vendor revisions, membership changes and different listings limit interpretation.
- **Crypto.** 47 then 20 Binance USD-M perpetuals over available history from January 2024 through November 2026. [Public archives](https://github.com/binance/binance-public-data) supply candles and [funding](https://www.binance.com/en/support/faq/detail/360033525031) rates. Five-minute coverage uses native BTC, ETH and SOL candles. Eleven 15m aggregates differed in open, high or low near zero-volume periods. All closes agreed. December BTC is a separate illustration.
- **Execution.** US fills use the next distribution-adjusted open at 5 basis points per side, with SPY for SPX. Perpetuals use 10 per side and the 15m open one hour after each decision, or a native 5m open for 5m tests. Funding is approximated with the settlement rate times the opening price, after entry through exit. No stock borrow, liquidation model, market impact or guaranteed fills. Intervals use 4,000 shared calendar-block resamples, US quarters or crypto months. They do not adjust for the many comparisons. Symbols overlap in time and share market shocks.
- **Charts.** Both studies loaded on SPX, QQQ, listed NVDA and Binance BTCUSDT perpetual at 5m, 15m, 1h, 4h, 12h, 1D, 3D and 1W. The offline US 12h approximation is a [regular session](https://www.nyse.com/trade/hours-calendars). US 3D groups three sessions. The shortest intraday histories cover only weeks. Exchange, time zone, dividends, candle grouping and initialization can all change the picture.
- **Replay.** The main PineTS run covered 1,224 histories and alignments, 17,223,099 bars including warmup, with 423,967 dots in the two primary samples. An independent calculation disagreed on 423 ribbon bars, all but one in the first 200, and eight Crayon bars on four small-price 15m contracts. Matching emulator EMA initialization and precision resolved those differences. Native TradingView checks covered loading and compilation. They cannot certify every historical value.

### Reproduce the named examples

From the repository root with Node.js and Python 3 installed, run

```sh
cd tests
npm ci
npm test
npm run audit:turns
npm test
```

The first pass can skip missing market fixtures. The audit downloads SPX, SPY, QQQ, NVDA and checksum-verified BTC candles and replays the unmodified Auto defaults. The second pass includes fixture tests. Run `node turns.mjs --json` for event times or `node turns.mjs --bars` for the plotted series. The broader cross-sectional tables are historical snapshots. Raw vendor histories are excluded.

In the CSVs, old, new and third identify symbol samples. Additional covers the extra clocks. US D and W use regular daily and weekly bars. Crypto 1D and 1W use UTC. Rates and returns are fractions. For dots, −1 denotes a high and +1 a low. In the three-day table net is the inverse, and original is the direction as marked. Each phase changes the first UTC day in a three-day group.
