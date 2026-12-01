alter table public.archives
  add column if not exists is_demo boolean not null default false;

alter table public.photos
  add column if not exists width integer check (width is null or width > 0),
  add column if not exists height integer check (height is null or height > 0);

update public.archives
set is_demo = true
where id = '096c32ec-b7c5-4405-87d0-6e19b86684e6';
