# BTC Turns · timing and false signals

[BTC Turns](btc-turns.pine) marks two things on standard BTC or XBT candles. **Rose above** means a high was rejected. A higher high breaks it. **Mint below** means a low was reclaimed. A lower low breaks it. A second dot needs its own evidence. The study never forces an opposite color, moves a decision back to the wick or erases a broken level.

**For local levels, start with 15m.** It caught the December 5 low and December 20 high at the same time as 5m, with fewer broken levels across the recent replay. For wider swings, use 4h. Keep [Cold Ribbon](cold-ribbon.pine) for the trend. There are no price labels, panels, candle overrides or orders.

**The price beside a dot is the level under test.** The price available when the dot appeared can be far away. The Data Window shows **Tested price**, **Decision price**, **Decision UTC (HHMM)**, **Bars since extreme** and **Early watch**. A normal dot confirms at the close. The position on the price axis uses a small gap for visibility. The chart time axis labels the candle by its opening time.

## Where the red went

On Binance BTCUSDT perpetual, the 4h chart marked **43,780** at the December 18, 2026 16:00 UTC close. The next rally reached **47,450** on December 20, just 20.60 short of the previous eight-bar high of 47,470.60. [Version 2](BTC-TURNS-V2.md) needed a new high and missed the rejection.

The update also checks for a failed retest. BTC cleared all eight previous closes, including the highest at 47,232. It then gave back 1,089.30, more than the previous average range of 883.78. The rose dot appeared on the **12:00–16:00 UTC candle**, at its close of **46,360.70**. The 15m chart showed more of the sequence.

| Dec 20 UTC | 15m dot | Tested price | Decision close |
| --- | --- | ---: | ---: |
| 13:15 | Rejected high | 47,450.00 | 47,081.10 |
| 14:15 | Reclaimed low | 45,866.20 | 46,490.40 |
| 19:15 | Lower high rejected | 46,982.60 | 46,856.00 |

The last high held for the next hour. A simulated short from 46,906.40 at 19:20 to 46,866.10 an hour later gained only 0.086% before costs. That was too little to cover the assumed 0.20% round trip. A **failed** example is the 47,400 high at 07:45 on December 19. Price broke it in the 08:05 five-minute candle. The original dot stayed put.

## How early was the low?

The first five-minute candle to touch **40,797.10** opened on December 5 at 13:05 UTC. The times below show when the information became available. The last column uses the delayed opening quote from the replay. An actual fill could differ.

| Chart | Decision UTC | Decision price | Already bounced | Modeled entry quote |
| --- | --- | ---: | ---: | ---: |
| 5m and 15m | Dec 5, 13:30 | 41,921.30 | 2.76% | 41,569.40 |
| 4h | Dec 5, 16:00 | 42,245.70 | 3.55% | 43,345.60 |
| 1D with early watches | Dec 5, 16:00 | 42,245.70 | 3.55% | 43,345.60 |
| 1D default, both versions | Dec 7, 00:00 | 46,403.60 | 13.74% | 46,175.20 |

The first 5m green at 41,714.20 had survived an hour, then failed. The second low broke that price and recovered it on a close. The old cooldown blocked the second attempt. The new rule allows one such retest. A nearby failure on 4h was the December 8 high of 48,146.90. It broke the next morning.

The [December decisions](tests/results/btc-december.csv) are selected examples from December 1–21, 2026. They helped diagnose the rules and are excluded from every return table below.

## A level can hold while a trade loses

Binance BTCUSDT USDⓈ-M perpetual, January 2025 through November 2026 UTC. A level holds if there is no strictly worse wick in the indicated window following the **decision**. A second measure asks how often price moved far enough **from a delayed entry** before breaking the level. It requires 0.5% within one hour on 5m and 15m, 2% in 24 hours on 4h, or 5% in seven days on 1D. A breach before entry or on the same five-minute candle as a first target counts against it.

| Chart | Dots | Held | Broke | Reached move before break | Median distance already gone |
| --- | ---: | ---: | ---: | ---: | ---: |
| 5m v2 | 168 | 112 (66.7%) | 56 | 71 | 0.70% |
| 5m updated | 244 | 172 (70.5%) | 72 | 100 | 0.71% |
| 15m v2 | 239 | 193 (80.8%) | 46 | 101 | 0.84% |
| 15m updated | 291 | 238 (81.8%) | 53 | 123 | 0.87% |
| 4h v2 | 143 | 105 (73.4%) | 38 | 38 | 1.99% |
| 4h updated | 245 | 174 (71.0%) | 71 | 68 | 1.89% |
| 1D default, both | 40 | 25 (62.5%) | 15 | 12 | 4.63% |
| 1D including watches | 47 | 26 (55.3%) | 21 | 13 | 4.51% |

- **5m** picked up 60 more holds and 16 more breaks. Of 153 identical levels shared with v2, 152 appeared at the same time and one earlier. Median time from the start of the five-minute wick candle stayed at five minutes. **95 of the 172 holds still lost money** in the fixed-time trade test.
- **15m** had 53 breaks, compared with 72 on 5m. Median time was 15 minutes. It found 163 of 1,334 larger turns, up from 133. Most swings still went unmarked.
- **4h** found 39 of 70 larger turns, up from 22. It also had 33 more breaks. Median time increased from 230 to 315 minutes, despite slightly less price movement before the dot. The extra calls include slower confirmations.
- **1D** retains the old rule by default. Only **one of seven** early watches held a week in the recent data. Two broke before the day closed. Enabling watches locks the first watch in place and can suppress a later dot on that day or the next one.

### Does the dot add information beyond the bounce?

A large reversal has a head start on holding the level. The [matched comparison](tests/results/btc-matched.csv) tests this by looking for similar price reactions that had no dot. It uses the recent window only. Each row below compares the same subset of marked decisions against its matches.

| Chart | Matched dots | Held with dot | Held without dot | Reached move with dot | Reached move without dot | Net with dot | Net without dot |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5m | 208 / 244 | 67.3% | 70.4% | 39.9% | 42.9% | −0.248% | −0.117% |
| 15m | 214 / 291 | 79.0% | 75.5% | 37.4% | 40.8% | −0.176% | −0.229% |

**Neither chart showed a clear improvement in level survival over a similar bounce.** The 5m difference was −3.0 percentage points with a descriptive 95% interval of −7.6 to +0.7. The 15m difference was +3.5 points with an interval of −4.2 to +10.9. Both had fewer additional 0.5% moves before a breach from the delayed entry than their controls.

The [matching code](tests/btc-matched.mjs) starts with a new one-hour high or low that stayed intact until the comparison close. It requires the same year, side, chart interval, elapsed bars and five-minute wick timing, at least a day apart. It selects up to three neighbors using Euclidean distance in the logarithms of percentage reversal, prior ATR as a fraction of price and percentage distance from the opposite eight-hour extreme. No feature ratio may exceed 1.25 in either direction. Matching uses no subsequent price outcomes.

There were 394 distinct controls on 5m and 438 on 15m. Each matched dot gets equal weight. The median ratio of the marked reversal to its controls was 1.029 and 1.041, respectively. Controls can come from later dates in the same year and can be reused. Intervals resample months of marked decisions and ignore shared controls. This is a retrospective diagnostic. It cannot estimate outcomes for unmatched dots or prove that a signal caused a difference.

### What if every dot is traded?

Long after lows and short after highs. The inverse changes direction at the same prices and still pays both fills. The simulation uses one unit of unleveraged exposure per decision. All figures are arithmetic mean returns per trade except the win rate and the interval around the mean.

| Chart | Wins after costs | Mean net | 95% interval | Inverse net | Half costs | Stop at breach |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 5m v2 | 36.3% | −0.176% | −0.277 to −0.083% | −0.224% | −0.076% | −0.201% |
| 5m updated | 36.1% | −0.207% | −0.312 to −0.127% | −0.193% | −0.107% | −0.183% |
| 15m updated | 33.3% | −0.160% | −0.225 to −0.092% | −0.240% | −0.060% | −0.153% |
| 4h updated | 44.9% | −0.194% | −0.399 to +0.008% | −0.206% | −0.094% | −0.195% |
| 1D default | 45.0% | −0.401% | −2.199 to +1.076% | +0.002% | −0.301% | −0.284% |
| 1D including watches | 40.4% | −1.063% | −2.599 to +0.440% | +0.665% | −0.964% | −0.522% |

**No reliable trading edge emerged.** In the full January 2020–November 2026 history, mean net was −0.229% on 5m, −0.211% on 15m, −0.318% on 4h and +0.360% on standard daily. The daily inverse including watches went from −0.636% in the full sample to +0.665% in the recent one. Switching the side after seeing that result would introduce selection bias.

Entry is the opening quote five minutes after a 5m or 15m decision and one hour after a 4h or daily decision. The exit is one hour, 24 hours or seven days **after entry**, respectively. Each fill costs an assumed 0.10% of its notional including slippage. Historical funding after entry through exit uses the contract open at settlement as a proxy for the mark. Fills require nonzero volume. The stop check skips levels already invalid at entry and exits at the first breach at the tested price or a worse opening quote on a gap. Slippage may be larger. The [full results](tests/results/btc-timing.csv) also skip overlapping trades in a separate comparison.

Intervals use 4,000 resamples of complete calendar months, grouping trades by decision month. Signals can overlap and the intervals ignore model selection. The calendar splits are 2020–23 for design, 2024 for comparison and January 2025 through November 2026 for recent reporting. The recent data was inspected in this and earlier work. All estimates are retrospective. Feed differences, candle boundaries and history length can change the results.

## How a dot qualifies

The rules below describe a high. Reverse them for a low. ATR means 14-bar average true range measured before the extreme. The same formula applies at all price levels.

- **Short charts.** A new eight-hour high must follow a rise of at least two ATRs and 2%. The close must give back at least one ATR and 0.5% and fall below the highest close in the first six hours of that range. A two-ATR retreat below the previous close also qualifies. An exceptional candle at least four ATRs wide can reject even with a positive close if it gives back two ATRs and a third of its range, subject to the same 0.5% minimum. An intact high gets a second chance on the next close through its low and the original close reference, or on a continuing reversal of the exceptional spike.
- **5m through 15m.** Repeated same-side calls normally rest for eight hours. A level that held for an hour before a close through it can produce one new dot if a fresh extreme clears it materially and price returns within an hour of that break. A lower high after a marked low can also qualify. It must travel 2% and four ATRs, sweep the four-hour high by half an ATR, close back inside giving up at least half the candle, and remain intact with a second close inside 30 minutes from the wick candle's open.
- **Multi-hour charts.** When eight bars cover at least a day, a new four-bar high below or at the eight-bar high can reject above all eight prior closes. It must close back below the highest close with the normal retreat and a material rise over the preceding 16 bars. A four-ATR advance that breaks an established high and immediately closes back inside can qualify with half an ATR and 0.5% of retreat. A three-ATR advance gets up to two closes to clear the entire extreme bar if the level survives.
- **Daily.** A new seven-day high following a two-ATR rise needs a half-ATR retreat below both previous closes, or a 1.5-ATR retreat on the extreme day. An intact high gets one more close through the low of the extreme day with the original minimum retreat.
- **Other clocks.** The intraday range uses eight hours rounded up to whole bars, bounded to 8–480 bars. Daily and higher intervals use seven chart bars. Consecutive dots and conflicting normal calls are suppressed. Only the four chart intervals in the tables were scored.

**Early daily watches** are off by default. When enabled on 1D, a previous day spanning at least two prior ATRs allows an earlier check. After an hourly close above the seven-day high, the first reclaim must hold for three consecutive completed hourly closes back inside, with a two-ATR leg and at least a third of an ATR of retreat. A lighter dot keeps the first level, time and price, even on a subsequent failure. [TradingView intrabar history](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/#requestsecurity_lower_tf) can be incomplete. A gap ends the scan. With no qualifying watch, the script uses the normal close rule.

Normal conditions are **BTC high rejected** and **BTC low reclaimed**. For an enabled daily watch the separate conditions are **BTC daily high watch** and **BTC daily low watch**. Use once per bar for an intraday daily watch. Waiting for the daily bar close delays delivery. [TradingView alerts](https://www.tradingview.com/pine-script-docs/concepts/alerts/) keep a snapshot of the code and settings from creation. Tests compare conditions to dots. Live notification delivery was not tested.

## Reproduce

The [data loader](tests/btc.py) checks archive hashes and timestamps against pinned manifests from [Binance public data](https://github.com/binance/binance-public-data). There are 727,488 native five-minute candles, 7,578 funding observations and a separate 6,048 December candles. Other intervals use UTC candle aggregation. The [PineTS replay](tests/btc-events.mjs) executes both sources in 30,000-bar blocks with up to 800 warmup bars and checks the actual plots, prices, UTC times and alert conditions.

The [scorer](tests/btc-timing.mjs) requires a full follow-up window and drops trades without an exit inside the period. It measures elapsed time from the opening of the first five-minute candle in the tested bar with the exact level. The true wick can be almost five minutes later. The **heldAndMoved** column uses the decision close, unlike **reachedBeforeBreak**, which uses the delayed entry. **heldAndLost** requires a holding level and a negative fixed-time net trade.

[Local turns](tests/btc-labels.mjs) must be unique highs or lows with the specified move on both sides over the scoring window. Larger turns require 1% over four hours on 5m and 15m, 5% over three days on 4h or 10% over 14 days on 1D. These labels use future data only when scoring. A hit requires the same chart bar, exact price and side. Since chart candles differ, even the 5m and 15m denominators can differ.

Run from the repository root with Node.js and Python 3.

```sh
cd tests
npm ci
npm run test:btc
npm run audit:btc-turns
npm test
node btc-timing.mjs --events > btc-timing-events.csv
node btc-matched.mjs
node btc-matched.mjs --pairs > btc-control-pairs.csv
node btc-timing.mjs --examples > btc-december-examples.csv
```

The event file includes every eligible recent decision, entry, exit and outcome. The pairs file links each short-chart decision to its individual controls, with blank control fields for unmatched decisions. The examples file contains the separate December levels and timestamps. For the original comparison with Crayon, see the [archived replay](BTC-TURNS-V2.md).
