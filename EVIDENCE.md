# What Crayon knew at each close

**The clearest result was less clutter.** On 43,080 hourly BTCUSDT perpetual candles, Focus drew 1,463 swing dots versus 6,050 with every swing visible. That is 75.8% fewer. The same highs and lows still drive the structural levels.

**The hourly BTC test did not establish a profitable direction.** Trading the direction of all 157 high-volatility failures for five hours produced a mean of −24.66 basis points after modeled costs and funding. The median was −39.47 bp and 36.31% finished positive. A basis point is 0.01%. These are historical event measurements. The scripts do not place orders.

## Dec 4, 2026 · BTCUSDT perpetual

Candle **close times** below are UTC. Prices are in USDT. Data come from the [Binance USD-M archive for Dec 4](https://data.binance.vision/data/futures/um/daily/klines/BTCUSDT/15m/BTCUSDT-15m-2026-12-04.zip). This example helped shape the rule. All of December 2026 was excluded from scoring.

| Close | Chart | What was visible |
| --- | --- | --- |
| 13:00 | 1h | The high was 52,547.7 and the close was 51,961.1. The next candle had to reach **52,547.8** or higher for a possible failed rally. The eventual high was unknown. |
| 13:45 | 15m | A gold watch appeared on the sweep to **52,775**. The next close still had to break 51,966.6 and meet the other two-bar conditions. |
| 14:00 | 15m | The close at 51,863 confirmed the two-bar failure. The tag belongs on this second bar. |
| 14:00 | 1h | A pink one-bar failure printed at **52,775**. The upper wick was 77% of the range. By then price had already fallen 1.73% from the high. The next test was a close below **51,717.1** within three bars. |
| 15:00 | 1h | Price closed at **51,466.3**. This was the first confirmed follow-through. |
| 16:00 | 4h | The four-hour candle closed at 51,120. Only now could this interval mark the failure. |

The original 12-bar wick test required clearing 53,615.3. A local rejection inside that wider range could slip through. The new rule checks for a rebound within an established decline and a close back under the nearby highs. The mirror case is a pullback that fails in an uptrend. The [rule and timeframes](README.md#failed-rallies-and-selloffs) use no specific price or date.

**A miss on Nov 21.** The 08:00 hourly close flagged a failed rally at 58,649.7. Price traded down to 57,351.8 in the next hour. The next three closes were 57,773.5, 57,991.5 and 57,908.6. All were above 57,711.2. The test expired without downside follow-through. By 13:00 BTC had closed above the original high at 58,832.4. [Nov 21 archive](https://data.binance.vision/data/futures/um/daily/klines/BTCUSDT/15m/BTCUSDT-15m-2026-11-21.zip)

## How early and how often

The hourly replay spans January 2022 through November 2026. It uses standard candles with a 0.1 tick for the prospective guide.

- **123 of 157** high-volatility tags had a price guide immediately before the probe. That includes updated guides that did not generate another alert.
- **911** first-in-sequence nearby alert conditions fired in windows with 12 subsequent closes available. The next bar reached the displayed price 443 times. Only **77** completed the corresponding one- or two-bar failure. That is 8.45% of alerts.
- **76** gold watches produced only **10** two-bar failures. These watches describe one possible path to confirmation. A probe can qualify for a two-bar failure without meeting the stricter gold-watch filters.

The first count looks backward from tags. The second starts from alerts. Neither estimates a trade win rate. For a quiet chart, use **Focus**, keep the ribbon markers off and choose Crayon’s **High-volatility failure** alert condition if you want only the tagged events. Swing dots wait for later closes. They are intentionally delayed.

## Does it flag unusual movement?

High volatility means the most recent 14-bar ATR as a share of price was at least 1.5 times the median of the preceding 500 readings. This is measured before the probe. For each test, start at the next open and ask if **any of the next 12 closes** is at least 5% away in either direction. Sample the first eligible event and skip overlapping windows per asset across both directions and both volatility groups. The trend control uses the same prior 25/100 EMA separation and slope without requiring a rejection. The last column uses a separate five-hour return window.

| Hourly perpetual sample | High-volatility failures | Other failures | High-volatility trend alone | Mean net after a high-volatility failure |
| --- | ---: | ---: | ---: | ---: |
| BTC only, also included in the first group | 10/126 · 7.94% | 26/695 · 3.74% | 42/288 · 14.58% | −24.66 bp |
| First 9 markets | 27.77% of 1,102 | 9.42% | 25.81% | −1.17 bp |
| Next 16 markets | 37.83% of 1,718 | 13.75% | 32.52% | +1.41 bp |
| Last 12 markets | 41.63% of 1,141 | 17.18% | 37.55% | −0.57 bp |

Large moves were more common when volatility was already elevated. **The simpler trend control beat the rejection on BTC for this measure.** In an additional comparison, 10 of 127 BTC tags and 18 of 127 matched earlier hours were followed by a 5% move. This comparison first filtered for high volatility, spaced events by 12 hours and required a prior match, so its denominator differs. Matches used the same contract and trend direction, similar relative range and ATR, and no simultaneous failure. Controls could repeat.

Direction is a separate question. In the last 12 markets, 22.35% of the high-volatility cases moved at least 5% with the tag and 20.86% moved that far against it. Both can happen. A tooltip counts both directions together. It uses only windows fully completed before that tag, so it depends on how much history TradingView has loaded.

### Did waiting help?

Across the 37 contracts, 5,001 high-volatility failures on 1h averaged **+0.12 bp** net over five hours, with a 95% block-bootstrap interval from **−26.25 to +25.08 bp**. Starting after follow-through instead gave +7.82 bp on 3,844 events, with an interval from −21.51 to +37.69 bp. The groups contain different events. BTC alone averaged −8.98 bp after follow-through.

At 24 hours the average across contracts rose to +24.74 bp, but the median was −45.50 bp. The 95% interval ran from −44.35 to +89.87 bp. BTC’s five largest gains alone exceeded its total measured gain at this horizon. Changing the horizon after looking at results introduces selection bias.

On 44 US daily stocks and ETFs, 1,365 failures across all volatility levels averaged −17.72 bp after modeled costs over five bars. The same trend context alone averaged −17.75 bp. The stock gap and swing annotations can still be used independently.

## Cold Ribbon and swing breaks

A separate long-or-cash comparison used 34 additional US stocks and ETFs and six additional spot pairs for January 2024 through November 2026. After exploring rules on other assets, one rule per chart group was fixed before evaluating these names. Each position changed at the next open. The table shows annualized mean log growth after costs minus each asset’s gross log growth times the fraction of time invested, in percentage points. The comparison uses realized exposure and zero cash yield.

| Chart | Rule under test | Timing difference | 95% interval |
| --- | --- | ---: | ---: |
| Stocks 1D | Swing break on high volume with no bear state | −2.92 | −6.02 to +0.10 |
| Spot 15m | First matching bull start in a completed daily bull phase | +11.62 | −20.73 to +48.18 |
| Spot 1h | Same daily filter | +13.81 | −15.99 to +47.15 |
| Spot 4h | Swing break above EMA 200 | +15.67 | −11.83 to +49.74 |
| Spot 1D | Swing break above EMA 200 | +4.86 | −30.48 to +49.43 |

All five intervals include zero. Stocks required 1.25 times the prior 20-bar average volume and exited on a close below an active low or a bear state. This was a research rule. The intraday simulation held until the prior completed daily EMA 12/25 phase ended. The optional daily filter on the chart filters starts only. The 4h and daily crypto rules exited on a close at or below EMA 200 or through an active low.

On 15m, using every bullish Steady regime produced 8,660 round trips and −61.23% annualized geometric growth. The daily filter plus longer hold produced 108 round trips and +9.02%. The daily condition alone produced +11.27%. Much of the improvement came from avoiding turnover. The intraday trigger did not beat this simpler comparison.

In a further 4h test on 23 other spot pairs from a [January 2022 snapshot](https://coinmarketcap.com/historical/20220102/), only 12 finished positive from March 2022 to November 2026. Four histories ended early. The median total return fell from +11.54% to −4.27% when costs doubled. The mean of the individual worst drawdowns was 57.94% at base costs.

## Method and limits

- [Binance public data](https://github.com/binance/binance-public-data) supplied 15m bars, aggregated on UTC boundaries, and [USD-M funding history](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Get-Funding-Rate-History). Where monthly futures files had holes, daily archives supplied the missing bars. MKR stopped at the last available funding record on Sep 8, 2025. [Yahoo Finance](https://finance.yahoo.com/quote/SPY/history/) supplied daily equity data. Stock signals use quoted candles and returns use the adjusted-close ratio applied to the open.
- The first perpetual group was BTC, ETH, SOL, BNB, XRP, LINK, ADA, DOGE and LTC. The second was DOT, AVAX, UNI, ALGO, NEAR, BCH, ATOM, TRX, XLM, MANA, AXS, VET, SAND, FIL, THETA and EGLD. The third was AAVE, COMP, ETC, RUNE, SUSHI, MKR, ZEC, DASH, ZIL, IOTA, KSM and CRV. The last two groups used the same preset volatility threshold. They share market dates and common risks. This is a historical comparison, with no live forward test.
- A five-bar observation starts at the [open after the signal](https://www.tradingview.com/pine-script-docs/concepts/strategies/) and ends five opens later. For direction, use the signed log change. Charge 10 bp each way in crypto and 5 bp in equities as assumptions for trading friction. Add twice the log of one minus that cost. Perpetual returns also subtract the signed sum of funding rates strictly after entry through exit, rounded to the scheduled hour. This approximates funding. Crayon’s built-in check excludes funding.
- The primary failure and trend comparisons skip overlapping five-bar windows within each family and symbol, then space the movement sample by 12 bars. They require an established volatility baseline. Alternative horizons sample high-volatility observations separately. Uncertainty ranges use 10,000 synchronized circular date-block resamples, 30 calendar days for crypto and 20 trading dates for stocks. Ranges are descriptive and unadjusted for repeated comparisons.
- Assets were selected for availability. Many share the same market shocks. Outliers, surviving symbols, feed revisions, the warmup period and actual execution costs can change these results. There is no leverage, order book simulation, borrow model or live execution. A bearish signed log change measures direction only. It omits the mechanics of a short trade.

## Reproduce the BTC check

From the repository root with a recent Node.js, npm and Python 3 installed, run the following commands.

```sh
npm --prefix tests ci --ignore-scripts
npm --prefix tests test
npm --prefix tests run test:btc
npm --prefix tests run audit:btc
```

The first test command runs offline after installation and skips archive tests until a fixture exists. The next downloads 11 checksum-pinned archives for the two examples. The last downloads 118 monthly archives for the hourly BTC counts, movement rates, five-hour returns and trend control. Raw data stay local. The tests use [PineTS](https://github.com/LuxAlgo/PineTS) to run the Pine source. PineTS is a separate runtime. Check your feed, settings and bar closes on TradingView as well.
