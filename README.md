# Cold Ribbon and Crayon

Two Pine Script v6 overlays for standard candles. Cold Ribbon shows the trend. Crayon colors unusual closes. Both run independently.

| Open in TradingView | Source | What appears on the chart |
| --- | --- | --- |
| [Cold Ribbon Auto](https://www.tradingview.com/script/GgZ63j90-Cold-Ribbon-Auto-EMA-and-Hull-Trend-Regimes/) | [cold-ribbon.pine](cold-ribbon.pine) | A single shaded band |
| [Crayon Auto](https://www.tradingview.com/script/hmv2KitZ-Crayon-Auto-Candle-Rejections-and-Confirmed-Swings/) | [crayon.pine](crayon.pine) | Color on the body, wick and outline of selected candles |

## Quick start

Add each public script to **Favorites**, then select both in **Indicators → Favorites** on any layout. To edit your own copies, paste each file into a separate [Pine Editor](https://www.tradingview.com/support/solutions/43000763320-how-to-work-with-pine-editor/) indicator.

Leave **Market** on **Auto**. Use daily charts for stock swings. For BTC, [start at 1h](EVIDENCE.md#comparing-15m-1h-and-4h-on-the-same-clock) for fewer interruptions than 15m. Check 4h and daily for the wider trend. Load at least 514 candles for Crayon's volatility baseline. A new listing can stay uncolored until it has enough history.

## Read the colors

| Color | Meaning |
| --- | --- |
| Sage or rose band | The fast EMA is above or below the slow EMA. Faint means no confirmed trend, medium means a pause and full color means the trend conditions agree. |
| Pink candle | A rally failed in a decline while volatility was already high. |
| Mint candle | A selloff failed in an uptrend while volatility was already high. |
| Gold candle | Range expanded abruptly. Further movement can go either way. |

All other candles keep the chart's colors. A rejection takes priority when two conditions coincide. The [historical checks](EVIDENCE.md) found stronger evidence for unusual movement than for profitable trade direction.

## Cold Ribbon

<details>
<summary>Band behavior and market defaults</summary>

The edges blend 12- and 25-period exponential moving averages with Hull smoothing. The edges track the live price. **Steady** changes the tint on closed candles. A trend starts when EMA order, band slope and minimum separation agree for consecutive closes. It persists through a slope pause and ends when the averages meet, cross or fall below 60% of the required separation. **Classic** keeps constant opacity and a one-close slope test.

| Auto profile | Minimum spread in ATR | Closes | Crayon context in bars |
| --- | ---: | ---: | ---: |
| Crypto through 15m | 0.22 | 2 | 16 |
| Crypto over 15m through 1h | 0.20 | 2 | 12 |
| Crypto over 1h through 4h | 0.18 | 2 | 9 |
| Crypto over 4h | 0.18 | 2 | 10 |
| Stock Swing 1D | 0.20 | 2 | 10 |
| Stock Swing 1W and above | 0.18 | 1 | 8 |

Auto uses Stock Swing for stocks, funds, indices and depositary receipts. Override Market if your feed is classified differently. Crayon uses that context window only to identify a recent swing sweep when deciding whether to display a next-test price in the built-in Data Window. Its color rules are identical across markets.

</details>

## Crayon

**Gold** requires true range including gaps, divided by close, to cross to at least 3 times the median of the previous 500 values of ATR(14) divided by close. A new crossing must be at least 12 bars after the previous alert. A continuing large range cannot retrigger it on its own.

### Failed rallies and selloffs

<details>
<summary>Exact one-bar and two-bar rules</summary>

Pink and mint require pre-probe ATR(14) as a fraction of price to be at least 1.5 times its previous 500-bar median. For a failed rally, the prior 25 EMA must be at least one ATR below the 100 EMA, with the latter falling over six bars. The rally must clear the last two highs, rebound 1.25 ATR from the prior 12-bar low and reach the 25 EMA or follow a drop of at least four ATR from the high of bars 13–48.

- A **one-bar rejection** closes below the previous two-bar high and the prior 100 EMA. It finishes in the bottom 30% of its range with at least a 45% upper wick and a range of at least 0.75 prior ATR.
- A **two-bar rejection** allows an initial 20% upper wick. The next bar must stay below or equal to the first high, close below the first low and both original thresholds, finish in its bottom 30% and cover at least one prior ATR from the first high to its own low. Only the second bar turns pink.
- A failed selloff mirrors these rules. A failure at any volatility blocks the same side for five bars.

</details>

## Optional alerts

**Any alert() function call** sends at most one notification per closed candle per script. Crayon combines overlapping events. Named alerts separate range shocks, failed rallies, failed selloffs and follow-through. A one-bar rejection gets up to three closes to cross the opposite end of the candle. A close beyond the rejected extreme cancels the test. Two-bar failures already have follow-through.

Cold Ribbon offers local starts, impulses and retests. **Daily filter for starts** defaults to Off. With **Crypto through 1h** or **All intraday**, the combined alert accepts only the first start matching the [previous completed daily EMA order](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/#avoiding-repainting) until it changes. Local colors and local named alerts are unchanged.

[TradingView saves a snapshot of each alert](https://www.tradingview.com/pine-script-docs/faq/alerts/). Recreate an old alert to use new code or settings. Neither script places orders.

## Other studies

- [Rolling VWAP](single-rvwap.pine)
- [Multi-timeframe rolling VWAP](multi-vwap.pine)

## Credits

Cold Ribbon is an original implementation inspired by Hull Suite by InSilico (Hull-style smoothing) and Trader XO Macro Trend Scanner by btc_charlie (EMA regime logic).
