# Module 03: Linux Networking

Milestone 3.12. Practised in the Codespace on 2026-12-26. Code: [net-lab.sh](../../../scripts/labs/net-lab.sh).

## 1. Overview

We built two subnets with a router between them, out of network namespaces, and then broke the connection in different ways. The aim: read the symptom, and know where to look.

## 2. Concepts

| Term | Meaning |
|---|---|
| CIDR, `/24` | How many of the 32 bits belong to the network. One more bit halves the network |
| Route | Which way a packet leaves. The most specific match wins, `default` comes last |
| Router | A machine that passes on packets meant for others. Linux needs `ip_forward=1` |
| TCP handshake | `SYN`, `SYN-ACK`, `ACK`: both sides agree to talk |
| TLS handshake | Agrees on keys and checks the certificate. It comes after TCP |
| Stateful firewall | Remembers connections, so answers need no rule of their own |
| DNAT | Rewrites the destination address. Docker publishes ports this way |

| Network | Addresses | Range |
|---|---|---|
| `10.20.0.0/16` | 65,536 | 10.20.0.0 to 10.20.255.255 |
| `10.20.1.0/24` | 256 | 10.20.1.0 to 10.20.1.255 |
| `10.20.1.0/26` | 64 | 10.20.1.0 to 10.20.1.63 |

The first address is the network and the last is broadcast. AWS reserves five in each subnet. The normal IPv6 subnet size is `/64`.

## 3. Architecture

```mermaid
flowchart LR
    O["office<br/>10.20.1.10"] --- R["router<br/>10.20.1.1 | 10.20.2.1<br/>firewall"] --- S["server, shop.lab<br/>10.20.2.10:8443"]
```

| In the lab | In AWS |
|---|---|
| `10.20.1.0/24` | Subnet |
| `ip route` | Route table |
| `nftables` with `ct state` | Security group |

## 4. Workflow

```mermaid
flowchart TD
    A[A request fails] --> B{Which symptom?}
    B -->|Could not resolve host| C[DNS or /etc/hosts]
    B -->|Connection refused| D[Machine reached.<br/>Nothing listens on the port]
    B -->|Timeout| E{Do other ports answer?}
    E -->|Yes| F[Firewall rule for this port,<br/>or an overloaded service]
    E -->|No| G[Route, in both directions,<br/>or the machine is down]
    B -->|Certificate error| H[Network works.<br/>Check trust, name and date]
```

## 5. Configuration

```text
table inet lab {
  chain forward {
    type filter hook forward priority 0; policy drop;
    ct state established,related accept
    iifname "to-office" tcp dport 8443 counter accept
    counter comment "dropped"
  }
}
```

- `inet` covers IPv4 and IPv6. `forward` sees packets that pass through the router.
- `policy drop` blocks everything that no rule allows.
- `ct state established` lets the rest of an allowed connection through.

The dev container now installs `tcpdump`, `traceroute`, `nftables`, `bind9-dnsutils` and `iputils-ping`.

## 6. Commands

See [Linux networking](../../quick-reference/linux-networking.md).

## 7. What the tests showed

| Test | Result | `curl` exit code |
|---|---|---|
| Normal request | Works | 0 |
| Port 9000, nothing listens | Refused after 0 ms | 7 |
| Certificate not trusted | `self-signed certificate` | 60 |
| Address used instead of the name | `no alternative certificate subject name matches` | 60 |
| Server has no route back | Timeout | 28 |
| Port 9000 behind the firewall | Timeout | 28 |

**Port 9000 was refused before the firewall and timed out after it.** The server had not changed.

- `traceroute` showed the router first, then the server.
- `getent` found `shop.lab` in `/etc/hosts`. `dig` did not, because it asks DNS only.
- TCP was ready after 0.46 ms, TLS after 4.4 ms. Reusing connections saves this time.
- The firewall counted one packet for a whole HTTPS request: only the SYN needed the 8443 rule.
- It counted four dropped packets for one blocked request, because the kernel repeats a SYN that gets no answer.

### One HTTPS request in `tcpdump`

The capture had 18 packets and took 6.8 ms.

| Time | Packets | Step |
|---|---|---|
| 0 ms | `[S]`, `[S.]`, `[.]` | TCP handshake, done after 0.05 ms |
| 2.7 ms | `[P.]`, 517 bytes from the office | TLS starts |
| 4.5 ms | `[P.]`, 1355 bytes from the server | TLS answer, with the certificate |
| 5.9 ms | `[P.]` in both directions | TLS ends, then the encrypted request and answer |
| 6.7 ms | `[F.]`, `[F.]`, `[.]` | Normal close |

The IPv6 ping showed `ttl=63`. Linux starts at 64 and every router takes one away, so there was one router on the way.

## 8. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `RTNETLINK answers: File exists` | The new `eth0` was requested from the Codespace's network, which already has an `eth0` | Create the cable from inside the router: `ip -n router link add ...` |
| `tcpdump` captured nothing | It started listening after the request had ended | Start `tcpdump` first, and send the request a few seconds later |

## 9. Security

- Start with `policy drop` and allow only what is needed.
- Never switch off certificate checks to make an error disappear. Fix the trust, the name or the date.
- `tcpdump` shows unencrypted traffic, including passwords. Capture only what you need.
- Docker's rules may be in the older `iptables` system, as in our Codespace. `nft list ruleset` alone can miss them.

## 10. Quick revision

- Refused: reached, nobody listens. Timeout: no answer at all.
- A request needs a route there **and** a route back.
- One port times out while another is refused: suspect the firewall.
- `getent` follows the system's order, `dig` asks DNS only.
- Order of a request: name, route, TCP, TLS, HTTP.
