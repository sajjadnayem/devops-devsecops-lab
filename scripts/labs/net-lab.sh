#!/usr/bin/env bash
# Two subnets joined by a router, made of network namespaces.
#   office 10.20.1.10 --- 10.20.1.1 router 10.20.2.1 --- 10.20.2.10 server
# Usage: sudo net-lab.sh up|down
set -euo pipefail

files=/tmp/net-lab

down() {
  { ip netns pids server 2>/dev/null || true; } | xargs -r kill
  for name in office router server; do
    ip netns del "$name" 2>/dev/null || true
  done
  rm -rf "$files" /etc/netns/office
}

# Connects one machine to the router: name, IPv4 network, IPv6 network
connect() {
  local name="$1" net4="$2" net6="$3"
  ip netns add "$name"
  ip -n "$name" link set lo up
  ip -n router link add "to-$name" type veth peer name eth0 netns "$name"

  ip -n "$name" addr add "$net4.10/24" dev eth0
  ip -n "$name" addr add "$net6::10/64" dev eth0 nodad
  ip -n router addr add "$net4.1/24" dev "to-$name"
  ip -n router addr add "$net6::1/64" dev "to-$name" nodad
  ip -n "$name" link set eth0 up
  ip -n router link set "to-$name" up

  ip -n "$name" route add default via "$net4.1"
  ip -n "$name" -6 route add default via "$net6::1"
}

up() {
  down
  ip netns add router
  connect office 10.20.1 fd20:0:0:1
  connect server 10.20.2 fd20:0:0:2
  ip netns exec router sysctl -qw net.ipv4.ip_forward=1 net.ipv6.conf.all.forwarding=1

  # A hosts file that only "office" sees
  mkdir -p /etc/netns/office "$files"
  echo "10.20.2.10 shop.lab" > /etc/netns/office/hosts

  # A small HTTPS server with its own certificate
  openssl req -x509 -newkey rsa:2048 -nodes -days 7 -subj "/CN=shop.lab" \
    -addext "subjectAltName=DNS:shop.lab" \
    -keyout "$files/key.pem" -out "$files/cert.pem" 2>/dev/null
  ip netns exec server setsid openssl s_server -accept 8443 -www \
    -cert "$files/cert.pem" -key "$files/key.pem" </dev/null >"$files/server.log" 2>&1 &

  ip netns exec office curl -fsS -o /dev/null --retry 5 --retry-connrefused \
    --cacert "$files/cert.pem" https://shop.lab:8443/
  echo "The lab is ready"
}

case "${1:-}" in
  up | down) "$1" ;;
  *) echo "Usage: sudo ${0##*/} up|down" >&2; exit 2 ;;
esac
