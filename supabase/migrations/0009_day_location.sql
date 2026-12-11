-- =====================================================================
-- 날짜별 나라·도시
-- Supabase 대시보드 → SQL Editor 에서 이 파일 전체를 붙여넣고 실행하세요. (0008 다음)
-- 여러 번 실행해도 안전합니다. 접근 제어는 schedules 의 기존 RLS("own rows")를 그대로 씁니다.
-- =====================================================================

alter table public.schedules
  add column if not exists country text check (country is null or country ~ '^[A-Z]{2}$'),
  add column if not exists city    text check (city is null or char_length(city) <= 80);

comment on column public.schedules.country is '그날의 나라 (ISO 2자리). 비어 있으면 여행의 나라를 따른다';
comment on column public.schedules.city is '그날 묵는 도시';
