alter table public.maintenance_schedule_configs
  add column assignee_role text not null default 'admin',
  add column assignee_member_id uuid;

alter table public.maintenance_schedule_configs
  add constraint maintenance_schedule_configs_assignee_role_check
    check (assignee_role in ('admin','technician')),
  add constraint maintenance_schedule_configs_assignee_member_fk
    foreign key (organization_id,assignee_member_id)
    references public.organization_members(organization_id,id)
    on delete restrict;

alter table public.maintenance_tasks
  add column assignee_role text,
  add column assignee_member_id uuid;

alter table public.maintenance_tasks
  add constraint maintenance_tasks_assignee_role_check
    check (assignee_role is null or assignee_role in ('admin','technician')),
  add constraint maintenance_tasks_assignee_member_fk
    foreign key (organization_id,assignee_member_id)
    references public.organization_members(organization_id,id)
    on delete restrict;

create or replace function private.save_maintenance_schedule_config(
  p_organization_id uuid, p_config_id uuid, p_payload jsonb
) returns jsonb
language plpgsql
security definer
set search_path to ''
set row_security to 'off'
as $function$
declare
  v_user uuid := auth.uid();
  v_row public.maintenance_schedule_configs;
  v_asset uuid;
  v_name text;
  v_level smallint;
  v_frequency text;
  v_start date;
  v_first date;
  v_assignee_role text;
  v_assignee_member_id uuid;
begin
  if v_user is null then
    raise exception 'Chưa đăng nhập.' using errcode='42501';
  end if;

  v_asset := nullif(p_payload->>'asset_id','')::uuid;
  v_name := btrim(coalesce(p_payload->>'name',''));
  v_level := nullif(p_payload->>'level','')::smallint;
  v_frequency := coalesce(p_payload->>'frequency','');
  v_start := nullif(p_payload->>'start_date','')::date;
  v_first := nullif(p_payload->>'first_due_date','')::date;
  v_assignee_role := coalesce(nullif(p_payload->>'assignee_role',''),'admin');
  v_assignee_member_id := nullif(p_payload->>'assignee_member_id','')::uuid;

  if v_assignee_role not in ('admin','technician') then
    raise exception 'Vai trò người phụ trách không hợp lệ.' using errcode='22023';
  end if;
  if v_assignee_member_id is null then
    raise exception 'Vui lòng chọn tài khoản người phụ trách.' using errcode='22023';
  end if;
  if not exists (
    select 1
    from public.organization_members om
    join public.member_roles mr
      on mr.organization_id=om.organization_id and mr.member_id=om.id
    join public.roles r
      on r.id=mr.role_id and r.organization_id=om.organization_id
    where om.organization_id=p_organization_id
      and om.id=v_assignee_member_id
      and om.status='active'
      and r.code=v_assignee_role
      and r.is_active
  ) then
    raise exception 'Tài khoản được chọn không còn hoạt động hoặc không đúng vai trò trong đơn vị.' using errcode='22023';
  end if;

  if v_asset is null or v_name='' or v_level not between 1 and 3
    or v_frequency not in ('Hàng tuần','Hàng tháng','Hàng quý','6 tháng','Hàng năm')
    or v_start is null or v_first is null or v_first<v_start then
    raise exception 'Cấu hình bảo trì chưa hợp lệ.' using errcode='22023';
  end if;

  if not exists (
    select 1 from public.assets a
    where a.organization_id=p_organization_id
      and a.id=v_asset and a.deleted_at is null and a.archived_at is null
  ) then
    raise exception 'Thiết bị không tồn tại hoặc đã lưu kho.' using errcode='23503';
  end if;

  if p_config_id is null then
    if not private.has_org_permission(p_organization_id,'maintenance.create') then
      raise exception 'Không có quyền tạo cấu hình bảo trì.' using errcode='42501';
    end if;
    insert into public.maintenance_schedule_configs(
      organization_id,asset_id,level,name,frequency,start_date,first_due_date,
      checklist,readings,assignee_label,assignee_role,assignee_member_id,is_active
    ) values (
      p_organization_id,v_asset,v_level,v_name,v_frequency,v_start,v_first,
      coalesce(p_payload->>'checklist',''),coalesce(p_payload->>'readings',''),
      coalesce(p_payload->>'assignee_label',''),v_assignee_role,v_assignee_member_id,
      coalesce((p_payload->>'is_active')::boolean,true)
    ) returning * into v_row;
  else
    if not private.has_org_permission(p_organization_id,'maintenance.update') then
      raise exception 'Không có quyền cập nhật cấu hình bảo trì.' using errcode='42501';
    end if;
    update public.maintenance_schedule_configs
    set asset_id=v_asset,level=v_level,name=v_name,frequency=v_frequency,
      start_date=v_start,first_due_date=v_first,
      checklist=coalesce(p_payload->>'checklist',''),
      readings=coalesce(p_payload->>'readings',''),
      assignee_label=coalesce(p_payload->>'assignee_label',''),
      assignee_role=v_assignee_role,assignee_member_id=v_assignee_member_id,
      is_active=coalesce((p_payload->>'is_active')::boolean,true),
      updated_at=clock_timestamp()
    where organization_id=p_organization_id and id=p_config_id
    returning * into v_row;
    if not found then
      raise exception 'Không tìm thấy cấu hình bảo trì.' using errcode='P0002';
    end if;
  end if;
  return to_jsonb(v_row);
end;
$function$;

create or replace function private.generate_maintenance_schedule_tasks(
  p_organization_id uuid, p_from date, p_to date
) returns integer
language plpgsql
security definer
set search_path to ''
set row_security to 'off'
as $function$
declare
  c record;
  v_due date;
  v_step interval;
  v_count integer:=0;
  v_status text;
begin
  if auth.uid() is null
    or not private.has_org_permission(p_organization_id,'maintenance.create') then
    raise exception 'Không có quyền tạo kế hoạch bảo trì.' using errcode='42501';
  end if;
  if p_from is null or p_to is null or p_to<p_from or p_to-p_from>366 then
    raise exception 'Khoảng thời gian lập kế hoạch không hợp lệ (tối đa 366 ngày).' using errcode='22023';
  end if;

  for c in
    select * from public.maintenance_schedule_configs
    where organization_id=p_organization_id and is_active
      and start_date<=p_to and first_due_date<=p_to
    order by asset_id,level,id
  loop
    v_step:=case c.frequency
      when 'Hàng tuần' then interval '7 days'
      when 'Hàng tháng' then interval '1 month'
      when 'Hàng quý' then interval '3 months'
      when '6 tháng' then interval '6 months'
      when 'Hàng năm' then interval '1 year'
    end;
    v_due:=c.first_due_date;
    while v_due<p_from loop v_due:=(v_due+v_step)::date; end loop;
    while v_due<=p_to loop
      if v_due>=p_from then
        v_status:=case when v_due<current_date then 'Quá hạn' else 'Chờ thực hiện' end;
        insert into public.maintenance_tasks(
          id,organization_id,asset_id,title,due_date,frequency,status,checklist,
          readings,notes,schedule_config_id,schedule_level,occurrence_date,
          assignee_role,assignee_member_id
        ) values (
          gen_random_uuid(),p_organization_id,c.asset_id,c.name,v_due,c.frequency,
          v_status,c.checklist,c.readings,
          case when c.assignee_label='' then ''
            else 'Người phụ trách: '||c.assignee_label end,
          c.id,c.level,v_due,c.assignee_role,c.assignee_member_id
        )
        on conflict(organization_id,schedule_config_id,occurrence_date)
          where schedule_config_id is not null do nothing;
        if found then
          v_count:=v_count+1;
          insert into public.maintenance_task_events(
            organization_id,task_id,event_type,summary,actor_user_id,actor_label,after_snapshot
          )
          select p_organization_id,t.id,'created',
            'Sinh công việc từ cấu hình bảo trì: '||c.name,auth.uid(),
            coalesce((select display_name from public.profiles where id=auth.uid()),'Admin'),
            to_jsonb(t)
          from public.maintenance_tasks t
          where t.organization_id=p_organization_id
            and t.schedule_config_id=c.id and t.occurrence_date=v_due;
        end if;
      end if;
      v_due:=(v_due+v_step)::date;
    end loop;
  end loop;
  return v_count;
end;
$function$;
