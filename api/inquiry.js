// 홈페이지 문의 폼에서 온 문의를 저장한다.
const SB_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const KINDS = ['제품', '입점', '협업'];
const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const sbHeaders = () => ({
  apikey: SB_KEY,
  ...(String(SB_KEY).startsWith('eyJ') ? { Authorization: `Bearer ${SB_KEY}` } : {}),
  'Content-Type': 'application/json',
});

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 가능해요' });
  if (!SB_URL || !SB_KEY) return res.status(500).json({ error: '문의 저장소가 아직 연결되지 않았습니다.' });
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  if (b.website) return res.status(200).json({ ok: true }); // 스팸 함정 칸(사람에게는 안 보임)
  const row = { kind: clip(b.kind, 10), name: clip(b.name, 50), contact: clip(b.contact, 100), message: clip(b.message, 1000), consent: b.consent === true };
  const ch = b.channel && typeof b.channel === 'object' ? b.channel : {};
  for (const k of ['source', 'medium', 'campaign', 'content']) row[`utm_${k}`] = clip(ch[k], 60).toLowerCase() || null;
  if (!KINDS.includes(row.kind)) return res.status(400).json({ error: '문의 종류를 골라 주세요.' });
  if (!row.name || !row.contact || !row.message) return res.status(400).json({ error: '이름, 연락처, 문의 내용을 모두 적어 주세요.' });
  if (!row.consent) return res.status(400).json({ error: '개인정보 수집과 이용에 동의해 주세요.' });
  try {
    const r = await fetch(`${SB_URL}/rest/v1/inquiries`, { method: 'POST', headers: { ...sbHeaders(), Prefer: 'return=minimal' }, body: JSON.stringify(row) });
    if (!r.ok) throw new Error(`저장 실패 ${r.status}`);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e.message);
    return res.status(500).json({ error: '문의를 저장하지 못했습니다. 잠시 뒤 다시 보내 주세요.' });
  }
};
