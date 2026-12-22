"""Download a local daily fixture for equities.mjs. Yahoo may revise historical data."""
from datetime import datetime, timezone
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
from time import sleep
from urllib.error import URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

TARGET = Path(__file__).with_name("equities-data.json")
CUTOFF = "2026-12-18"


def download(symbol):
    # Keep pre-2015 history to initialize both indicators and the first weekly bar.
    path = f"/v8/finance/chart/{quote(symbol)}?interval=1d&period1=631152000&period2=1797811200"
    for attempt, host in enumerate(("query1", "query2", "query1")):
        request = Request(f"https://{host}.finance.yahoo.com{path}", headers={"User-Agent": "Mozilla/5.0"})
        try:
            with urlopen(request, timeout=30) as response:
                chart = json.load(response)["chart"]
            if chart["error"] or not chart["result"]:
                raise ValueError(f"{symbol}: {chart['error']}")
            return chart["result"][0]
        except (URLError, TimeoutError, json.JSONDecodeError):
            if attempt == 2:
                raise
            sleep(2 ** attempt)


def history(symbol):
    data = download(symbol)
    if data["meta"]["symbol"] != symbol:
        raise ValueError(f"Unexpected symbol for {symbol}")
    quotes = data["indicators"]["quote"][0]
    adjusted = data["indicators"]["adjclose"][0]["adjclose"]
    rows = []
    for i, stamp in enumerate(data["timestamp"]):
        day = datetime.fromtimestamp(stamp, timezone.utc).date().isoformat()
        if day > CUTOFF:
            continue
        o, h, l, c, volume = (quotes[key][i] for key in ("open", "high", "low", "close", "volume"))
        adj = adjusted[i]
        if None in (o, h, l, c, adj):
            continue
        if not all(isfinite(x) and x > 0 for x in (o, h, l, c, adj)) or not l <= min(o, c) <= max(o, c) <= h:
            raise ValueError(f"Invalid prices for {symbol} on {day}")
        if rows and rows[-1][0] >= day:
            raise ValueError(f"Duplicate or out-of-order date for {symbol} on {day}")
        # Signals use quoted prices. The last two fields include distributions.
        rows.append([day, o, h, l, c, volume or 0, o * adj / c, adj])
    if not rows or rows[0][0] >= "2014" or rows[-1][0] != CUTOFF:
        raise ValueError(f"Incomplete history for {symbol}")
    return rows


if __name__ == "__main__":
    data = {}
    for name in ("SPX", "QQQ", "SPY", "NVDA"):
        data[name] = history("^GSPC" if name == "SPX" else name)
        print(name, len(data[name]), "sessions through", CUTOFF)
    sessions = {tuple(row[0] for row in rows if row[0] >= "2015") for rows in data.values()}
    if len(sessions) != 1 or len(next(iter(sessions))) != 3009:
        raise ValueError("Review missing sessions or a change to the 2015–2026 calendar")
    payload = json.dumps(data, separators=(",", ":"), allow_nan=False).encode()
    TARGET.write_bytes(payload)
    print(TARGET.name, "SHA-256", sha256(payload).hexdigest())
