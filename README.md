# TradingView scripts

| Open in TradingView | Pine v6 source | Read it as |
| --- | --- | --- |
| [Cold Ribbon Auto](https://www.tradingview.com/script/GgZ63j90-Cold-Ribbon-Auto-EMA-and-Hull-Trend-Regimes/) | [cold-ribbon.pine](cold-ribbon.pine) | A band for trend direction, persistence and compression |
| [Crayon Auto](https://www.tradingview.com/script/hmv2KitZ-Crayon-Auto-Candle-Rejections-and-Confirmed-Swings/) | [crayon.pine](crayon.pine) | Candle extremes, failed rallies and selloffs, follow-through and confirmed swings |

## Quick start

1. Open each publication above and add it to your favorites. On any standard candlestick chart, select both under **Indicators → Favorites**. To edit your own copies, paste each source into its own [Pine Editor](https://www.tradingview.com/support/solutions/43000763320-how-to-work-with-pine-editor/) indicator, save it and add it to the chart.
2. Leave both on **Auto** for a mixed watchlist. For stocks, start on **1D** and zoom out to **1W**. For crypto, start on **4h**. Use **15m** or **1h** for detail and **1D** for the wider view. Each candle must close on its own interval.
3. For a quiet layout, use **Steady** with Cold Ribbon’s **Markers** off. Keep Crayon on **Focus** with **High volatility** price tags. Hover a price to see what happened, what would confirm it and how often earlier failures on that chart preceded a large move.

Auto selects **Stock Swing** for stocks, funds, indices and depositary receipts, **Crypto** for crypto symbols and balanced defaults for other feeds. Override **Market** if your feed is classified differently.

## Cold Ribbon

The ribbon keeps the original 12/25 EMA pair, automatic Hull smoothing and six palettes. Its edges follow the live price. Markers, alerts and the **Trend state** output wait for the candle to close.

- **Steady** starts a trend when EMA direction and ribbon slope agree for the required closes with enough separation. A brief slope reversal fades the band. The trend ends when the EMAs meet or cross, or their separation falls below 60% of the entry threshold. A faint band is neutral. Color still shows which EMA is on top.
- **Classic** restores the original constant opacity, 0.18 ATR default and single-bar slope test. It keeps the four original closed-bar alert conditions.
- **Markers** defaults to **Off**. A circle starts a regime. A triangle marks a close through the outer edge while the EMA spread expands. A diamond marks a wick touching the band with the body still outside after a full candle clear of the band. When a circle and triangle coincide, **All** shows the circle. Both alert conditions remain available.

Enable **Show last close summary** for the active profile, trend age and spread. In the Data Window, **Trend state** is +1 for bull, 0 for neutral and −1 for bear.

**Daily filter for starts** defaults to Off. Choose **Crypto through 1h** or **All intraday** to accept just the first new local trend in the same direction as the last completed day’s EMA order. The match resets when the daily order changes. This changes start circles and the combined alert. The local band, individual local alerts and Trend state stay unchanged. Daily EMAs always use closing prices and can lag an intraday reversal by a session. The daily request uses [the previous confirmed value](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/#avoiding-repainting).

## Crayon

### What is known when

| On the chart | Meaning | Timing |
| --- | --- | --- |
| **Test ≥** or **Test ≤** | Minimum reach for a possible failure on the next candle. A touch alone is insufficient. | At the preceding close, when price approaches within one ATR during high volatility. Only the current guide is drawn. Past values remain in the Data Window. |
| Gold candle or short gold line | A high-volatility sweep could still fail on the second candle. | One close to confirm. Many expire. |
| Pink candle | A bounce in an established decline failed at a local high. | On the rejection close or the next close for a two-bar failure. |
| Mint candle | A pullback in an established rise failed at a local low. | Same test in reverse. |
| Bright price tag | Rejected price. By default this requires unusually large prior ATR relative to price. | On the confirmation bar, even when the price was set one candle earlier. |
| Short pink or mint line | Close through the other end of the rejection candle to confirm follow-through. | Up to three more closes. A close past the rejected extreme cancels the test. A two-bar signal already has follow-through. |
| Coral or teal stroke | A rejected upper or lower wick. | On the candle’s close. Focus requires a sweep, at least 55% wick, 1.25 prior ATR of range and a close in the opposite quarter, plus the active wick filters. |
| G | A daily stock gap of at least 0.15 prior ATR past a recent extreme closed back through it in the opposite half of the bar. | At the close. The range filter still applies, even with a short wick. |
| Dot | A swing held for the specified number of later candles. | Placed at the swing price on the confirmation bar. Ties use the last touch. |
| Dotted level | Latest confirmed high or low, including smaller swings. | Until a close through the level or a newer swing of that type. |

**Signal detail** defaults to **Focus**. It keeps only major swing dots at extremes of three sweep windows, with a close at least one prior ATR away, and skips redundant dots at rejections. **All** adds ordinary wicks and all dots. **Classic** uses only the original wick, gap and swing rules for rejections and structure. **Swing marks → Structure** compares all confirmed highs and lows. **Every candle → High / low** or **Body edges** adds fine guides to every closed candle. These guides have no alerts.

### Failed rallies and selloffs

For a rally, the prior 25 EMA must be at least one prior ATR below the 100 EMA and the latter must have fallen over six bars. The probe has to clear the last two highs, rebound 1.25 ATR from the prior 12-bar low and either reach the 25 EMA or follow a decline of four ATR from the high of bars 13–48 to that low.

- **One bar** requires a close below both the two-bar high and prior 100 EMA, a finish in the bottom 30%, at least 45% upper wick and a range of at least 0.75 prior ATR.
- **Two bars** allows a probe with a 20% upper wick. The next bar must avoid a higher high, close under the probe low and both original thresholds, finish in its bottom 30% and span at least one prior ATR from the probe high to its own low.
- A failed selloff reverses every test. The next five bars cannot repeat a failure on that side. The manual wick settings control the separate wick rules.

For price tags, **high volatility** means the last completed 14-bar ATR divided by price is at least 1.5 times the median of the preceding 500 readings, measured before the probe. It takes 514 completed bars to establish that comparison. The tooltip counts prior cases in both directions where any of the next 12 closes moved at least **Move in 12 bars (%)** from the next open, either way. It skips overlapping windows and uses only observations that finished before the tag. Counts depend on loaded history. Below 30 observations, treat the sample as small. The label limit retains up to 200 recent labels.

The optional **Show upside breaks above EMA 200** marks the first close through an active high above that EMA. A close at or below the EMA or through an active low ends the setup. **Mark closing breaks** shows crosses at all broken swing levels. **Show next sweep prices** draws the two wider wick thresholds separately from the nearby failure test.

### Optional link

In Crayon, set **Rejections** to **With trend** or **Against trend** and choose Cold Ribbon’s **Trend state** in **Cold Ribbon plot**. [Source inputs](https://www.tradingview.com/pine-script-docs/concepts/inputs/#source-input) pass the actual ribbon state, including your custom settings.

**With trend** keeps bottoms in bull trends and tops in bear trends. **Against trend** does the reverse. Both skip neutral bars and leave swings and breaks alone. **All** works without a ribbon.

## Profile defaults

Spread is the absolute EMA difference divided by 14-bar ATR. Crayon compares candle range with the **previous** 14-bar ATR and wick length with the candle’s own range. The swing columns count candles on each side of the extreme.

| Market and chart | Steady spread | Closes | Sweep lookback | Min wick | Min range | Swing before / after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Stock Swing · 1D | 0.20 ATR | 2 | 10 | 30% | 0.65 ATR | 6 / 2 |
| Stock Swing · 1W and above | 0.18 ATR | 1 | 8 | 35% | 0.75 ATR | 6 / 2 |
| Crypto · through 15m | 0.22 ATR | 2 | 16 | 40% | 0.90 ATR | 9 / 3 |
| Crypto · above 15m through 1h | 0.20 ATR | 2 | 12 | 35% | 0.85 ATR | 8 / 2 |
| Crypto · above 1h through 4h | 0.18 ATR | 2 | 9 | 35% | 0.80 ATR | 6 / 2 |
| Crypto · above 4h, including 1D | 0.18 ATR | 2 | 10 | 35% | 0.75 ATR | 6 / 2 |
| Other Stock Swing intervals | 0.20 ATR | 2 | 8 | 35% | 0.75 ATR | 6 / 2 |
| Balanced fallback | 0.18 ATR | 2 | 8 | 35% | 0.75 ATR | 6 / 2 |

The Data Window shows the values in use. Enable the override in either script to edit its manual defaults. If you choose an external source, its own live or historical revisions can affect the results.

## Alerts and checks

Use **Once Per Bar Close** for named alerts. Visibility controls do not disable the underlying alerts.

| Goal | Condition |
| --- | --- |
| Fewer notifications about exceptional candles | Crayon → **High-volatility failure** |
| Know a threshold in advance | **Rally test nearby** or **Selloff test nearby** on the first nearby bar |
| Check an early sweep that might expire | **High sweep watch** or **Low sweep watch** |
| Wait for a failed move or further confirmation | **Failed rally** / **Failed selloff** or **Downside follow-through** / **Upside follow-through** |
| Receive a message with the actual rejected price | Crayon → **Any alert() function call** covers both sides, including gaps and ordinary rejections under the chosen detail level. |
| Track trend starts | Cold Ribbon → **Any alert() function call** follows the daily filter. The named local starts always use chart time. |

Each combined alert sends at most once per closed candle. [TradingView stores a snapshot of an alert’s settings](https://www.tradingview.com/pine-script-docs/faq/alerts/). Recreate existing alerts after changing the script, interval or inputs.

**Check a signal** defaults to Off. Select a family to measure non-overlapping events from the next open to the open a fixed number of bars later. A new event may start when a previous window ends. The panel updates at a close. N counts observations whose exit occurred in the selected recent window. An asterisk marks fewer than 30 examples. Hit is the fraction with positive net signed log change. Net bp subtracts two modeled costs of 10 bp per side in crypto or 5 elsewhere unless overridden. One basis point is 0.01%. The last column compares that net average with gross chart drift in the indicated direction. The check excludes funding, borrowing, sizing and variable exits. Use standard candles.

[Replay and evidence](EVIDENCE.md) covers a timestamped example, false alarms, cost assumptions and the difference between movement risk and directional returns.

## Other studies

- [Rolling VWAP](single-rvwap.pine)
- [Multi-timeframe rolling VWAP](multi-vwap.pine)

## Credits

Cold Ribbon is an original implementation inspired by Hull Suite by InSilico (Hull-style smoothing) and Trader XO Macro Trend Scanner by btc_charlie (EMA regime logic).
