# AWS Containers Retail Sample - Checkout Service

| Language | Persistence |
| -------- | ----------- |
| Node     | Redis       |

This service provides an API for storing customer data during the checkout process. Data is stored in Redis.

## Configuration

The following environment variables are available for configuring the service:

| Name                                    | Description                                                              | Default     |
| --------------------------------------- | ------------------------------------------------------------------------ | ----------- |
| `PORT`                                  | The port which the server will listen on                                 | `8080`      |
| `RETAIL_CHECKOUT_PERSISTENCE_PROVIDER`  | The persistence provider to use, can be `in-memory` or `redis`.          | `in-memory` |
| `RETAIL_CHECKOUT_PERSISTENCE_REDIS_URL` | The endpoint of the Redis server used to store state.                    | `""`        |
| `RETAIL_CHECKOUT_ENDPOINTS_ORDERS`      | The endpoint of the orders API. If empty uses a mock implementation      | `""`        |
| `RETAIL_CHECKOUT_ORDERS_TIMEOUT_MS`     | How long to wait for the orders API, from 100 to 30000 milliseconds      | `2000`      |
| `RETAIL_CHECKOUT_ORDERS_MAX_ATTEMPTS`   | How many times to try the orders API for one submit, from 1 to 5         | `3`         |
| `RETAIL_CHECKOUT_ORDERS_BREAKER_FAILURES` | Failed attempts in a row before the circuit opens, from 1 to 100       | `5`         |
| `RETAIL_CHECKOUT_ORDERS_BREAKER_OPEN_MS` | How long the circuit stays open, from 100 to 300000 milliseconds        | `10000`     |
| `RETAIL_CHECKOUT_PERSISTENCE_REDIS_TTL_SECONDS` | How long Redis keeps an unfinished checkout                     | `3600`      |
| `RETAIL_CHECKOUT_ENDPOINTS_WALLET`      | The endpoint of the wallet API. If empty, orders are not charged         | `""`        |
| `RETAIL_CHECKOUT_WALLET_SERVICE_KEY`    | Secret shared with the wallet. Required with a wallet endpoint           | `""`        |
| `RETAIL_CHECKOUT_ENDPOINTS_CATALOG`     | The endpoint of the catalog API. If empty, prices are not checked        | `""`        |
| `RETAIL_CHECKOUT_CATALOG_CACHE_SECONDS` | How long Redis keeps a product price                                     | `60`        |
| `RETAIL_CHECKOUT_LOG_FORMAT`            | `json` for one JSON object per line. Anything else gives readable text   | `""`        |
| `RETAIL_CHECKOUT_FEATURES`              | Features that are on, separated by commas. Known: `free-shipping`. Redis key `feature:<name>` with `on` or `off` decides first | `""` |
| `RETAIL_CHECKOUT_SHIPPING_NAME_PREFIX`  | A string prefix that can be applied to the names of the shipping options | `""`        |

The four limits that start with `RETAIL_CHECKOUT_ORDERS_` also exist for the wallet (`RETAIL_CHECKOUT_WALLET_`) and catalog (`RETAIL_CHECKOUT_CATALOG_`), with the same defaults.

## Endpoints

Several "utility" endpoints are provided with useful functionality for various scenarios:

| Method   | Name                     | Description                                                                        |
| -------- | ------------------------ | ---------------------------------------------------------------------------------- |
| `POST`   | `/chaos/status/{code}`   | All HTTP requests to API paths will return the given HTTP status code              |
| `DELETE` | `/chaos/status`          | Disables the HTTP status response above                                            |
| `POST`   | `/chaos/latency/{delay}` | All HTTP requests to API paths will have the specified delay added in milliseconds |
| `DELETE` | `/chaos/latency`         | Disables the HTTP response latency above                                           |
| `POST`   | `/chaos/health`          | Causes all health check requests to fail                                           |
| `DELETE` | `/chaos/health`          | Returns the health check to its default behavior                                   |

## Running

There are two main options for running the service:

### Local

Pre-requisites:

- Node.JS >= 16 installed

Run the application like so:

```
yarn start
```

The API endpoint will be available at `http://localhost:8080`.

### Docker

A `docker-compose.yml` file is included to run the service in Docker:

```
docker compose up
```

The API endpoint will be available at `http://localhost:8080`.

To clean up:

```
docker compose down
```
