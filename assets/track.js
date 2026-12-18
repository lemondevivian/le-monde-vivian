// 어느 채널에서 왔는지 기록한다. 이름·IP·쿠키는 쓰지 않고, 탭을 닫으면 지워지는 sessionStorage에만 잠깐 둔다.
(() => {
  const KEY = 'lmv-channel', q = new URLSearchParams(location.search);
  const clean = (v) => String(v || '').trim().toLowerCase().slice(0, 60);
  const HOSTS = [[/(^|\.)instagram\.com$/, 'instagram', 'social'], [/(^|\.)threads\.(net|com)$/, 'threads', 'social'],
    [/(^|\.)facebook\.com$/, 'facebook', 'social'], [/(^|\.)youtube\.com$/, 'youtube', 'social'], [/(^|\.)kakao\.com$/, 'kakao', 'social'],
    [/^(m\.)?blog\.naver\.com$/, 'naver_blog', 'referral'], [/(^|\.)naver\.com$/, 'naver', 'organic'], [/(^|\.)daum\.net$/, 'daum', 'organic'],
    [/(^|\.)google\.[a-z.]+$/, 'google', 'organic'], [/(^|\.)bing\.com$/, 'bing', 'organic']];
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* 저장을 막은 브라우저 */ }

  let found = null;
  if (clean(q.get('utm_source'))) {
    found = { source: clean(q.get('utm_source')), medium: clean(q.get('utm_medium')), campaign: clean(q.get('utm_campaign')), content: clean(q.get('utm_content')) };
  } else if (!saved) {
    let host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch { /* 주소가 아니면 직접 방문으로 본다 */ }
    if (host === location.hostname) host = '';
    const hit = HOSTS.find(([re]) => re.test(host));
    found = hit ? { source: hit[1], medium: hit[2] } : host ? { source: host.replace(/^www\./, '').slice(0, 60), medium: 'referral' } : { source: 'direct' };
    found = { medium: '', campaign: '', content: '', ...found };
  }
  const same = found && saved && ['source', 'medium', 'campaign', 'content'].every((k) => found[k] === saved[k]);
  window.CHANNEL = found || saved;
  if (!found || same || navigator.webdriver) return;
  try { sessionStorage.setItem(KEY, JSON.stringify(found)); } catch { /* 저장이 안 돼도 이번 화면에서는 쓴다 */ }
  fetch('/api/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(found), keepalive: true }).catch(() => {});
})();
