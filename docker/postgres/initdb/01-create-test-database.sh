#!/bin/sh
# Runs once, when the data volume is first initialised. Creates the isolated database used by
# integration tests so that tests can never touch development data.
set -eu
TEST_DB="${POSTGRES_TEST_DB:-app_test}"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
SELECT 'CREATE DATABASE "${TEST_DB}" OWNER "${POSTGRES_USER}"'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '${TEST_DB}')\gexec
SQL
