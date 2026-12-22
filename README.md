# Cold Ribbon and BTC Turns

For Bitcoin, pair [**Cold Ribbon**](cold-ribbon.pine) with [**BTC Turns**](btc-turns.pine). The ribbon shows the trend. A small rose dot above price marks a rejected high. A mint dot below marks a reclaimed low. Use standard candles on a chart with BTC or XBT as the base currency. Other symbols stay blank.

Paste [btc-turns.pine](btc-turns.pine) into a new TradingView indicator, save it and add it to the chart. Use one dot indicator at a time. The dot appears on the candle that confirmed the reaction. Open the Data Window for the tested level, decision price and UTC time. A higher high breaks a red level. A lower low breaks a green one. The dots remain visible either way.

**Start with 15m for local levels or 4h for larger swings.** In the recent [Bitcoin replay](BTC-TURNS.md), 15m had fewer broken levels than 5m. Both marked the December 5 low 2.76% into the rebound. Standard daily confirmation came 13.74% up. Early daily watches are optional and off by default. Trading every dot lost money after costs on all four intervals in the recent sample. Neither 5m nor 15m showed a clear improvement in level survival over [similar bounces without a dot](BTC-TURNS.md#does-the-dot-add-information-beyond-the-bounce).

## Published Auto indicators

[**Cold Ribbon Auto**](https://www.tradingview.com/script/GgZ63j90-Cold-Ribbon-Auto-EMA-and-Hull-Trend-Regimes/) shows the trend on the chart you are looking at. [**Crayon Auto**](https://www.tradingview.com/script/hmv2KitZ-Crayon-Auto-Candle-Rejections-and-Confirmed-Swings/) puts one small dot at a rejected high or a reclaimed low. Both work over the price chart. Candle colors stay yours.

### Quick start for the Auto pair

Favorite both open-source scripts on TradingView and add them from **Indicators → Favorites** on any layout. Use standard candles and leave **Market** on **Auto**. For a personal copy, paste [cold-ribbon.pine](cold-ribbon.pine) and [crayon.pine](crayon.pine) into separate [Pine Editor](https://www.tradingview.com/support/solutions/43000763320-how-to-work-with-pine-editor/) indicators.

If an older layout still colors the candles, [update the study](https://www.tradingview.com/support/solutions/43000746752-how-to-apply-an-older-version-of-an-indicator-to-the-chart/) and check **Regime mode → Structure** and **Show → Turns**. Each chart uses its own interval. A 15-minute downswing can sit inside a weekly uptrend.

### Read the colors

| What you see | What happened |
| --- | --- |
| **Teal** or **rose** ribbon | The established direction is up or down. |
| **Full** fill | The swing, moving averages and price agree. Price has held clear on two closes. |
| **Faded** fill | The trend is still intact, but a retest or weaker alignment has taken away the full color. |
| **Outline only** | The faster swing has reversed. The old direction is under challenge. |
| **Gray** | Price crossed an established range repeatedly. Its boundaries are in the Data Window. |
| **Rose dot above** | A rally reached a fresh high and reversed. A higher high invalidates that rejection. |
| **Mint dot below** | A decline reached a fresh low and bounced. A lower low invalidates that recovery. |

A rose dot over a strong teal band marks a local setback. A hollow teal band means the faster swing has already broken down. A rose band means the wider direction has changed too. These events can occur separately or on the same close. A strong move can skip the outline entirely.

**What the evidence supports** · The ribbon distinguishes a routine fade from a structural challenge. Dots identify levels to watch. [The replay and after-cost comparisons](DECISIONS.md) found no consistent profit from trading every color change, every dot or its inverse.

### Timing

**Cold Ribbon** compares the close with the preceding trailing level. A confirmed range break can also set the swing. Structure can change direction on that same close. When a marginal break has yet to qualify, the fill disappears immediately. Choose **Swing** to follow every faster reversal. The edges move while the candle is open. Structure changes color on a close.

**Crayon** confirms on the extreme candle or the next candle. It never puts a later decision on an earlier bar. The dot sits slightly beyond the wick price on the decision bar. **Event level** and **Bars since wick** in the Data Window show the exact level and delay. **Preview the open candle** adds a faint provisional dot that can disappear. It starts off. [Open candles can change](https://www.tradingview.com/pine-script-docs/concepts/repainting/).

<details>
<summary>How a band changes</summary>

The swing trails closing price by three 14-bar average true ranges (ATR). A close beyond the previous trail turns the swing. A touch holds it. The trail ratchets in its current direction. After warmup, Structure takes that direction when any one of these tests passes.

1. The close, fast EMA and slow EMA are in order from highest to lowest for up, or lowest to highest for down.
2. The close is at least one previous ATR beyond the slow EMA in the swing direction.
3. The move from the previous close covers at least three previous ATRs in the swing direction.

The prior range keeps a shock from raising its own threshold. Before the slow average warms up, direction follows the swing. EMA lengths default to 12 and 25. The visible edges blend EMA and Hull smoothing. On stocks, funds, indices and depositary receipts the edge speed increases when price takes a more direct path. Crypto uses fixed base lengths. The raw EMAs govern the order and distance tests.

A candidate range needs 25 previous closes spanning at least three prior ATRs. Price must alternate between the outer quarters at least three times counting the first visit. The bounds then freeze. A later traverse must reach the other outer quarter before gray appears. A close outside ends gray immediately. Without another traverse within 25 bars the range expires. A simple pullback cannot start gray.

</details>

<details>
<summary>How a dot qualifies</summary>

A high must exceed all ten previous highs after a rise of at least three prior ATRs from a low in that window. Price must close at least one prior ATR below the high on that candle or the next. On the next candle the close must also break below the first candle’s low. Reverse these tests for a low.

The ATR is fixed before the extreme. A newer extreme replaces the old candidate and has to qualify independently. A repeat needs a new leg after the previous same-side signal, starting no earlier than its close. A collision cancels both sides. The same rules apply on stock and crypto charts. A dot can miss a turn, and several lows can fail in a falling market.

</details>

### Optional alerts for the Auto pair

- **Trend challenged** fires at the start of an outline. **Bull Regime Started** and **Bear Regime Started** track the direction. **Range established** announces gray. The named local conditions use the chart interval.
- **Swing high rejected** and **Swing low reclaimed** include the level and lag. Previews never alert.
- **Any alert() function call** combines the two directions for each script separately. On Cold Ribbon the optional **Daily filter for starts** limits combined intraday starts to the first match with each previous completed daily EMA phase. It defaults to Off and leaves the band and named conditions unchanged.

[TradingView saves an alert snapshot](https://www.tradingview.com/pine-script-docs/concepts/alerts/). Recreate an alert to adopt new code or inputs. Neither study places orders.

**Earlier displays** · Cold Ribbon retains Swing, Steady and Classic. Crayon retains Pressure for volatility reviews and All events for candle turns and breaks. [Earlier settings](https://github.com/erclm/tradingview-scripts/blob/719a799d49238848681a265ae42ef4db3366f55a/README.md) and [the original inversion test](INVERSE.md) remain available.

## Other studies

- [Rolling VWAP](single-rvwap.pine)
- [Multi-timeframe rolling VWAP](multi-vwap.pine)

## Credits

Cold Ribbon is an original implementation inspired by Hull Suite by InSilico (Hull-style smoothing) and Trader XO Macro Trend Scanner by btc_charlie (EMA regime logic). Cold Ribbon, Crayon and BTC Turns use Pine Script v6 and the Mozilla Public License 2.0.
