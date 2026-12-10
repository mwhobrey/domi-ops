-- Fresh independent control database only. Does not rotate or overwrite existing logins.
\set ON_ERROR_STOP on
\getenv instance_id DELETION_LEDGER_INSTANCE_ID
\getenv reader_password LEDGER_READER_PASSWORD
\getenv operator_password LEDGER_OPERATOR_PASSWORD
SELECT :'instance_id' ~ '^[a-f0-9-]{36}$'
  AND :'reader_password' ~ '^[a-f0-9]{64}$'
  AND :'operator_password' ~ '^[a-f0-9]{64}$'
  AND :'reader_password' <> :'operator_password' AS valid_setup \gset
\if :valid_setup
\else
  \echo 'Installation UUID and separately generated 32-byte hex credentials required'
  \quit 1
\endif
\ir ../deletion-ledger.sql
BEGIN;
CREATE ROLE domi_ledger_api LOGIN PASSWORD :'reader_password';
CREATE ROLE domi_ledger_operator LOGIN PASSWORD :'operator_password';
GRANT domi_ledger_reader TO domi_ledger_api;
GRANT domi_ledger_writer TO domi_ledger_operator;
ALTER ROLE domi_ledger_api SET default_transaction_read_only=on;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
SELECT format('REVOKE CONNECT ON DATABASE %I FROM PUBLIC',current_database()) \gexec
SELECT format('GRANT CONNECT ON DATABASE %I TO domi_ledger_api,domi_ledger_operator',current_database()) \gexec
COMMIT;
