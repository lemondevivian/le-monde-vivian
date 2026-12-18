// 채널별 방문 수를 하루 단위로 센다. 방문한 사람을 알아볼 수 있는 정보는 받지도 저장하지도 않는다.
const SB_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const tag = (v) => String(v ?? '').trim().toLowerCase().slice(0, 60);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 가능해요' });
  if (!SB_URL || !SB_KEY) return res.status(500).json({ error: '저장소가 연결되지 않았습니다.' });
  if (/bot|crawl|spider|preview|facebookexternalhit/i.test(req.headers['user-agent'] || '')) return res.status(200).json({ ok: true });
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const source = tag(b.source);
  if (!source) return res.status(400).json({ error: '채널 정보가 없습니다.' });
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/count_visit`, {
      method: 'POST',
      headers: { apikey: SB_KEY, ...(String(SB_KEY).startsWith('eyJ') ? { Authorization: `Bearer ${SB_KEY}` } : {}), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_source: source, p_medium: tag(b.medium), p_campaign: tag(b.campaign) }),
    });
    if (!r.ok) throw new Error(`방문 기록 실패 ${r.status}`);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e.message);
    return res.status(500).json({ error: '방문을 기록하지 못했습니다.' });
  }
};
