"""Password hashing with Argon2id."""

from threading import BoundedSemaphore

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

# Each hash uses 19 MiB on purpose, which makes guessing expensive.
_hasher = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)

# At most four at once, so a burst of sign-ins cannot use up the memory.
_slots = BoundedSemaphore(4)


def hash_password(password: str) -> str:
    with _slots:
        return _hasher.hash(password)


# Checked when the email is unknown, so both cases take a similar time.
_dummy_hash = hash_password("not-a-real-password")


def verify_password(password: str, stored_hash: str | None) -> bool:
    with _slots:
        try:
            _hasher.verify(stored_hash or _dummy_hash, password)
        except (VerificationError, InvalidHashError):
            return False
    return stored_hash is not None
