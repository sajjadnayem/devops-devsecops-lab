# identity

Registers customers, signs them in and issues signed tokens (JWT). Python, FastAPI and PostgreSQL.

## Configuration

| Variable | Meaning | Default |
|---|---|---|
| `HOST` | Address to listen on. Containers need `0.0.0.0` | `127.0.0.1` |
| `PORT` | Port to listen on | `8080` |
| `RETAIL_IDENTITY_DB_ENDPOINT` | Database `host:port` | None, required |
| `RETAIL_IDENTITY_DB_NAME` | Database name | `identity` |
| `RETAIL_IDENTITY_DB_USER` | Database user | `identity_user` |
| `RETAIL_IDENTITY_DB_PASSWORD` | Database password | None, required |
| `RETAIL_IDENTITY_TOKEN_PRIVATE_KEY_FILE` | Path to the EC P-256 signing key | None, required |
| `RETAIL_IDENTITY_TOKEN_MINUTES` | How long a token is valid, from 1 to 60 | `15` |
| `RETAIL_IDENTITY_TOKEN_ISSUER` | `iss` in each token | `retail-identity` |
| `RETAIL_IDENTITY_TOKEN_AUDIENCE` | `aud` in each token | `retail-store` |

## Endpoints

| Request | Purpose | Needs |
|---|---|---|
| `POST /auth/register` | Create a customer | Nothing |
| `POST /auth/login` | Get a token | Email and password |
| `GET /auth/me` | Show what the token says | A valid token |
| `GET /admin/users` | List users | A token with the `admin` role |
| `GET /.well-known/jwks.json` | Public key, for services that check tokens | Nothing |
| `GET /health/live` | Is the program running? | Nothing |
| `GET /health/ready` | Can it reach its database? | Nothing |

## Commands

```bash
alembic upgrade head                                 # create or update the tables
python -m app                                        # start the service
python -m app.set_role someone@example.com admin     # change a role
```

Migrations run as a separate step, never when the service starts.
