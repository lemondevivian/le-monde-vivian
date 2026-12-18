// 한 번만 쓰는 통로: 유입 채널을 저장할 칸과 표를 만든다. 끝나면 이 파일은 지운다.
const { Client } = require('pg');
const SQL = `
begin;
alter table public.inquiries
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text;

create table if not exists public.visit_counts (
  day date not null,
  source text not null,
  medium text not null default '',
  campaign text not null default '',
  visits integer not null default 0,
  primary key (day, source, medium, campaign)
);
alter table public.visit_counts enable row level security;
revoke all on public.visit_counts from anon, authenticated;
grant select, insert, update on public.visit_counts to service_role;

create or replace function public.count_visit(p_source text, p_medium text, p_campaign text)
returns void language sql set search_path = '' as $$
  insert into public.visit_counts as v (day, source, medium, campaign, visits)
  values ((now() at time zone 'Asia/Seoul')::date, p_source, p_medium, p_campaign, 1)
  on conflict (day, source, medium, campaign) do update set visits = v.visits + 1;
$$;
create or replace function public.channel_visits(p_days integer)
returns table (source text, medium text, campaign text, visits bigint)
language sql stable set search_path = '' as $$
  select v.source, v.medium, v.campaign, sum(v.visits)
  from public.visit_counts v
  where v.day > (now() at time zone 'Asia/Seoul')::date - p_days
  group by 1, 2, 3 order by 4 desc limit 300;
$$;
revoke all on function public.count_visit(text, text, text) from public, anon, authenticated;
revoke all on function public.channel_visits(integer) from public, anon, authenticated;
grant execute on function public.count_visit(text, text, text) to service_role;
grant execute on function public.channel_visits(integer) to service_role;
commit;
notify pgrst, 'reload schema';
`;
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 가능해요' });
  const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!url) return res.status(500).json({ error: '데이터베이스 연결 정보가 없어요.' });
  const client = new Client({ connectionString: url.replace(/[?&]sslmode=[^&]*/, ''), ssl: { rejectUnauthorized: false } });
  try {
    await client.connect();
    await client.query(SQL);
    const r = await client.query("select (select relrowsecurity from pg_class where oid = 'public.visit_counts'::regclass) rls, (select count(*)::int from information_schema.columns where table_schema = 'public' and table_name = 'inquiries' and column_name like 'utm_%') cols, has_function_privilege('anon', 'public.count_visit(text,text,text)', 'execute') anon_can");
    return res.status(200).json({ ok: true, ...r.rows[0] });
  } catch (e) {
    console.error(e.message);
    return res.status(500).json({ error: '칸을 만들지 못했어요' });
  } finally { await client.end().catch(() => {}); }
};
