-- Authenticated read-only access to the shared technical catalog.
-- Only explicitly published or demonstration records are visible to signed-in users.
-- No client role receives write access to shared catalog tables.

ALTER TABLE public.manufacturers
  ADD COLUMN is_public boolean NOT NULL DEFAULT false;
ALTER TABLE public.manufacturer_systems
  ADD COLUMN is_public boolean NOT NULL DEFAULT false;
ALTER TABLE public.technical_documents
  ADD COLUMN is_public boolean NOT NULL DEFAULT false;
ALTER TABLE public.evidence_sources
  ADD COLUMN is_public boolean NOT NULL DEFAULT false;
ALTER TABLE public.components
  ADD COLUMN is_public boolean NOT NULL DEFAULT false;
ALTER TABLE public.load_tables
  ADD COLUMN is_public boolean NOT NULL DEFAULT false;

REVOKE ALL PRIVILEGES ON TABLE
  public.manufacturers,
  public.system_families,
  public.manufacturer_systems,
  public.technical_documents,
  public.evidence_sources,
  public.components,
  public.load_tables
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.manufacturers,
  public.system_families,
  public.manufacturer_systems,
  public.technical_documents,
  public.evidence_sources,
  public.components,
  public.load_tables
TO authenticated;

CREATE POLICY manufacturers_read_published ON public.manufacturers
  FOR SELECT TO authenticated
  USING (is_demo OR is_public);

CREATE POLICY system_families_read_active ON public.system_families
  FOR SELECT TO authenticated
  USING (is_active);

CREATE POLICY manufacturer_systems_read_published ON public.manufacturer_systems
  FOR SELECT TO authenticated
  USING (is_demo OR is_public);

CREATE POLICY technical_documents_read_published ON public.technical_documents
  FOR SELECT TO authenticated
  USING (is_demo OR is_public);

CREATE POLICY evidence_sources_read_published ON public.evidence_sources
  FOR SELECT TO authenticated
  USING (origin_type = 'demostración' OR is_public);

CREATE POLICY components_read_published ON public.components
  FOR SELECT TO authenticated
  USING (is_demo OR is_public);

CREATE POLICY load_tables_read_published ON public.load_tables
  FOR SELECT TO authenticated
  USING (is_demo OR is_public);

COMMENT ON COLUMN public.manufacturers.is_public IS
  'Permite lectura del registro por usuarios autenticados; solo administración debe publicarlo.';
COMMENT ON COLUMN public.technical_documents.is_public IS
  'Publicación explícita de metadatos documentales; no implica permiso para redistribuir el archivo fuente.';
COMMENT ON COLUMN public.evidence_sources.is_public IS
  'Permite compartir la ficha de evidencia; los derechos de la fuente siguen siendo independientes.';
