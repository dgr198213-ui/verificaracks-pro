-- Procedencia documental (hash SHA-256, ubicación maestra, estado documental), vocabulario de estados
-- restringido en base de datos, tablas de cálculo y auditoría de solo adición, y contradicciones entre fuentes.
-- This migration is committed but intentionally NOT applied to the live database yet.
-- Orden de aplicación: 0000, 0001 y 0002 en una sola sesión, primero en un proyecto de staging.
-- Antes de aplicar, comprobar el estado remoto (ver drizzle/migrations/README.md).

ALTER TABLE public.technical_documents
  ADD COLUMN sha256 text,
  ADD COLUMN master_location text,
  ADD COLUMN document_status text;
--> statement-breakpoint
ALTER TABLE public.technical_documents
  ADD CONSTRAINT technical_documents_sha256_format
    CHECK (sha256 IS NULL OR sha256 ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT technical_documents_document_status_check
    CHECK (document_status IS NULL OR document_status IN (
      'pendiente_revision',
      'original_conservado',
      'copia_de_trabajo',
      'derivado',
      'sustituido',
      'duplicado_confirmado'
    )),
  ADD CONSTRAINT technical_documents_verified_requires_hash
    CHECK (verification_status <> 'verificado' OR sha256 IS NOT NULL);
--> statement-breakpoint
CREATE INDEX technical_documents_sha256_idx
  ON public.technical_documents(sha256)
  WHERE sha256 IS NOT NULL;
--> statement-breakpoint
ALTER TABLE public.technical_documents
  ADD CONSTRAINT technical_documents_verification_status_check
    CHECK (verification_status IN (
      'pendiente',
      'en_revision',
      'documentado_no_validado',
      'verificado',
      'contradictorio',
      'estimado',
      'rechazado'
    ));
--> statement-breakpoint
ALTER TABLE public.evidence_sources
  ADD CONSTRAINT evidence_sources_verification_status_check
    CHECK (verification_status IN (
      'pendiente',
      'en_revision',
      'documentado_no_validado',
      'verificado',
      'contradictorio',
      'estimado',
      'rechazado'
    ));
--> statement-breakpoint
ALTER TABLE public.components
  ADD CONSTRAINT components_verification_status_check
    CHECK (verification_status IN (
      'pendiente',
      'en_revision',
      'documentado_no_validado',
      'verificado',
      'contradictorio',
      'estimado',
      'rechazado'
    ));
--> statement-breakpoint
ALTER TABLE public.load_tables
  ADD CONSTRAINT load_tables_verification_status_check
    CHECK (verification_status IN (
      'pendiente',
      'en_revision',
      'documentado_no_validado',
      'verificado',
      'contradictorio',
      'estimado',
      'rechazado'
    ));
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.forbid_row_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'La tabla % es de solo adición: no se permite % de filas.', TG_TABLE_NAME, TG_OP
    USING ERRCODE = '42501';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER calculation_runs_append_only
  BEFORE UPDATE OR DELETE ON public.calculation_runs
  FOR EACH ROW EXECUTE FUNCTION public.forbid_row_change();
--> statement-breakpoint
CREATE TRIGGER calculation_checks_append_only
  BEFORE UPDATE OR DELETE ON public.calculation_checks
  FOR EACH ROW EXECUTE FUNCTION public.forbid_row_change();
--> statement-breakpoint
CREATE TRIGGER audit_log_append_only
  BEFORE UPDATE OR DELETE ON public.audit_log
  FOR EACH ROW EXECUTE FUNCTION public.forbid_row_change();
--> statement-breakpoint
CREATE TABLE public.data_conflicts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  source_a_id uuid NOT NULL REFERENCES public.evidence_sources(id) ON DELETE RESTRICT,
  value_a text NOT NULL,
  source_b_id uuid NOT NULL REFERENCES public.evidence_sources(id) ON DELETE RESTRICT,
  value_b text NOT NULL,
  conflict_status text NOT NULL DEFAULT 'abierta',
  resolution text,
  resolved_by text,
  resolved_at date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT data_conflicts_distinct_sources CHECK (source_a_id <> source_b_id),
  CONSTRAINT data_conflicts_status_check CHECK (conflict_status IN ('abierta', 'en_analisis', 'resuelta')),
  CONSTRAINT data_conflicts_resolved_requires_record CHECK (
    conflict_status <> 'resuelta'
    OR (resolution IS NOT NULL AND resolved_by IS NOT NULL AND resolved_at IS NOT NULL)
  )
);
--> statement-breakpoint
CREATE INDEX data_conflicts_source_a_idx ON public.data_conflicts(source_a_id);
--> statement-breakpoint
CREATE INDEX data_conflicts_source_b_idx ON public.data_conflicts(source_b_id);
--> statement-breakpoint
ALTER TABLE public.data_conflicts ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE public.data_conflicts FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT ALL PRIVILEGES ON TABLE public.data_conflicts TO service_role;
--> statement-breakpoint
CREATE TRIGGER audit_conflicts
  AFTER INSERT OR UPDATE OR DELETE ON public.data_conflicts
  FOR EACH ROW EXECUTE FUNCTION public.record_catalog_audit();
