-- Curated question headline for a conflict — the real choice, not the topic.
-- Filled by the interpretation pipeline (LLM) at detection time; UI falls back
-- to a subject-based template when absent.
alter table public.conflicts add column if not exists question text;

comment on column public.conflicts.question is
  'LLM-curated question naming the actual decision, e.g. "Ship dark mode now or defer to 1.1?"';
