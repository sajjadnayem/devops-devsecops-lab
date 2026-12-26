#!/usr/bin/env python3
"""Finds slow requests in a gateway log.

Exit: 0 below the limit, 1 the 95th percentile reached it, 2 the check itself failed
"""

import argparse
import json
import math
import sys


def read_requests(lines):
    """Returns the requests, and skips lines that are not JSON."""
    requests = []
    for line in lines:
        try:
            entry = json.loads(line)
            requests.append((float(entry["seconds"]), entry["status"], entry["path"]))
        except (ValueError, KeyError, TypeError):
            continue
    return requests


def percentile(values, percent):
    ordered = sorted(values)
    return ordered[math.ceil(len(ordered) * percent / 100) - 1]


def main():
    parser = argparse.ArgumentParser(description="Finds slow requests in a gateway log")
    parser.add_argument("file")
    parser.add_argument("--limit", type=float, default=1.0, help="seconds (default 1.0)")
    parser.add_argument("--top", type=int, default=5, help="requests to show (default 5)")
    args = parser.parse_args()

    try:
        with open(args.file, encoding="utf-8") as log:
            requests = read_requests(log)
    except OSError as error:
        print(f"Cannot read the log: {error}", file=sys.stderr)
        return 2
    if not requests:
        print("No requests found in the log", file=sys.stderr)
        return 2

    seconds = [request[0] for request in requests]
    p95 = percentile(seconds, 95)
    print(f"Requests: {len(requests)}, p50: {percentile(seconds, 50):.3f}s, "
          f"p95: {p95:.3f}s, limit: {args.limit}s")

    slow = [request for request in requests if request[0] >= args.limit]
    for duration, status, path in sorted(slow, reverse=True)[:args.top]:
        print(f"{duration:8.3f}s  {status}  {path}")

    return 1 if p95 >= args.limit else 0


if __name__ == "__main__":
    sys.exit(main())
