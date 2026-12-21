# TradingView scripts

[**Cold Ribbon**](cold-ribbon.pine) shows the trend with two Hull-smoothed EMA edges. [**Crayon**](crayon.pine) marks candle rejections, confirmed swings and breaks of the most recent swing levels. Both are standalone Pine Script v6 overlays.

## Quick start

1. Open a standard candlestick chart and the [Pine Editor](https://www.tradingview.com/support/solutions/43000763320-how-to-work-with-pine-editor/). Paste each file into its **own** new indicator, save it and select **Add to chart**.
2. Leave **Market** on **Auto** in both scripts if you switch between symbols. For stocks, start on **1D** and use **1W** for a wider view. For crypto, start on **4h** and switch to **1h** or **15m** for detail, or **1D** for a wider view. Each chart uses its own candles.
3. To mark the top and bottom of **every** candle, set Crayon’s **Every candle** to **High / low** or **Body edges**. Leave it off to highlight only rejections and swings.

Auto selects **Stock Swing** for stocks, funds, indices and depositary receipts, **Crypto** for crypto symbols, and balanced defaults for other feeds. Set **Market** explicitly if your data provider classifies a symbol differently.

## Cold Ribbon

The ribbon keeps the original 12/25 EMA pair, automatic Hull smoothing and six palettes. Its edges follow the live price. Markers, alerts and the **Trend state** output wait for the candle to close.

- **Steady** starts a trend when EMA direction and ribbon slope agree for the required closes with enough separation. A brief slope reversal fades the band. The trend ends when the EMAs meet or cross, or their separation falls below 60% of the entry threshold. A faint band is neutral. Color still shows which EMA is on top.
- **Classic** restores the original constant opacity, 0.18 ATR default and single-bar slope test. It keeps the four original closed-bar alert conditions.
- **Markers** defaults to **Off**. A circle starts a regime. A triangle marks a close through the outer edge while the EMA spread expands. A diamond marks a wick touching the band with the body still outside after a full candle clear of the band. When a circle and triangle coincide, **All** shows the circle. Both alert conditions remain available.

Enable **Show last close summary** for the active profile, trend age and spread. In the Data Window, **Trend state** is +1 for bull, 0 for neutral and −1 for bear.

## Crayon

| Mark | What it means | When it appears |
| --- | --- | --- |
| Coral stroke at the high | A large upper wick swept a recent high, closed back below it and finished in the lower half of the candle. | At that candle’s close |
| Teal stroke at the low | A large lower wick swept a recent low, closed back above it and finished in the upper half. | At that candle’s close |
| G | A daily stock opened at least 0.15 prior ATR beyond a recent extreme, then closed back through it in the opposite half. The minimum range still applies. | At that candle’s close, even with a short wick |
| Dot at a swing price | The high or low held through the required later candles. Equal extremes use the last touch. | On the confirmation candle, never shifted back |
| Dotted level | Latest confirmed high or low. A newer swing of the same kind replaces it. | From confirmation until replacement or a close through the level |

Switch **Swing marks** to **Structure** for higher, lower and equal highs and lows (HH, LH, EH, HL, LL, EL). The first of each kind is H or L. **Mark closing breaks** adds a cross at the broken price. A wick alone cannot break a level.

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

## Alerts

Choose **Any alert() function call** for either direction of a Cold Ribbon trend start or either side of a Crayon rejection, including failed gaps. Each script sends at most one combined alert per closed candle. For specific events, use a named condition with **Once Per Bar Close**. Hiding markers does not disable alerts.

Recreate existing alerts after changing scripts, settings or timeframes. [TradingView saves a copy of the alert configuration when you create it.](https://www.tradingview.com/pine-script-docs/faq/alerts/)

## Other studies

- [Rolling VWAP](single-rvwap.pine)
- [Multi-timeframe rolling VWAP](multi-vwap.pine)

## Credits

Cold Ribbon is an original implementation inspired by Hull Suite by InSilico (Hull-style smoothing) and Trader XO Macro Trend Scanner by btc_charlie (EMA regime logic).
