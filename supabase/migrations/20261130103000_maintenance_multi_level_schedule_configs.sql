begin;

create table public.maintenance_schedule_configs (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete restrict,
 asset_id uuid not null,
 level smallint not null check(level between 1 and 3),
 name text not null check(char_length(btrim(name))>0),
 frequency text not null check(frequency in ('Hàng tuần','Hàng tháng','Hàng quý','6 tháng','Hàng năm')),
 start_date date not null,
 first_due_date date not null,
 checklist text not null default '',
 readings text not null default '',
 assignee_label text not null default '',
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint maintenance_schedule_configs_org_id_unique unique(organization_id,id),
 constraint maintenance_schedule_configs_asset_fk foreign key(organization_id,asset_id)
  references public.assets(organization_id,id) on delete restrict,
 constraint maintenance_schedule_configs_first_due_check check(first_due_date>=start_date)
);
create index maintenance_schedule_configs_org_asset_idx
 on public.maintenance_schedule_configs(organization_id,asset_id,is_active);
alter table public.maintenance_schedule_configs enable row level security;
create policy maintenance_schedule_configs_select_permission on public.maintenance_schedule_configs
 for select to authenticated using(private.has_org_permission(organization_id,'maintenance.view'));
revoke all on public.maintenance_schedule_configs from anon,authenticated;
grant select on public.maintenance_schedule_configs to authenticated;

alter table public.maintenance_tasks
 add column schedule_config_id uuid,
 add column schedule_level smallint,
 add column occurrence_date date;
alter table public.maintenance_tasks
 add constraint maintenance_tasks_schedule_config_fk
 foreign key(organization_id,schedule_config_id)
 references public.maintenance_schedule_configs(organization_id,id) on delete restrict;
alter table public.maintenance_tasks
 add constraint maintenance_tasks_schedule_level_check
 check(schedule_level is null or schedule_level between 1 and 3);
create unique index maintenance_tasks_schedule_occurrence_unique
 on public.maintenance_tasks(organization_id,schedule_config_id,occurrence_date)
 where schedule_config_id is not null;
create index maintenance_tasks_schedule_config_idx
 on public.maintenance_tasks(organization_id,schedule_config_id,due_date);

create or replace function private.save_maintenance_schedule_config(
 p_organization_id uuid,p_config_id uuid,p_payload jsonb
) returns jsonb language plpgsql security definer set search_path='' set row_security='off'
as $$
declare
 v_user uuid:=auth.uid(); v_row public.maintenance_schedule_configs; v_asset uuid;
 v_name text; v_level smallint; v_frequency text; v_start date; v_first date;
begin
 if v_user is null then raise exception 'Chưa đăng nhập.' using errcode='42501'; end if;
 v_asset:=nullif(p_payload->>'asset_id','')::uuid;
 v_name:=btrim(coalesce(p_payload->>'name',''));
 v_level:=nullif(p_payload->>'level','')::smallint;
 v_frequency:=coalesce(p_payload->>'frequency','');
 v_start:=nullif(p_payload->>'start_date','')::date;
 v_first:=nullif(p_payload->>'first_due_date','')::date;
 if v_asset is null or v_name='' or v_level not between 1 and 3
  or v_frequency not in('Hàng tuần','Hàng tháng','Hàng quý','6 tháng','Hàng năm')
  or v_start is null or v_first is null or v_first<v_start then
  raise exception 'Cấu hình bảo trì chưa hợp lệ.' using errcode='22023';
 end if;
 if not exists(select 1 from public.assets a where a.organization_id=p_organization_id
  and a.id=v_asset and a.deleted_at is null and a.archived_at is null) then
  raise exception 'Thiết bị không tồn tại hoặc đã lưu kho.' using errcode='23503';
 end if;
 if p_config_id is null then
  if not private.has_org_permission(p_organization_id,'maintenance.create') then
   raise exception 'Không có quyền tạo cấu hình bảo trì.' using errcode='42501'; end if;
  insert into public.maintenance_schedule_configs(organization_id,asset_id,level,name,frequency,start_date,first_due_date,checklist,readings,assignee_label,is_active)
  values(p_organization_id,v_asset,v_level,v_name,v_frequency,v_start,v_first,
   coalesce(p_payload->>'checklist',''),coalesce(p_payload->>'readings',''),
   coalesce(p_payload->>'assignee_label',''),coalesce((p_payload->>'is_active')::boolean,true))
  returning * into v_row;
 else
  if not private.has_org_permission(p_organization_id,'maintenance.update') then
   raise exception 'Không có quyền cập nhật cấu hình bảo trì.' using errcode='42501'; end if;
  update public.maintenance_schedule_configs set asset_id=v_asset,level=v_level,name=v_name,
   frequency=v_frequency,start_date=v_start,first_due_date=v_first,
   checklist=coalesce(p_payload->>'checklist',''),readings=coalesce(p_payload->>'readings',''),
   assignee_label=coalesce(p_payload->>'assignee_label',''),
   is_active=coalesce((p_payload->>'is_active')::boolean,true),updated_at=clock_timestamp()
   where organization_id=p_organization_id and id=p_config_id returning * into v_row;
  if not found then raise exception 'Không tìm thấy cấu hình bảo trì.' using errcode='P0002'; end if;
 end if;
 return to_jsonb(v_row);
end; $$;

create or replace function private.generate_maintenance_schedule_tasks(
 p_organization_id uuid,p_from date,p_to date
) returns integer language plpgsql security definer set search_path='' set row_security='off'
as $$
declare c record; v_due date; v_step interval; v_count integer:=0; v_status text;
begin
 if auth.uid() is null or not private.has_org_permission(p_organization_id,'maintenance.create') then
  raise exception 'Không có quyền tạo kế hoạch bảo trì.' using errcode='42501'; end if;
 if p_from is null or p_to is null or p_to<p_from or p_to-p_from>366 then
  raise exception 'Khoảng thời gian lập kế hoạch không hợp lệ (tối đa 366 ngày).' using errcode='22023'; end if;
 for c in select * from public.maintenance_schedule_configs
  where organization_id=p_organization_id and is_active
   and start_date<=p_to and first_due_date<=p_to
  order by asset_id,level,id
 loop
  v_step:=case c.frequency when 'Hàng tuần' then interval '7 days'
   when 'Hàng tháng' then interval '1 month' when 'Hàng quý' then interval '3 months'
   when '6 tháng' then interval '6 months' when 'Hàng năm' then interval '1 year' end;
  v_due:=c.first_due_date;
  while v_due<p_from loop v_due:=(v_due+v_step)::date; end loop;
  while v_due<=p_to loop
   if v_due>=p_from then
    v_status:=case when v_due<current_date then 'Quá hạn' else 'Chờ thực hiện' end;
    insert into public.maintenance_tasks(id,organization_id,asset_id,title,due_date,frequency,status,checklist,readings,notes,schedule_config_id,schedule_level,occurrence_date)
    values(gen_random_uuid(),p_organization_id,c.asset_id,c.name,v_due,c.frequency,v_status,c.checklist,c.readings,
     case when c.assignee_label='' then '' else 'Người phụ trách: '||c.assignee_label end,c.id,c.level,v_due)
    on conflict(organization_id,schedule_config_id,occurrence_date) where schedule_config_id is not null do nothing;
    if found then
     v_count:=v_count+1;
     insert into public.maintenance_task_events(organization_id,task_id,event_type,summary,actor_user_id,actor_label,after_snapshot)
     select p_organization_id,t.id,'created','Sinh công việc từ cấu hình bảo trì: '||c.name,auth.uid(),
      coalesce((select display_name from public.profiles where id=auth.uid()),'Admin'),to_jsonb(t)
      from public.maintenance_tasks t where t.organization_id=p_organization_id
       and t.schedule_config_id=c.id and t.occurrence_date=v_due;
    end if;
   end if;
   v_due:=(v_due+v_step)::date;
  end loop;
 end loop;
 return v_count;
end; $$;

create or replace function public.maintenance_save_schedule_config(p_organization_id uuid,p_config_id uuid,p_payload jsonb)
returns jsonb language sql set search_path='' as $$
 select private.save_maintenance_schedule_config(p_organization_id,p_config_id,p_payload);
$$;
create or replace function public.maintenance_generate_schedule_tasks(p_organization_id uuid,p_from date,p_to date)
returns integer language sql set search_path='' as $$
 select private.generate_maintenance_schedule_tasks(p_organization_id,p_from,p_to);
$$;
revoke all on function private.save_maintenance_schedule_config(uuid,uuid,jsonb) from public,anon;
revoke all on function private.generate_maintenance_schedule_tasks(uuid,date,date) from public,anon;
revoke all on function public.maintenance_save_schedule_config(uuid,uuid,jsonb) from public,anon;
revoke all on function public.maintenance_generate_schedule_tasks(uuid,date,date) from public,anon;
grant usage on schema private to authenticated;
grant execute on function private.save_maintenance_schedule_config(uuid,uuid,jsonb) to authenticated;
grant execute on function private.generate_maintenance_schedule_tasks(uuid,date,date) to authenticated;
grant execute on function public.maintenance_save_schedule_config(uuid,uuid,jsonb) to authenticated;
grant execute on function public.maintenance_generate_schedule_tasks(uuid,date,date) to authenticated;

commit;