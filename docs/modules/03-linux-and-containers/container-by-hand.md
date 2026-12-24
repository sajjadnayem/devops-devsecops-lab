# Module 03: A Container by Hand

Milestone 3.3. Practised in the Codespace on 2026-12-24. We ran `catalog` in a container built from kernel features. Docker only supplied the files.

## 1. Overview

A container is one ordinary process, plus namespaces for what it sees and cgroups for what it may use.

## 2. Concepts

| Part | Question it answers | Docker equivalent |
|---|---|---|
| Root filesystem | Which files can it see? | Image |
| PID namespace | Which processes can it see? | Every container |
| UTS namespace | Which hostname does it have? | `--hostname` |
| Mount and IPC namespaces | Which mounts and shared memory can it see? | Every container |
| Network namespace | Which addresses and ports does it have? | `--network` |
| cgroup | How much may it use? | `--memory`, `--cpus` |
| veth pair | A virtual cable with two ends | One per container |
| Bridge | A virtual switch that joins the cables | `docker0` |

## 3. Architecture

```mermaid
flowchart LR
    H[Codespace] --- B[box-br bridge<br/>192.168.50.1]
    B --- V1[veth-host]
    V1 ---|virtual cable| V2[veth-box<br/>192.168.50.2]
    subgraph Box: own namespaces, 64 MB, 20% of one core
        V2 --- C[catalog, PID 1]
    end
```

## 4. Workflow

1. Unpack a small Linux filesystem and add `catalog`, built as one self-contained file.
2. Create a cgroup with the limits.
3. Create a network namespace and connect it to a bridge with a veth pair.
4. Join the cgroup, enter the network, create the other namespaces, change the root folder and start `catalog`.

## 5. Key commands

```bash
# limits: 64 MB, and 20 ms of CPU time in every 100 ms
echo 64M > /sys/fs/cgroup/box/memory.max
echo "20000 100000" > /sys/fs/cgroup/box/cpu.max

# one end of the cable goes into the box, the other into the bridge
ip netns add box
ip link add veth-host type veth peer name veth-box
ip link set veth-host master box-br
ip link set veth-box netns box

# start, after joining the cgroup
ip netns exec box unshare --pid --fork --mount --uts --ipc \
  chroot /tmp/box/rootfs /usr/bin/env PORT=8081 /catalog
```

To look at a running container: `grep NSpid /proc/<PID>/status`, `cat /proc/<PID>/cgroup` and `sudo lsns -p <PID>`.

## 6. What the tests showed

| Test | Result |
|---|---|
| Hostname | `box` inside, unchanged outside |
| Processes inside | Only its own. The first one is PID 1 |
| The same `catalog` process | PID 22515 in the Codespace, PID 1 in the box |
| Using more than 64 MB | Killed, exit code 137, `oom_kill` counted in `memory.events` |
| Request to 192.168.50.2:8081 | `OK` |
| Request to localhost:8081 | Refused. The box has its own network, so Docker needs `-p` to publish a port |
| Memory in use | About 8 MB |
| `SIGTERM` | Clean shutdown, exit code 0 |

## 7. Problems and fixes

| Problem | Cause | Fix |
|---|---|---|
| `Cannot open network namespace "box"` | The network step had been skipped, and the later commands ran anyway | One script with `set -e`, which stops at the first error, and `trap ... EXIT`, which always cleans up |

## 8. Security

Our box is **not** safe isolation. `catalog` ran as real root, with all its privileges and no system call filter. `chroot` alone is not a security boundary either. Docker removes many privileges by default, and we tighten this further in 3.9.

All containers share one kernel. A virtual machine has its own.

## 9. Quick revision

- Namespaces limit what a process sees. cgroups limit what it uses.
- One process can have two PIDs, one per namespace.
- `localhost` inside a container is the container itself.
- A container is as light as the process in it: there is no second operating system to start.
