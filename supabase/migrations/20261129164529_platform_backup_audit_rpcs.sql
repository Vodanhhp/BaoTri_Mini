-- Keep backup audit writes behind service-role-only RPCs.
-- This avoids requiring the audit table itself to be exposed through the Data API.
create or replace function public.platform_record_organization_backup_event(
  p_organization_id uuid,
  p_actor_user_id uuid,
  p_action text,
  p_status text,
  p_object_path text default null,
  p_byte_size bigint default null,
  p_sha256 text default null,
  p_details jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
begin
  if p_action not in ('create','download','list')
     or p_status not in ('started','success','failed') then
    raise exception 'Invalid backup audit action or status' using errcode='22023';
  end if;
  if not exists (
    select 1 from auth.users u
    where u.id=p_actor_user_id and u.email_confirmed_at is not null
  ) then
    raise exception 'Verified platform actor was not found' using errcode='42501';
  end if;
  if not exists(select 1 from public.organizations o where o.id=p_organization_id) then
    raise exception 'Organization was not found' using errcode='P0002';
  end if;

  insert into public.platform_organization_backup_events(
    organization_id,actor_user_id,action,status,object_path,byte_size,sha256,details
  ) values (
    p_organization_id,p_actor_user_id,p_action,p_status,p_object_path,p_byte_size,p_sha256,
    coalesce(p_details,'{}'::jsonb)
  ) returning id into v_id;
  return v_id;
end;
$function$;

create or replace function public.platform_update_organization_backup_event(
  p_event_id uuid,
  p_organization_id uuid,
  p_actor_user_id uuid,
  p_status text,
  p_byte_size bigint,
  p_sha256 text,
  p_details jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_updated integer;
begin
  if p_status not in ('success','failed') then
    raise exception 'Invalid final backup audit status' using errcode='22023';
  end if;
  update public.platform_organization_backup_events
  set status=p_status,byte_size=p_byte_size,sha256=p_sha256,details=coalesce(p_details,'{}'::jsonb)
  where id=p_event_id
    and organization_id=p_organization_id
    and actor_user_id=p_actor_user_id
    and action='create'
    and status='started';
  get diagnostics v_updated = row_count;
  if v_updated<>1 then
    raise exception 'Backup audit event was not found or already finalized' using errcode='P0002';
  end if;
  return true;
end;
$function$;

revoke all on function public.platform_record_organization_backup_event(uuid,uuid,text,text,text,bigint,text,jsonb)
  from public,anon,authenticated;
grant execute on function public.platform_record_organization_backup_event(uuid,uuid,text,text,text,bigint,text,jsonb)
  to service_role;

revoke all on function public.platform_update_organization_backup_event(uuid,uuid,uuid,text,bigint,text,jsonb)
  from public,anon,authenticated;
grant execute on function public.platform_update_organization_backup_event(uuid,uuid,uuid,text,bigint,text,jsonb)
  to service_role;
