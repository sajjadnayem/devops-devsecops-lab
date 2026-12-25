#!/bin/bash
set -e
for name in identity wallet orders; do
  password="${name^^}_DB_PASSWORD"
  psql -v ON_ERROR_STOP=1 -U postgres \
    -c "CREATE ROLE ${name}_user LOGIN PASSWORD '${!password}'" \
    -c "CREATE DATABASE $name OWNER ${name}_user" \
    -c "REVOKE CONNECT ON DATABASE $name FROM PUBLIC"
done