-- VerificaRacks Pro: identidad organizativa y almacenamiento sincronizable privado por usuario.
-- No altera las tablas heredadas del catálogo/cálculos: siguen bloqueadas por 0001.
-- Aplicar solo después de revisar 0000-0002 en un entorno limpio de VerificaRacks Pro.

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 160),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'engineer', 'inspector', 'viewer')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);
CREATE INDEX organization_members_user_idx ON public.organization_members(user_id, status);
CREATE INDEX organization_members_org_idx ON public.organization_members(organization_id, status);

CREATE TABLE public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.workspace_records (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (length(trim(record_type)) BETWEEN 1 AND 100),
  payload jsonb NOT NULL,
  local_updated_at timestamptz NOT NULL,
  server_updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX workspace_records_owner_org_idx
  ON public.workspace_records(owner_id, organization_id, server_updated_at DESC);
CREATE INDEX workspace_records_org_idx
  ON public.workspace_records(organization_id, server_updated_at DESC);

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_records ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.organizations, public.organization_members, public.user_profiles, public.workspace_records FROM PUBLIC, anon;
GRANT SELECT, INSERT ON public.organizations TO authenticated;
REVOKE UPDATE ON public.organizations FROM authenticated;
GRANT UPDATE (name, updated_at) ON public.organizations TO authenticated;
GRANT SELECT, INSERT ON public.organization_members TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.user_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspace_records TO authenticated;
GRANT ALL ON public.organizations, public.organization_members, public.user_profiles, public.workspace_records TO service_role;

-- Until invitations are implemented, only the creator can resolve organization metadata.
-- This avoids a recursive RLS dependency between organizations and organization_members.
CREATE POLICY organizations_select_creator ON public.organizations
  FOR SELECT TO authenticated
  USING (created_by = (select auth.uid()));
CREATE POLICY organizations_insert_creator ON public.organizations
  FOR INSERT TO authenticated WITH CHECK (created_by = (select auth.uid()));
CREATE POLICY organizations_update_admin ON public.organizations
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.organization_members m
    WHERE m.organization_id = id AND m.user_id = (select auth.uid())
      AND m.status = 'active' AND m.role IN ('owner', 'admin')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.organization_members m
    WHERE m.organization_id = id AND m.user_id = (select auth.uid())
      AND m.status = 'active' AND m.role IN ('owner', 'admin')
  ));

CREATE POLICY organization_members_select_self ON public.organization_members
  FOR SELECT TO authenticated USING (coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) = false AND user_id = (select auth.uid()));
CREATE POLICY organization_members_insert_initial_owner ON public.organization_members
  FOR INSERT TO authenticated WITH CHECK (
    coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    AND     user_id = (select auth.uid()) AND role = 'owner' AND status = 'active'
    AND EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = organization_id AND o.created_by = (select auth.uid())
    )
  );

CREATE POLICY user_profiles_select_self ON public.user_profiles
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY user_profiles_insert_self ON public.user_profiles
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY user_profiles_update_self ON public.user_profiles
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY workspace_records_select_owner_member ON public.workspace_records
  FOR SELECT TO authenticated USING (
    coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    AND     owner_id = (select auth.uid()) AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  );
CREATE POLICY workspace_records_insert_owner_member ON public.workspace_records
  FOR INSERT TO authenticated WITH CHECK (
    coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    AND     owner_id = (select auth.uid()) AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  );
CREATE POLICY workspace_records_update_owner_member ON public.workspace_records
  FOR UPDATE TO authenticated USING (
    coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    AND     owner_id = (select auth.uid()) AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  ) WITH CHECK (
    coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    AND     owner_id = (select auth.uid()) AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  );
CREATE POLICY workspace_records_delete_owner_member ON public.workspace_records
  FOR DELETE TO authenticated USING (
    coalesce((select auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    AND     owner_id = (select auth.uid()) AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  );

COMMENT ON TABLE public.workspace_records IS
  'Copia sincronizable de registros privados del usuario; la fuente local principal permanece en IndexedDB.';

-- Crea organización y primera membresía en una sola transacción. SECURITY INVOKER
-- mantiene RLS activo; auth.uid() procede del JWT, nunca de parámetros del cliente.
CREATE FUNCTION public.create_organization(p_name text)
RETURNS TABLE (id uuid, name text)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  created_organization_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF length(trim(p_name)) NOT BETWEEN 2 AND 160 THEN
    RAISE EXCEPTION 'Organization name must contain 2 to 160 characters';
  END IF;

  INSERT INTO public.organizations (name, created_by)
  VALUES (trim(p_name), auth.uid())
  RETURNING organizations.id INTO created_organization_id;

  INSERT INTO public.organization_members (organization_id, user_id, role, status)
  VALUES (created_organization_id, auth.uid(), 'owner', 'active');

  RETURN QUERY
  SELECT organization_row.id, organization_row.name
  FROM public.organizations AS organization_row
  WHERE organization_row.id = created_organization_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_organization(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_organization(text) TO authenticated;
