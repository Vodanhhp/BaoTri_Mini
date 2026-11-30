begin;
create or replace function private.guard_completed_maintenance_task()
returns trigger language plpgsql set search_path='' as $$
begin
 if old.status='Hoàn thành' and new is distinct from old then
  raise exception 'Công việc bảo trì đã hoàn thành là lịch sử bất biến; không thể sửa hoặc mở lại.' using errcode='55000';
 end if;
 return new;
end; $$;
revoke all on function private.guard_completed_maintenance_task() from public,anon,authenticated;
drop trigger if exists maintenance_tasks_completed_immutable on public.maintenance_tasks;
create trigger maintenance_tasks_completed_immutable
 before update on public.maintenance_tasks
 for each row execute function private.guard_completed_maintenance_task();

create or replace function private.generate_maintenance_schedule_tasks(
 p_organization_id uuid,p_from date,p_to date
) returns integer language plpgsql security definer set search_path='' set row_security='off'
as $$
declare c record; v_due date; v_step interval; v_count integer:=0; v_status text; v_n integer;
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
  v_n:=0;v_due:=c.first_due_date;
  while v_due<p_from loop
   v_n:=v_n+1;v_due:=(c.first_due_date+(v_step*v_n))::date;
  end loop;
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
   v_n:=v_n+1;v_due:=(c.first_due_date+(v_step*v_n))::date;
  end loop;
 end loop;
 return v_count;
end; $$;
commit;