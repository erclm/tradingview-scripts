"""Verify and prepare historical BTCUSDT and ETHUSDT USD-M klines and optional funding data."""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor
import csv
from hashlib import sha256
from io import BytesIO, TextIOWrapper
import json
from pathlib import Path
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.request import urlopen
from zipfile import ZipFile

BASE = "https://data.binance.vision/data/futures/um"
HERE = Path(__file__).resolve().parent
HOUR = 3_600_000


def download(url):
    for attempt in range(3):
        try:
            with urlopen(url, timeout=30) as response:
                return response.read()
        except (URLError, TimeoutError) as error:
            if attempt == 2 or (isinstance(error, HTTPError) and error.code in (403, 404, 451)):
                raise
            sleep(2 ** attempt)


def read_archive(line):
    checksum, name = line.split()
    funding = "-fundingRate-" in name
    period = "daily" if name.count("-") == 4 else "monthly"
    symbol = name.split("-", 1)[0]
    if symbol not in {"BTCUSDT", "ETHUSDT"}:
        raise ValueError(f"Unexpected symbol in manifest: {symbol}")
    interval = "5m" if "-5m-" in name else "15m"
    directory = f"fundingRate/{symbol}" if funding else f"klines/{symbol}/{interval}"
    body = download(f"{BASE}/{period}/{directory}/{name}")
    if sha256(body).hexdigest() != checksum:
        raise ValueError(f"Archive changed. Review the published checksum for {name}.")
    rows = []
    with ZipFile(BytesIO(body)) as archive:
        with archive.open(name[:-4] + ".csv") as raw:
            for row in csv.reader(TextIOWrapper(raw, encoding="utf-8")):
                if row[0] in ("open_time", "calc_time"):
                    continue
                time = int(row[0])
                if funding:
                    rounded = round(time / HOUR) * HOUR
                    if abs(rounded - time) >= 60_000:
                        raise ValueError(f"Unexpected funding timestamp in {name}")
                    rows.append([rounded, float(row[2])])
                else:
                    rows.append([time, *map(float, row[1:6])])
    return funding, rows


def main():
    parser = ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--audit", choices=("btc", "eth"), nargs="?", const="btc",
                      help="Fetch 2022 through November 2026 (default BTC)")
    mode.add_argument("--earlier", choices=("btc", "eth"), help="Fetch 2020 and 2021 candles and funding")
    mode.add_argument("--five", action="store_true", help="Fetch native five-minute BTC candles for December 1–5, 2026")
    mode.add_argument("--december", action="store_true",
                      help="Fetch the separate BTC timing examples on December 1–21, 2026")
    mode.add_argument("--btc-turns", action="store_true",
                      help="Fetch native BTC 5m and funding from January 2020 through November 2026")
    args = parser.parse_args()
    audit = bool(args.audit or args.earlier or args.btc_turns)
    if args.btc_turns:
        manifest = "btc-turns.sha256"
        start, end = 1577836800000, 1796083200000
    elif args.december:
        manifest = "btc-december.sha256"
        start, end = 1796083200000, 1797897600000
    elif args.five:
        manifest = "btc-5m.sha256"
        start, end = 1796083200000, 1796515200000
    elif args.earlier:
        manifest = args.earlier + "-earlier.sha256"
        start, end = 1577836800000, 1640995200000
    elif args.audit:
        manifest = args.audit + "-audit.sha256"
        start, end = 1640995200000, 1796083200000
    else:
        manifest = "btc.sha256"
        start, end = 1780272000000, 1796515200000
    lines = (HERE / manifest).read_text().splitlines()
    if args.btc_turns:
        for source in ("btc-earlier.sha256", "btc-audit.sha256"):
            lines.extend(line for line in (HERE / source).read_text().splitlines() if "-fundingRate-" in line)
    candles, funding = [], []
    with ThreadPoolExecutor(max_workers=3) as pool:
        for is_rate, rows in pool.map(read_archive, lines):
            (funding if is_rate else candles).extend(rows)
    minutes = 5 if args.five or args.december or args.btc_turns else 15
    if [r[0] for r in candles] != list(range(start, end, 60_000 * minutes)):
        raise ValueError(f"Missing or duplicate {minutes}-minute candles")
    if audit and [r[0] for r in funding] != list(range(start, end, HOUR * 8)):
        raise ValueError("Review the funding schedule for gaps or changes")
    target = (HERE / manifest).with_suffix(".json") if audit or args.five or args.december else HERE / "btc-15m.json"
    data = {"candles": candles, "funding": funding} if audit else candles
    target.write_text(json.dumps(data, separators=(",", ":")))
    print(f"Verified {len(candles):,} candles and {len(funding):,} funding records")


if __name__ == "__main__":
    main()
