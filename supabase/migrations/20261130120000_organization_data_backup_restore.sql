begin;

-- Tenant-owned backup/restore audit. This table is intentionally not part of a tenant backup.
create table if not exists public.organization_data_backup_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  action text not null check (action in ('backup','restore')),
  file_name text not null,
  file_size_bytes bigint not null default 0 check (file_size_bytes >= 0),
  record_counts jsonb not null default '{}'::jsonb,
  performed_by_user_id uuid references auth.users(id) on delete set null,
  performed_by_label text not null default '',
  performed_at timestamptz not null default clock_timestamp()
);

create index if not exists organization_data_backup_history_org_time_idx
  on public.organization_data_backup_history(organization_id, performed_at desc);

alter table public.organization_data_backup_history enable row level security;
revoke all on public.organization_data_backup_history from anon, authenticated;

create or replace function public.export_organization_data_backup(
  p_organization_id uuid,
  p_actor_user_id uuid,
  p_actor_label text default ''
) returns jsonb
language plpgsql
security definer
set search_path = ''
set row_security = 'off'
as $function$
declare
  v_org_name text;
  v_plan_code text;
  v_file_name text;
  v_table text;
  v_key text;
  v_rows jsonb;
  v_data jsonb := '{}'::jsonb;
  v_counts jsonb := '{}'::jsonb;
  v_backup jsonb;
  v_bytes bigint;
  v_tables text[] := array[
    'public.assets',
    'public.asset_activity_history',
    'public.asset_import_receipts',
    'public.asset_mutation_receipts',
    'public.inventory_items',
    'public.inventory_movements',
    'public.checklist_category_settings',
    'public.checklist_definitions',
    'public.checklist_definition_versions',
    'public.checklist_tasks',
    'public.checklist_runs',
    'public.checklist_task_events',
    'public.maintenance_requests',
    'public.maintenance_request_events',
    'public.maintenance_schedule_configs',
    'public.maintenance_tasks',
    'public.maintenance_task_events',
    'public.organization_equipment_catalog',
    'public.organization_equipment_catalog_history',
    'private.asset_group_change_history',
    'private.asset_id_sequence_reservations',
    'private.asset_id_sequences',
    'private.inventory_mutation_receipts'
  ];
begin
  if p_actor_user_id is null or not exists (
    select 1
      from public.organization_members m
      join public.organizations o on o.id=m.organization_id
     where m.organization_id=p_organization_id
       and m.user_id=p_actor_user_id
       and m.role='admin'
       and m.status='active'
       and o.status='active'
  ) then
    raise exception 'Chỉ Admin đang hoạt động của doanh nghiệp mới được sao lưu dữ liệu.'
      using errcode='42501';
  end if;

  select o.name into v_org_name
    from public.organizations o
   where o.id=p_organization_id and o.status='active'
   for update;
  if not found then
    raise exception 'Không tìm thấy doanh nghiệp đang hoạt động.' using errcode='P0002';
  end if;

  select c.plan_code into v_plan_code
    from public.organization_equipment_catalog c
   where c.organization_id=p_organization_id;

  -- One SQL statement gives every table the same MVCC snapshot without blocking tenant writes.
  select jsonb_build_object(
    'assets',coalesce((select jsonb_agg(to_jsonb(t)) from public.assets t where t.organization_id=p_organization_id),'[]'::jsonb),
    'asset_activity_history',coalesce((select jsonb_agg(to_jsonb(t)) from public.asset_activity_history t where t.organization_id=p_organization_id),'[]'::jsonb),
    'asset_import_receipts',coalesce((select jsonb_agg(to_jsonb(t)) from public.asset_import_receipts t where t.organization_id=p_organization_id),'[]'::jsonb),
    'asset_mutation_receipts',coalesce((select jsonb_agg(to_jsonb(t)) from public.asset_mutation_receipts t where t.organization_id=p_organization_id),'[]'::jsonb),
    'inventory_items',coalesce((select jsonb_agg(to_jsonb(t)) from public.inventory_items t where t.organization_id=p_organization_id),'[]'::jsonb),
    'inventory_movements',coalesce((select jsonb_agg(to_jsonb(t)) from public.inventory_movements t where t.organization_id=p_organization_id),'[]'::jsonb),
    'checklist_category_settings',coalesce((select jsonb_agg(to_jsonb(t)) from public.checklist_category_settings t where t.organization_id=p_organization_id),'[]'::jsonb),
    'checklist_definitions',coalesce((select jsonb_agg(to_jsonb(t)) from public.checklist_definitions t where t.organization_id=p_organization_id),'[]'::jsonb),
    'checklist_definition_versions',coalesce((select jsonb_agg(to_jsonb(t)) from public.checklist_definition_versions t where t.organization_id=p_organization_id),'[]'::jsonb),
    'checklist_tasks',coalesce((select jsonb_agg(to_jsonb(t)) from public.checklist_tasks t where t.organization_id=p_organization_id),'[]'::jsonb),
    'checklist_runs',coalesce((select jsonb_agg(to_jsonb(t)) from public.checklist_runs t where t.organization_id=p_organization_id),'[]'::jsonb),
    'checklist_task_events',coalesce((select jsonb_agg(to_jsonb(t)) from public.checklist_task_events t where t.organization_id=p_organization_id),'[]'::jsonb),
    'maintenance_requests',coalesce((select jsonb_agg(to_jsonb(t)) from public.maintenance_requests t where t.organization_id=p_organization_id),'[]'::jsonb),
    'maintenance_request_events',coalesce((select jsonb_agg(to_jsonb(t)) from public.maintenance_request_events t where t.organization_id=p_organization_id),'[]'::jsonb),
    'maintenance_schedule_configs',coalesce((select jsonb_agg(to_jsonb(t)) from public.maintenance_schedule_configs t where t.organization_id=p_organization_id),'[]'::jsonb),
    'maintenance_tasks',coalesce((select jsonb_agg(to_jsonb(t)) from public.maintenance_tasks t where t.organization_id=p_organization_id),'[]'::jsonb),
    'maintenance_task_events',coalesce((select jsonb_agg(to_jsonb(t)) from public.maintenance_task_events t where t.organization_id=p_organization_id),'[]'::jsonb),
    'organization_equipment_catalog',coalesce((select jsonb_agg(to_jsonb(t)) from public.organization_equipment_catalog t where t.organization_id=p_organization_id),'[]'::jsonb),
    'organization_equipment_catalog_history',coalesce((select jsonb_agg(to_jsonb(t)) from public.organization_equipment_catalog_history t where t.organization_id=p_organization_id),'[]'::jsonb),
    'asset_group_change_history',coalesce((select jsonb_agg(to_jsonb(t)) from private.asset_group_change_history t where t.organization_id=p_organization_id),'[]'::jsonb),
    'asset_id_sequence_reservations',coalesce((select jsonb_agg(to_jsonb(t)) from private.asset_id_sequence_reservations t where t.organization_id=p_organization_id and t.status='confirmed' and t.asset_id in (select a.id from public.assets a where a.organization_id=p_organization_id)),'[]'::jsonb),
    'asset_id_sequences',coalesce((select jsonb_agg(to_jsonb(t)) from private.asset_id_sequences t where t.organization_id=p_organization_id),'[]'::jsonb),
    'inventory_mutation_receipts',coalesce((select jsonb_agg(to_jsonb(t)) from private.inventory_mutation_receipts t where t.organization_id=p_organization_id),'[]'::jsonb)
  ) into v_data;

  v_plan_code := v_data->'organization_equipment_catalog'->0->>'plan_code';
  foreach v_table in array v_tables loop
    v_key := split_part(v_table,'.',2);
    v_counts := v_counts || jsonb_build_object(v_key,jsonb_array_length(v_data->v_key));
  end loop;

  v_file_name :=
    'BAOTRI_' ||
    left(regexp_replace(coalesce(v_org_name,'DoanhNghiep'), '[^[:alnum:]_-]+', '_', 'g'), 80) ||
    '_Backup_' ||
    to_char(timezone('Asia/Ho_Chi_Minh',clock_timestamp()),'YYYY-MM-DD_HH24-MI-SS') ||
    '.json';

  v_backup := jsonb_build_object(
    'formatVersion',1,
    'backupType','organization-data',
    'createdAt',clock_timestamp(),
    'organizationId',p_organization_id,
    'organizationName',v_org_name,
    'planCode',v_plan_code,
    'data',v_data
  );
  v_bytes := octet_length(v_backup::text);

  insert into public.organization_data_backup_history(
    organization_id,action,file_name,file_size_bytes,record_counts,
    performed_by_user_id,performed_by_label
  ) values (
    p_organization_id,'backup',v_file_name,v_bytes,v_counts,
    p_actor_user_id,left(coalesce(p_actor_label,''),255)
  );

  return jsonb_build_object(
    'fileName',v_file_name,
    'fileSizeBytes',v_bytes,
    'recordCounts',v_counts,
    'backup',v_backup
  );
end;
$function$;

create or replace function public.restore_organization_data_backup(
  p_organization_id uuid,
  p_actor_user_id uuid,
  p_actor_label text,
  p_file_name text,
  p_backup jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
set row_security = 'off'
as $function$
declare
  v_table text;
  v_key text;
  v_rows jsonb;
  v_invalid boolean;
  v_data jsonb;
  v_catalog jsonb;
  v_counts jsonb := '{}'::jsonb;
  v_file_name text;
  v_file_bytes bigint;
  v_item jsonb;
  v_movement jsonb;
  v_item_id uuid;
  v_asset jsonb;
  v_asset_generation bigint;
  v_has_reset_state boolean;
  v_tables text[] := array[
    'assets',
    'asset_activity_history',
    'asset_import_receipts',
    'asset_mutation_receipts',
    'inventory_items',
    'inventory_movements',
    'checklist_category_settings',
    'checklist_definitions',
    'checklist_definition_versions',
    'checklist_tasks',
    'checklist_runs',
    'checklist_task_events',
    'maintenance_requests',
    'maintenance_request_events',
    'maintenance_schedule_configs',
    'maintenance_tasks',
    'maintenance_task_events',
    'organization_equipment_catalog',
    'organization_equipment_catalog_history',
    'asset_group_change_history',
    'asset_id_sequence_reservations',
    'asset_id_sequences',
    'inventory_mutation_receipts'
  ];
  v_insert_order text[] := array[
    'private.asset_id_sequence_reservations',
    'public.assets',
    'public.asset_activity_history',
    'private.asset_group_change_history',
    'public.asset_import_receipts',
    'public.asset_mutation_receipts',
    'public.inventory_items',
    'public.inventory_movements',
    'private.inventory_mutation_receipts',
    'public.checklist_category_settings',
    'public.checklist_definitions',
    'public.checklist_definition_versions',
    'public.checklist_tasks',
    'public.checklist_runs',
    'public.maintenance_schedule_configs',
    'public.maintenance_tasks',
    'public.maintenance_requests',
    'public.checklist_task_events',
    'public.maintenance_task_events',
    'public.maintenance_request_events'
  ];
begin
  if p_actor_user_id is null or not exists (
    select 1
      from public.organization_members m
      join public.organizations o on o.id=m.organization_id
     where m.organization_id=p_organization_id
       and m.user_id=p_actor_user_id
       and m.role='admin'
       and m.status='active'
       and o.status='active'
  ) then
    raise exception 'Chỉ Admin đang hoạt động của doanh nghiệp mới được khôi phục dữ liệu.'
      using errcode='42501';
  end if;

  perform 1 from public.organizations
   where id=p_organization_id and status='active'
   for update;
  if not found then
    raise exception 'Không tìm thấy doanh nghiệp đang hoạt động.' using errcode='P0002';
  end if;

  if jsonb_typeof(p_backup) is distinct from 'object'
     or p_backup->>'backupType' is distinct from 'organization-data'
     or p_backup->>'formatVersion' is distinct from '1'
     or p_backup->>'organizationId' is distinct from p_organization_id::text
     or jsonb_typeof(p_backup->'data') is distinct from 'object' then
    raise exception 'File sao lưu không đúng định dạng, phiên bản hoặc không thuộc doanh nghiệp đang đăng nhập.'
      using errcode='22023';
  end if;

  v_data := p_backup->'data';
  foreach v_key in array v_tables loop
    if jsonb_typeof(v_data->v_key) is distinct from 'array' then
      raise exception 'File sao lưu thiếu hoặc sai cấu trúc dữ liệu tại mục %.',v_key
        using errcode='22023';
    end if;
    if jsonb_array_length(v_data->v_key)>1000000 then
      raise exception 'Mục dữ liệu % vượt giới hạn an toàn.',v_key using errcode='22023';
    end if;
    execute
      'select exists (select 1 from jsonb_array_elements($1) e where e->>''organization_id'' is distinct from $2)'
      into v_invalid
      using v_data->v_key,p_organization_id::text;
    if v_invalid then
      raise exception 'File sao lưu chứa dữ liệu không thuộc doanh nghiệp hiện tại tại mục %.',v_key
        using errcode='22023';
    end if;
    v_counts := v_counts || jsonb_build_object(v_key,jsonb_array_length(v_data->v_key));
  end loop;

  if exists (
    select 1 from jsonb_array_elements(v_data->'asset_id_sequence_reservations') e
     where e->>'status' is distinct from 'confirmed'
        or e->>'asset_id' is null
        or e->>'equipment_id' is null
        or not exists (
          select 1 from jsonb_array_elements(v_data->'assets') a
           where a->>'id'=e->>'asset_id' and a->>'code'=e->>'equipment_id'
        )
  ) then
    raise exception 'File sao lưu có dữ liệu cấp mã thiết bị chưa xác nhận hoặc không khớp hồ sơ thiết bị.'
      using errcode='22023';
  end if;

  -- Validate logical links that are not protected by a composite tenant foreign key.
  if exists (
    select 1 from jsonb_array_elements(v_data->'asset_activity_history') h
     where h->>'asset_id' is not null
       and not exists (
         select 1 from jsonb_array_elements(v_data->'assets') a
          where a->>'id'=h->>'asset_id' and a->>'organization_id'=p_organization_id::text
       )
  ) then
    raise exception 'Lịch sử thiết bị trong file có liên kết tới thiết bị ngoài doanh nghiệp hoặc không tồn tại.'
      using errcode='22023';
  end if;

  if exists (
    select 1 from jsonb_array_elements(v_data->'inventory_movements') m
     where m->>'linked_asset_id' is not null
       and not exists (
         select 1 from jsonb_array_elements(v_data->'assets') a
          where a->>'id'=m->>'linked_asset_id' and a->>'organization_id'=p_organization_id::text
       )
  ) then
    raise exception 'Giao dịch vật tư trong file có liên kết tới thiết bị ngoài doanh nghiệp hoặc không tồn tại.'
      using errcode='22023';
  end if;

  if exists (
    select 1 from jsonb_array_elements(v_data->'inventory_mutation_receipts') r
     where not exists (
       select 1 from jsonb_array_elements(v_data->'inventory_items') i
        where i->>'id'=r->>'item_id' and i->>'organization_id'=p_organization_id::text
     )
  ) then
    raise exception 'Biên nhận đồng bộ vật tư trong file không khớp danh mục vật tư của doanh nghiệp.'
      using errcode='22023';
  end if;

  v_file_name := left(coalesce(nullif(btrim(p_file_name),''),'BAOTRI_Backup_imported.json'),255);
  v_file_bytes := octet_length(p_backup::text);

  -- Suppress one event per asset; the generation barrier below emits a single reset event.
  perform set_config('app.asset_sync_suppress_asset_events','on',true);

  -- Break the existing nullable cycles before replacing the tenant snapshot.
  update public.checklist_tasks set run_id=null where organization_id=p_organization_id;
  update public.checklist_runs set task_id=null,maintenance_request_id=null where organization_id=p_organization_id;
  update public.maintenance_requests set checklist_run_id=null where organization_id=p_organization_id;

  delete from public.checklist_task_events where organization_id=p_organization_id;
  delete from public.maintenance_task_events where organization_id=p_organization_id;
  delete from public.maintenance_request_events where organization_id=p_organization_id;
  delete from public.checklist_tasks where organization_id=p_organization_id;
  delete from public.checklist_runs where organization_id=p_organization_id;
  delete from public.checklist_definition_versions where organization_id=p_organization_id;
  delete from public.checklist_definitions where organization_id=p_organization_id;
  delete from public.maintenance_tasks where organization_id=p_organization_id;
  delete from public.maintenance_schedule_configs where organization_id=p_organization_id;
  delete from public.maintenance_requests where organization_id=p_organization_id;
  -- Clear the old inventory feed before deleting the rows referenced by its snapshots.
  delete from private.inventory_sync_events where organization_id=p_organization_id;
  delete from public.inventory_movements where organization_id=p_organization_id;
  delete from public.inventory_items where organization_id=p_organization_id;
  delete from public.asset_activity_history where organization_id=p_organization_id;
  delete from public.asset_import_receipts where organization_id=p_organization_id;
  delete from public.asset_mutation_receipts where organization_id=p_organization_id;
  delete from private.asset_group_change_history where organization_id=p_organization_id;
  delete from public.assets where organization_id=p_organization_id;
  delete from public.checklist_category_settings where organization_id=p_organization_id;
  delete from public.organization_equipment_catalog_history where organization_id=p_organization_id;
  delete from private.asset_id_sequence_reservations where organization_id=p_organization_id;
  delete from private.inventory_mutation_receipts where organization_id=p_organization_id;

  foreach v_table in array v_insert_order loop
    v_key := split_part(v_table,'.',2);
    v_rows := v_data->v_key;

    if v_key='checklist_tasks' then
      select coalesce(jsonb_agg((e-'run_id')||jsonb_build_object('run_id',null)),'[]'::jsonb)
        into v_rows from jsonb_array_elements(v_rows) e;
    elsif v_key='checklist_runs' then
      select coalesce(jsonb_agg((e-'task_id'-'maintenance_request_id')||
        jsonb_build_object('task_id',null,'maintenance_request_id',null)),'[]'::jsonb)
        into v_rows from jsonb_array_elements(v_rows) e;
    elsif v_key='maintenance_requests' then
      select coalesce(jsonb_agg((e-'checklist_run_id')||jsonb_build_object('checklist_run_id',null)),'[]'::jsonb)
        into v_rows from jsonb_array_elements(v_rows) e;
    end if;

    execute format(
      'insert into %s select * from jsonb_populate_recordset(null::%s,$1)',
      v_table,v_table
    ) using v_rows;
  end loop;

  -- Reconnect nullable cross-references only after every side of the cycle exists.
  update public.checklist_tasks t
     set run_id=nullif(e->>'run_id','')::uuid
    from jsonb_array_elements(v_data->'checklist_tasks') e
   where t.organization_id=p_organization_id and t.id=(e->>'id')::uuid;

  update public.checklist_runs r
     set task_id=nullif(e->>'task_id','')::uuid,
         maintenance_request_id=nullif(e->>'maintenance_request_id','')::uuid
    from jsonb_array_elements(v_data->'checklist_runs') e
   where r.organization_id=p_organization_id and r.id=(e->>'id')::uuid;

  update public.maintenance_requests m
     set checklist_run_id=nullif(e->>'checklist_run_id','')::uuid
    from jsonb_array_elements(v_data->'maintenance_requests') e
   where m.organization_id=p_organization_id and m.id=(e->>'id')::uuid;

  -- Restore the catalog snapshot, but never change the organization's current Plan.
  if jsonb_array_length(v_data->'organization_equipment_catalog')>0 then
    v_catalog := v_data->'organization_equipment_catalog'->0;
    update public.organization_equipment_catalog c
       set source_data_version=v_catalog->>'source_data_version',
           snapshot=v_catalog->'snapshot',
           initialized_at=(v_catalog->>'initialized_at')::timestamptz,
           updated_at=clock_timestamp()
     where c.organization_id=p_organization_id;
    if not found then
      raise exception 'Doanh nghiệp hiện không có Catalog/Plan đang hoạt động; không thể khôi phục cấu hình danh mục.'
        using errcode='23503';
    end if;
  end if;

  insert into public.organization_equipment_catalog_history
    select * from jsonb_populate_recordset(
      null::public.organization_equipment_catalog_history,
      v_data->'organization_equipment_catalog_history'
    );

  -- Sequence counters are monotonic: a restore must never reuse an issued equipment number.
  insert into private.asset_id_sequences as current_sequence
    select * from jsonb_populate_recordset(null::private.asset_id_sequences,v_data->'asset_id_sequences')
  on conflict (organization_id,plan_code,equipment_code,group_code,site_code)
  do update set
    last_value=greatest(current_sequence.last_value,excluded.last_value),
    updated_at=greatest(current_sequence.updated_at,excluded.updated_at);

  -- Rebuild inventory's append-only event feed from the restored item and movement snapshots.
  -- Local inventory cursors are cleared when the inventory generation changes below.
  for v_item in
    select to_jsonb(i) from public.inventory_items i
     where i.organization_id=p_organization_id order by i.id
  loop
    v_item_id := (v_item->>'id')::uuid;
    perform private.record_inventory_sync_event(
      p_organization_id,gen_random_uuid(),
      case when v_item->>'archived_at' is null then 'item_upsert' else 'item_archive' end,
      v_item_id,v_item,null
    );
    for v_movement in
      select to_jsonb(m) from public.inventory_movements m
       where m.organization_id=p_organization_id and m.item_id=v_item_id
       order by m.movement_date,m.created_at,m.id
    loop
      perform private.record_inventory_sync_event(
        p_organization_id,gen_random_uuid(),'movement_append',
        v_item_id,v_item,v_movement
      );
    end loop;
  end loop;

  -- Re-enable the asset feed before the reset-state trigger appends one reset barrier.
  perform set_config('app.asset_sync_suppress_asset_events','off',true);

  -- Force every connected device to discard stale local snapshots and reload this restored state.
  select exists(
    select 1 from private.organization_asset_reset_state
     where organization_id=p_organization_id
  ) into v_has_reset_state;

  insert into private.organization_asset_reset_state(
    organization_id,generation,reset_at,updated_at,
    inventory_generation,checklist_generation,maintenance_generation
  ) values (
    p_organization_id,1,clock_timestamp(),clock_timestamp(),1,1,1
  )
  on conflict (organization_id) do update set
    generation=private.organization_asset_reset_state.generation+1,
    reset_at=clock_timestamp(),
    updated_at=clock_timestamp(),
    inventory_generation=private.organization_asset_reset_state.inventory_generation+1,
    checklist_generation=private.organization_asset_reset_state.checklist_generation+1,
    maintenance_generation=private.organization_asset_reset_state.maintenance_generation+1;

  select generation into v_asset_generation
    from private.organization_asset_reset_state
   where organization_id=p_organization_id;

  -- A pre-existing state row fires the reset trigger. For a first-time restore,
  -- append the same durable reset barrier explicitly because INSERT has no UPDATE trigger.
  if not v_has_reset_state then
    perform private.append_asset_sync_event(
      p_organization_id,'reset',null,null,null,v_asset_generation,null
    );
  end if;

  -- The reset barrier must precede the restored asset snapshots in the incremental feed.
  for v_asset in
    select to_jsonb(a) from public.assets a
     where a.organization_id=p_organization_id order by a.code
  loop
    perform private.append_asset_sync_event(
      p_organization_id,
      case when v_asset->>'deleted_at' is null then 'upsert' else 'soft_delete' end,
      (v_asset->>'id')::uuid,
      v_asset->>'code',
      (v_asset->>'updated_at')::timestamptz,
      v_asset_generation,
      (v_asset-'id')||jsonb_build_object('asset_key',v_asset->>'code')
    );
  end loop;

  insert into public.organization_data_backup_history(
    organization_id,action,file_name,file_size_bytes,record_counts,
    performed_by_user_id,performed_by_label
  ) values (
    p_organization_id,'restore',v_file_name,v_file_bytes,v_counts,
    p_actor_user_id,left(coalesce(p_actor_label,''),255)
  );

  return jsonb_build_object(
    'ok',true,
    'fileName',v_file_name,
    'fileSizeBytes',v_file_bytes,
    'recordCounts',v_counts,
    'message','Đã khôi phục dữ liệu doanh nghiệp. Các thiết bị khác sẽ tải lại dữ liệu khi kết nối Cloud.'
  );
exception
  when foreign_key_violation then
    raise exception 'Khôi phục bị hủy vì file có liên kết tới tài khoản, thành viên hoặc dữ liệu tham chiếu không còn tồn tại. Toàn bộ giao dịch đã được hoàn tác.'
      using errcode='23503';
  when unique_violation then
    raise exception 'Khôi phục bị hủy vì có mã hoặc khóa dữ liệu bị trùng. Toàn bộ giao dịch đã được hoàn tác.'
      using errcode='23505';
end;
$function$;

create or replace function public.list_organization_data_backup_history(
  p_organization_id uuid,
  p_actor_user_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
set row_security = 'off'
as $function$
declare
  v_result jsonb;
begin
  if p_actor_user_id is null or not exists (
    select 1
      from public.organization_members m
      join public.organizations o on o.id=m.organization_id
     where m.organization_id=p_organization_id
       and m.user_id=p_actor_user_id
       and m.role='admin'
       and m.status='active'
       and o.status='active'
  ) then
    raise exception 'Chỉ Admin đang hoạt động của doanh nghiệp mới được xem lịch sử sao lưu.'
      using errcode='42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',h.id,'action',h.action,'fileName',h.file_name,
    'fileSizeBytes',h.file_size_bytes,'recordCounts',h.record_counts,
    'performedByUserId',h.performed_by_user_id,
    'performedByLabel',h.performed_by_label,'performedAt',h.performed_at
  ) order by h.performed_at desc),'[]'::jsonb)
    into v_result
    from (
      select * from public.organization_data_backup_history
       where organization_id=p_organization_id
       order by performed_at desc limit 100
    ) h;

  return v_result;
end;
$function$;

revoke all on function public.export_organization_data_backup(uuid,uuid,text) from public,anon,authenticated;
revoke all on function public.restore_organization_data_backup(uuid,uuid,text,text,jsonb) from public,anon,authenticated;
revoke all on function public.list_organization_data_backup_history(uuid,uuid) from public,anon,authenticated;
grant execute on function public.export_organization_data_backup(uuid,uuid,text) to service_role;
grant execute on function public.restore_organization_data_backup(uuid,uuid,text,text,jsonb) to service_role;
grant execute on function public.list_organization_data_backup_history(uuid,uuid) to service_role;

commit;
