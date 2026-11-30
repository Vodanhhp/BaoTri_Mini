begin;
alter table public.maintenance_schedule_configs
 drop constraint maintenance_schedule_configs_asset_fk;
alter table public.maintenance_schedule_configs
 add constraint maintenance_schedule_configs_asset_fk
 foreign key(organization_id,asset_id)
 references public.assets(organization_id,id) on delete cascade;
commit;