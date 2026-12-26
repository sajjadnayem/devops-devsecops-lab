# Linux Networking

```bash
ip -br addr                              # addresses of this machine
ip route                                 # routing table
ip route get 10.20.2.10                  # which way would this packet go?
traceroute -n 10.20.2.10                 # the routers on the way

getent hosts shop.lab                    # /etc/hosts first, then DNS, as programs do
dig +short github.com                    # DNS only

sudo tcpdump -nni any tcp port 8443      # watch packets. Start it before the request
curl -v https://example.com              # each step of one request
curl -sS -o /dev/null -w 'dns %{time_namelookup} tcp %{time_connect} tls %{time_appconnect}\n' https://example.com

sudo nft list ruleset                    # firewall, newer system
sudo iptables -S; sudo iptables -t nat -S   # firewall, older system. Docker may use it

sudo scripts/labs/net-lab.sh up          # practice network: office, router, server
sudo scripts/labs/net-lab.sh down
```

| Symptom (`curl` exit code) | Look at |
|---|---|
| Could not resolve host (6) | DNS, `/etc/hosts` |
| Connection refused (7) | The machine answers. Is the service running, and on this port and address? |
| Timeout (28) | Firewall, route there, route back, overloaded service |
| Certificate error (60) | Trust, name and date of the certificate |

| `tcpdump` flag | Meaning |
|---|---|
| `[S]`, `[S.]`, `[.]` | The TCP handshake: SYN, SYN-ACK, ACK |
| `[P.]` | Data |
| `[F.]` | Normal close |
| `[R]`, `[R.]` | Refused or aborted |

More detail: [Linux networking](../modules/03-linux-and-containers/linux-networking.md)
