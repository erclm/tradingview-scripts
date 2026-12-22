# What if you invert Crayon?

> Archived study of **All events** and the earlier ribbon. See [current timing, defaults and results](DECISIONS.md) for Structure and Turns.

**Reversing the daily SPX and QQQ turns averaged +0.396% after modeled costs. The result was too fragile to use as a general trading rule.** The same approach lost money on the earlier SPX and QQQ sample, weekly stocks and every pooled crypto interval. No signal, threshold or alert was changed to exploit the result.

[Reading the shades](README.md#read-the-colors) · [Timing and level tests](EVIDENCE.md) · [Reproduce the named examples](#reproduce-the-named-examples)

## Where the 0.6% went

The [original loss](EVIDENCE.md) came from **367 daily turns on SPX and QQQ**. The original rule shorted a rejected high and bought a reclaimed low. The inverse bought a rejected high and shorted a reclaimed low. Both entered at the next open after confirmation and exited five bars later. SPX supplied the signals and SPY supplied its returns.

| Mean signed log change per trade | Original | Inverse |
| --- | ---: | ---: |
| Price move | −0.4963% | +0.4963% |
| Entry and exit costs | −0.1000% | −0.1000% |
| Net | **−0.5963%** | **+0.3963%** |

Only the price exposure reverses here. Negating the original net would turn both trading costs into rebates. Of the inverse trades, 194 of 367 finished positive. The median was +0.155%. This pair suggested the idea in the first place.

**The lower end of the uncertainty interval is effectively zero.** For these 367 trades, the planned 4,000 monthly resamples put the lower 95% limit at −1.21 bp. Reusing the earlier study’s random seed put it at +0.59 bp. One million monthly resamples gave +0.28 to +82.25 bp. Using whole quarters to keep longer runs together gave −2.85 to +88.48 bp. More resampling improves numerical precision without adding a single new trading day.

## Same five bars on every chart

Results below are means per completed turn in **basis points** after costs. 100 bp equals 1%. One observation is a single instrument, so many stocks can contribute on the same day. Returns are signed log changes for comparability with the original test. The final column shows a separate arithmetic calculation with a fixed amount invested per trade. Neither column is a portfolio return.

| Signals | Trades | Original | Inverse | 95% interval for inverse | Inverse wins | Arithmetic inverse |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| SPX + QQQ daily | 367 | −59.63 | +39.63 | −1.21 to +80.07 | 52.9% | +37.67 |
| 137 shares daily | 24,518 | −24.79 | +4.79 | −11.06 to +25.12 | 49.5% | +6.61 |
| 63 funds daily | 11,672 | −27.94 | +7.93 | −12.04 to +29.23 | 49.5% | +6.89 |
| SPX + QQQ weekly | 90 | +40.41 | −60.42 | −246.61 to +118.11 | 52.2% | −63.82 |
| 137 shares weekly | 5,331 | +15.93 | −35.94 | −110.77 to +32.04 | 48.6% | −31.59 |
| 63 funds weekly | 2,662 | +43.41 | −63.41 | −144.14 to +17.70 | 49.0% | −66.17 |
| 47 perpetuals 15m | 286,051 | −20.30 | −19.72 | −21.00 to −18.43 | 37.8% | −19.73 |
| 47 perpetuals 1h | 71,342 | −23.31 | −16.71 | −21.82 to −11.34 | 44.5% | −16.62 |
| 47 perpetuals 4h | 17,630 | −15.90 | −24.12 | −40.40 to −8.42 | 44.9% | −24.50 |
| 47 perpetuals daily | 2,848 | +7.51 | −47.53 | −138.29 to +40.81 | 48.1% | −56.50 |
| 47 perpetuals weekly | 264 | +429.61 | −469.63 | −1,252.49 to +509.61 | 43.6% | −721.76 |

Stocks and funds cover 2015 through Dec 18, 2026. QQQ and SPY are also in the fund sample. The rows overlap. Perpetuals cover January 2024 through November 2026, with MKR ending in September 2025. The 15m and 1h inverse each lost money on all 47 contracts at the modeled costs. For BTC alone the means were −18.84, −14.48, −17.16 and −6.79 bp on 15m, 1h, 4h and daily respectively. BTC weekly was positive on just eight trades.

## How much survived?

- **Additional symbols.** The 76 previously examined shares averaged +3.01 bp daily. The 61 added shares averaged +6.92 bp over 11,152 trades, with a 95% interval of −9.50 to +27.20. An extra 5 bp per side took the added shares to −3.09 bp. The 20 added funds averaged +6.78 bp daily. The ten added perpetuals lost money on every pooled interval.
- **Market exposure.** Applying each daily stock trade’s direction and exact entry and exit dates to SPY averaged +6.22 bp with the same costs. The stock itself averaged +4.79 bp. Its difference from SPY was −1.43 bp, with a 95% interval of −8.31 to +5.62. This checks whether picking the individual stock helped. SPY uses the same signal times, so it cannot establish a timing edge.
- **Dependence.** Weighting each signal date equally took the daily stock mean to −7.54 bp. Only four of the twelve years averaged a gain. Omitting each year in turn gave means from −5.23 bp without 2020 to +8.84 bp without 2018. Removing 2020 also took SPX and QQQ from +39.63 to +13.05 bp.
- **Execution.** On the 137 shares, an extra bar of delay with the same holding period gave −3.09 bp. Raising costs from 5 to 10 bp per side gave −5.22 bp. Charging an illustrative 3% annual borrow on shorts gave +1.90 bp at base costs and −8.11 bp at higher costs. The estimated break-even cost was 7.39 bp per side before borrow. Hourly crypto broke even at just 1.65 bp per side including funding.
- **Earlier history.** Daily SPX and QQQ averaged −8.30 bp across 539 trades in 2000–14. Across the 134 shares with eligible history the result was −13.58 bp. The 37 earlier perpetuals averaged −19.14 bp on 15m and −21.84 bp on 1h during 2022–23.
- **A simpler comparison.** Match by symbol, direction and confirmation delay against any fresh extreme followed by a retreat of one typical range. On the 137 shares the daily inverse exceeded that comparison by 5.06 bp, with a conditional 95% interval of −11.05 to +25.90. The comparison averages remain fixed during this resampling.

### What if every colored candle is reversed?

Each column takes the first available signal of its own type and skips overlaps independently. The combined column therefore uses different entry times. Units are net bp per trade.

| Sample | Turns only | Breaks only | All colors |
| --- | ---: | ---: | ---: |
| SPX + QQQ daily | +39.63 | +4.08 | +22.81 |
| 137 shares daily | +4.79 | −1.27 | +1.03 |
| 63 funds daily | +7.93 | −9.95 | +0.26 |
| 137 shares weekly | −35.94 | +45.19 | +1.82 |
| 63 funds weekly | −63.41 | +78.96 | −2.94 |
| 47 perpetuals 15m | −19.72 | −18.87 | −19.32 |
| 47 perpetuals 1h | −16.71 | −18.32 | −16.59 |
| 47 perpetuals 4h | −24.12 | −31.90 | −28.69 |
| 47 perpetuals daily | −47.53 | −57.31 | −37.83 |
| 47 perpetuals weekly | −469.63 | −480.88 | −383.94 |

Positive weekly breakout inversions deserve caution. The stock result became −22.16 bp with equal weight per signal week. Choosing a side, asset or horizon after seeing the table would require a fresh test.

## What the shades can tell you

We repeated the [prior movement check](EVIDENCE.md) on the additional symbols. A deep candle means price has already broken a level. We measured how often any of the next five closes moved at least two typical ranges **in either direction** from the next open. A comparable wide bar finished in an outer third and had the same size requirement but closed inside the previous ten-bar channel. Both references use the same mix of symbols as the breaks.

| Additional symbols | Deep candles | All bars | Comparable wide bars | Extra vs wide bars, 95% interval |
| --- | ---: | ---: | ---: | ---: |
| 61 shares daily | 2,148 / 6,357 (33.8%) | 24.0% | 32.1% | +1.7 points (−0.7 to +3.9) |
| 20 funds daily | 837 / 2,103 (39.8%) | 29.0% | 39.2% | +0.6 points (−4.9 to +6.0) |
| 10 perpetuals 15m | 16,922 / 42,270 (40.0%) | 25.7% | 35.9% | +4.2 points (+3.5 to +4.8) |
| 10 perpetuals 1h | 4,220 / 11,239 (37.5%) | 25.6% | 35.0% | +2.5 points (+0.9 to +4.1) |
| 10 perpetuals 4h | 1,088 / 2,790 (39.0%) | 25.8% | 34.2% | +4.8 points (+1.0 to +8.8) |
| 10 perpetuals daily | 160 / 428 (37.4%) | 24.9% | 33.6% | +3.8 points (−3.2 to +11.0) |

The narrower finding is a modest warning of larger moves on short crypto intervals. Most of the difference from an ordinary bar is already visible in the candle’s size. Direction remains uncertain.

Light candles identify the high or low that failed. On the 61 additional shares, 63.6% of daily turn levels survived five bars versus 63.1% for a fresh extreme with the same delay and at least a one-range retreat. On the ten additional hourly perpetuals the comparison was 57.0% versus 60.4%. A level holding and a profitable entry are different outcomes.

## Methods and limits

- **Fixed choices.** We kept the [prior decision rules](https://github.com/erclm/tradingview-scripts/blob/c0ea6207f4f9e17d5388f869a836de2ea06b4bef/crayon.pine), five-bar horizon, position clocks and costs. No ribbon filter, intrabar preview, stop, optimized exit or symbol-specific threshold. A two-bar turn becomes available only on its second close. A signal on bar i uses opens i+1 and i+6. A later signal at i+5 can enter on the first exit. Six future bars must exist inside the sample. The delay check uses opens i+2 and i+7 where available.
- **Equities.** [Yahoo Finance](https://finance.yahoo.com/quote/QQQ/history/) quoted daily OHLC determines events. Returns use opens scaled by each day’s adjusted close divided by its quoted close. Weeks end Friday. The original MMC listing is now [MRSH](https://www.marsh.com/en/corp/about/news/marsh-mclennan-to-change-nyse-symbol-to-mrsh.html). These are actual shares and funds, including listed NVDA. The only daily stock trade with an adjustment factor change above 1,000 log bp crossed [Danaher’s 2016 spinoff](https://investors.danaher.com/2016-07-02-Danaher-Corporation-Completes-Separation-of-Fortive-Corporation). Excluding it gave +4.59 bp. Using quoted opens throughout gave +4.55 bp. The original test retains the observation.
- **Perpetuals.** [Binance USD-M archives](https://github.com/binance/binance-public-data) supply continuous 15-minute candles and funding. Use complete UTC bins and Monday weeks. Sum [funding rates](https://www.binance.com/en/support/faq/detail/360033525031) strictly after entry through exit, charging positive rates to longs and crediting shorts. Monthly checksums were verified. Contract histories can end early.
- **Costs.** Model 5 bp per side for shares and funds, 10 bp for perpetuals. These are assumptions for fees and execution friction. For direction s equal to +1 or −1, per-side cost c as a fraction and cumulative funding F, the net score in bp is `10000 × [s × (ln(exit / entry) − F) + 2 × ln(1 − c)]`. Inverting changes only s. The arithmetic check uses one unit of initial notional, charges on entry and exit values, and approximates funding using interval opens instead of mark prices. Actual funding, [short availability and borrow](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-51), slippage and fills can differ. Base results omit borrow, margin constraints, liquidation, taxes and market impact. An unbounded simulated short can lose more than its initial notional.
- **Uncertainty.** 4,000 synchronized calendar-block resamples use months for daily and intraday results and quarters for weekly. All instruments in a block move together. In the additional movement check, each sample recomputes its reference rates. The intervals omit uncertainty from choosing the idea after seeing the original result. The added symbols are hand-selected, correlated and subject to survivorship bias. Earlier periods partly informed development. No sample constitutes a live forward test.
- **Verification.** PineTS and an independent implementation agreed on event codes and one- versus two-bar timing over 11,881,678 bars including warm-up across 637 symbol and interval combinations. The original ledger matched on all 255,913 eligible colors, including 142,949 selected turns. Separate runs of the scripts below agreed on 42 sets of counts, wins and paired means within 0.001 bp. The checks verify the calculations. Future profitability remains unknown.

## Reproduce the named examples

From the repository root, use Node.js 22 or later and Python 3.9 or later. Market data can be revised.

```sh
npm ci --ignore-scripts --prefix tests
npm test --prefix tests
npm run audit:equities --prefix tests
npm run audit:btc --prefix tests
npm run audit:eth --prefix tests
node tests/audit.mjs btc-audit 15
node tests/audit.mjs btc-audit 240
node tests/audit.mjs btc-audit 1440
```

Use the same intervals with `eth-audit` for ETH. Add `--json` to the Node commands for exact values. The equity check uses SPX, QQQ and NVDA on daily and weekly bars. Its JSON contains totals for each trade family. Divide `inverseTotalBp` by `n` for the mean. The crypto output includes the mean directly as `inverseBp`. The wider study used a separate archive of 201 equity series and 47 perpetuals. Vendor data is excluded from this repository.
