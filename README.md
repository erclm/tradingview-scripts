# Cold Ribbon and Crayon

[**Cold Ribbon Auto**](https://www.tradingview.com/script/GgZ63j90-Cold-Ribbon-Auto-EMA-and-Hull-Trend-Regimes/) shows the market’s direction in one band. [**Crayon Auto**](https://www.tradingview.com/script/hmv2KitZ-Crayon-Auto-Candle-Rejections-and-Confirmed-Swings/) colors candles where price crossed a level and either lost it or closed strongly beyond it.

## Quick start

Add both open-source studies to Favorites on TradingView, then choose them under **Indicators → Favorites** on any layout. Use standard candles and leave **Market** on **Auto**. To edit a copy, paste [cold-ribbon.pine](cold-ribbon.pine) and [crayon.pine](crayon.pine) into separate [Pine Editor](https://www.tradingview.com/support/solutions/43000763320-how-to-work-with-pine-editor/) indicators.

- **Stocks** · Try the weekly band for context and daily candles for individual events. Use the actual equity or fund listing.
- **Crypto** · Start on 1h or 4h. Daily gives a wider view. The same percentage of colored candles on 15m produces roughly four times as many interruptions as 1h.
- **Older layouts** · Yellow belongs to a previous release. Check for [Update available](https://www.tradingview.com/support/solutions/43000746752-how-to-apply-an-older-version-of-an-indicator-to-the-chart/) or add the current version. The latest release notes supersede older descriptions.

## Read the colors

| Crayon candle | What happened | What to check next |
| --- | --- | --- |
| **Pink** | Price took a recent high and failed to hold above it. | Does price stay below the rejected high? |
| **Mint** | Price undercut a recent low and recovered it. | Does price stay above the reclaimed low? |
| **Blue** | A wide candle closed strongly above the previous ten highs. | Does the old ceiling hold on a pullback? |
| **Orange** | A wide candle closed strongly below the previous ten lows. | Does the old floor hold as resistance on a bounce? |

**Pale body and colored outline** means the open candle qualifies right now. Its color can change or disappear. **Solid color** means the condition held at the close. Other bars keep their native appearance. Switch off **Preview the open candle** for closed events only, or **Include strong range breaks** for pink and mint alone.

| Cold Ribbon | How to read it |
| --- | --- |
| **Sage** | Upward bias. |
| **Rose** | Downward bias. |
| **Gray** | No clear direction. |
| **Violet** | Price crossed a defined range and returned. |

A faint directional band means weaker agreement. Edges follow the live price. In the default **Steady** mode, the color changes on a closed bar. The band edges are moving averages. The actual range boundaries stay fixed and are available in TradingView’s built-in Data Window.

A **mint candle in a rose band** means a local low was reclaimed while the wider direction was still down. Both can be true. A later break of that low invalidates the level. [Historical checks](EVIDENCE.md) found no reliable profit from automatically buying mint or selling pink.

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

A break requires a true range including gaps of at least 1.5 times typical, a close outside the previous ten bars and a finish in the outer third in that direction. A turn takes priority. Each displayed color then sits out five bars independently.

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

In Steady mode a violet range takes precedence. The previous 25 closes must span at least three prior ATRs and visit one outer quarter, the other, then the first again. The current close must stay inside. The bounds freeze until a close escapes or 25 bars pass. Used visits cannot start another range. Gray alone implies no defined boundaries.

</details>

## Optional alerts

Choose **Any alert() function call** for the four Crayon colors or for Cold Ribbon starts in either direction. Each script sends at most one combined alert per closed candle. Named conditions provide individual events.

- **Crayon** offers failed rallies, failed selloffs, breaks and follow-through. For a one-bar turn, follow-through has three closes to cross the other end of the candle. A close beyond the failed extreme cancels the watch. Two-bar turns already have follow-through at confirmation.
- **Cold Ribbon** offers starts, impulses, retests and range escapes. Resuming the same direction after neutral bars does not repeat a Steady local start. **Daily filter for starts** defaults to Off. On qualifying intraday charts, it limits combined starts to the first entry aligned with the [previous completed daily EMA order](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/#avoiding-repainting) per daily phase. Local colors and local named alerts stay independent.

[TradingView alerts save a snapshot](https://www.tradingview.com/pine-script-docs/faq/alerts/). Recreate an existing alert to adopt new code or settings. Neither study places orders.

## Other studies

- [Rolling VWAP](single-rvwap.pine)
- [Multi-timeframe rolling VWAP](multi-vwap.pine)

## Credits

Cold Ribbon is an original implementation inspired by Hull Suite by InSilico (Hull-style smoothing) and Trader XO Macro Trend Scanner by btc_charlie (EMA regime logic). Both files use Pine Script v6 and the Mozilla Public License 2.0.
