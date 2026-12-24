#!/usr/bin/env bash
# Starts the services of milestones 2.3 to 2.10 with their databases, tests them
# together, and removes everything it started. Uses its own ports and containers.
# Usage: bash scripts/labs/module-02-check.sh
set -uo pipefail
cd "$(dirname "$0")/../.."
WORK=$(mktemp -d)
PIDS=()
FAILED=0

cleanup() {
  echo "Cleaning up..."
  [ ${#PIDS[@]} -gt 0 ] && kill "${PIDS[@]}" 2>/dev/null
  wait 2>/dev/null
  docker rm -fv check-postgres check-redis check-rabbitmq check-kafka check-gateway >/dev/null 2>&1
  if [ "$FAILED" = 0 ]; then rm -rf "$WORK"; else echo "Logs are in $WORK"; fi
}
trap cleanup EXIT
trap 'FAILED=1; exit 130' INT TERM

stop_with() { # stop_with "reason" [log file]
  echo "STOPPED: $1"
  FAILED=1
  [ -n "${2:-}" ] && tail -20 "$2"
  exit 1
}
resources() { free -m | awk 'NR==2{print "Memory available: " $7 " MB"}'; df -h --output=avail,pcent / | awk 'NR==2{print "Disk free: " $1 " (" $2 " used)"}'; }
check() { # check "name" expected actual
  if [ "$2" = "$3" ]; then echo "PASS  $1"; else echo "FAIL  $1 (expected $2, got $3)"; FAILED=1; fi
}
ready() { # ready "name" container command...   waits for a database or broker
  local name=$1 container=$2 end=$((SECONDS + 120)); shift 2
  while [ $SECONDS -lt $end ]; do
    docker exec "$container" "$@" >/dev/null 2>&1 && return
    [ "$(docker inspect -f '{{.State.Running}}' "$container")" = true ] || break
    sleep 1
  done
  echo "--- $container"
  docker inspect -f 'state={{.State.Status}} exit={{.State.ExitCode}} out-of-memory={{.State.OOMKilled}}' "$container"
  docker logs --tail 25 "$container" 2>&1
  docker exec "$container" "$@" 2>&1 | tail -10
  resources
  stop_with "$name did not become ready"
}
# Only looks at the port. RabbitMQ's own tools run as root here, and one that runs before
# the server is up creates /var/lib/rabbitmq/.erlang.cookie as root: the server then cannot
# read it and stops.
amqp_ready() { ready RabbitMQ check-rabbitmq bash -c '</dev/tcp/127.0.0.1/5672'; }
wait_for() { # wait_for "name" log command...
  local name=$1 log=$2; shift 2
  for _ in $(seq 90); do "$@" >/dev/null 2>&1 && return; sleep 1; done
  stop_with "$name did not become ready" "$log"
}
start() { # start name folder command...
  local name=$1 folder=$2; shift 2
  (cd "$folder" && exec "$@") >"$WORK/$name.log" 2>&1 &
  PIDS+=($!)
  LAST=$!
}
get() { curl -sf --max-time 5 "$@"; }

SECRET=$(openssl rand -hex 32)
PASSWORD=$(openssl rand -hex 16)
CREDIT=100000
PG=127.0.0.1:25432 REDIS=127.0.0.1:26379 AMQP=127.0.0.1:25672 KAFKA=127.0.0.1:29092
CATALOG=http://127.0.0.1:28081 ORDERS=http://127.0.0.1:28083 CHECKOUT=http://127.0.0.1:28085
WALLET=http://127.0.0.1:28086 IDENTITY=http://127.0.0.1:28087 GATEWAY=http://127.0.0.1:28080

echo "Building (the first time takes a few minutes)..."
(cd application/services/catalog && go build -o "$WORK/catalog" .) >"$WORK/build-catalog.log" 2>&1 & B1=$!
(cd application/services/orders && ./mvnw -q package -Dtest='OrderOutboxTests,OrderServiceIdempotencyTests,CheckoutContractTests') >"$WORK/build-orders.log" 2>&1 & B2=$!
(cd application/services/checkout && yarn install --immutable && yarn build) >"$WORK/build-checkout.log" 2>&1 & B3=$!
(python3 -m venv "$WORK/venv" && "$WORK/venv/bin/pip" install -q \
  -r application/services/identity/requirements.txt -r application/services/wallet/requirements.txt \
  -r application/workers/notification/requirements.txt -r application/workers/fraud/requirements.txt) >"$WORK/build-python.log" 2>&1 & B4=$!
(docker pull -q postgres:17.12 && docker pull -q redis:8.12.2 &&
  docker pull -q rabbitmq:4.4.2-management && docker pull -q apache/kafka:4.3.2 && docker pull -q nginx:1.30.9-alpine) >"$WORK/build-images.log" 2>&1 & B5=$!
(cd application/frontend/account && npm ci --no-audit --no-fund && npm run build) >"$WORK/build-account.log" 2>&1 & B6=$!
wait $B1 || stop_with "catalog build" "$WORK/build-catalog.log"
wait $B2 || stop_with "orders build" "$WORK/build-orders.log"
wait $B3 || stop_with "checkout build" "$WORK/build-checkout.log"
wait $B4 || stop_with "python packages" "$WORK/build-python.log"
wait $B5 || stop_with "container images" "$WORK/build-images.log"
wait $B6 || stop_with "account app build" "$WORK/build-account.log"
PY=$WORK/venv/bin/python

echo "Starting databases and services..."
resources
docker run -d --name check-postgres --memory 256m -p $PG:5432 \
  -e POSTGRES_PASSWORD="$PASSWORD" postgres:17.12 >/dev/null || stop_with "PostgreSQL"
docker run -d --name check-redis --memory 64m -p $REDIS:6379 redis:8.12.2 >/dev/null || stop_with "Redis"
docker run -d --name check-rabbitmq --hostname check-rabbitmq --memory 512m -p $AMQP:5672 \
  -e RABBITMQ_DEFAULT_USER=store -e RABBITMQ_DEFAULT_PASS="$PASSWORD" \
  rabbitmq:4.4.2-management >/dev/null || stop_with "RabbitMQ"
# One at a time: starting everything together is too much for two cores
ready PostgreSQL check-postgres pg_isready -h 127.0.0.1 -U postgres
amqp_ready
# One Kafka node that is both broker and controller. It uses the same port
# inside and outside, because it tells its clients which address to use.
docker run -d --name check-kafka --memory 640m -p $KAFKA:29092 -e KAFKA_HEAP_OPTS="-Xms256m -Xmx256m" \
  -e KAFKA_NODE_ID=1 -e KAFKA_PROCESS_ROLES=broker,controller \
  -e KAFKA_CONTROLLER_QUORUM_VOTERS=1@localhost:9093 -e KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER \
  -e KAFKA_LISTENERS=PLAINTEXT://:29092,CONTROLLER://:9093 -e KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://$KAFKA \
  -e KAFKA_LISTENER_SECURITY_PROTOCOL_MAP=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT \
  -e KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1 -e KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS=0 \
  -e KAFKA_AUTO_CREATE_TOPICS_ENABLE=false apache/kafka:4.3.2 >/dev/null || stop_with "Kafka"
ready Kafka check-kafka env KAFKA_HEAP_OPTS=-Xmx96m /opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA \
  --create --if-not-exists --topic orders --partitions 3 --replication-factor 1
# Each service gets its own login and database
for name in identity wallet; do
  docker exec check-postgres psql -qU postgres \
    -c "CREATE ROLE ${name}_user LOGIN PASSWORD '$PASSWORD'" \
    -c "CREATE DATABASE $name OWNER ${name}_user" || stop_with "database $name"
done

openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out "$WORK/signing.pem" 2>/dev/null
export RETAIL_IDENTITY_DB_ENDPOINT=$PG RETAIL_IDENTITY_DB_PASSWORD=$PASSWORD
export RETAIL_IDENTITY_TOKEN_PRIVATE_KEY_FILE=$WORK/signing.pem
export RETAIL_WALLET_DB_ENDPOINT=$PG RETAIL_WALLET_DB_PASSWORD=$PASSWORD
export RETAIL_WALLET_SERVICE_KEY=$SECRET RETAIL_WALLET_IDENTITY_URL=$IDENTITY RETAIL_WALLET_OPENING_CREDIT=$CREDIT
for name in identity wallet; do
  (cd application/services/$name && "$PY" -m alembic upgrade head) >"$WORK/migrate-$name.log" 2>&1 ||
    stop_with "$name migration" "$WORK/migrate-$name.log"
done

export RETAIL_NOTIFICATION_RABBITMQ_URL="amqp://store:$PASSWORD@$AMQP/%2F" RETAIL_NOTIFICATION_RETRY_DELAY_MS=1000
export RETAIL_FRAUD_KAFKA_BROKERS=$KAFKA
start identity application/services/identity env PORT=28087 "$PY" -m app
start wallet application/services/wallet env PORT=28086 "$PY" -m app
start catalog application/services/catalog env PORT=28081 "$WORK/catalog"
start worker application/workers/notification "$PY" -m app
WORKER=$LAST
start fraud-1 application/workers/fraud "$PY" -m app
start orders application/services/orders env PORT=28083 LOGGING_STRUCTURED_FORMAT_CONSOLE=logstash RETAIL_ORDERS_MESSAGING_PROVIDER=rabbitmq \
  RETAIL_ORDERS_KAFKA_BROKERS=$KAFKA \
  RETAIL_ORDERS_MESSAGING_RABBITMQ_ADDRESSES=$AMQP RETAIL_ORDERS_MESSAGING_RABBITMQ_USERNAME=store \
  RETAIL_ORDERS_MESSAGING_RABBITMQ_PASSWORD="$PASSWORD" java -Xmx256m -jar target/orders-0.0.1-SNAPSHOT.jar
start checkout application/services/checkout env PORT=28085 RETAIL_CHECKOUT_LOG_FORMAT=json RETAIL_CHECKOUT_ENDPOINTS_ORDERS=$ORDERS \
  RETAIL_CHECKOUT_ENDPOINTS_WALLET=$WALLET RETAIL_CHECKOUT_WALLET_SERVICE_KEY="$SECRET" \
  RETAIL_CHECKOUT_ENDPOINTS_CATALOG=$CATALOG RETAIL_CHECKOUT_PERSISTENCE_PROVIDER=redis \
  RETAIL_CHECKOUT_PERSISTENCE_REDIS_URL=redis://$REDIS node dist/main
# Files are copied in, not mounted, so the container needs nothing from the host
docker create --name check-gateway --network host --memory 64m -e GATEWAY_PORT=28080 \
  -e WEB_ROOT=/usr/share/nginx/html -e IDENTITY_ADDRESS=127.0.0.1:28087 -e WALLET_ADDRESS=127.0.0.1:28086 \
  -e UI_ADDRESS=127.0.0.1:28088 nginx:1.30.9-alpine >/dev/null &&
  docker cp -q application/gateway/. check-gateway:/etc/nginx/templates/ &&
  docker cp -q application/frontend/account/dist/. check-gateway:/usr/share/nginx/html/account/ &&
  docker start check-gateway >/dev/null || stop_with "gateway"
ready gateway check-gateway wget -qO- $GATEWAY/gateway-health
wait_for identity "$WORK/identity.log" get $IDENTITY/health/ready
wait_for wallet "$WORK/wallet.log" get $WALLET/health/ready
wait_for catalog "$WORK/catalog.log" get $CATALOG/health
wait_for worker "$WORK/worker.log" grep -q "waiting for orders" "$WORK/worker.log"
wait_for orders "$WORK/orders.log" get $ORDERS/actuator/health
wait_for checkout "$WORK/checkout.log" get $CHECKOUT/health

LOGIN='{"email":"alice@example.com","password":"practice-password-1"}'
json() { curl -s --max-time 20 -H 'Content-Type: application/json' "$@"; }
json $IDENTITY/auth/register -d "$LOGIN" >/dev/null
TOKEN=$(json $IDENTITY/auth/login -d "$LOGIN" | jq -r .access_token)
ALICE=$(get -H "Authorization: Bearer $TOKEN" $IDENTITY/auth/me | jq -r .sub)
read -r PRODUCT PRICE < <(get $CATALOG/catalog/products | jq -r 'first(.[] | select(.price == 10000)) | "\(.id) \(.price)"')
TOTAL=$((PRICE + 15)) # plus 10 shipping and 5 tax

balance() { get -H "Authorization: Bearer $TOKEN" $WALLET/wallet | jq .balance; }
orders() { curl -s $ORDERS/orders | jq length; }
prepare() { # prepare quantity [city]. The price sent is a lie on purpose.
  json $CHECKOUT/checkout/"$ALICE"/update -d "{\"items\":[{\"id\":\"$PRODUCT\",\"name\":\"x\",\"quantity\":$1,\"price\":1}],
    \"shippingAddress\":{\"firstName\":\"Alice\",\"lastName\":\"Lee\",\"address1\":\"1 Main St\",\"city\":\"${2-Dhaka}\",
    \"state\":\"DH\",\"zip\":\"1000\",\"email\":\"alice@example.com\"},\"deliveryOptionToken\":\"priority-mail\"}"
}
submit() { json "$@" -o /dev/null -w '%{http_code}' -X POST $CHECKOUT/checkout/"$ALICE"/submit; }
redis() { docker exec check-redis redis-cli "$@"; }
dead() { docker exec check-rabbitmq rabbitmqctl -q list_queues name messages | awk '$1=="notifications.dead"{print $2}'; }
eventually() { # eventually expected command...   prints the last value seen
  local want=$1 got; shift
  for _ in $(seq 45); do got=$("$@"); [ "$got" = "$want" ] && break; sleep 1; done
  echo "$got"
}
sent() { grep -c "confirmation sent" "$WORK/worker.log"; }

echo
echo "Wallet and prices"
check "A new wallet has the opening credit" $CREDIT "$(balance)"
check "The catalog price is used, not the one sent" $TOTAL "$(prepare 1 | jq .total)"
check "Submit works" 201 "$(submit)"
check "The wallet paid the total" $((CREDIT - TOTAL)) "$(balance)"
prepare 1000 >/dev/null
check "Too expensive is refused" 402 "$(submit)"
check "No order was created for it" 1 "$(orders)"

echo "Slow orders service"
prepare 1 >/dev/null
curl -s -X POST $ORDERS/chaos/latency/4000 >/dev/null
check "Submit gives up" 504 "$(submit)"
curl -s -X DELETE $ORDERS/chaos/latency >/dev/null
check "Submit again works" 201 "$(submit)"
sleep 4
check "One order, not several" 2 "$(orders)"
check "Paid once, not several times" $((CREDIT - 2 * TOTAL)) "$(balance)"

echo "Redis"
check "The price is cached" "$PRICE" "$(redis GET "price:$PRODUCT")"
prepare 1 >/dev/null
TTL=$(redis TTL "checkout:$ALICE")
check "An unfinished checkout expires" yes "$([ "$TTL" -gt 0 ] && echo yes || echo "TTL $TTL")"

echo "Account app and gateway"
code() { curl -s -o /dev/null --max-time 20 -w '%{http_code}' "$@"; }
check "The account page loads" 200 "$(code $GATEWAY/account/)"
check "Sign-in works through the gateway" 200 "$(code -H 'Content-Type: application/json' -d "$LOGIN" $GATEWAY/api/auth/login)"
check "The wallet works through the gateway" 200 "$(code -H "Authorization: Bearer $TOKEN" $GATEWAY/api/wallet)"
for path in /proxy/orders "/proxy;x/orders" /utility/panic /api/charges; do
  check "Not public: $path" 404 "$(code "$GATEWAY$path")"
done
check "Password guessing is slowed down" yes "$([ "$(for _ in $(seq 10); do
  code -H 'Content-Type: application/json' -d '{"email":"alice@example.com","password":"wrong"}' $GATEWAY/api/auth/login; echo
done | grep -c 429)" -gt 0 ] && echo yes || echo no)"

echo "Validation, feature flag and request ID"
check "A negative quantity is refused" 400 "$(prepare -1 | jq .statusCode)"
BEFORE=$(balance)
prepare 1 "" >/dev/null
check "An address without a city is refused by orders" 502 "$(submit)"
check "The payment was refunded" "$BEFORE" "$(balance)"
redis SET feature:free-shipping on >/dev/null
check "Free shipping, switched on while running" $((TOTAL - 10)) "$(prepare 1 | jq .total)"
redis DEL feature:free-shipping >/dev/null
prepare 1 >/dev/null
TRACE=trace-$(openssl rand -hex 8)
check "An order with a known request ID" 201 "$(submit -H "X-Request-ID: $TRACE")"
traced() { local found=(); for name in checkout wallet orders worker fraud-1; do grep -q "$TRACE" "$WORK/$name.log" && found+=("$name"); done; echo "${found[*]}"; }
check "The ID is in the log of every service" "checkout wallet orders worker fraud-1" "$(eventually "checkout wallet orders worker fraud-1" traced)"
prepare 1 >/dev/null

echo "RabbitMQ"
check "Each order sent one confirmation" "$(orders)" "$(eventually "$(orders)" sent)"

"$PY" -W ignore::DeprecationWarning - <<'P'
import os, pika
with pika.BlockingConnection(pika.URLParameters(os.environ["RETAIL_NOTIFICATION_RABBITMQ_URL"])) as c:
    c.channel().basic_publish("orders-exchange", "", b"broken", pika.BasicProperties(delivery_mode=2))
P
check "A broken message goes to the dead queue" 1 "$(eventually 1 dead)"
docker restart check-rabbitmq >/dev/null
amqp_ready
check "The dead queue survives a broker restart" 1 "$(eventually 1 dead)"
kill "$WORKER"; wait "$WORKER" 2>/dev/null
start failing-worker application/workers/notification env RETAIL_NOTIFICATION_SIMULATE_FAILURE=true "$PY" -m app
wait_for "failing worker" "$WORK/failing-worker.log" grep -q "waiting for orders" "$WORK/failing-worker.log"
check "Submit works after the broker restart" 201 "$(submit)"
check "A job that keeps failing goes to the dead queue" 2 "$(eventually 2 dead)"
check "It was tried 3 times first" 3 "$(grep -c "attempt . failed" "$WORK/failing-worker.log")"

echo "Kafka"
results() { grep -cE "result=($2)" "$WORK/$1.log"; } # results consumer kind
partitions() { grep "partitions assigned" "$WORK/$1.log" | tail -1 | grep -oE '\[.*\]' | grep -oE '[0-9]+' | wc -l; }
shared() { echo $(($(partitions fraud-1) * $(partitions fraud-2))); } # 2 x 1 = 2
check "Each order became one event" "$(orders)" "$(eventually "$(orders)" results fraud-1 ok)"
docker stop check-kafka >/dev/null
prepare 3 >/dev/null
check "Submit works while Kafka is down" 201 "$(submit)"
docker start check-kafka >/dev/null
check "The event arrives later, and is suspicious" 1 "$(eventually 1 results fraud-1 suspicious)"
start fraud-2 application/workers/fraud "$PY" -m app
check "Two consumers share the 3 partitions" 2 "$(eventually 2 shared)"
start fraud-replay application/workers/fraud env RETAIL_FRAUD_GROUP=replay "$PY" -m app
check "A new group reads all old events again" "$(orders)" "$(eventually "$(orders)" results fraud-replay 'ok|suspicious')"

echo
echo "One order, followed by its request ID"
for name in checkout wallet orders worker fraud-1; do
  grep -h "$TRACE" "$WORK/$name.log" | jq -r --arg name "$name" '"  \($name): \(.message)"' | cut -c1-110
done

echo
if [ "$FAILED" = 0 ]; then echo "ALL CHECKS PASSED"; else echo "SOME CHECKS FAILED"; fi
exit "$FAILED"
