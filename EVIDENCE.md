# Crayon timing and the adaptive stock ribbon

> Archived study of **All events** and the earlier ribbon. See [current timing, defaults and results](DECISIONS.md) for Structure and Turns.

**The clearest use is to mark a level and identify the current market conditions.** On SPX and QQQ, most marked highs and lows held for five more daily candles. Much of that came from waiting for price to move away. Entering every turn at the next open lost money after modeled costs. The ribbon distinguished periods of greater downside risk on those two charts, but that result did not hold consistently across individual stocks.

[How to read the colors](README.md#read-the-colors) · [Inverse trades after costs](INVERSE.md) · [Earlier rules and results](https://github.com/erclm/tradingview-scripts/blob/19f1f1e11076efd0896c6be972c6a6e6bf9a8fe5/EVIDENCE.md) · [Reproduce the checks](#reproduce-the-checks)

The tables use the current palette. The switch to two hues and a hollow preview preserved the underlying events, levels and alerts. The [inverse study](INVERSE.md) covers a larger sample and separately checks the value of the colors on additional symbols.

## What changed on the charts

The older yellow version waited for a long volatility history and an unusually volatile trend. SPX and QQQ each had just one yellow weekly candle in the most recent 52 weeks. The current version needs ten prior candles and uses deep shades for strong breaks up and down.

| Through Dec 18, 2026 | Earlier | Current | Light rose | Light teal | Deep teal | Deep rose |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| SPX · 250 sessions | 2 | 27 | 6 | 11 | 4 | 6 |
| QQQ · 250 sessions | 5 | 24 | 4 | 10 | 3 | 7 |
| NVDA · 250 sessions | 2 | 31 | 10 | 10 | 3 | 8 |
| SPX · 52 weeks | 1 | 9 | 2 | 3 | 2 | 2 |
| QQQ · 52 weeks | 1 | 8 | 2 | 3 | 1 | 2 |
| NVDA · 52 weeks | 1 | 7 | 3 | 3 | 0 | 1 |

NVDA here is the listed share. Counts use historical data from Yahoo Finance. TradingView counts can differ by provider, session, adjustments or chart type. Quiet stretches remain possible. SPX went as long as 48 daily bars without a mark during the evaluation period.

## How late is it?

A hollow candle shows what would qualify at the current price. A solid mark requires a close. A two-bar failure marks the second candle only. The study never moves the color back to the day of the extreme.

We measured two different questions on SPX and QQQ from 2015 through Dec 18, 2026.

| Test | Daily | Weekly |
| --- | ---: | ---: |
| Of marked levels, how many held for five more bars after confirmation? | 276 / 446 (61.9%) | 69 / 106 (65.1%) |
| How often did fresh extremes hold, matching symbol, side and confirmation delay? | 38.9% | 35.0% |
| After also requiring a one-range move away from the level? | 59.9% | 62.5% |
| Of all five-bar local turns, how many did Crayon catch? | 292 / 696 (42.0%) | 74 / 133 (55.6%) |
| Captured on the extreme itself / one bar later | 93 / 199 | 38 / 36 |
| Median share of the subsequent five-close move already traveled at confirmation | 60.5% | 54.5% |

For the first three rows, any later wick through the level counts as a failure. An exact touch is allowed. Controls use all eligible fresh highs or lows, weighted by the number of marks for each instrument, side and delay. A delayed control must survive the intervening candle. The daily difference after the distance check was just +2.0 percentage points. Its calendar-block 95% interval ran from −3.1 to +6.6 points.

For the last three rows, start the clock at the **extreme**. Require a strict new high or low versus the previous five bars and no breach in the next five. Credit only an exact match to that extreme. Measure distance already traveled at confirmation relative to the best closing move away over the next five bars from the extreme. The two tests have different clocks, so their counts differ. Future candles enter the evaluation only.

### Examples worth checking

- **Weekly high** · On Oct 16, 2026, SPX, QQQ and NVDA confirmed rejections of the previous week’s 7,844.52, 762.86 and 243.37. Each held for at least five more weekly bars.
- **Failed reclaim** · The Oct 15 light teal daily candles on SPX and QQQ preceded lower lows. A candle can close strongly and still fail.
- **A miss** · SPX and NVDA confirmed the Dec 16 lows of 6,885.91 and 118.25 on Dec 17. QQQ missed its Dec 15 low of 626.34. On Dec 16 it closed at 638.94, below the prior 639.23 high and only 0.86 typical ranges off the low. On SPX weekly, 6,885.91 also stayed above the earlier 6,882.66 low. No exception was added.
- **BTCUSDT perpetual** · The [Dec 4, 2026 Binance archive](https://data.binance.vision/data/futures/um/daily/klines/BTCUSDT/15m/BTCUSDT-15m-2026-12-04.zip) shows 52,775. At 14:00 UTC the 15m and 1h candles confirmed a light rose rejection at 51,863, already 1.73% below the high. The 15m case needed two bars. The 4h candle stayed inside the prior ten-bar high and gave no mark. The example influenced development and was excluded from crypto scoring.

## What survives to the close?

We rebuilt unfinished bars using completed smaller candles. A snapshot was taken after each session within a stock week and after each 15 minutes within a crypto candle. Only the first nonempty preview per bar enters the first column. The last column measures agreement at the final intermediate snapshot when that snapshot had a color.

| Chart | First previews | Same color at close | Gone | Changed color | Last interim color retained |
| --- | ---: | ---: | ---: | ---: | ---: |
| SPX + QQQ weekly | 137 | 82 (59.9%) | 54 | 1 | 71 / 93 (76.3%) |
| NVDA weekly | 82 | 50 (61.0%) | 29 | 3 | 44 / 55 (80.0%) |
| BTC 1h | 3,036 | 1,722 (56.7%) | 1,190 | 124 | 1,579 / 2,272 (69.5%) |
| BTC 4h | 1,173 | 623 (53.1%) | 487 | 63 | 628 / 732 (85.8%) |

A color can disappear between snapshots. This reconstruction misses intrabar changes between samples. The first preview counts measure how often a color persists. They say nothing about return direction. A delayed data feed also delays the preview. See [TradingView bar states](https://www.tradingview.com/pine-script-docs/concepts/bar-states/) and [market data](https://www.tradingview.com/data-coverage/).

### Does an earlier entry help?

We kept the first colored snapshot of each candle even if its color later disappeared or changed. If no preview appeared, the early rule could still use the final color. The close rule used only final colors. Both rules took all four events and skipped overlapping positions independently. The table shows trade counts and mean signed log changes after costs. One basis point (bp) is 0.01%.

| Chart | Wait for close | First color | First color minus close, 95% interval |
| --- | ---: | ---: | ---: |
| SPX + QQQ weekly | 108 at −50.3 bp | 117 at −9.6 bp | −49.9 to +145.6 bp |
| NVDA weekly | 55 at +433.3 bp | 64 at +189.1 bp | −481.8 to −23.2 bp |
| BTC 1h | 1,976 at −20.2 bp | 2,235 at −21.4 bp | −6.5 to +3.9 bp |
| BTC 4h | 510 at −13.8 bp | 599 at −25.9 bp | −37.7 to +9.8 bp |
| ETH 1h | 1,932 at −21.8 bp | 2,182 at −20.9 bp | −5.4 to +6.8 bp |
| ETH 4h | 528 at +3.4 bp | 600 at −11.4 bp | −42.7 to +13.3 bp |

Entry was at the next session or 15-minute open after an observation. Exit was at the sixth subsequent weekly, hourly or four-hour open after the signal period, giving early entries extra exposure. Taking only previews and skipping close-only events averaged −58.9 bp over 91 weekly SPX and QQQ trades and −19.8 bp across 1,848 BTC hourly trades. The tests support treating the outline as provisional. Acting early had no consistent advantage.

## Breaks and volatility

A move means **any** of the next five closes was at least two prior typical ranges above or below the next open. Measure from the open after confirmation so the initial break itself earns no credit. The all-bars and wide-bar comparisons use the same symbol mix as the marked breaks. A wide control has at least 1.5 times the typical true range and closes in an outer third while staying inside the ten-bar channel.

| Sample | After a deep candle | All bars | Wide controls |
| --- | ---: | ---: | ---: |
| SPX + QQQ daily | 85 / 218 (39.0%) | 28.7% | 43.6% |
| Initial 81 daily | 3,100 / 8,427 (36.8%) | 26.3% | 34.3% |
| Additional 39 daily | 1,457 / 4,137 (35.2%) | 25.0% | 32.6% |
| BTC 1h | 538 / 1,197 (44.9%) | 27.9% | 40.9% |
| 37 perpetuals 1h | 15,864 / 40,795 (38.9%) | 26.0% | 36.2% |

For hourly perpetuals the increment over other wide bars was +2.7 points with an approximate 95% calendar-block interval of +1.4 to +3.9. The result has no sign. On SPX and QQQ the comparable daily difference was negative. Combining a rose ribbon and a deep rose candle did not resolve direction. Of 75 daily instances on SPX and QQQ, 21 subsequently reached a 3% loss and 21 a 3% gain within five closes. The sets can overlap.

### BTC on the same clock

| BTCUSDT perpetual | Colored | Held turns | Two-range moves after breaks | Turn / break net, bp |
| --- | ---: | ---: | ---: | ---: |
| 15m | 11,008 / 102,240 | 58.5% | 44.2% | −21.2 / −22.1 |
| 1h | 2,849 / 25,560 | 59.4% | 44.9% | −25.5 / −17.2 |
| 4h | 741 / 6,390 | 57.8% | 43.3% | −22.9 / −5.7 |
| 1D | 122 / 1,065 | 60.9% | 43.1% | −33.2 / −28.7 |

The table uses five bars of each interval. A separate elapsed-time check found an hourly downside break 1–12 hours before **47 of 58** fresh 5% drops, with a median four-hour lead among those 47. Downside breaks also appeared in 25.9% of eligible prior windows. In just 31 of those 58 episodes, at least 2.5% remained from a qualifying next open to the crossing close.

Turning the question around, only **24 of 609** hourly downside breaks (3.9%) were followed by a further 5% drop from the next open at a 15-minute close within 12 hours. The baseline was 488 of 25,549 (1.9%). For upside breaks and a further 5% rise, the counts were 18 of 588 (3.1%) versus 405 of 25,549 (1.6%). A fresh episode requires an hourly close at least 5% from the opposite extreme of the trailing 12 hourly opens after 12 hours without a same-direction crossing. The crossing bar cannot warn about itself.

## Stock ribbon

The price comparison uses each chart’s median absolute distance between close and ribbon midpoint in ATR units, averaged across 81 names. For reversals, skip both grays until a directional color appears. The old version is the actual plotted band at the linked prior commit.

| Daily test | Earlier | Current |
| --- | ---: | ---: |
| Median distance, averaged across charts | 0.963 ATR | 0.702 ATR |
| Direction reversed again within five bars | 1,672 / 8,400 (19.9%) | 424 / 7,700 (5.5%) |
| All color changes per 100 candles | 3.52 | 11.61 |
| Rose one session before a fresh 5% decline | 673 / 2,410 | 532 / 2,410 |
| Rose on the session crossing that threshold | 975 / 2,410 | 1,441 / 2,410 |

A fresh daily decline reaches 5% below the highest prior 20 closes after 20 clear sessions. The new display recognized more declines on the crossing day and fewer in advance. Weekly reversals undone within five bars went from 337 / 1,667 to 82 / 1,486. The two neutral states add transitions, so fewer quick directional reversals can coexist with more visible color changes.

### Subsequent downside

From the next adjusted open, did any of the next five daily closes reach a loss of at least 3%? Each matched rose day uses the closest earlier teal day on that symbol in the previous 5–252 sessions, within 5% relative distance on ATR14 divided by close.

| Chart | Teal | Rose | Matched teal | Matched rose |
| --- | ---: | ---: | ---: | ---: |
| SPX | 75 / 1,519 (4.9%) | 103 / 523 (19.7%) | 5.1% | 16.8% |
| QQQ | 152 / 1,535 (9.9%) | 177 / 594 (29.8%) | 9.3% | 28.4% |
| NVDA | 475 / 1,452 (32.7%) | 231 / 583 (39.6%) | 38.5% | 34.2% |

Across 42,742 matched daily pairs in the initial 81 names the rates were 21.0% teal and 21.3% rose. Across another 22,021 pairs on 39 additional names they were 21.5% and 20.6%. The QQQ pattern did **not** generalize. The matches can reuse earlier observations. Forward windows overlap.

A defined range also needs caution. In an exploratory range check, a close that moved inward from an outer quarter reached the midpoint before a half-ATR violation in 60.2% of 2,937 daily cases over ten bars. The corresponding result was 64.1% in faint gray, using the prior 25 closing extremes. Fading the edge of a defined range averaged −14.2 bp after costs.

## Directional test

Each rule enters at the next open, holds five bars and exits at the sixth open. Positive events are long and negative events short. Each rule skips overlapping trades on the same symbol independently. Values are mean signed log changes in basis points after costs. A basis point is 0.01%. They describe individual observations. They do not represent a portfolio.

| Sample | Light turns | Follow-through | Deep breaks |
| --- | ---: | ---: | ---: |
| SPX + QQQ daily | −59.6 | −55.0 | −24.1 |
| SPX + QQQ weekly | +40.4 | +41.5 | −73.5 |
| Initial 81 daily | −23.0 | −22.6 | −17.5 |
| Additional 39 daily | −29.9 | −31.1 | −20.2 |
| Additional 39 weekly | +9.1 | +0.2 | −16.6 |

On SPX and QQQ the 367 daily turn trades averaged −59.6 bp against −5.7 bp for the same mix of long and short directions applied to unconditional returns. The 95% calendar-block interval for the turn average was −102.8 to −20.6 bp. The 90 weekly observations had a wide interval of −131.1 to +231.5 bp. Across 81 names a separate next-open simulation holding only teal and staying in cash otherwise averaged 3.67% annualized versus 5.94% for the previous display and 12.56% for holding throughout. Exposure was substantially lower for the new ribbon.

### Does the higher timeframe help?

We grouped the first non-overlapping trade across all four events by the **previous completed** weekly ribbon for daily equities and daily ribbon for intraday crypto. A positive event agreed with teal and a negative event agreed with rose. Requiring agreement left 170 of 465 daily SPX and QQQ trades. Those averaged −39.6 bp versus −42.8 bp overall. Across the 39 additional equity names, the aligned subset averaged −17.8 bp.

Four-hour crypto looked more promising than the 15-minute and hourly results. The aligned subset averaged +9.9 bp over 1,581 observations on nine perpetuals. We repeated the comparison on the other 28 perpetuals using four-hour bars for the first time in this analysis. These contracts share the same market periods and had been examined on other intervals.

| Four-hour check, additional 28 | Mean after costs | 95% calendar-block interval |
| --- | ---: | ---: |
| 4,959 aligned observations | +5.2 bp | −21.9 to +33.8 bp |
| Difference from all 13,842 trades | +14.5 bp | −6.4 to +35.9 bp |
| Difference from matching the same symbol and prior daily direction alone | +16.1 bp | −5.4 to +37.3 bp |
| Aligned observations with 5 bp more cost per side | −4.8 bp | −31.9 to +23.8 bp |

The daily direction control weights all eligible four-hour bars by the aligned sample’s symbol and side mix. A separate rule that skipped nonaligned events **before** checking overlap averaged +4.0 bp over 6,433 trades. That fell to −6.0 bp with the higher costs. Neither result justified adding another filter.

## Scope and limitations

- **Sources** · [SPX](https://finance.yahoo.com/quote/%5EGSPC/history/), [QQQ](https://finance.yahoo.com/quote/QQQ/history/) and [NVDA](https://finance.yahoo.com/quote/NVDA/history/) use Yahoo Finance daily histories. Weeks end Friday. January 2015 through Dec 18, 2026 was scored after loading earlier history. Raw OHLC determines the signals. Returns use distribution-adjusted opens. SPX uses SPY for Crayon returns only. Its quoted index level supplies the ribbon risk test. The stock ribbon comparisons skip the first 100 bars.
- **Crypto** · [Binance USD-M archives](https://github.com/binance/binance-public-data) provide candles and funding. Score January 2024 through November 2026 with earlier data for warm-up. The main replay covers 37 contracts at hourly, daily and weekly intervals. Nine also use 15m and 4h. The separate higher-timeframe check adds 4h for the other 28. Weeks start Monday UTC. Only complete aggregated bins are used.
- **Costs** · 5 bp per side for equities and 10 bp per side for perpetuals, plus signed historical funding strictly after entry through exit. No leverage, separate borrow cost, taxes or market impact. Real fills can differ. Six subsequent bars are required for Crayon outcomes, five for ribbon risk. Counts of visible colors include the latest closed bars.
- **Selection** · The initial group comprises SPX, 33 funds and 47 cash shares. Development used 15 equity names through 2014 and BTC/ETH through 2023. Earlier work and named examples exposed later prices. A separate check after publication used ten additional ETFs and 29 more shares. One intended ticker, BK, supplied no usable history and was excluded. These are selected historical samples with related instruments and survivorship risk. No test was a live forward trial. A shorter five-bar equity breakout rule lost money on the extra events in both original comparison groups and was discarded.
- **Uncertainty** · The intervals above use 4,000 synchronized resamples of calendar months for daily and intraday results and quarters for weekly results. Matching and the model stay fixed. This preserves clustering within each block across instruments and omits uncertainty from trying different designs. The samples and controls can overlap.
- **Verification** · PineTS ran the actual Pine files. In the main replay, a separate calculation agreed on Crayon event type and one- versus two-bar timing across 4,393,687 bars including warm-up on 369 symbol/interval combinations. Of 2,388,181 scored candles, 256,122 qualified. The stock ribbon’s flat-start correction affected only early CSCO and EWG history before 1997. The scored results were unchanged. Simulated open-bar tests and TradingView chart checks supplement the historical replay.

## Reproduce the checks

From the repository root, use Node.js 22 or later and Python 3.9 or later. The first two commands install the pinned PineTS dependency and run local tests. The two BTC fixture checks are skipped until their data is present. The other checks fetch public data. Price histories can be revised. A changed Binance checksum stops the download.

```sh
npm ci --ignore-scripts --prefix tests
npm test --prefix tests
npm run test:btc --prefix tests
npm run audit:equities --prefix tests
npm run audit:btc --prefix tests
npm run audit:eth --prefix tests
node tests/audit.mjs btc-audit 15
node tests/audit.mjs btc-audit 240
node tests/audit.mjs btc-audit 1440
node tests/timing.mjs --from-2024
node tests/timing.mjs --from-2024 --eth
node tests/previews.mjs
```

The included checks reproduce the named SPX, QQQ and NVDA cases, the BTC example and the BTC/ETH timing and return comparisons. Use `--json` with `equities.mjs` or `audit.mjs` for the counts and both trade directions. The preview check independently reconstructs open candles and asserts agreement with the Pine script on every evaluated close. Use `node tests/previews.mjs equities`, `btc` or `eth` to run individual fixtures. The separate `audit:earlier` command covers 2020–21. The multi-asset cross-checks above used a larger local archive. This repository does not include vendor price data.
