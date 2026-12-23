# Identity Service

**Start** (one terminal, from the top folder of the repository)

```bash
cd application/services/identity
python3 -m venv .venv && source .venv/bin/activate
pip install -q -r requirements.txt

# Signing key: only once per Codespace
mkdir -p ~/.identity
(umask 077; openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out ~/.identity/signing-key.pem)

export RETAIL_IDENTITY_DB_PASSWORD=$(openssl rand -hex 16)
docker run -d --name identity-db --memory 512m -p 127.0.0.1:5432:5432 \
  -v identity-data:/var/lib/postgresql/data -e POSTGRES_DB=identity \
  -e POSTGRES_USER=identity_user -e POSTGRES_PASSWORD="$RETAIL_IDENTITY_DB_PASSWORD" postgres:17.12

export RETAIL_IDENTITY_DB_ENDPOINT=127.0.0.1:5432
export RETAIL_IDENTITY_TOKEN_PRIVATE_KEY_FILE=~/.identity/signing-key.pem
alembic upgrade head
PORT=8087 python -m app
```

**Sign in and use the token** (second terminal)

```bash
TOKEN=$(curl -s -X POST localhost:8087/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"alice@example.com","password":"practice-password-1"}' | jq -r .access_token)
curl -s -H "Authorization: Bearer $TOKEN" localhost:8087/auth/me | jq
```

**Read a token without a key**

```bash
jq -R 'split(".")[1] | gsub("-";"+") | gsub("_";"/") | @base64d | fromjson' <<< "$TOKEN"
```

**When sign-in works but pages answer 401:** read `token rejected` in the service log, then compare `iat` and `exp` in the token.

**Clean up.** The second line permanently deletes the users.

```bash
docker rm -f identity-db
docker volume rm identity-data
```

More detail: [Identity service](../modules/02-application-architecture/identity-service.md)
