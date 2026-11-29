-- Tenant-scoped logical backup export for Super Admin.
-- The Edge Function authenticates the platform owner before calling this RPC.
create table if not exists public.platform_organization_backup_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (action in ('create','download','list')),
  object_path text,
  status text not null check (status in ('started','success','failed')),
  byte_size bigint,
  sha256 text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.platform_organization_backup_events enable row level security;
revoke all on public.platform_organization_backup_events from public, anon, authenticated;
grant select, insert, update on public.platform_organization_backup_events to service_role;

create or replace function private.platform_export_organization_backup(
  p_organization_id uuid,
  p_actor_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_org public.organizations%rowtype;
  v_table text;
  v_schema text;
  v_name text;
  v_rows jsonb;
  v_tables jsonb := '{}'::jsonb;
  v_manifest jsonb := '[]'::jsonb;
  v_count integer;
  v_allowlist text[] := array[
    'private.asset_group_change_history',
    'private.asset_id_sequence_reservations',
    'private.asset_id_sequences',
    'private.asset_sync_counters',
    'private.asset_sync_events',
    'private.inventory_mutation_receipts',
    'private.inventory_sync_events',
    'private.organization_asset_reset_approval_requests',
    'private.organization_asset_reset_devices',
    'private.organization_asset_reset_requests',
    'private.organization_asset_reset_state',
    'private.organization_name_change_history',
    'private.organization_name_change_requests',
    'private.organization_plan_change_history',
    'private.organization_plan_change_requests',
    'private.platform_data_seed_runs',
    'public.asset_activity_history',
    'public.asset_edit_locks',
    'public.asset_import_receipts',
    'public.asset_mutation_receipts',
    'public.assets',
    'public.checklist_category_settings',
    'public.checklist_definition_versions',
    'public.checklist_definitions',
    'public.checklist_runs',
    'public.checklist_task_events',
    'public.checklist_tasks',
    'public.inventory_items',
    'public.inventory_movements',
    'public.maintenance_request_events',
    'public.maintenance_requests',
    'public.maintenance_task_events',
    'public.maintenance_tasks',
    'public.member_roles',
    'public.organization_equipment_catalog',
    'public.organization_equipment_catalog_history',
    'public.organization_members',
    'public.role_permissions',
    'public.roles'
  ];
begin
  if p_organization_id is null or p_actor_user_id is null then
    raise exception 'Organization and actor are required' using errcode='22023';
  end if;

  if not exists (
    select 1 from auth.users u
    where u.id = p_actor_user_id and u.email_confirmed_at is not null
  ) then
    raise exception 'Verified platform actor was not found' using errcode='42501';
  end if;

  select * into v_org
  from public.organizations o
  where o.id = p_organization_id;
  if not found then
    raise exception 'Organization was not found' using errcode='P0002';
  end if;

  -- Use a tenant-scoped transaction lock so the export reads a consistent
  -- organization snapshot relative to other backup exports.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_organization_id::text, 731942)
  );

  foreach v_table in array v_allowlist loop
    v_schema := split_part(v_table, '.', 1);
    v_name := split_part(v_table, '.', 2);

    if not exists (
      select 1
      from information_schema.columns c
      where c.table_schema = v_schema
        and c.table_name = v_name
        and c.column_name = 'organization_id'
    ) then
      raise exception 'Backup table is missing organization_id: %', v_table
        using errcode='55000';
    end if;

    execute pg_catalog.format(
      'select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text), ''[]''::jsonb) from %I.%I t where t.organization_id = $1',
      v_schema, v_name
    ) into v_rows using p_organization_id;

    v_count := jsonb_array_length(coalesce(v_rows, '[]'::jsonb));
    v_tables := v_tables || jsonb_build_object(v_table, coalesce(v_rows, '[]'::jsonb));
    v_manifest := v_manifest || jsonb_build_array(
      jsonb_build_object('table', v_table, 'rowCount', v_count)
    );
  end loop;

  return jsonb_build_object(
    'format', 'baotri-organization-backup',
    'formatVersion', 1,
    'generatedAt', clock_timestamp(),
    'organizationId', p_organization_id,
    'organization', to_jsonb(v_org),
    'manifest', v_manifest,
    'tables', v_tables,
    'notes', jsonb_build_array(
      'Logical tenant export; does not include Supabase Auth credentials.',
      'Object-storage files and images are not included in this database backup.',
      'This format is designed for future validated selective restore.'
    )
  );
end;
$function$;

revoke all on function private.platform_export_organization_backup(uuid,uuid)
  from public, anon, authenticated;
grant execute on function private.platform_export_organization_backup(uuid,uuid)
  to service_role;
