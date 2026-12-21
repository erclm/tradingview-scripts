"""Verify and prepare historical BTCUSDT USD-M klines and optional funding data."""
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
    directory = "fundingRate/BTCUSDT" if funding else "klines/BTCUSDT/15m"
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
    parser.add_argument("--audit", action="store_true", help="Fetch 2022 through November 2026")
    audit = parser.parse_args().audit
    manifest = "btc-audit.sha256" if audit else "btc.sha256"
    lines = (HERE / manifest).read_text().splitlines()
    candles, funding = [], []
    with ThreadPoolExecutor(max_workers=3) as pool:
        for is_rate, rows in pool.map(read_archive, lines):
            (funding if is_rate else candles).extend(rows)
    start, end = ((1640995200000, 1796083200000) if audit else
                  (1780272000000, 1796515200000))
    if [r[0] for r in candles] != list(range(start, end, HOUR // 4)):
        raise ValueError("Missing or duplicate 15-minute candles")
    if audit and [r[0] for r in funding] != list(range(start, end, HOUR * 8)):
        raise ValueError("Review the BTC funding schedule for gaps or changes")
    target = HERE / ("btc-audit.json" if audit else "btc-15m.json")
    data = {"candles": candles, "funding": funding} if audit else candles
    target.write_text(json.dumps(data, separators=(",", ":")))
    print(f"Verified {len(candles):,} candles and {len(funding):,} funding records")


if __name__ == "__main__":
    main()
