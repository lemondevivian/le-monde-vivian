(() => {
  const S = window.SITE || {};
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const link = (url, text, cls) => { const a = el('a', text, cls); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const paras = (box, list) => { if (list && list.length) box.replaceChildren(...list.map((t) => el('p', t))); };
  const photo = (box, src, alt) => { const i = el('img'); i.src = src; i.alt = alt; i.loading = 'lazy'; box.append(i); };

  // 자사몰
  if (S.mallUrl) document.querySelectorAll('[data-mall]').forEach((a) => { a.href = S.mallUrl; a.target = '_blank'; a.rel = 'noopener'; });
  if (S.mallUrl) $('mall').append(el('p', '르몽드비비안 자사몰에서 향수를 살 수 있습니다.'), link(S.mallUrl, '자사몰에서 구매하기', 'button'));
  else {
    const a = el('a', '구매 방법 문의하기', 'button'); a.href = '#contact';
    $('mall').append(el('p', '자사몰을 준비하고 있습니다. 지금은 제품 문의를 남겨 주시면 구매 방법과 시향할 수 있는 곳을 알려 드립니다.'), a);
  }
  if (S.stores?.length) {
    const ul = el('ul');
    S.stores.forEach((s) => { const li = el('li'); li.append(s.url ? link(s.url, s.name) : el('strong', s.name)); if (s.place) li.append(el('div', s.place)); if (s.scent) li.append(el('div', s.scent)); ul.append(li); });
    $('stores').append(ul);
  }

  // 첫 화면과 비비안의 세계
  if (S.heroImage) { $('hero-photo').src = S.heroImage; $('hero-photo').hidden = false; }
  if (S.worldImage) photo($('world-frame'), S.worldImage, '비비안의 화보');
  paras($('vivian-story'), S.vivianStory);
  paras($('perfumer'), S.perfumerStory);

  // 향수
  const tones = [0.08, 0.72, 0.3, 1];
  const list = S.perfumes?.length ? S.perfumes : [
    { name: '아직 새틴에 싸여 있는 향', feeling: '향수의 이름과 향의 느낌, 가격과 용량을 정리해 곧 이곳에 소개합니다.' },
    { name: '먼저 알고 싶다면', feeling: '궁금한 향을 제품 문의로 남겨 주세요.', ask: true },
  ];
  list.forEach((p, i) => {
    const item = el('article', '', 'item'), box = el('figure', '', 'drape');
    item.append(box, el('h3', p.name));
    if (p.feeling) item.append(el('p', p.feeling));
    if (p.notes) item.append(el('p', p.notes));
    if (p.price || p.size) item.append(el('p', [p.size, p.price].filter(Boolean).join(', '), 'price'));
    if (p.url || (S.mallUrl && !p.ask && S.perfumes?.length)) item.append(link(p.url || S.mallUrl, '구매처 보러 가기'));
    if (p.ask) { const a = el('a', '제품 문의 남기기'); a.href = '#contact'; item.append(a); }
    $('shelf').append(item);
    if (p.image) photo(box, p.image, p.name); else { box.dataset.drape = tones[i % 4]; box.dataset.seed = 11 + i * 5.3; }
  });
  document.querySelectorAll('[data-drape]').forEach((b) => { if (!b.querySelector('img')) window.drape(b, +b.dataset.drape, +b.dataset.seed); });

  // 전시회와 후기
  if (S.exhibitions?.length) {
    const ul = el('ul');
    S.exhibitions.forEach((x) => { const li = el('li', x.name); li.append(el('div', [x.date, x.place].filter(Boolean).join(', '))); ul.append(li); });
    $('exhibitions').replaceChildren(ul);
  }
  if (S.reviews?.length) $('review-list').replaceChildren(...S.reviews.map((r) => { const q = el('blockquote'); q.append(el('p', r.text)); if (r.from) q.append(el('footer', r.from)); return q; }));

  // #contact 같은 주소로 바로 들어오면, 내용이 다 채워지고 글꼴이 바뀐 뒤 위치를 다시 맞춘다
  if (location.hash.length > 1) {
    const go = () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    go(); document.fonts?.ready.then(() => { if (scrollY > 0) go(); });
  }

  // 인스타그램과 카카오톡
  [[S.instagramUrl, '인스타그램으로 문의하기'], [S.kakaoUrl, '카카오톡으로 문의하기']].forEach(([u, t]) => { if (u) $('chat').append(link(u, t)); });
  if (!S.instagramUrl && !S.kakaoUrl) $('chat').append(el('span', '인스타그램과 카카오톡 문의는 준비 중입니다.'));

  // 문의 보내기
  const form = $('form'), result = $('result'), button = form.querySelector('button');
  const say = (text, bad) => { result.textContent = text; result.classList.toggle('bad', !!bad); };
  form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    for (const [field, text] of [[f.name, '이름 또는 회사명을 적어 주세요.'], [f.contact, '답변받을 연락처를 적어 주세요.'], [f.message, '문의 내용을 적어 주세요.']]) {
      if (!field.value.trim()) { field.setAttribute('aria-invalid', 'true'); field.focus(); return say(text, true); }
    }
    if (!f.consent.checked) { f.consent.focus(); return say('개인정보 수집과 이용에 동의해 주세요.', true); }
    button.disabled = true; say('보내고 있습니다.');
    try {
      const r = await fetch('/api/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: f.kind.value, name: f.name.value, contact: f.contact.value, message: f.message.value, website: f.website.value, consent: f.consent.checked }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || '문의를 보내지 못했습니다. 잠시 뒤 다시 보내 주세요.');
      form.reset(); say('문의가 접수됐어요. 확인 후 연락드릴게요.');
    } catch (err) {
      say(err instanceof TypeError ? '인터넷 연결을 확인하고 다시 보내 주세요.' : err.message, true);
    } finally { button.disabled = false; }
  });
})();
