# Cold Ribbon and Crayon

[**Cold Ribbon Auto**](https://www.tradingview.com/script/GgZ63j90-Cold-Ribbon-Auto-EMA-and-Hull-Trend-Regimes/) shows the market’s direction in one band. [**Crayon Auto**](https://www.tradingview.com/script/hmv2KitZ-Crayon-Auto-Candle-Rejections-and-Confirmed-Swings/) colors candles where price crossed a level and either lost it or closed strongly beyond it.

## Quick start

Add both open-source studies to Favorites on TradingView, then choose them under **Indicators → Favorites** on any layout. Use standard candles and leave **Market** on **Auto**. To edit a copy, paste [cold-ribbon.pine](cold-ribbon.pine) and [crayon.pine](crayon.pine) into separate [Pine Editor](https://www.tradingview.com/support/solutions/43000763320-how-to-work-with-pine-editor/) indicators.

- **Stocks** · Try the weekly band for context and daily candles for individual events. Use the actual equity or fund listing.
- **Crypto** · Start on 1h or 4h. Daily gives a wider view. The same percentage of colored candles on 15m produces roughly four times as many interruptions as 1h.
- **Older layouts** · Yellow, blue, orange and violet were used in earlier releases. The current default palette is **Teal / Rose**. Check for [Update available](https://www.tradingview.com/support/solutions/43000746752-how-to-apply-an-older-version-of-an-indicator-to-the-chart/) or add the current version. The latest release notes supersede older descriptions.

## Read the colors

**Teal marks upward price action. Rose marks downward price action.** The shade tells you what happened at a level.

| Candle | Teal | Rose |
| --- | --- | --- |
| **Light** · turn | Broke below a recent low and came back above it | Broke above a recent high and fell back below it |
| **Deep** · break | Closed strongly above the previous ten highs | Closed strongly below the previous ten lows |

**Hollow** means the candle is still forming. Its outline can change or disappear. **Filled** means it closed with the event intact. Ordinary candles keep their chart colors. Turn off **Preview the open candle** for closed events only, or **Include strong range breaks** for turns only.

**Cold Ribbon** gives the wider direction. A stronger tint means the trend measures agree. Faint gray means chop. Denser gray means price crossed a defined range and returned. The moving edges track price. The range boundaries stay fixed and appear in the Data Window. In **Steady** mode the tint waits for a close.

**Example** · A light rose candle over a teal ribbon means a rally failed at a high while the wider trend was still up. Watch that high. If price takes it out, the rejection failed. A deep rose candle means price has already broken down through the recent floor.

The shades describe the last move. They do not rank confidence. [Testing both trade directions](INVERSE.md) found no reliable profit from trading every turn or flipping every turn. [Timing and level checks](EVIDENCE.md) show how much of the move had often passed by confirmation.

## Crayon

<details>
<summary>How a candle qualifies</summary>

Crayon needs ten earlier bars with meaningful movement. It ignores volume and works on indices. The displayed level is available under **Event level** in the Data Window.

| Auto feed | Recent extreme | Typical range |
| --- | --- | --- |
| Stock, fund, index or depositary receipt | Previous 5 highs or lows | Mean of the prior 10 true ranges |
| Crypto or other feed | Previous 10 highs or lows | Median of the prior 10 true ranges |

A high rejection trades above the recent high, closes back below that level, finishes in the bottom third and travels at least one typical range from the new high to the close. Other than on stock-profile feeds, a wick spanning at least half the candle can substitute for the distance test if the candle spans at least half a typical range. Reclaimed lows reverse these tests.

If the first candle failed to qualify, the next candle has one chance. It must leave the extreme intact, close through the other end of the first candle and back through the original level, finish in the opposite third and be at least one typical range from the extreme. Only this second candle gets color. **Two-bar turn** in the Data Window identifies these cases.

A break requires a true range including gaps of at least 1.5 times typical, a close outside the previous ten bars and a finish in the outer third in that direction. A turn takes priority. Each event type then sits out five bars independently.

Set **Market** manually if the feed is classified differently from what you intend. Auto reads the feed type. A crypto perpetual named after a stock can therefore behave differently from the share listing.

</details>

## Cold Ribbon

<details>
<summary>Band, chop and range calculations</summary>

Both edges use 12 and 25 bars by default. Each blends an exponential average with Hull smoothing. The Stock Swing profile in Steady mode measures the absolute net change over the fast length divided by the sum of the absolute changes. When travel is direct, both edges respond faster. The speed factor ranges from 1 to 3. The smoothing weight is twice the factor divided by length plus factor, capped at 1.

Stock direction starts with nonzero 13-bar movement after ATR warms up. A three-ATR threshold trails closes, only moving in the current direction until a close crosses it. An opposing close changes the bias. EMA order, slope and spread determine the tint. Two low-efficiency closes with weak confirmation or narrow spread fade the band to gray. Two clear closes or a direction flip restore direction.

Crypto keeps fixed EMA lengths. Direction requires EMA order, slope and separation to agree for two closes. A slope pause can keep the state, but crossing the averages or contracting below 60% of the minimum spread clears it. **Classic** restores the fixed-speed display and the original single-close test.

| Auto confirmation | Minimum spread in ATR | Closes |
| --- | ---: | ---: |
| Crypto through 15m | 0.22 | 2 |
| Crypto over 15m through 1h | 0.20 | 2 |
| Crypto over 1h | 0.18 | 2 |
| Stock Swing below weekly | 0.20 | 2 |
| Stock Swing weekly and above | 0.18 | 1 |

In Steady mode the denser gray range takes precedence. The previous 25 closes must span at least three prior ATRs and visit one outer quarter, the other, then the first again. The current close must stay inside. The bounds freeze until a close escapes or 25 bars pass. Used visits cannot start another range. Faint gray has no defined boundaries.

</details>

## Optional alerts

Choose **Any alert() function call** for the four Crayon events or for Cold Ribbon starts in either direction. Each script sends at most one combined alert per closed candle. Named conditions provide individual events.

- **Crayon** offers failed rallies, failed selloffs, breaks and follow-through. For a one-bar turn, follow-through has three closes to cross the other end of the candle. A close beyond the failed extreme cancels the watch. Two-bar turns already have follow-through at confirmation.
- **Cold Ribbon** offers starts, impulses, retests and range escapes. Resuming the same direction after neutral bars does not repeat a Steady local start. **Daily filter for starts** defaults to Off. On qualifying intraday charts, it limits combined starts to the first entry aligned with the [previous completed daily EMA order](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/#avoiding-repainting) per daily phase. Local colors and local named alerts stay independent.

[TradingView alerts save a snapshot](https://www.tradingview.com/pine-script-docs/faq/alerts/). Recreate an existing alert to adopt new code or settings. Neither study places orders.

## Other studies

- [Rolling VWAP](single-rvwap.pine)
- [Multi-timeframe rolling VWAP](multi-vwap.pine)

## Credits

Cold Ribbon is an original implementation inspired by Hull Suite by InSilico (Hull-style smoothing) and Trader XO Macro Trend Scanner by btc_charlie (EMA regime logic). Both files use Pine Script v6 and the Mozilla Public License 2.0.
