#!/usr/bin/env python3
"""Warns before TLS certificates expire.

Exit: 0 all fine, 1 a certificate is invalid or expires soon, 2 a host could not be checked
"""

import argparse
import socket
import ssl
import sys
import time


def days_left(host, port):
    """Connects, verifies the certificate and returns the days until it expires."""
    context = ssl.create_default_context()
    with socket.create_connection((host, port), timeout=5) as connection:
        with context.wrap_socket(connection, server_hostname=host) as tls:
            expires = ssl.cert_time_to_seconds(tls.getpeercert()["notAfter"])
    return int((expires - time.time()) // 86400)


def main():
    parser = argparse.ArgumentParser(description="Warns before TLS certificates expire")
    parser.add_argument("hosts", nargs="+", metavar="HOST[:PORT]")
    parser.add_argument("--days", type=int, default=30, help="warn below this (default 30)")
    args = parser.parse_args()

    result = 0
    for target in args.hosts:
        host, _, port = target.partition(":")
        try:
            days = days_left(host, int(port or 443))
        except ssl.SSLCertVerificationError as error:
            print(f"INVALID  {target}: {error.verify_message}")
            result = max(result, 1)
        except (OSError, ValueError) as error:
            print(f"ERROR    {target}: {error}")
            result = 2
        else:
            soon = days < args.days
            print(f"{'SOON ' if soon else 'OK   '}    {target}: {days} days left")
            result = max(result, int(soon))
    return result


if __name__ == "__main__":
    sys.exit(main())
