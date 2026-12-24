# Linux Processes, Permissions and systemd

**Processes and signals**

```bash
ps -p <PID> -o pid,ppid,user,rss,args            # one process
pstree -sp <PID>                                 # its parents and children
sudo cat /proc/<PID>/environ | tr '\0' '\n'      # settings it started with. May show secrets
kill <PID>                                       # SIGTERM: ask it to stop
kill -9 <PID>                                    # SIGKILL: force it, last resort
```

| Exit code | Meaning |
|---|---|
| 0 | Success |
| 1 | The program reported an error |
| 137 | Killed by `SIGKILL`, often because memory ran out |
| 143 | Ended by `SIGTERM` without handling it |

**Permissions**

```bash
namei -l /path/to/file                           # mode of every folder on the path
chmod 600 <file>                                 # only the owner can read and write
sudo chown <user>:<group> <file>
sudo runuser -u <user> -- cat <file>             # test the access as another user
```

**systemd**

```bash
systemctl status <name> --no-pager
systemctl cat <name>                             # the unit and all its drop-ins
systemctl show <name> -p MainPID -p NRestarts
journalctl -u <name> -n 50 --no-pager
systemctl daemon-reload && systemctl restart <name>   # after changing a unit
```

| You see | Check |
|---|---|
| `active (running)`, but nobody can reach it | The port it really uses: `systemctl cat`, then `/proc/<PID>/environ` |
| `status=217/USER` | The user in `User=` does not exist |
| `Permission denied` on a readable file | A folder on the path without `x` |
| `NRestarts` keeps growing | A restart loop. Read `journalctl` |

More detail: [Linux core](../modules/03-linux-and-containers/linux-core.md)
