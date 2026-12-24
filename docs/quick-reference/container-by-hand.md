# What a Container Is Made Of

| You want to limit | Kernel feature | Look at it with |
|---|---|---|
| What it sees | Namespaces | `sudo lsns -p <PID>` |
| What it uses | cgroups | `cat /proc/<PID>/cgroup`, then the files in `/sys/fs/cgroup/<group>/` |
| Its files | Root filesystem | `sudo ls /proc/<PID>/root` |
| Its network | veth pair and bridge | `ip -br link`, `ip -br addr` |

```bash
grep NSpid /proc/<PID>/status                    # its PID outside and inside
grep oom_kill /sys/fs/cgroup/<group>/memory.events   # killed for lack of memory?
grep throttled /sys/fs/cgroup/<group>/cpu.stat   # slowed down by its CPU limit?
```

More detail: [A container by hand](../modules/03-linux-and-containers/container-by-hand.md)
