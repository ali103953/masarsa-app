import { scenarios, emailTemplates } from './content.js';

const dataResponse = await fetch('./phrases.json');
if (!dataResponse.ok) throw new Error('Meeting phrases could not load');
const { categories, phrases } = await dataResponse.json();
const phraseById = new Map(phrases.map(phrase => [phrase.id, phrase]));
const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const storageKey = 'masarsa_public_preview_v1';
const routes = ['home', 'phrases', 'practice', 'emails', 'review', 'plans'];
const featured = scenarios.find(scenario => scenario.phraseId === 'schedule-01') || scenarios[0];
const sample = phraseById.get(featured.phraseId);
const format = new Intl.NumberFormat('ar-SA');
const arabic = number => format.format(number);
const proposedPlans = [
  { id: 'monthly', title: 'شهري', titleEn: 'Monthly', price: 19.99, period: 'شهريًا' },
  { id: 'annual', title: 'سنوي', titleEn: 'Annual', price: 119.99, period: 'سنويًا' },
];
const money = new Intl.NumberFormat('ar-SA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const annualSaving = Math.round((1 - proposedPlans[1].price / (12 * proposedPlans[0].price)) * 100);
const freePhraseIds = new Set(categories.map(category =>
  category.id === sample.categoryId ? sample.id : phrases.find(phrase => phrase.categoryId === category.id).id));
const daysBetweenReviews = [1, 3, 7, 14];
const day = 24 * 60 * 60 * 1000;
const progress = loadProgress();
let currentTrack;
let announcementTimer;
let filter = { category: 'all', search: '' };
let previewPlan;
let returnFromPlans;

function loadProgress() {
  const empty = { cards: {}, attempts: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || typeof saved !== 'object') return empty;
    return { cards: saved.cards || {}, attempts: saved.attempts || {} };
  } catch {
    return empty;
  }
}

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
    return true;
  } catch {
    tell('حُفظ تقدمك لهذه الجلسة. التخزين على هذا الجهاز غير متاح.');
    return false;
  }
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function normalize(value) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/ـ/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').trim();
}

function tell(message) {
  clearTimeout(announcementTimer);
  notice.textContent = message;
  announcementTimer = setTimeout(() => { notice.textContent = ''; }, 4000);
}

function button(label, action, id, style = '') {
  return `<button type="button" class="button ${style}" data-action="${action}" data-id="${esc(id)}">${esc(label)}</button>`;
}

function enLine(text, style = '') {
  return text ? `<p class="en-line ${style}" lang="en" dir="ltr">${esc(text)}</p>` : '';
}

function view(title, intro, body, back, titleEn) {
  return `<section class="page">
    ${back ? `<a class="back" href="${back.href}">↶ ${back.label}</a>` : ''}
    <h1>${title}</h1>${enLine(titleEn, 'page-en')}<p class="page-intro">${intro}</p>${body}
  </section>`;
}

function planTag(isFree) {
  return isFree ? '<span class="tag free-tag" lang="en">Free</span>' : '<span class="tag" lang="en">Plus</span>';
}

function canOpenPhrase(id) {
  return Boolean(previewPlan) || freePhraseIds.has(id);
}

function accessCard() {
  return `<article class="card access-card">
    <h2>هذا التدريب ضمن <bdi lang="en">MASARSA Plus</bdi></h2>
    <p>شاهد الخطط، أو جرّب موقف تأخر المشروع مجانًا مع الجملة والإيميل.</p>
    <div class="actions"><a class="button primary" href="#plans">شاهد الخطط</a>
    <a class="button outline" href="#practice/${esc(featured.id)}">ابدأ التدريب المجاني</a></div>
  </article>`;
}

function lockedView(title, titleEn, intro, back) {
  returnFromPlans = location.hash;
  return view(esc(title), esc(intro), accessCard(), back, titleEn);
}

function plans() {
  const planCards = proposedPlans.map(plan => `<article class="card plan-card">
    <div class="split-heading"><h2>${plan.title}</h2><span class="tag" lang="en">${plan.titleEn}</span></div>
    <p class="plan-price">${money.format(plan.price)} ريال <small>${plan.period}</small></p>
    ${plan.id === 'annual' ? `<p class="plan-saving">توفير نحو ${arabic(annualSaving)}٪ مقارنة بـ١٢ دفعة شهرية</p>` : '<p class="muted">دفعة واحدة كل شهر</p>'}
    ${button(`جرّب عرض الخطة ${plan.id === 'monthly' ? 'الشهرية' : 'السنوية'}`, 'preview-plan', plan.id, plan.id === 'annual' ? 'primary' : 'outline')}
  </article>`);
  return view('الخطط', 'الأسعار مقترحة للتجربة. تقدر تفتح محتوى Plus هنا بدون دفع أو بيانات بطاقة.', `
    <div class="access-comparison">
      <article class="card"><h2>الوصول المجاني <bdi class="tag free-tag" lang="en">Free</bdi></h2>
      <p>${arabic(freePhraseIds.size)} جمل مسموعة، ومحاكاة تأخر المشروع كاملة، وقالب المتابعة ومراجعة الجمل المحفوظة.</p>
      <a class="button outline" href="#practice/${esc(featured.id)}">ابدأ مجانًا</a></article>
      <article class="card access-card"><h2>المحتوى الكامل <bdi class="tag" lang="en">Plus</bdi></h2>
      <p>${arabic(phrases.length)} جملة، و${arabic(scenarios.length)} محاكاة، و${arabic(emailTemplates.length)} قوالب. الشهري والسنوي يفتحان نفس المحتوى.</p>
      ${previewPlan ? `<p class="plan-saving">عرض ${esc(proposedPlans.find(plan => plan.id === previewPlan).title)} مفعّل على هذه المعاينة.</p>${button('ارجع للوصول المجاني', 'preview-free', '', 'outline')}` : ''}</article>
    </div>
    <div class="plan-grid">${planCards.join('')}</div>`, { href: '#home', label: 'الرئيسية' }, 'Free & Plus');
}

function home() {
  const sections = [
    ['phrases', '❝', 'جمل الاجتماعات', 'Meeting Phrases', `${arabic(phrases.length)} جملة بالصوت والترجمة، مرتبة حسب الموقف.`],
    ['practice', '▷', 'محاكاة المواقف', 'Work Scenarios', 'جرّب ردك على سؤال قد يجيك في اجتماع حقيقي.'],
    ['emails', '✉', 'قوالب الإيميلات', 'Email Templates', 'عدّل قالبًا بالإنجليزية وانسخه لمتابعة العمل.'],
    ['review', '↻', 'مراجعتي', 'My Review', 'ارجع إلى الجمل المحفوظة واختبر نفسك.'],
  ];
  return `<section class="hero">
    <div><p class="eyebrow"><bdi lang="en">Workplace English</bdi> · للاجتماعات ولغة المشاريع</p>
    <h1>جهّز كلامك لاجتماعك القادم بالإنجليزي</h1>
    <p class="lead">اسمع جملة تناسب الموقف، تدرّب على ردك، ثم اكتب متابعة واضحة.</p>
    <a class="button primary" href="#practice/${esc(featured.id)}">جرّب موقف تأخر المشروع مجانًا ←</a></div>
    <aside class="hero-example" aria-label="جملة للتجربة">
      <span class="quote-icon" aria-hidden="true">“</span>
      <p class="english" lang="en">${esc(sample.en)}</p>
      <p class="translation">${esc(sample.ar)}</p>${button('▶ استمع للجملة', 'listen', sample.id, 'outline')}
    </aside>
  </section>
  <section><div class="section-head"><h2>وش تحتاج اليوم؟</h2></div>
    <div class="tiles">${sections.map(([id, symbol, title, titleEn, description]) =>
      `<a href="#${id}" class="tile"><span class="tile-symbol" aria-hidden="true">${symbol}</span><h3>${title}</h3><span class="tile-en" lang="en" dir="ltr">${titleEn}</span><p>${description}</p></a>`).join('')}
    </div>
  </section>`;
}

function saveButton(id) {
  const saved = Boolean(progress.cards[id]);
  return `<button type="button" class="button outline" data-action="save" data-id="${esc(id)}" aria-pressed="${saved}">${saved ? '★ محفوظة' : '☆ احفظ للمراجعة'}</button>`;
}

function phraseCard(phrase) {
  const category = categories.find(item => item.id === phrase.categoryId);
  return `<article class="card">
    <div class="actions"><span class="tag">${esc(category.nameAr)}</span>${planTag(freePhraseIds.has(phrase.id))}</div>
    ${enLine(category.nameEn)}
    <p class="phrase-en english" lang="en">${esc(phrase.en)}</p>
    <p class="translation">${esc(phrase.ar)}</p>
    <p class="hint"><bdi lang="en">When to use it</bdi> · ${esc(phrase.hintAr)}</p>
    <div class="actions">${button('▶ استمع', 'listen', phrase.id)}${button('نسخ الجملة', 'copy-phrase', phrase.id, 'outline')}${saveButton(phrase.id)}</div>
  </article>`;
}

function phraseLibrary(id) {
  const selected = phraseById.get(id);
  if (selected) {
    const back = { href: '#phrases', label: 'كل الجمل' };
    if (!canOpenPhrase(id)) return lockedView('جملة للاجتماع', 'Meeting Phrase', 'يمكنك استعراض الجمل المتاحة في المكتبة.', back);
    return view('جملة للاجتماع', 'اسمع الجملة وكرّرها قبل استخدامها في الاجتماع.', phraseCard(selected), back, 'Meeting Phrase');
  }
  const chips = [{ id: 'all', nameAr: 'الكل', nameEn: 'All' }, ...categories].map(group =>
    `<button class="button" type="button" data-action="filter" data-id="${esc(group.id)}" aria-pressed="${group.id === filter.category}">
      <span>${esc(group.nameAr)}</span><span class="chip-en" lang="en" dir="ltr">${esc(group.nameEn)}</span>
    </button>`).join('');
  return view('جمل الاجتماعات', 'ابحث عن جملة أو اختر موقف الاجتماع للاستماع والنطق.',
    `${enLine('Search for a phrase or choose a meeting situation to listen and practice speaking.', 'phrase-guide')}
     <label for="phrase-search">ابحث بالعربي أو الإنجليزي <span class="search-en" lang="en" dir="ltr">Search in Arabic or English</span></label>
     <input id="phrase-search" type="search" value="${esc(filter.search)}" placeholder="مثل: موعد التسليم أو recovery plan">
     <div class="chips" aria-label="تصفية حسب الموقف">${chips}</div>
     <p class="phrase-tally muted" aria-live="polite" aria-atomic="true"><span id="phrase-count"></span><span id="phrase-count-en" lang="en" dir="ltr"></span></p>
     <div id="phrase-results"></div>`, undefined, 'Meeting Phrases');
}

function renderPhraseResults() {
  const target = document.querySelector('#phrase-results');
  if (!target) return;
  stopAudio();
  const query = normalize(filter.search);
  const visible = phrases.filter(phrase =>
    canOpenPhrase(phrase.id) &&
    (filter.category === 'all' || phrase.categoryId === filter.category) &&
    normalize(`${phrase.en} ${phrase.ar} ${phrase.hintAr}`).includes(query));
  const available = previewPlan ? phrases.length : freePhraseIds.size;
  document.querySelector('#phrase-count').textContent = `عرض ${arabic(visible.length)} من أصل ${arabic(available)} من الجمل المتاحة`;
  document.querySelector('#phrase-count-en').textContent = `Showing ${visible.length} of ${available} available phrases`;
  const content = visible.length ? visible.map(phraseCard).join('') : '<p class="card">ما لقينا جملة مطابقة. جرّب كلمة ثانية أو اختر «الكل».</p>';
  target.innerHTML = content + (previewPlan ? '' : `<p class="more-content"><a class="button outline" href="#plans">شاهد خطة المكتبة الكاملة</a></p>`);
}

function practice(id) {
  const scenario = scenarios.find(item => item.id === id);
  if (!scenario) {
    return view('محاكاة المواقف', 'اختر موقفًا، جاوب عن سؤال الاجتماع، وشوف كيف تحسّن ردك.',
      scenarios.map(item => `<a class="card list-link" href="#practice/${esc(item.id)}">
        <div class="split-heading"><h2>${esc(item.title)}</h2>${planTag(item.id === featured.id)}</div>${enLine(item.titleEn)}
        <p class="muted">${esc(item.context)}</p><p class="action-text">${previewPlan || item.id === featured.id ? 'ابدأ التمرين ←' : 'اطّلع على الموقف ←'}</p></a>`).join(''), undefined, 'Work Scenarios');
  }
  const back = { href: '#practice', label: 'كل المواقف' };
  if (!previewPlan && id !== featured.id) return lockedView(scenario.title, scenario.titleEn, scenario.context, back);
  return view(esc(scenario.title), esc(scenario.context), `<article class="card">
    ${enLine(scenario.contextEn, 'context-en')}
    <h2>وش بتقول في الاجتماع؟</h2>
    <p class="english prompt" lang="en">${esc(scenario.prompt)}</p>
    <div id="choices">${scenario.options.map((option, index) =>
      `<button type="button" class="choice" lang="en" data-action="answer" data-id="${esc(id)}" data-choice="${index}" aria-pressed="false">${esc(option.text)}</button>`).join('')}</div>
    <div id="scenario-feedback"></div>
  </article>`, back, scenario.titleEn);
}

function answer(id, index) {
  const scenario = scenarios.find(item => item.id === id);
  if (!scenario || !scenario.options[index]) return;
  const correct = index === scenario.correctIndex;
  const previous = progress.attempts[id];
  progress.attempts[id] = { count: (previous?.count || 0) + 1, correct: correct || Boolean(previous?.correct) };
  saveProgress();
  document.querySelectorAll('#choices button').forEach((choice, choiceIndex) => {
    choice.setAttribute('aria-pressed', String(choiceIndex === index));
    choice.disabled = true;
  });
  const feedback = document.querySelector('#scenario-feedback');
  feedback.innerHTML = `<div class="feedback ${correct ? 'good' : ''}">
    <h3 tabindex="-1">${correct ? 'رد مناسب للموقف' : 'كيف تخلي ردك أوضح؟'}</h3>
    <p>${esc(scenario.options[index].feedback)}</p>
    ${enLine(scenario.options[index].feedbackEn)}
  </div>
  <h3>صياغة نموذجية <span class="tile-en" lang="en">Model answer</span></h3><p class="english" lang="en">${esc(scenario.model)}</p>
  <p class="translation">${esc(scenario.translation)}</p><p><b>القاعدة:</b> ${esc(scenario.takeaway)}</p>${enLine(scenario.takeawayEn)}
  <div class="actions">
    ${button('أعد المحاولة', 'retry', id, 'outline')}
    <a class="button outline" href="#phrases/${esc(scenario.phraseId)}">اسمع جملة مرتبطة</a>
    <a class="button primary" href="#emails/${esc(scenario.templateId)}">افتح إيميل المتابعة ←</a>
  </div>${id === featured.id && !previewPlan ? '<p><a class="secondary-link" href="#plans">شاهد الخطط لتجربة بقية المواقف</a></p>' : ''}`;
  feedback.querySelector('h3').focus();
}

function emails(id) {
  const template = emailTemplates.find(item => item.id === id);
  if (!template) {
    return view('قوالب الإيميلات', 'اختر سبب الرسالة وعدّل تفاصيلها بالإنجليزي ثم انسخها.',
      emailTemplates.map(item => `<a class="card list-link" href="#emails/${esc(item.id)}"><div class="split-heading"><h2>${esc(item.title)}</h2>${planTag(item.id === featured.templateId)}</div>${enLine(item.titleEn)}<p class="muted">${esc(item.purpose)}</p><p class="action-text">${previewPlan || item.id === featured.templateId ? 'افتح القالب ←' : 'اطّلع على القالب ←'}</p></a>`).join(''), undefined, 'Email Templates');
  }
  const back = { href: '#emails', label: 'كل القوالب' };
  if (!previewPlan && id !== featured.templateId) return lockedView(template.title, template.titleEn, template.purpose, back);
  return view(esc(template.title), esc(template.purpose), `<article class="card">
    ${enLine(template.purposeEn, 'context-en')}
    <h2>عدّل تفاصيل الإيميل</h2>
    <div class="inputs">${template.fields.map(field => `<div><label for="mail-${esc(field.key)}">${esc(field.label)} <span class="tile-en" lang="en" dir="ltr">${esc(field.labelEn)}</span></label><input type="text" id="mail-${esc(field.key)}" data-field="${esc(field.key)}" dir="ltr" autocomplete="off" value="${esc(field.example)}" placeholder="${esc(field.placeholder)}" maxlength="180"></div>`).join('')}</div>
    <div class="actions">${button('نسخ الإيميل', 'copy-mail', template.id, 'primary')}${button('إرجاع المثال', 'reset-mail', template.id, 'outline')}</div>
  </article><article class="card mail" aria-label="معاينة الرسالة" lang="en"><b id="mail-subject"></b><p id="mail-body" class="mail-body"></p></article>`,
  back, template.titleEn);
}

function draft(template) {
  const material = Object.fromEntries(template.fields.map(field => {
    const value = document.getElementById(`mail-${field.key}`).value.trim();
    return [field.key, value || `[${field.placeholder || field.key}]`];
  }));
  const fill = source => source.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, name) => material[name] ?? `[${name}]`);
  return { subject: fill(template.subject), body: fill(template.body) };
}

function refreshDraft(id) {
  const template = emailTemplates.find(item => item.id === id);
  const subject = document.querySelector('#mail-subject');
  if (!template || !subject) return;
  const output = draft(template);
  subject.textContent = `Subject: ${output.subject}`;
  document.querySelector('#mail-body').textContent = output.body;
}

function review() {
  const saved = phrases.filter(phrase => progress.cards[phrase.id]);
  const accessible = saved.filter(phrase => canOpenPhrase(phrase.id));
  const due = accessible.filter(phrase => progress.cards[phrase.id].due <= Date.now());
  const practiced = scenarios.filter(scenario => progress.attempts[scenario.id]);
  const reviewMessage = accessible.length ? 'أكملت مراجعتك اليوم. تقدر تتدرّب على جملك المحفوظة متى ما حبيت.'
    : 'احفظ جملة متاحة من مكتبة الاجتماعات عشان تبدأ المراجعة.';
  return view('مراجعتي', 'جملك المحفوظة والمواقف التي تمرّنت عليها. يُحفظ التقدّم على هذا الجهاز.', `
    <section class="card"><div class="split-heading"><h2>المراجعة المستحقة</h2><span class="tag">${arabic(due.length)} اليوم</span></div>
    ${due.length ? reviewCard(due[0]) : `<p class="muted">${reviewMessage}</p><a class="button" href="#phrases">تصفّح الجمل</a>`}</section>
    ${saved.length ? `<section class="card"><h2>الجمل المحفوظة</h2><div class="stack">${saved.map(phrase => `<div class="split-heading"><a class="english" href="#phrases/${esc(phrase.id)}" lang="en">${esc(phrase.en)}</a>${button('إزالة', 'remove', phrase.id, 'outline')}</div>`).join('')}</div></section>` : ''}
    ${practiced.length ? `<section class="card"><h2>مواقف تدرّبت عليها</h2><div class="stack">${practiced.map(scenario => `<p><a href="#practice/${esc(scenario.id)}">${esc(scenario.title)}</a></p>`).join('')}</div></section>` : ''}`, undefined, 'My Review');
}

function reviewCard(phrase) {
  return `<p>${esc(phrase.ar)}</p>
    ${button('اكشف الجملة بالإنجليزي', 'reveal', phrase.id)}
    <div id="review-answer" hidden><p class="english phrase-en" lang="en">${esc(phrase.en)}</p>
    <div class="actions">${button('▶ استمع', 'listen', phrase.id)}${button('تذكّرتها', 'remember', phrase.id, 'primary')}${button('أراجعها بكرة', 'again', phrase.id, 'outline')}</div></div>`;
}

function route() {
  const [name, id] = location.hash.slice(1).split('/');
  return { name: routes.includes(name) ? name : 'home', id };
}

function render({ focus = false, scroll = false } = {}) {
  stopAudio();
  const { name, id } = route();
  if (name !== 'plans') returnFromPlans = undefined;
  const screens = { home, phrases: phraseLibrary, practice, emails, review, plans };
  app.innerHTML = screens[name](id);
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (name === 'phrases') renderPhraseResults();
  if (name === 'emails') refreshDraft(id);
  if (focus) {
    const heading = app.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  if (scroll) window.scrollTo(0, 0);
}

function stopAudio() {
  if (!currentTrack) return;
  const { audio, button, label } = currentTrack;
  currentTrack = undefined;
  audio.pause();
  button.textContent = label;
}

function listen(id, sourceButton) {
  if (!phraseById.has(id) || !canOpenPhrase(id)) return;
  if (currentTrack?.button === sourceButton) {
    stopAudio();
    return;
  }
  stopAudio();
  const audio = new Audio(`meeting-phrases-audio-v2/${encodeURIComponent(id)}.mp3`);
  const track = { audio, button: sourceButton, label: sourceButton.textContent };
  currentTrack = track;
  sourceButton.textContent = 'جارٍ التحميل…';
  audio.addEventListener('playing', () => {
    if (currentTrack === track) sourceButton.textContent = '◼ إيقاف';
  });
  audio.addEventListener('ended', () => { if (currentTrack === track) stopAudio(); }, { once: true });
  const failed = () => {
    if (currentTrack !== track) return;
    stopAudio();
    tell('تعذّر تشغيل المقطع. اضغط «استمع» للمحاولة مرة ثانية.');
  };
  audio.addEventListener('error', failed, { once: true });
  try { audio.play()?.catch(failed); }
  catch { failed(); }
}

async function copy(text, confirmation) {
  try {
    if (window.MasarsaClipboard) {
      window.MasarsaClipboard.postMessage(text);
      return;
    }
    await navigator.clipboard.writeText(text);
    tell(confirmation);
  } catch {
    const selected = document.createElement('textarea');
    selected.value = text;
    selected.setAttribute('aria-label', 'النص جاهز للنسخ يدويًا');
    selected.className = 'card clipboard-fallback';
    app.querySelector('.clipboard-fallback')?.remove();
    app.append(selected);
    selected.scrollIntoView({ block: 'center' });
    selected.select();
    tell('النص محدد للنسخ اليدوي.');
  }
}

app.addEventListener('click', event => {
  const control = event.target.closest('button[data-action]');
  if (!control) return;
  const { action, id, choice } = control.dataset;
  const phrase = phraseById.get(id);
  const template = emailTemplates.find(item => item.id === id);
  switch (action) {
    case 'preview-plan': {
      const plan = proposedPlans.find(option => option.id === id);
      if (!plan) return;
      previewPlan = plan.id;
      const destination = returnFromPlans;
      returnFromPlans = undefined;
      tell(`فتحنا لك عرض الخطة ${plan.id === 'annual' ? 'السنوية' : 'الشهرية'} للتجربة.`);
      if (destination) location.hash = destination;
      else render({ focus: true, scroll: true });
      break;
    }
    case 'preview-free':
      previewPlan = undefined;
      returnFromPlans = undefined;
      render({ focus: true, scroll: true });
      tell('رجعت للوصول المجاني. جملك وتقدّمك محفوظان.');
      break;
    case 'listen': listen(id, control); break;
    case 'copy-phrase': if (phrase) copy(phrase.en, 'نُسخت الجملة.'); break;
    case 'filter':
      filter.category = id;
      app.querySelectorAll('[data-action="filter"]').forEach(chip => chip.setAttribute('aria-pressed', String(chip.dataset.id === id)));
      renderPhraseResults();
      break;
    case 'save':
      if (!phrase) return;
      if (progress.cards[id]) delete progress.cards[id];
      else progress.cards[id] = { due: Date.now(), level: 0 };
      if (saveProgress()) tell(progress.cards[id] ? 'حُفظت الجملة في مراجعتي.' : 'أُزيلت الجملة من مراجعتي.');
      control.setAttribute('aria-pressed', String(Boolean(progress.cards[id])));
      control.textContent = progress.cards[id] ? '★ محفوظة' : '☆ احفظ للمراجعة';
      break;
    case 'remove': delete progress.cards[id]; saveProgress(); render({ focus: true }); break;
    case 'reveal':
      document.querySelector('#review-answer').hidden = false;
      control.hidden = true;
      document.querySelector('#review-answer button').focus();
      break;
    case 'remember':
    case 'again': {
      const card = progress.cards[id];
      if (!card) return;
      const remember = action === 'remember';
      const level = remember ? Math.min(card.level + 1, daysBetweenReviews.length) : 0;
      progress.cards[id] = { level, due: Date.now() + (daysBetweenReviews[level - 1] || 1) * day };
      saveProgress();
      render({ focus: true });
      break;
    }
    case 'answer': answer(id, Number(choice)); break;
    case 'retry': render({ focus: true, scroll: true }); break;
    case 'reset-mail':
      if (template) template.fields.forEach(field => { document.getElementById(`mail-${field.key}`).value = field.example; });
      refreshDraft(id);
      break;
    case 'copy-mail':
      if (template) {
        const output = draft(template);
        copy(`Subject: ${output.subject}\n\n${output.body}`, 'نُسخ الإيميل.');
      }
      break;
  }
});

app.addEventListener('input', event => {
  if (event.target.id === 'phrase-search') {
    filter.search = event.target.value;
    renderPhraseResults();
  }
  if (event.target.dataset.field) refreshDraft(route().id);
});
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#content').focus();
});
window.addEventListener('hashchange', () => render({ focus: true, scroll: true }));
window.addEventListener('pagehide', stopAudio);
render();
