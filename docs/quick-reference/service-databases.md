# Service Databases

Run one service and its database at a time. Start both from the same terminal, because it holds the password. Begin in the top folder of the repository.

**catalog with MariaDB**

```bash
export DB_PASSWORD=$(openssl rand -hex 16)
docker run -d --name catalog-db --memory 512m -p 127.0.0.1:3306:3306 \
  -v catalog-data:/var/lib/mysql \
  -e MARIADB_RANDOM_ROOT_PASSWORD=1 -e MARIADB_DATABASE=catalogdb \
  -e MARIADB_USER=catalog_user -e MARIADB_PASSWORD="$DB_PASSWORD" mariadb:12.3.4

cd application/services/catalog
PORT=8081 RETAIL_CATALOG_PERSISTENCE_PROVIDER=mysql \
RETAIL_CATALOG_PERSISTENCE_ENDPOINT=127.0.0.1:3306 \
RETAIL_CATALOG_PERSISTENCE_PASSWORD="$DB_PASSWORD" go run .
```

**orders with PostgreSQL**

```bash
export ORDERS_DB_PASSWORD=$(openssl rand -hex 16)
docker run -d --name orders-db --memory 512m -p 127.0.0.1:5432:5432 \
  -v orders-data:/var/lib/postgresql/data \
  -e POSTGRES_DB=orders -e POSTGRES_USER=orders_user \
  -e POSTGRES_PASSWORD="$ORDERS_DB_PASSWORD" postgres:17.12

cd application/services/orders
PORT=8083 RETAIL_ORDERS_PERSISTENCE_PROVIDER=postgres \
RETAIL_ORDERS_PERSISTENCE_ENDPOINT=127.0.0.1:5432 \
RETAIL_ORDERS_PERSISTENCE_NAME=orders \
RETAIL_ORDERS_PERSISTENCE_USERNAME=orders_user \
RETAIL_ORDERS_PERSISTENCE_PASSWORD="$ORDERS_DB_PASSWORD" ./mvnw spring-boot:run
```

**cart with DynamoDB Local**

```bash
docker run -d --name cart-db --memory 512m -p 127.0.0.1:8000:8000 \
  amazon/dynamodb-local:3.3.2 -jar DynamoDBLocal.jar -inMemory -sharedDb

cd application/services/cart
PORT=8082 AWS_ACCESS_KEY_ID=local AWS_SECRET_ACCESS_KEY=local \
RETAIL_CART_PERSISTENCE_PROVIDER=dynamodb \
RETAIL_CART_PERSISTENCE_DYNAMODB_ENDPOINT=http://localhost:8000 \
RETAIL_CART_PERSISTENCE_DYNAMODB_CREATE_TABLE=true ./mvnw spring-boot:run
```

`CREATE_TABLE=true` **deletes the table at every start.** Use it once on a new database, then restart with `false`.

**Look inside**

```bash
docker exec catalog-db sh -c 'mariadb -u"$MARIADB_USER" -p"$MARIADB_PASSWORD" "$MARIADB_DATABASE" -e "SHOW TABLES;"'
docker exec orders-db psql -U orders_user -d orders -c '\dt'
AWS_ACCESS_KEY_ID=local AWS_SECRET_ACCESS_KEY=local aws dynamodb scan --table-name Items \
  --endpoint-url http://localhost:8000 --region us-west-2
```

**Check which storage a service uses:** `curl -s localhost:<port>/topology`

**Clean up.** The second line permanently deletes the data.

```bash
docker rm -f catalog-db orders-db cart-db
docker volume rm catalog-data orders-data
```

More detail: [Connecting real databases](../modules/02-application-architecture/connecting-databases.md)
