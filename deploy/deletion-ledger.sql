-- Run only on an independent control database. Never include this schema in an application restore.
-- psql --set=instance_id=<installation UUID> --file=deploy/deletion-ledger.sql
BEGIN;
CREATE SCHEMA IF NOT EXISTS domi_deletion_ledger;
REVOKE ALL ON SCHEMA domi_deletion_ledger FROM PUBLIC;
CREATE TABLE IF NOT EXISTS domi_deletion_ledger.instances (
  instance_id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS domi_deletion_ledger.tombstones (
  instance_id uuid NOT NULL REFERENCES domi_deletion_ledger.instances(instance_id),
  household_id uuid NOT NULL,
  case_digest text NOT NULL CHECK (case_digest ~ '^[a-f0-9]{64}$'),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(instance_id,household_id)
);
CREATE OR REPLACE FUNCTION domi_deletion_ledger.reject_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Deletion ledger is append only'; END $$;
DROP TRIGGER IF EXISTS immutable_tombstones ON domi_deletion_ledger.tombstones;
CREATE TRIGGER immutable_tombstones BEFORE UPDATE OR DELETE OR TRUNCATE ON domi_deletion_ledger.tombstones
  FOR EACH STATEMENT EXECUTE FUNCTION domi_deletion_ledger.reject_change();
DROP TRIGGER IF EXISTS immutable_instances ON domi_deletion_ledger.instances;
CREATE TRIGGER immutable_instances BEFORE UPDATE OR DELETE OR TRUNCATE ON domi_deletion_ledger.instances
  FOR EACH STATEMENT EXECUTE FUNCTION domi_deletion_ledger.reject_change();
INSERT INTO domi_deletion_ledger.instances(instance_id) VALUES(:'instance_id'::uuid) ON CONFLICT DO NOTHING;
-- Provision separate LOGIN roles out of band; grant these NOLOGIN capability roles to them.
DO $$ BEGIN
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='domi_ledger_reader') THEN CREATE ROLE domi_ledger_reader NOLOGIN; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='domi_ledger_writer') THEN CREATE ROLE domi_ledger_writer NOLOGIN; END IF;
END $$;
GRANT USAGE ON SCHEMA domi_deletion_ledger TO domi_ledger_reader,domi_ledger_writer;
GRANT SELECT ON ALL TABLES IN SCHEMA domi_deletion_ledger TO domi_ledger_reader,domi_ledger_writer;
GRANT INSERT ON domi_deletion_ledger.tombstones TO domi_ledger_writer;
COMMIT;
