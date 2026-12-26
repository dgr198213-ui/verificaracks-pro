-- Performance hardening for authenticated RLS policies.
-- Keep auth.jwt() evaluation outside per-row policy execution and index the
-- organizations creator foreign key used by the initial-owner flow.

CREATE INDEX organizations_created_by_idx
  ON public.organizations(created_by);

DROP POLICY organization_members_select_self ON public.organization_members;
CREATE POLICY organization_members_select_self ON public.organization_members
  FOR SELECT TO authenticated
  USING (
    coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND user_id = (select auth.uid())
  );

DROP POLICY organization_members_insert_initial_owner ON public.organization_members;
CREATE POLICY organization_members_insert_initial_owner ON public.organization_members
  FOR INSERT TO authenticated WITH CHECK (
    coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND user_id = (select auth.uid())
    AND role = 'owner'
    AND status = 'active'
    AND EXISTS (
      SELECT 1 FROM public.organizations o
      WHERE o.id = organization_id AND o.created_by = (select auth.uid())
    )
  );

DROP POLICY workspace_records_select_owner_member ON public.workspace_records;
CREATE POLICY workspace_records_select_owner_member ON public.workspace_records
  FOR SELECT TO authenticated USING (
    coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND owner_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  );

DROP POLICY workspace_records_insert_owner_member ON public.workspace_records;
CREATE POLICY workspace_records_insert_owner_member ON public.workspace_records
  FOR INSERT TO authenticated WITH CHECK (
    coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND owner_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  );

DROP POLICY workspace_records_update_owner_member ON public.workspace_records;
CREATE POLICY workspace_records_update_owner_member ON public.workspace_records
  FOR UPDATE TO authenticated USING (
    coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND owner_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  ) WITH CHECK (
    coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND owner_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  );

DROP POLICY workspace_records_delete_owner_member ON public.workspace_records;
CREATE POLICY workspace_records_delete_owner_member ON public.workspace_records
  FOR DELETE TO authenticated USING (
    coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    AND owner_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.organization_id = workspace_records.organization_id
        AND m.user_id = (select auth.uid()) AND m.status = 'active'
    )
  );
