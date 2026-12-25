# Module 03: Volumes, Backup and Restore

Milestone 3.7. Practised in the Codespace on 2026-12-25. We backed up the real identity database, and restored it into a separate one.

## 1. Overview

A volume keeps data when a container is replaced. A backup keeps data when the volume, or its content, is lost. A database needs both.

## 2. Concepts

| Storage | Lives | Use it for |
|---|---|---|
| Container's own layer | As long as the container | Temporary files |
| Volume | Until someone deletes it | Databases |
| Bind mount | A folder of the machine | Configuration, read-only with `:ro` |

| Term | Question |
|---|---|
| RPO, recovery point objective | How much data may we lose? |
| RTO, recovery time objective | How long may it take until we work again? |

## 3. Architecture and workflow

```mermaid
flowchart LR
    C[identity-db container] --> V[(identity-data volume)]
    C -->|pg_dump| B[identity.dump, mode 600]
    B -->|pg_restore| T[restore-test container]
    T --> R[(restore-data volume)]
    C -. fingerprint .- X{Equal?}
    T -. fingerprint .- X
```

## 4. Commands

See [Volumes and backup](../../quick-reference/volumes-and-backup.md).

## 5. What the tests showed

| Test | Result |
|---|---|
| File in a container's own layer | Gone in the next container |
| File in a volume | Still there |
| Write to a `:ro` bind mount | `Read-only file system` |
| First restore | Same number of users and same checksum as the original |
| Drop all tables, then restore again | Same checksum again. The restore took 0.2 seconds |

The checksum covers every row, so it proves more than a row count.

## 6. Implementation notes

- `pg_dump` gives a consistent copy while the database runs. Copying the files of a running database can give a broken one.
- We never touched the original: the restore went into a new container on a new volume, with `--network none`.
- Two users restore in no time. The real RTO also includes noticing the problem, starting a database and copying a large file.

## 7. Problems and fixes

No errors, except the ones we caused on purpose.

## 8. Security and known limits

- The backup contains password hashes. It has mode 600 and stays outside the repository.
- It is still on the same disk as the database. A real backup is encrypted and stored elsewhere. We add S3 in Module 04.
- It was made by hand. Everything since the last backup would be lost, so production runs backups on a schedule and adds point-in-time recovery.
- `pg_dump` saves one database. It does not save logins and their passwords.

## 9. Quick revision

- A volume is not a backup. `DROP TABLE` reaches both a container and its volume.
- A backup counts only after a restore was tested.
- `docker rm` keeps named volumes. `docker volume rm` and `docker system prune --volumes` can delete data.
