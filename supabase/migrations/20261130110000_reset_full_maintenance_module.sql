begin;

-- Extend the existing maintenance Reset scope to cover the entire module.
alter table private.organization_asset_reset_approval_requests
  add column if not exists cloud_maintenance_schedule_configs_at_request bigint not null default 0,
  add column if not exists cloud_maintenance_tasks_at_request bigint not null default 0,
  add column if not exists cloud_maintenance_task_events_at_request bigint not null default 0,
  add column if not exists maintenance_schedule_configs_deleted bigint,
  add column if not exists maintenance_tasks_deleted bigint,
  add column if not exists maintenance_task_events_deleted bigint;

alter table private.organization_asset_reset_requests
  add column if not exists maintenance_schedule_configs_deleted bigint not null default 0,
  add column if not exists maintenance_tasks_deleted bigint not null default 0,
  add column if not exists maintenance_task_events_deleted bigint not null default 0;

-- Snapshot the complete maintenance scope at the moment the tenant submits a request.
create or replace function private.capture_full_maintenance_reset_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
set row_security = off
as $function$
begin
  if coalesce(new.reset_maintenance_requests,false) then
    select count(*) into new.cloud_maintenance_schedule_configs_at_request
      from public.maintenance_schedule_configs where organization_id=new.organization_id;
    select count(*) into new.cloud_maintenance_tasks_at_request
      from public.maintenance_tasks where organization_id=new.organization_id;
    select count(*) into new.cloud_maintenance_task_events_at_request
      from public.maintenance_task_events where organization_id=new.organization_id;
  end if;
  return new;
end;
$function$;

revoke all on function private.capture_full_maintenance_reset_counts() from public,anon,authenticated;
drop trigger if exists capture_full_maintenance_reset_counts
  on private.organization_asset_reset_approval_requests;
create trigger capture_full_maintenance_reset_counts
before insert on private.organization_asset_reset_approval_requests
for each row execute function private.capture_full_maintenance_reset_counts();

-- Extend the existing atomic reset RPC without changing the other selected scopes.
do $patch$
declare
  v_def text;
  v_new text;
  v_old text;
  v_replacement text;
begin
  v_def := pg_get_functiondef('public.platform_reset_organization_assets(uuid,uuid,uuid)'::regprocedure);
  v_new := v_def;

  v_old := 'v_maintenance_requests bigint:=0; v_maintenance_request_events bigint:=0; v_pending_devices bigint:=0; v_blocking_tasks bigint:=0; v_linked_definitions bigint:=0;';
  v_replacement := 'v_maintenance_requests bigint:=0; v_maintenance_request_events bigint:=0; v_maintenance_configs bigint:=0; v_maintenance_tasks bigint:=0; v_maintenance_task_events bigint:=0; v_pending_devices bigint:=0; v_blocking_tasks bigint:=0; v_blocking_configs bigint:=0; v_linked_definitions bigint:=0;';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: maintenance counters declaration not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);

  v_old := '''maintenance_requests_deleted'',v_old.maintenance_requests_deleted,
      ''maintenance_request_events_deleted'',v_old.maintenance_request_events_deleted';
  v_replacement := '''maintenance_requests_deleted'',v_old.maintenance_requests_deleted,
      ''maintenance_request_events_deleted'',v_old.maintenance_request_events_deleted,
      ''maintenance_schedule_configs_deleted'',v_old.maintenance_schedule_configs_deleted,
      ''maintenance_tasks_deleted'',v_old.maintenance_tasks_deleted,
      ''maintenance_task_events_deleted'',v_old.maintenance_task_events_deleted';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: idempotency receipt not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);

  v_old := 'if v_req.reset_assets then
    select count(*) into v_blocking_tasks from public.maintenance_tasks
     where organization_id=p_organization_id and asset_id is not null;
    if v_blocking_tasks>0 then
      raise exception ''Không thể Reset thiết bị vì còn % lịch bảo trì đang gắn thiết bị. Hãy xử lý lịch bảo trì trước.'',
        v_blocking_tasks using errcode=''23503'';
    end if;
  end if;';
  v_replacement := 'if v_req.reset_assets and not v_req.reset_maintenance_requests then
    select count(*) into v_blocking_tasks from public.maintenance_tasks
     where organization_id=p_organization_id and asset_id is not null;
    select count(*) into v_blocking_configs from public.maintenance_schedule_configs
     where organization_id=p_organization_id and asset_id is not null;
    if v_blocking_tasks>0 or v_blocking_configs>0 then
      raise exception ''Không thể Reset thiết bị vì còn % công việc và % cấu hình bảo trì đang gắn thiết bị. Hãy chọn thêm Reset toàn bộ Bảo trì hoặc xử lý các dữ liệu này trước.'',
        v_blocking_tasks,v_blocking_configs using errcode=''23503'';
    end if;
  end if;';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: asset preflight not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);

  v_old := 'if v_req.reset_maintenance_requests then
    update public.checklist_runs set maintenance_request_id=null
     where organization_id=p_organization_id and maintenance_request_id in (
       select id from public.maintenance_requests where organization_id=p_organization_id
     );
    delete from public.maintenance_request_events where organization_id=p_organization_id;
    get diagnostics v_maintenance_request_events=row_count;
    delete from public.maintenance_requests where organization_id=p_organization_id;
    get diagnostics v_maintenance_requests=row_count;
  end if;';
  v_replacement := 'if v_req.reset_maintenance_requests then
    -- Remove both sides of the Checklist/request link before deleting maintenance requests.
    update public.checklist_runs set maintenance_request_id=null
     where organization_id=p_organization_id and maintenance_request_id in (
       select id from public.maintenance_requests where organization_id=p_organization_id
     );
    delete from public.maintenance_request_events where organization_id=p_organization_id;
    get diagnostics v_maintenance_request_events=row_count;
    delete from public.maintenance_requests where organization_id=p_organization_id;
    get diagnostics v_maintenance_requests=row_count;

    -- Full maintenance scope: remove audit events, generated work and source schedules.
    delete from public.maintenance_task_events where organization_id=p_organization_id;
    get diagnostics v_maintenance_task_events=row_count;
    delete from public.maintenance_tasks where organization_id=p_organization_id;
    get diagnostics v_maintenance_tasks=row_count;
    delete from public.maintenance_schedule_configs where organization_id=p_organization_id;
    get diagnostics v_maintenance_configs=row_count;
  end if;';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: maintenance deletion block not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);

  v_old := 'maintenance_requests_deleted,maintenance_request_events_deleted
  ) values (';
  v_replacement := 'maintenance_requests_deleted,maintenance_request_events_deleted,
    maintenance_schedule_configs_deleted,maintenance_tasks_deleted,maintenance_task_events_deleted
  ) values (';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: receipt insert columns not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);

  v_old := 'v_maintenance_requests,v_maintenance_request_events
  );';
  v_replacement := 'v_maintenance_requests,v_maintenance_request_events,
    v_maintenance_configs,v_maintenance_tasks,v_maintenance_task_events
  );';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: receipt insert values not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);

  v_old := 'or d.acknowledged_checklist_generation<s.checklist_generation or d.acknowledged_maintenance_generation < s.maintenance_generation)';
  v_replacement := 'or d.acknowledged_checklist_generation<s.checklist_generation or d.acknowledged_maintenance_generation < s.maintenance_generation)';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: pending-device maintenance generation guard not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);

  v_old := '''maintenance_requests_deleted'',v_maintenance_requests,
    ''maintenance_request_events_deleted'',v_maintenance_request_events,';
  v_replacement := '''maintenance_requests_deleted'',v_maintenance_requests,
    ''maintenance_request_events_deleted'',v_maintenance_request_events,
    ''maintenance_schedule_configs_deleted'',v_maintenance_configs,
    ''maintenance_tasks_deleted'',v_maintenance_tasks,
    ''maintenance_task_events_deleted'',v_maintenance_task_events,';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: reset result JSON not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);

  execute v_new;
end;
$patch$;

-- Persist the additional deletion counts on the approved request.
do $patch$
declare
  v_def text;
  v_new text;
  v_old text;
  v_replacement text;
begin
  v_def := pg_get_functiondef('public.review_organization_asset_reset_request(uuid,uuid,text,text)'::regprocedure);
  v_new := v_def;
  v_old := 'maintenance_request_events_deleted=nullif(v_reset->>''maintenance_request_events_deleted'','''')::bigint,
           execution_error=null';
  v_replacement := 'maintenance_request_events_deleted=nullif(v_reset->>''maintenance_request_events_deleted'','''')::bigint,
           maintenance_schedule_configs_deleted=nullif(v_reset->>''maintenance_schedule_configs_deleted'','''')::bigint,
           maintenance_tasks_deleted=nullif(v_reset->>''maintenance_tasks_deleted'','''')::bigint,
           maintenance_task_events_deleted=nullif(v_reset->>''maintenance_task_events_deleted'','''')::bigint,
           execution_error=null';
  if position(v_old in v_new)=0 then raise exception 'Reset patch: review result counters not found'; end if;
  v_new := replace(v_new,v_old,v_replacement);
  execute v_new;
end;
$patch$;

-- Include the full maintenance snapshot and deletion counts in tenant/platform history.
do $patch$
declare
  v_signature regprocedure;
  v_def text;
  v_new text;
  v_old text;
  v_replacement text;
begin
  foreach v_signature in array array[
    'public.list_organization_asset_reset_requests(uuid)'::regprocedure,
    'public.list_platform_organization_asset_reset_requests()'::regprocedure
  ] loop
    v_def := pg_get_functiondef(v_signature);
    v_new := v_def;
    v_old := '''cloud_maintenance_request_events_at_request'',r.cloud_maintenance_request_events_at_request,';
    v_replacement := '''cloud_maintenance_request_events_at_request'',r.cloud_maintenance_request_events_at_request,
    ''cloud_maintenance_schedule_configs_at_request'',r.cloud_maintenance_schedule_configs_at_request,
    ''cloud_maintenance_tasks_at_request'',r.cloud_maintenance_tasks_at_request,
    ''cloud_maintenance_task_events_at_request'',r.cloud_maintenance_task_events_at_request,';
    if position(v_old in v_new)=0 then raise exception 'Reset patch: maintenance request snapshot JSON not found in %',v_signature; end if;
    v_new := replace(v_new,v_old,v_replacement);

    v_old := '''maintenance_request_events_deleted'',r.maintenance_request_events_deleted,';
    v_replacement := '''maintenance_request_events_deleted'',r.maintenance_request_events_deleted,
    ''maintenance_schedule_configs_deleted'',r.maintenance_schedule_configs_deleted,
    ''maintenance_tasks_deleted'',r.maintenance_tasks_deleted,
    ''maintenance_task_events_deleted'',r.maintenance_task_events_deleted,';
    if position(v_old in v_new)=0 then raise exception 'Reset patch: maintenance deletion JSON not found in %',v_signature; end if;
    v_new := replace(v_new,v_old,v_replacement);
    execute v_new;
  end loop;
end;
$patch$;

commit;
