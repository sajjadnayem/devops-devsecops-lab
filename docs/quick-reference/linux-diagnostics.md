# Find Out Why a Machine Is Slow

```bash
uptime                                   # is the load rising or falling?
vmstat 1 5                               # CPU or disk? Ignore the first line
free -h                                  # read "available"
head /proc/pressure/{cpu,io,memory}      # are tasks held up?

top                                      # busiest processes. P sorts by CPU, M by memory
iostat -dxyz 2 3                         # which disk, and how slow
pidstat -d 2 3                           # which process uses the disk
sudo ls -l /proc/<PID>/fd                # which files it has open
ps -o pid,ppid,args -p <PID>             # who started it

ss -ltnp                                 # who listens, and on which address
ss -tnp                                  # open connections
sudo timeout 6 strace -f -p <PID>        # what it asks the kernel. May show secrets
```

| You see | It usually means |
|---|---|
| `r` above the number of cores, `us` high | Not enough CPU |
| `b` above 0, `wa` high | Waiting for disk |
| `w_await` grows, `wkB/s` does not | The disk is at its limit |
| Exit code 137 and `OOMKilled=true` | The container reached its memory limit |
| `127.0.0.1:<port>` in `ss` | Reachable only from the same machine or container |
| A stopped process comes back | Something starts it again. Stop the parent |

More detail: [Linux diagnostics](../modules/03-linux-and-containers/linux-diagnostics.md)
