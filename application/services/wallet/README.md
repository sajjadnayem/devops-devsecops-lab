# wallet

Simulated money for the store, kept in a double-entry ledger. Python, FastAPI and PostgreSQL. No real payments.

## Configuration

| Variable | Meaning | Default |
|---|---|---|
| `HOST` | Address to listen on. Containers need `0.0.0.0` | `127.0.0.1` |
| `PORT` | Port to listen on | `8080` |
| `RETAIL_WALLET_DB_ENDPOINT` | Database `host:port` | None, required |
| `RETAIL_WALLET_DB_NAME` | Database name | `wallet` |
| `RETAIL_WALLET_DB_USER` | Database user | `wallet_user` |
| `RETAIL_WALLET_DB_PASSWORD` | Database password | None, required |
| `RETAIL_WALLET_SERVICE_KEY` | Secret shared with checkout, at least 32 characters | None, required |
| `RETAIL_WALLET_IDENTITY_URL` | Address of identity, for the public key | None, required |
| `RETAIL_WALLET_TOKEN_ISSUER` | Expected `iss` in tokens | `retail-identity` |
| `RETAIL_WALLET_TOKEN_AUDIENCE` | Expected `aud` in tokens | `retail-store` |
| `RETAIL_WALLET_OPENING_CREDIT` | Practice money for each new wallet, up to 100000 | `0` |

## Endpoints

Every `POST` needs an `Idempotency-Key` header. Repeating a request with the same key moves the money once.

| Request | Purpose | Needs |
|---|---|---|
| `GET /wallet` | Balance and last 50 movements | Customer's token |
| `POST /wallet/top-ups` | Add simulated money | Customer's token |
| `POST /charges` | Take a payment. `402` if there is not enough money | `X-Service-Key` |
| `POST /refunds` | Give a payment back, using the key of the charge | `X-Service-Key` |
| `GET /health/live` | Is the program running? | Nothing |
| `GET /health/ready` | Can it reach its database? | Nothing |

## Commands

```bash
alembic upgrade head     # create or update the tables
python -m app            # start the service
pytest                   # needs an empty database and requirements-dev.txt
```
