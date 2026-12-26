# Linux Administration and Container Internals

```bash
apt-cache policy <package>               # installed and available version
dpkg -S /usr/bin/dig                     # which package owns this file?
apt-get -s upgrade                       # what would be updated? Changes nothing

sudo -l                                  # what may I run?
sudo visudo -cf <file>                   # check a sudo rule before installing it
sudo runuser -u <user> -- <command>      # run as another user

df -h; df -i                             # space, inodes
findmnt -T <folder>                      # which mount holds this folder?
sudo lsof +L1                            # deleted files that are still open
sudo lsof +f -- <mount>                  # who keeps this mount busy?

grep 'open files' /proc/<PID>/limits     # limit of a process
sudo ls /proc/<PID>/fd | wc -l           # open files now
sudo dmesg -T | grep -iE 'out of memory|oom-kill'
```

**Containers**

```bash
docker diff <container>                          # A added, C changed, D deleted
sudo grep ' / / ' /proc/<PID>/mountinfo          # its layers
docker run --rm <image> cat /proc/1/attr/current # AppArmor profile
docker run --rm <image> grep Seccomp: /proc/1/status    # 2 on, 0 off
docker buildx build --platform linux/amd64,linux/arm64 -t <name> .
```

| You see | It usually means |
|---|---|
| `df` full, `du` low | A deleted file is still open. Restart or reload the program |
| `No space left` but `df -h` is fine | No inodes left: `df -i` |
| `target is busy` | A program still uses the mount |
| `Too many open files` | A leak, or a limit that is too low |
| `exec format error` | The image was built for another processor type |
| `Permission denied` on a bind mount, Red Hat | SELinux label: `:z` or `:Z` |

More detail: [Linux administration](../modules/03-linux-and-containers/linux-administration.md)
