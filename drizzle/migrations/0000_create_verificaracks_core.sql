CREATE TABLE public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_table text NOT NULL,
  entity_id text,
  action text NOT NULL,
  actor text NOT NULL DEFAULT 'Usuario colaborativo',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.audit_log TO anon, authenticated;
GRANT ALL ON public.audit_log TO service_role;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lectura pública de auditoría" ON public.audit_log FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Registro de auditoría" ON public.audit_log FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE TABLE public.manufacturers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name text NOT NULL,
  legal_name text,
  country text,
  website text,
  contact text,
  verification_status text NOT NULL DEFAULT 'pendiente',
  notes text,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.manufacturers TO anon, authenticated;
GRANT ALL ON public.manufacturers TO service_role;
ALTER TABLE public.manufacturers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Catálogo público de fabricantes" ON public.manufacturers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Alta colaborativa de fabricantes" ON public.manufacturers FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Edición colaborativa de fabricantes" ON public.manufacturers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Borrado colaborativo de fabricantes" ON public.manufacturers FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.system_families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  load_method text NOT NULL,
  calculation_adapter text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.system_families TO anon, authenticated;
GRANT ALL ON public.system_families TO service_role;
ALTER TABLE public.system_families ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Catálogo público de familias" ON public.system_families FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Alta colaborativa de familias" ON public.system_families FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Edición colaborativa de familias" ON public.system_families FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Borrado colaborativo de familias" ON public.system_families FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.manufacturer_systems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer_id uuid NOT NULL REFERENCES public.manufacturers(id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES public.system_families(id) ON DELETE RESTRICT,
  commercial_name text NOT NULL,
  model_series text,
  status text NOT NULL DEFAULT 'pendiente',
  notes text,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX manufacturer_systems_manufacturer_idx ON public.manufacturer_systems(manufacturer_id);
CREATE INDEX manufacturer_systems_family_idx ON public.manufacturer_systems(family_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.manufacturer_systems TO anon, authenticated;
GRANT ALL ON public.manufacturer_systems TO service_role;
ALTER TABLE public.manufacturer_systems ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Catálogo público de sistemas" ON public.manufacturer_systems FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Alta colaborativa de sistemas" ON public.manufacturer_systems FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Edición colaborativa de sistemas" ON public.manufacturer_systems FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Borrado colaborativo de sistemas" ON public.manufacturer_systems FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.technical_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer_id uuid REFERENCES public.manufacturers(id) ON DELETE SET NULL,
  system_id uuid REFERENCES public.manufacturer_systems(id) ON DELETE SET NULL,
  document_type text NOT NULL,
  title text NOT NULL,
  url text,
  file_reference text,
  issuer text NOT NULL,
  revision text NOT NULL,
  document_date date,
  page_count integer,
  rights_usage text,
  verification_status text NOT NULL DEFAULT 'pendiente',
  is_demo boolean NOT NULL DEFAULT false,
  supersedes_id uuid REFERENCES public.technical_documents(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX technical_documents_manufacturer_idx ON public.technical_documents(manufacturer_id);
CREATE INDEX technical_documents_system_idx ON public.technical_documents(system_id);
CREATE INDEX technical_documents_supersedes_idx ON public.technical_documents(supersedes_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.technical_documents TO anon, authenticated;
GRANT ALL ON public.technical_documents TO service_role;
ALTER TABLE public.technical_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Biblioteca pública" ON public.technical_documents FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Alta colaborativa de documentos" ON public.technical_documents FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Edición colaborativa de documentos" ON public.technical_documents FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Borrado colaborativo de documentos" ON public.technical_documents FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.evidence_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.technical_documents(id) ON DELETE SET NULL,
  origin_type text NOT NULL,
  reference text NOT NULL,
  page text,
  revision text,
  application_conditions text NOT NULL,
  verifier text,
  verified_at timestamptz,
  verification_status text NOT NULL DEFAULT 'pendiente',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX evidence_sources_document_idx ON public.evidence_sources(document_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.evidence_sources TO anon, authenticated;
GRANT ALL ON public.evidence_sources TO service_role;
ALTER TABLE public.evidence_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Evidencias públicas" ON public.evidence_sources FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Alta colaborativa de evidencias" ON public.evidence_sources FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Edición colaborativa de evidencias" ON public.evidence_sources FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Borrado colaborativo de evidencias" ON public.evidence_sources FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.components (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer_id uuid NOT NULL REFERENCES public.manufacturers(id) ON DELETE CASCADE,
  system_id uuid REFERENCES public.manufacturer_systems(id) ON DELETE SET NULL,
  source_id uuid REFERENCES public.evidence_sources(id) ON DELETE SET NULL,
  component_type text NOT NULL,
  reference text NOT NULL,
  revision text NOT NULL DEFAULT '0',
  geometry jsonb NOT NULL DEFAULT '{}'::jsonb,
  material text,
  mechanical_properties jsonb NOT NULL DEFAULT '{}'::jsonb,
  verification_status text NOT NULL DEFAULT 'pendiente',
  is_demo boolean NOT NULL DEFAULT false,
  supersedes_id uuid REFERENCES public.components(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX components_manufacturer_idx ON public.components(manufacturer_id);
CREATE INDEX components_system_idx ON public.components(system_id);
CREATE INDEX components_source_idx ON public.components(source_id);
CREATE INDEX components_supersedes_idx ON public.components(supersedes_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.components TO anon, authenticated;
GRANT ALL ON public.components TO service_role;
ALTER TABLE public.components ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Componentes públicos" ON public.components FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Alta colaborativa de componentes" ON public.components FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Edición colaborativa de componentes" ON public.components FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Borrado colaborativo de componentes" ON public.components FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.load_tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer_id uuid NOT NULL REFERENCES public.manufacturers(id) ON DELETE CASCADE,
  system_id uuid REFERENCES public.manufacturer_systems(id) ON DELETE SET NULL,
  document_id uuid REFERENCES public.technical_documents(id) ON DELETE SET NULL,
  source_id uuid REFERENCES public.evidence_sources(id) ON DELETE SET NULL,
  capacity_unit text NOT NULL,
  declared_value numeric NOT NULL,
  scope text NOT NULL,
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  revision text NOT NULL,
  page text,
  source_date date,
  verification_status text NOT NULL DEFAULT 'pendiente',
  data_kind text NOT NULL DEFAULT 'comercial',
  is_demo boolean NOT NULL DEFAULT false,
  supersedes_id uuid REFERENCES public.load_tables(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX load_tables_manufacturer_idx ON public.load_tables(manufacturer_id);
CREATE INDEX load_tables_system_idx ON public.load_tables(system_id);
CREATE INDEX load_tables_document_idx ON public.load_tables(document_id);
CREATE INDEX load_tables_source_idx ON public.load_tables(source_id);
CREATE INDEX load_tables_supersedes_idx ON public.load_tables(supersedes_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.load_tables TO anon, authenticated;
GRANT ALL ON public.load_tables TO service_role;
ALTER TABLE public.load_tables ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cargas públicas" ON public.load_tables FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Alta colaborativa de cargas" ON public.load_tables FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Edición colaborativa de cargas" ON public.load_tables FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Borrado colaborativo de cargas" ON public.load_tables FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.configurations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.system_families(id) ON DELETE RESTRICT,
  manufacturer_id uuid REFERENCES public.manufacturers(id) ON DELETE SET NULL,
  system_id uuid REFERENCES public.manufacturer_systems(id) ON DELETE SET NULL,
  name text NOT NULL,
  inputs jsonb NOT NULL,
  installation_conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_demo boolean NOT NULL DEFAULT false,
  created_by text NOT NULL DEFAULT 'Usuario colaborativo',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX configurations_family_idx ON public.configurations(family_id);
CREATE INDEX configurations_manufacturer_idx ON public.configurations(manufacturer_id);
CREATE INDEX configurations_system_idx ON public.configurations(system_id);
GRANT SELECT, INSERT, DELETE ON public.configurations TO anon, authenticated;
GRANT ALL ON public.configurations TO service_role;
ALTER TABLE public.configurations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Configuraciones públicas" ON public.configurations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Creación de configuraciones" ON public.configurations FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Borrado de configuraciones" ON public.configurations FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.calculation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  configuration_id uuid NOT NULL REFERENCES public.configurations(id) ON DELETE CASCADE,
  engine text NOT NULL,
  engine_version text NOT NULL,
  inputs jsonb NOT NULL,
  results jsonb NOT NULL,
  units jsonb NOT NULL,
  warnings jsonb NOT NULL DEFAULT '[]'::jsonb,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  overall_status text NOT NULL,
  run_by text NOT NULL DEFAULT 'Usuario colaborativo',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX calculation_runs_configuration_idx ON public.calculation_runs(configuration_id);
CREATE INDEX calculation_runs_created_idx ON public.calculation_runs(created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.calculation_runs TO anon, authenticated;
GRANT ALL ON public.calculation_runs TO service_role;
ALTER TABLE public.calculation_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cálculos públicos" ON public.calculation_runs FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Creación de cálculos" ON public.calculation_runs FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Borrado de cálculos" ON public.calculation_runs FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE public.calculation_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES public.calculation_runs(id) ON DELETE CASCADE,
  check_code text NOT NULL,
  check_name text NOT NULL,
  demand numeric,
  resistance numeric,
  ratio numeric,
  unit text,
  criterion text NOT NULL,
  status text NOT NULL,
  justification text NOT NULL,
  missing_data jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX calculation_checks_run_idx ON public.calculation_checks(run_id);
GRANT SELECT, INSERT, DELETE ON public.calculation_checks TO anon, authenticated;
GRANT ALL ON public.calculation_checks TO service_role;
ALTER TABLE public.calculation_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comprobaciones públicas" ON public.calculation_checks FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Creación de comprobaciones" ON public.calculation_checks FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Borrado de comprobaciones" ON public.calculation_checks FOR DELETE TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.record_catalog_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_log (entity_table, entity_id, action, details)
  VALUES (TG_TABLE_NAME, COALESCE(NEW.id::text, OLD.id::text), TG_OP, jsonb_build_object('new', to_jsonb(NEW), 'old', to_jsonb(OLD)));
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER audit_manufacturers AFTER INSERT OR UPDATE OR DELETE ON public.manufacturers FOR EACH ROW EXECUTE FUNCTION public.record_catalog_audit();
CREATE TRIGGER audit_families AFTER INSERT OR UPDATE OR DELETE ON public.system_families FOR EACH ROW EXECUTE FUNCTION public.record_catalog_audit();
CREATE TRIGGER audit_systems AFTER INSERT OR UPDATE OR DELETE ON public.manufacturer_systems FOR EACH ROW EXECUTE FUNCTION public.record_catalog_audit();
CREATE TRIGGER audit_documents AFTER INSERT OR UPDATE OR DELETE ON public.technical_documents FOR EACH ROW EXECUTE FUNCTION public.record_catalog_audit();
CREATE TRIGGER audit_components AFTER INSERT OR UPDATE OR DELETE ON public.components FOR EACH ROW EXECUTE FUNCTION public.record_catalog_audit();
CREATE TRIGGER audit_loads AFTER INSERT OR UPDATE OR DELETE ON public.load_tables FOR EACH ROW EXECUTE FUNCTION public.record_catalog_audit();
CREATE TRIGGER audit_calculations AFTER INSERT OR DELETE ON public.calculation_runs FOR EACH ROW EXECUTE FUNCTION public.record_catalog_audit();

INSERT INTO public.manufacturers (id, brand_name, verification_status, notes) VALUES
('10000000-0000-0000-0000-000000000001','Polypal','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000002','Record','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000003','ATOX','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000004','Esnova','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000005','Noega Systems','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000006','Tecny-Stand','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000007','AR Racking','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000008','Mecalux','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000009','SSI SCHÄFER','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000010','Dexion','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000011','stow','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-000000000012','BITO','pendiente','Registro inicial pendiente de completar y verificar. No se han cargado capacidades ni referencias técnicas.'),
('10000000-0000-0000-0000-0000000000d1','DEMO RACKS (ficticio)','pendiente','Fabricante ficticio exclusivamente para probar la interfaz. Ningún dato es real.'),
('10000000-0000-0000-0000-0000000000d2','DEMO INDUSTRIAL (ficticio)','pendiente','Fabricante ficticio exclusivamente para probar la interfaz. Ningún dato es real.');
UPDATE public.manufacturers SET is_demo = true WHERE id IN ('10000000-0000-0000-0000-0000000000d1','10000000-0000-0000-0000-0000000000d2');

INSERT INTO public.system_families (id, code, name, description, load_method, calculation_adapter) VALUES
('20000000-0000-0000-0000-000000000001','APR','Estantería convencional para palés','Sistema convencional de acceso directo a palés.','Capacidad declarada por palé, nivel, vano o bastidor; cálculo preliminar de largueros cuando hay propiedades suficientes.','apr-prelim'),
('20000000-0000-0000-0000-000000000002','COMPACTA','Compacta drive-in / drive-through','Sistemas compactos por acumulación con carril de apoyo.','Modo documental; adaptador de cálculo pendiente.',NULL),
('20000000-0000-0000-0000-000000000003','PUSH_BACK','Push-back','Almacenamiento por acumulación con carros o rodillos.','Modo documental; adaptador de cálculo pendiente.',NULL),
('20000000-0000-0000-0000-000000000004','PALLET_FLOW','Dinámica pallet flow','Canales dinámicos por gravedad.','Modo documental; adaptador de cálculo pendiente.',NULL),
('20000000-0000-0000-0000-000000000005','PALLET_SHUTTLE','Pallet shuttle','Sistemas compactos con lanzadera.','Modo documental; adaptador de cálculo pendiente.',NULL),
('20000000-0000-0000-0000-000000000006','MOVIL','Estantería móvil','Bases móviles sobre carriles.','Modo documental; adaptador de cálculo pendiente.',NULL),
('20000000-0000-0000-0000-000000000007','CANTILEVER','Cantilever','Almacenamiento de cargas largas sobre brazos.','Modo documental; adaptador de cálculo pendiente.',NULL),
('20000000-0000-0000-0000-000000000008','PICKING','Picking / estantería manual','Almacenamiento y preparación manual de pedidos.','Modo documental; adaptador de cálculo pendiente.',NULL),
('20000000-0000-0000-0000-000000000009','ENTREPLANTA','Entreplantas','Superficies elevadas de almacenamiento o trabajo.','Modo documental; adaptador de cálculo pendiente.',NULL),
('20000000-0000-0000-0000-000000000010','BOBINAS','Sistemas para bobinas','Sistemas específicos para bobinas.','Modo documental; adaptador específico pendiente.',NULL),
('20000000-0000-0000-0000-000000000011','NEUMATICOS','Sistemas para neumáticos','Sistemas específicos para neumáticos.','Modo documental; adaptador específico pendiente.',NULL),
('20000000-0000-0000-0000-000000000012','BIDONES','Sistemas para bidones','Sistemas específicos para bidones.','Modo documental; adaptador específico pendiente.',NULL),
('20000000-0000-0000-0000-000000000013','ARCHIVO','Sistemas de archivo','Sistemas específicos de archivo.','Modo documental; adaptador específico pendiente.',NULL),
('20000000-0000-0000-0000-000000000014','AUTOMATIZADO','Sistemas automatizados','Soluciones automáticas de almacenamiento.','Modo documental; adaptador específico pendiente.',NULL);

INSERT INTO public.manufacturer_systems (id, manufacturer_id, family_id, commercial_name, model_series, status, notes, is_demo) VALUES
('30000000-0000-0000-0000-0000000000d1','10000000-0000-0000-0000-0000000000d1','20000000-0000-0000-0000-000000000001','Sistema APR de demostración (ficticio)','DEMO-2700','pendiente','Sistema ficticio. No corresponde a ningún producto comercial.',true),
('30000000-0000-0000-0000-0000000000d2','10000000-0000-0000-0000-0000000000d2','20000000-0000-0000-0000-000000000001','Sistema APR alternativo (ficticio)','DEMO-2700-B','pendiente','Sistema ficticio. No corresponde a ningún producto comercial.',true);

INSERT INTO public.technical_documents (id, manufacturer_id, system_id, document_type, title, issuer, revision, document_date, page_count, rights_usage, verification_status, is_demo) VALUES
('40000000-0000-0000-0000-0000000000d1','10000000-0000-0000-0000-0000000000d1','30000000-0000-0000-0000-0000000000d1','Documento de demostración','Documento ficticio de demostración — DEMO RACKS','VerificaRacks (contenido ficticio)','DEMO-0','2026-01-01',1,'Contenido ficticio generado para pruebas; no es una fuente técnica real.','pendiente',true),
('40000000-0000-0000-0000-0000000000d2','10000000-0000-0000-0000-0000000000d2','30000000-0000-0000-0000-0000000000d2','Documento de demostración','Documento ficticio de demostración — DEMO INDUSTRIAL','VerificaRacks (contenido ficticio)','DEMO-0','2026-01-01',1,'Contenido ficticio generado para pruebas; no es una fuente técnica real.','pendiente',true);

INSERT INTO public.evidence_sources (id, document_id, origin_type, reference, page, revision, application_conditions, verification_status) VALUES
('50000000-0000-0000-0000-0000000000d1','40000000-0000-0000-0000-0000000000d1','demostración','DEMO-SOURCE-A','1','DEMO-0','Solo prueba de interfaz. No utilizar para proyecto ni verificación real.','pendiente'),
('50000000-0000-0000-0000-0000000000d2','40000000-0000-0000-0000-0000000000d2','demostración','DEMO-SOURCE-B','1','DEMO-0','Solo prueba de interfaz. No utilizar para proyecto ni verificación real.','pendiente');

INSERT INTO public.components (id, manufacturer_id, system_id, source_id, component_type, reference, revision, geometry, material, mechanical_properties, verification_status, is_demo) VALUES
('60000000-0000-0000-0000-0000000000d1','10000000-0000-0000-0000-0000000000d1','30000000-0000-0000-0000-0000000000d1','50000000-0000-0000-0000-0000000000d1','larguero','DEMO-B2700','DEMO-0','{"length_mm":2700,"profile":"Perfil ficticio DEMO","thickness_mm":2}'::jsonb,'Acero ficticio DEMO','{"iy_cm4":95,"wel_cm3":35,"av_cm2":4.5,"fy_mpa":235,"e_mpa":210000}'::jsonb,'pendiente',true),
('60000000-0000-0000-0000-0000000000d2','10000000-0000-0000-0000-0000000000d2','30000000-0000-0000-0000-0000000000d2','50000000-0000-0000-0000-0000000000d2','larguero','DEMO-B2700-B','DEMO-0','{"length_mm":2700,"profile":"Perfil ficticio DEMO B","thickness_mm":2}'::jsonb,'Acero ficticio DEMO','{"iy_cm4":95,"wel_cm3":35,"av_cm2":4.5,"fy_mpa":235,"e_mpa":210000}'::jsonb,'pendiente',true);

INSERT INTO public.load_tables (id, manufacturer_id, system_id, document_id, source_id, capacity_unit, declared_value, scope, configuration, conditions, revision, page, source_date, verification_status, data_kind, is_demo) VALUES
('70000000-0000-0000-0000-0000000000d1','10000000-0000-0000-0000-0000000000d1','30000000-0000-0000-0000-0000000000d1','40000000-0000-0000-0000-0000000000d1','50000000-0000-0000-0000-0000000000d1','kg',1000,'por palé','{"span_mm":2700,"height_mm":6000,"levels":4,"pallets_per_level":2,"component":"DEMO-B2700"}'::jsonb,'{"distribution":"uniforme","installation":"interior","note":"Valor ficticio de demostración"}'::jsonb,'DEMO-0','1','2026-01-01','pendiente','demostración',true),
('70000000-0000-0000-0000-0000000000d2','10000000-0000-0000-0000-0000000000d2','30000000-0000-0000-0000-0000000000d2','40000000-0000-0000-0000-0000000000d2','50000000-0000-0000-0000-0000000000d2','kg',1100,'por palé','{"span_mm":2700,"height_mm":6000,"levels":4,"pallets_per_level":2,"component":"DEMO-B2700-B"}'::jsonb,'{"distribution":"uniforme","installation":"interior","note":"Valor ficticio de demostración"}'::jsonb,'DEMO-0','1','2026-01-01','pendiente','demostración',true);

-- Fail closed before this migration finishes. The historical catalog policies above
-- are retained only to preserve the original schema intent; they must never become
-- an externally reachable state, even briefly during first-time provisioning.
DO $$
DECLARE
  item record;
BEGIN
  FOR item IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', item.policyname, item.schemaname, item.tablename);
  END LOOP;
END;
$$;

REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_catalog_audit() FROM PUBLIC, anon, authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
