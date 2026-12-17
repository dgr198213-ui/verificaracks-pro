-- Restrict direct PostgREST access to VerificaRacks application data.
-- All reads/writes must pass through authenticated server functions using service_role.
-- This migration is committed but intentionally NOT applied to the live database yet.

DO $$
DECLARE
  item record;
BEGIN
  FOR item IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'manufacturers',
        'system_families',
        'manufacturer_systems',
        'technical_documents',
        'evidence_sources',
        'components',
        'load_tables',
        'configurations',
        'calculation_runs',
        'calculation_checks',
        'audit_log'
      )
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', item.policyname, item.schemaname, item.tablename);
  END LOOP;
END $$;
--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE
  public.manufacturers,
  public.system_families,
  public.manufacturer_systems,
  public.technical_documents,
  public.evidence_sources,
  public.components,
  public.load_tables,
  public.configurations,
  public.calculation_runs,
  public.calculation_checks,
  public.audit_log
FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT ALL PRIVILEGES ON TABLE
  public.manufacturers,
  public.system_families,
  public.manufacturer_systems,
  public.technical_documents,
  public.evidence_sources,
  public.components,
  public.load_tables,
  public.configurations,
  public.calculation_runs,
  public.calculation_checks,
  public.audit_log
TO service_role;
--> statement-breakpoint
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
