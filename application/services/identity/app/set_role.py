"""Changes a user's role: python -m app.set_role someone@example.com admin"""

import argparse

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import User, engine

parser = argparse.ArgumentParser()
parser.add_argument("email")
parser.add_argument("role", choices=["customer", "admin"])
args = parser.parse_args()

with Session(engine()) as db:
    user = db.scalar(select(User).where(User.email == args.email.lower()))
    if user is None:
        raise SystemExit("No user with that email")
    user.role = args.role
    db.commit()
    print(f"Role is now {args.role}. It takes effect at the next sign-in.")
