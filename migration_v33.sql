-- Журнал: категория работы из справочника Excel (виджет «Сейчас по плану»). Выполнить один раз.
alter table public.time_log add column if not exists wcat text;
