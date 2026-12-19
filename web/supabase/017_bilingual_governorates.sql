begin;
-- name remains the Arabic key referenced by listings.city.
alter table public.locations add column if not exists name_en text;
update public.locations l set name_en=t.en
from (values
 ('دمشق','Damascus'),
 ('ريف دمشق','Rif Dimashq'),
 ('حلب','Aleppo'),
 ('حمص','Homs'),
 ('حماة','Hama'),
 ('اللاذقية','Latakia'),
 ('طرطوس','Tartus'),
 ('درعا','Daraa'),
 ('السويداء','As-Suwayda'),
 ('القنيطرة','Quneitra'),
 ('إدلب','Idlib'),
 ('دير الزور','Deir ez-Zor'),
 ('الرقة','Raqqa'),
 ('الحسكة','Al-Hasakah')
) as t(ar,en)
where l.name=t.ar and l.location_type='governorate' and nullif(trim(l.name_en),'') is null;

create unique index if not exists locations_governorate_english
 on public.locations(lower(regexp_replace(trim(name_en),'[[:space:]]+',' ','g')))
 where location_type='governorate';

alter table public.locations add constraint governorate_bilingual_names check (
 location_type <> 'governorate' or (
 name_en is not null and length(trim(name_en)) between 2 and 120
 and length(trim(name)) between 2 and 120
 and name ~ '[ء-غف-ي]' and name !~ '[^ء-غف-يً-ْٰ ’''-]'
 and name_en ~ '[A-Za-z]' and name_en !~ '[^A-Za-z ’''.-]'
 ));
notify pgrst, 'reload schema';
commit;
