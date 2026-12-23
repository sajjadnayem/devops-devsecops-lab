# Run the Store

Use one terminal for each service. Start from the top folder of the repository.

**Only if `java -version` does not show 21**

```bash
bash scripts/setup/use-java-21.sh   # then open a new terminal
```

**Start, in this order**

```bash
# catalog
cd application/services/catalog && PORT=8081 go run .

# cart
cd application/services/cart && PORT=8082 ./mvnw spring-boot:run

# orders
cd application/services/orders && PORT=8083 ./mvnw spring-boot:run

# checkout
cd application/services/checkout && yarn install --immutable
PORT=8085 RETAIL_CHECKOUT_ENDPOINTS_ORDERS=http://localhost:8083 yarn serve

# ui
cd application/services/ui
PORT=8080 \
RETAIL_UI_ENDPOINTS_CATALOG=http://localhost:8081 \
RETAIL_UI_ENDPOINTS_CARTS=http://localhost:8082 \
RETAIL_UI_ENDPOINTS_ORDERS=http://localhost:8083 \
RETAIL_UI_ENDPOINTS_CHECKOUT=http://localhost:8085 \
./mvnw spring-boot:run
```

Stop each one with `Ctrl+C`.

**Check**

```bash
ss -ltn | grep -E ':(8080|8081|8082|8083|8085)\b'   # which ports are open
curl -s localhost:8081/catalog/size                 # catalog
curl -s localhost:8082/carts/demo                   # cart
curl -s localhost:8083/orders                       # orders
curl -s localhost:8085/topology                     # checkout
```

Open the store from the **Ports** tab, port 8080. `/topology` on the store shows its connections.

**Remember:** a missing address means fake data, not an error.

More detail: [Running the store](../modules/02-application-architecture/running-the-store.md)
