-- Checklist management and execution are available to Admin and Technician.

-- Viewer keeps only checklist.view; no write permissions are granted.

insert into public.role_permissions (organization_id, role_id, permission_code)

select r.organization_id, r.id, 'checklist.template.manage'

from public.roles r

where r.code='technician' and r.is_system=true

on conflict do nothing;



create or replace function private.seed_builtin_roles_for_org(p_organization_id uuid)

returns void language plpgsql security definer set search_path to '' as $function$

begin

  if not exists (select 1 from public.organizations o where o.id=p_organization_id) then

    raise exception 'Organization does not exist.';

  end if;

  insert into public.roles (organization_id,code,name,description,is_system)

  values

    (p_organization_id,'admin','Admin','Quản trị toàn bộ doanh nghiệp',true),

    (p_organization_id,'technician','Kỹ thuật viên','Thực hiện nghiệp vụ kỹ thuật',true),

    (p_organization_id,'viewer','Người xem','Chỉ xem dữ liệu được phép',true)

  on conflict (organization_id,code) do nothing;

  insert into public.role_permissions (organization_id,role_id,permission_code)

  select p_organization_id,r.id,p.code from public.roles r cross join public.permissions p

  where r.organization_id=p_organization_id and r.code='admin' on conflict do nothing;

  insert into public.role_permissions (organization_id,role_id,permission_code)

  select p_organization_id,r.id,p.code from public.roles r join public.permissions p on p.code in (

    'dashboard.view','assets.view','assets.create','assets.update',

    'inventory.view','inventory.create','inventory.update','inventory.adjust',

    'maintenance.view','maintenance.create','maintenance.update',

    'checklist.view','checklist.result.create','checklist.template.manage',

    'logs.view','logs.create','reports.view','settings.view'

  ) where r.organization_id=p_organization_id and r.code='technician' on conflict do nothing;

  insert into public.role_permissions (organization_id,role_id,permission_code)

  select p_organization_id,r.id,p.code from public.roles r join public.permissions p on p.code in (

    'assets.view','checklist.view','dashboard.view','inventory.view','logs.view',

    'maintenance.view','reports.view','roles.view','settings.view','users.view'

  ) where r.organization_id=p_organization_id and r.code='viewer' on conflict do nothing;

end;

$function$;



CREATE OR REPLACE FUNCTION private.claim_checklist_task(p_organization_id uuid, p_task_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET row_security TO 'off'
AS $function$
declare v_user uuid:=auth.uid();v_task public.checklist_tasks;
begin
 if v_user is null or not private.has_org_permission(p_organization_id,'checklist.result.create') then raise exception 'Không có quyền thực hiện Checklist.' using errcode='42501';end if;
 select * into v_task from public.checklist_tasks where organization_id=p_organization_id and id=p_task_id for update;
 if not found then raise exception 'Không tìm thấy lượt Checklist.' using errcode='P0002';end if;
 if v_task.cancelled_at is not null or exists(select 1 from public.checklist_definitions d where d.organization_id=p_organization_id and d.id=v_task.definition_id and d.archived_at is not null) then raise exception 'Mẫu Checklist đã lưu trữ hoặc lượt kiểm tra đã bị hủy.' using errcode='55000';end if;
 if not (private.has_org_role(p_organization_id,'admin') or private.has_org_role(p_organization_id,'technician')) then raise exception 'Chỉ Admin hoặc KTV được thực hiện Checklist.' using errcode='42501';end if;
 if v_task.status<>'Chờ thực hiện' then raise exception 'Lượt Checklist đã được nhận hoặc không còn khả dụng.' using errcode='40001';end if;
 if v_task.due_at>now() or now()-v_task.due_at>=interval '24 hours' then raise exception 'Lượt Checklist chưa đến hạn hoặc đã hết thời gian thực hiện.' using errcode='55000';end if;
 update public.checklist_tasks set status='Đang thực hiện',claimed_by_user_id=v_user,claimed_at=clock_timestamp(),updated_at=clock_timestamp() where organization_id=p_organization_id and id=p_task_id returning * into v_task;
 insert into public.checklist_task_events(organization_id,task_id,event_type,actor_user_id,actor_label) values(p_organization_id,p_task_id,'Nhận việc',v_user,coalesce((select display_name from public.profiles where id=v_user),'Admin'));
 return to_jsonb(v_task);
end;
$function$


CREATE OR REPLACE FUNCTION private.complete_checklist_task(p_organization_id uuid, p_task_id uuid, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET row_security TO 'off'
AS $function$
declare
  v_user uuid:=auth.uid();
  v_task public.checklist_tasks;
  v_run_id uuid:=coalesce(nullif(p_payload->>'run_id','')::uuid,gen_random_uuid());
  v_existing public.checklist_runs;
  v_answers jsonb;
  v_failed boolean;
  v_passed boolean;
  v_outcome text;
  v_inspector text;
begin
  if v_user is null or not private.has_org_permission(p_organization_id,'checklist.result.create') then
    raise exception 'Không có quyền hoàn thành Checklist.' using errcode='42501';
  end if;
  if not (private.has_org_role(p_organization_id,'admin') or private.has_org_role(p_organization_id,'technician')) then raise exception 'Chỉ Admin hoặc KTV được thực hiện Checklist.' using errcode='42501';end if;

  -- Lock the task first so a concurrent retry waits for the first transaction,
  -- then sees the completed task and returns the same run.
  select * into v_task
  from public.checklist_tasks
  where organization_id=p_organization_id and id=p_task_id
  for update;
  if not found then
    raise exception 'Không tìm thấy lượt Checklist.' using errcode='P0002';
  end if;

  select * into v_existing from public.checklist_runs where id=v_run_id;
  if found then
    if v_existing.organization_id<>p_organization_id
       or v_existing.task_id<>p_task_id
       or v_existing.inspector_user_id<>v_user
       or v_task.run_id is distinct from v_run_id
       or v_task.status<>'Hoàn thành' then
      raise exception 'Mã lưu kết quả đã được sử dụng cho một lượt Checklist khác.' using errcode='23505';
    end if;
    return jsonb_build_object(
      'run_id',v_existing.id,
      'outcome',v_existing.outcome,
      'completed_at',v_existing.completed_at
    );
  end if;

  if v_task.cancelled_at is not null
     or exists(select 1 from public.checklist_definitions d
       where d.organization_id=p_organization_id
         and d.id=v_task.definition_id and d.archived_at is not null) then
    raise exception 'Mẫu Checklist đã lưu trữ hoặc lượt kiểm tra đã bị hủy.' using errcode='55000';
  end if;
  if v_task.status<>'Đang thực hiện'
     or v_task.claimed_by_user_id is distinct from v_user then
    raise exception 'Bạn không còn quyền nhận lượt Checklist này.' using errcode='42501';
  end if;
  if now()-v_task.due_at>=interval '24 hours' then
    raise exception 'Lượt Checklist đã quá thời gian thực hiện.' using errcode='55000';
  end if;

  v_answers:=p_payload->'answers';
  if jsonb_typeof(v_answers)<>'array'
     or jsonb_array_length(v_answers)<>jsonb_array_length(v_task.definition_snapshot->'questions')
     or exists(select 1 from jsonb_array_elements(v_answers) a
       where coalesce(a->>'result','') not in('Đạt','Không đạt','Bỏ qua'))
     or (select count(distinct a->>'questionId') from jsonb_array_elements(v_answers) a)
       <>jsonb_array_length(v_answers)
     or exists(select 1 from jsonb_array_elements(v_answers) a where not exists(
       select 1 from jsonb_array_elements(v_task.definition_snapshot->'questions') q
       where q->>'id'=a->>'questionId' and q->>'label'=a->>'question'))
     or exists(select 1 from jsonb_array_elements(v_task.definition_snapshot->'questions') q
       where coalesce((q->>'required')::boolean,true) and not exists(
         select 1 from jsonb_array_elements(v_answers) a where a->>'questionId'=q->>'id')) then
    raise exception 'Kết quả Checklist chưa đầy đủ hoặc không hợp lệ.' using errcode='22023';
  end if;

  select
    exists(select 1 from jsonb_array_elements(v_answers) a where a->>'result'='Không đạt'),
    exists(select 1 from jsonb_array_elements(v_answers) a where a->>'result'='Đạt')
  into v_failed,v_passed;
  v_outcome:=case when v_failed then 'Không đạt' when v_passed then 'Đạt' else 'Bỏ qua' end;
  v_inspector:=coalesce(nullif(btrim(p_payload->>'inspector'),''),(select display_name from public.profiles where id=v_user),'Admin');

  if v_failed
     and coalesce((p_payload->>'repair_request_created')::boolean,false)=false
     and nullif(btrim(p_payload->>'no_repair_reason'),'') is null then
    raise exception 'Cần ghi lý do chưa tạo Phiếu yêu cầu sửa chữa.' using errcode='22023';
  end if;

  insert into public.checklist_runs(
    id,organization_id,definition_id,task_id,checklist_title,category_label,target_label,
    frequency,answers,outcome,inspector,inspector_user_id,completed_at,
    repair_request_created,no_repair_reason,checklist_snapshot
  ) values(
    v_run_id,p_organization_id,v_task.definition_id,p_task_id,
    coalesce(v_task.definition_snapshot->>'title',''),
    coalesce(v_task.definition_snapshot->>'categoryKey',''),
    coalesce(v_task.definition_snapshot->>'targetLabel',''),
    coalesce(v_task.definition_snapshot->>'frequency',''),
    v_answers,v_outcome,v_inspector,v_user,clock_timestamp(),
    coalesce((p_payload->>'repair_request_created')::boolean,false),
    nullif(btrim(p_payload->>'no_repair_reason'),''),
    coalesce(v_task.definition_snapshot->'questions','[]'::jsonb)
  );

  update public.checklist_tasks
  set status='Hoàn thành',completed_at=clock_timestamp(),run_id=v_run_id,updated_at=clock_timestamp()
  where organization_id=p_organization_id and id=p_task_id;

  update public.checklist_definitions
  set last_completed_at=clock_timestamp(),updated_at=clock_timestamp()
  where organization_id=p_organization_id and id=v_task.definition_id;

  insert into public.checklist_task_events(organization_id,task_id,event_type,actor_user_id,actor_label)
  values(p_organization_id,p_task_id,'Hoàn thành',v_user,v_inspector);

  return jsonb_build_object('run_id',v_run_id,'outcome',v_outcome,'completed_at',clock_timestamp());
end;
$function$


CREATE OR REPLACE FUNCTION private.release_checklist_task(p_organization_id uuid, p_task_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET row_security TO 'off'
AS $function$
declare
  v_user uuid:=auth.uid();
  v_task public.checklist_tasks;
  v_status text;
begin
  if v_user is null or not private.has_org_permission(p_organization_id,'checklist.result.create') then
    raise exception 'Không có quyền trả lại công việc Checklist.' using errcode='42501';
  end if;
  if not (private.has_org_role(p_organization_id,'admin') or private.has_org_role(p_organization_id,'technician')) then raise exception 'Chỉ Admin hoặc KTV được thực hiện Checklist.' using errcode='42501';end if;
  select * into v_task from public.checklist_tasks
   where organization_id=p_organization_id and id=p_task_id for update;
  if not found or v_task.status<>'Đang thực hiện' or v_task.claimed_by_user_id is distinct from v_user then
    raise exception 'Bạn không còn là người nhận công việc này.' using errcode='42501';
  end if;
  v_status:=case when now()-v_task.due_at>=interval '24 hours' then 'Không Checklist' else 'Chờ thực hiện' end;
  update public.checklist_tasks set status=v_status,claimed_by_user_id=null,claimed_at=null,updated_at=clock_timestamp()
   where organization_id=p_organization_id and id=p_task_id returning * into v_task;
  insert into public.checklist_task_events(organization_id,task_id,event_type,actor_user_id,actor_label,metadata)
  values(p_organization_id,p_task_id,'Hủy thực hiện',v_user,coalesce((select display_name from public.profiles where id=v_user),'Admin'),
    jsonb_build_object('resulting_status',v_status));
  return to_jsonb(v_task);
end;
$function$


CREATE OR REPLACE FUNCTION private.complete_checklist_manual_run(p_organization_id uuid, p_definition_id uuid, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET row_security TO 'off'
AS $function$
declare
  v_user uuid:=auth.uid();
  v_definition public.checklist_definitions;
  v_run_id uuid:=coalesce(nullif(p_payload->>'run_id','')::uuid,gen_random_uuid());
  v_existing public.checklist_runs;
  v_answers jsonb:=p_payload->'answers';
  v_failed boolean;
  v_passed boolean;
  v_outcome text;
  v_inspector text;
begin
  if v_user is null or not private.has_org_permission(p_organization_id,'checklist.result.create')
     or not (private.has_org_role(p_organization_id,'admin') or private.has_org_role(p_organization_id,'technician')) then
    raise exception 'Chỉ Admin hoặc KTV được thực hiện Checklist.' using errcode='42501';
  end if;
  select * into v_existing from public.checklist_runs where id=v_run_id;
  if found then
    if v_existing.organization_id<>p_organization_id or v_existing.definition_id<>p_definition_id
       or v_existing.inspector_user_id<>v_user then
      raise exception 'Mã lưu kết quả đã được sử dụng cho một phiếu Checklist khác.' using errcode='23505';
    end if;
    return jsonb_build_object('run_id',v_existing.id,'outcome',v_existing.outcome,'completed_at',v_existing.completed_at);
  end if;
  select * into v_definition from public.checklist_definitions
   where organization_id=p_organization_id and id=p_definition_id and enabled for share;
  if not found then raise exception 'Không tìm thấy mẫu Checklist đang hoạt động.' using errcode='P0002';end if;
  if jsonb_typeof(v_answers)<>'array'
     or jsonb_array_length(v_answers)<>jsonb_array_length(v_definition.questions)
     or exists(select 1 from jsonb_array_elements(v_answers) a where coalesce(a->>'result','') not in ('Đạt','Không đạt','Bỏ qua'))
     or (select count(distinct a->>'questionId') from jsonb_array_elements(v_answers) a)<>jsonb_array_length(v_answers)
     or exists(select 1 from jsonb_array_elements(v_answers) a where not exists(
       select 1 from jsonb_array_elements(v_definition.questions) q
        where q->>'id'=a->>'questionId' and q->>'label'=a->>'question'))
     or exists(select 1 from jsonb_array_elements(v_definition.questions) q
        where coalesce((q->>'required')::boolean,true) and not exists(
          select 1 from jsonb_array_elements(v_answers) a where a->>'questionId'=q->>'id')) then
    raise exception 'Kết quả Checklist chưa đầy đủ hoặc không hợp lệ.' using errcode='22023';
  end if;
  select exists(select 1 from jsonb_array_elements(v_answers) a where a->>'result'='Không đạt'),
         exists(select 1 from jsonb_array_elements(v_answers) a where a->>'result'='Đạt')
    into v_failed,v_passed;
  v_outcome:=case when v_failed then 'Không đạt' when v_passed then 'Đạt' else 'Bỏ qua' end;
  v_inspector:=coalesce(nullif(btrim(p_payload->>'inspector'),''),(select display_name from public.profiles where id=v_user),'Admin');
  if v_failed and coalesce((p_payload->>'repair_request_created')::boolean,false)=false
     and nullif(btrim(p_payload->>'no_repair_reason'),'') is null then
    raise exception 'Cần ghi lý do chưa tạo Phiếu yêu cầu sửa chữa.' using errcode='22023';
  end if;
  insert into public.checklist_runs(
    id,organization_id,definition_id,task_id,checklist_title,category_label,target_label,frequency,
    answers,outcome,inspector,inspector_user_id,completed_at,repair_request_created,no_repair_reason,checklist_snapshot
  ) values (
    v_run_id,p_organization_id,v_definition.id,null,v_definition.title,v_definition.category_key,
    v_definition.target_label,v_definition.frequency,v_answers,v_outcome,v_inspector,v_user,
    clock_timestamp(),coalesce((p_payload->>'repair_request_created')::boolean,false),
    nullif(btrim(p_payload->>'no_repair_reason'),''),v_definition.questions
  ) returning id into v_run_id;
  update public.checklist_definitions set last_completed_at=clock_timestamp(),updated_at=clock_timestamp()
   where organization_id=p_organization_id and id=v_definition.id;
  return jsonb_build_object('run_id',v_run_id,'outcome',v_outcome,'completed_at',clock_timestamp());
end;
$function$


CREATE OR REPLACE FUNCTION private.save_checklist_definition(p_organization_id uuid, p_definition_id uuid, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET row_security TO 'off'
AS $function$
declare
  v_user uuid:=auth.uid();
  v_row public.checklist_definitions;
  v_existing public.checklist_definitions;
  v_questions jsonb:=p_payload->'questions';
  v_snapshot jsonb;
begin
  if v_user is null or not private.has_org_permission(p_organization_id,'checklist.template.manage') then
    raise exception 'Không có quyền quản lý mẫu Checklist.' using errcode='42501';
  end if;
  if jsonb_typeof(v_questions)<>'array' or jsonb_array_length(v_questions)<1 then
    raise exception 'Mẫu Checklist phải có ít nhất một tiêu chí.' using errcode='22023';
  end if;
  if exists(
    select 1 from jsonb_array_elements(v_questions) q
    where jsonb_typeof(q)<>'object'
       or nullif(btrim(q->>'id'),'') is null
       or nullif(btrim(q->>'label'),'') is null
       or char_length(q->>'id')>128
       or char_length(q->>'label')>1000
       or ((q ? 'required') and jsonb_typeof(q->'required')<>'boolean')
  ) then
    raise exception 'Mỗi tiêu chí phải có mã, nội dung và trạng thái bắt buộc hợp lệ.' using errcode='22023';
  end if;
  if (select count(distinct q->>'id') from jsonb_array_elements(v_questions) q)<>jsonb_array_length(v_questions) then
    raise exception 'Mã tiêu chí trong một mẫu Checklist không được trùng nhau.' using errcode='22023';
  end if;
  if coalesce(p_payload->>'target_kind','') not in ('equipment','system') then
    raise exception 'Loại đối tượng Checklist không hợp lệ.' using errcode='22023';
  end if;
  if p_payload->>'target_kind'='system' and jsonb_array_length(v_questions)<5 then
    raise exception 'Mẫu Checklist theo hệ thống phải có tối thiểu 5 tiêu chí.' using errcode='23514';
  end if;
  if p_payload->>'target_kind'='equipment' then
    if nullif(p_payload->>'target_asset_id','') is null or not exists(
      select 1 from public.assets a
      where a.organization_id=p_organization_id
        and a.id=(p_payload->>'target_asset_id')::uuid
        and a.archived_at is null and a.deleted_at is null
        and a.status<>'Thanh lý'
    ) then
      raise exception 'Thiết bị không tồn tại hoặc không còn hoạt động trong tổ chức.' using errcode='23503';
    end if;
  end if;
  if nullif(btrim(p_payload->>'title'),'') is null
     or nullif(btrim(p_payload->>'target_label'),'') is null
     or coalesce(p_payload->>'frequency','') not in ('Hàng ngày','Hàng tuần','Hàng tháng','Hàng quý','Hàng năm','Linh hoạt')
     or coalesce(p_payload->>'category_key','') not in ('infrastructure','electrical','water','fire','equipment','custom') then
    raise exception 'Thông tin mẫu Checklist chưa hợp lệ.' using errcode='22023';
  end if;

  select * into v_existing from public.checklist_definitions
  where organization_id=p_organization_id and id=p_definition_id for update;

  if found and v_existing.archived_at is not null then
    raise exception 'Mẫu Checklist đã lưu trữ. Hãy khôi phục trước khi chỉnh sửa.' using errcode='55000';
  end if;

  if found then
    update public.checklist_definitions set
      title=btrim(p_payload->>'title'),
      target_kind=p_payload->>'target_kind',
      target_label=btrim(p_payload->>'target_label'),
      target_asset_id=case when nullif(p_payload->>'target_asset_id','') is null then null else (p_payload->>'target_asset_id')::uuid end,
      category_key=p_payload->>'category_key',
      frequency=p_payload->>'frequency',
      execution_time=coalesce(nullif(p_payload->>'execution_time',''),'09:00'),
      assignee='Admin, KTV',
      enabled=coalesce((p_payload->>'enabled')::boolean,true),
      questions=v_questions,
      source=coalesce(nullif(p_payload->>'source',''),'custom'),
      version=version+1,
      schedule_started_at=coalesce(nullif(p_payload->>'schedule_started_at','')::timestamptz,schedule_started_at),
      updated_by=v_user,updated_at=clock_timestamp()
    where organization_id=p_organization_id and id=p_definition_id
    returning * into v_row;
  else
    insert into public.checklist_definitions(
      id,organization_id,title,target_kind,target_label,target_asset_id,category_key,frequency,
      execution_time,assignee,enabled,questions,source,version,schedule_started_at,created_by,updated_by
    ) values(
      p_definition_id,p_organization_id,btrim(p_payload->>'title'),p_payload->>'target_kind',
      btrim(p_payload->>'target_label'),
      case when nullif(p_payload->>'target_asset_id','') is null then null else (p_payload->>'target_asset_id')::uuid end,
      p_payload->>'category_key',p_payload->>'frequency',
      coalesce(nullif(p_payload->>'execution_time',''),'09:00'),
      'Admin, KTV',
      coalesce((p_payload->>'enabled')::boolean,true),v_questions,
      coalesce(nullif(p_payload->>'source',''),'custom'),1,
      coalesce(nullif(p_payload->>'schedule_started_at','')::timestamptz,clock_timestamp()),v_user,v_user
    ) returning * into v_row;
  end if;

  -- Preserve cancelled task history when a restored template is edited.
  delete from public.checklist_tasks
  where organization_id=p_organization_id
    and definition_id=v_row.id
    and status='Chờ thực hiện'
    and due_at>clock_timestamp()
    and cancelled_at is null;

  v_snapshot:=jsonb_build_object(
    'id',v_row.id,'title',v_row.title,'target_kind',v_row.target_kind,
    'target_label',v_row.target_label,'target_asset_id',v_row.target_asset_id,
    'category_key',v_row.category_key,'frequency',v_row.frequency,
    'execution_time',v_row.execution_time,'assignee',v_row.assignee,
    'enabled',v_row.enabled,'questions',v_row.questions,'source',v_row.source,
    'version',v_row.version,'schedule_started_at',v_row.schedule_started_at
  );
  insert into public.checklist_definition_versions(organization_id,definition_id,version,snapshot,changed_by)
  values(p_organization_id,v_row.id,v_row.version,v_snapshot,v_user)
  on conflict(organization_id,definition_id,version) do nothing;
  return to_jsonb(v_row);
end;
$function$
