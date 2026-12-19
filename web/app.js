import { scenarios, emailTemplates } from './content.js';
import { meetingTypes, meetingExample, formatMeetingDraft } from './meeting-prep-text.js';

const dataResponse = await fetch('./phrases.json');
if (!dataResponse.ok) throw new Error('Meeting phrases could not load');
const { categories, phrases } = await dataResponse.json();
const phraseById = new Map(phrases.map(phrase => [phrase.id, phrase]));
const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const storageKey = 'masarsa_public_preview_v1';
const routes = ['home', 'meeting-prep', 'phrases', 'practice', 'emails', 'review', 'plans'];
const featured = scenarios.find(scenario => scenario.phraseId === 'schedule-01') || scenarios[0];
const sample = phraseById.get(featured.phraseId);
const format = new Intl.NumberFormat('ar-SA');
const arabic = number => format.format(number);
const plusPlans = [
  { id: 'online.masarsa.app.plus.monthly', title: 'شهري', titleEn: 'Monthly', period: 'شهريًا' },
  { id: 'online.masarsa.app.plus.annual', title: 'سنوي', titleEn: 'Annual', period: 'سنويًا' },
];
const freePhraseIds = new Set(categories.map(category =>
  category.id === sample.categoryId ? sample.id : phrases.find(phrase => phrase.categoryId === category.id).id));
const daysBetweenReviews = [1, 3, 7, 14];
const day = 24 * 60 * 60 * 1000;
const progress = loadProgress();
let currentTrack;
let announcementTimer;
let filter = { category: 'all', search: '' };
let plusActive = false;
let plusChecked = false;
let plusSandbox = false;
let plusProducts = new Map();
let plusMessage = '';
let pendingPlus;
let plusId = Date.now() * 100;
let entitlementRevision = 0;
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

function button(label, action, id, style = '', disabled = false) {
  return `<button type="button" class="button ${style}" data-action="${action}" data-id="${esc(id)}"${disabled ? ' disabled' : ''}>${esc(label)}</button>`;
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
  return plusActive || freePhraseIds.has(id);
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
  const busy = Boolean(pendingPlus);
  const hasProducts = plusProducts.size > 0;
  const planCards = plusPlans.map(plan => {
    const price = plusProducts.get(plan.id);
    return `<article class="card plan-card">
    <div class="split-heading"><h2>${plan.title}</h2><span class="tag" lang="en">${plan.titleEn}</span></div>
    ${price ? `<p class="plan-price"><bdi>${esc(price)}</bdi> <small>${plan.period}</small></p>`
      : `<p class="plan-price plan-price-unavailable">${pendingPlus?.method === 'status' || !plusChecked ? 'جارٍ جلب السعر…' : 'السعر غير متاح حاليًا'}</p>`}
    ${button(`اشترك ${plan.period}`, 'plus-purchase', plan.id, 'primary', busy || !price)}
    </article>`;
  });
  return view('الخطط', 'جرّب المحتوى المجاني، واشترك للوصول إلى «جهّز اجتماعي» وكل التدريبات.', `
    <div class="access-comparison">
      <article class="card"><h2>الوصول المجاني <bdi class="tag free-tag" lang="en">Free</bdi></h2>
      <p>${arabic(freePhraseIds.size)} جمل مسموعة، ومحاكاة تأخر المشروع، ومثال «جهّز اجتماعي»، وقالب المتابعة ومراجعة الجمل المحفوظة.</p>
      <a class="button outline" href="#meeting-prep/example">شاهد المثال المجاني</a></article>
      <article class="card access-card"><h2>المحتوى الكامل <bdi class="tag" lang="en">Plus</bdi></h2>
      <p>حضّر اجتماعاتك من نقاطك بالعربي، وافتح كل الجمل والمحاكاة والقوالب. الشهري والسنوي يفتحان نفس المحتوى.</p>
      ${plusActive ? '<p class="plan-membership">اشتراك Plus مفعّل.</p><a class="button primary" href="#meeting-prep/mine">حضّر اجتماعك ←</a>' : ''}</article>
    </div>
    ${plusSandbox ? '<p class="card sandbox-note">شراء تجريبي عبر Apple. ما راح ينخصم منك أي مبلغ.</p>' : ''}
    ${plusActive ? '' : `<div class="plan-grid">${planCards.join('')}</div>
      <p class="hint">يتجدّد اشتراك Apple تلقائيًا ما لم تلغه. تقدر تديره من حسابك لدى Apple.</p>`}
    <div class="actions">
    ${button('استعادة المشتريات', 'plus-restore', '', 'outline', busy)}
    ${button('إدارة الاشتراك', 'plus-manage', '', 'outline', busy)}
    ${!plusActive && plusChecked && (!hasProducts || plusProducts.size < plusPlans.length)
      ? button('حدّث الأسعار', 'plus-refresh', '', 'outline', busy) : ''}
    </div>
    <p id="plus-status" class="hint" role="status" aria-atomic="true">${esc(plusMessage)}</p>`,
  { href: '#home', label: 'الرئيسية' }, 'Free & Plus');
}

function renderPlusPlans(focus = false) {
  if (route().name !== 'plans') return;
  if (plusActive && returnFromPlans && !pendingPlus) {
    const destination = returnFromPlans;
    returnFromPlans = undefined;
    location.hash = destination;
    return;
  }
  render({ focus });
}

function refreshForEntitlement() {
  const { name, id } = route();
  if (name === 'plans') {
    renderPlusPlans();
  } else if (name === 'phrases' || name === 'review'
    || (name === 'meeting-prep' && id === 'mine')
    || (name === 'practice' && id !== featured.id)
    || (name === 'emails' && id !== featured.templateId)) {
    render();
  }
}

const operationMessages = {
  status: 'جارٍ التحقق من الاشتراك والأسعار…',
  purchase: 'جارٍ فتح نافذة الاشتراك لدى Apple…',
  restore: 'جارٍ التحقق من مشتريات حسابك لدى Apple…',
  manage: 'جارٍ فتح إدارة الاشتراك…',
};

function requestPlus(method, productId) {
  if (pendingPlus) return;
  if (!window.MasarsaPlus) {
    plusChecked = true;
    plusMessage = 'يُدار الاشتراك من تطبيق MASARSA على الآيفون.';
    renderPlusPlans();
    return;
  }
  if (method === 'purchase' && (plusActive || !plusProducts.has(productId))) return;
  const id = ++plusId;
  const timeout = method === 'status' ? setTimeout(() => {
    window.masarsaPlusResult({ id, error: 'store_unavailable' });
  }, 15000) : undefined;
  pendingPlus = { id, method, timeout, entitlementRevision };
  plusMessage = operationMessages[method];
  renderPlusPlans();
  try {
    window.MasarsaPlus.postMessage(JSON.stringify({ id, method, productId }));
  } catch {
    window.masarsaPlusResult({ id, error: 'store_unavailable' });
  }
}

window.masarsaPlusResult = ({ id, result, error }) => {
  if (!pendingPlus || pendingPlus.id !== id) return;
  const request = pendingPlus;
  const { method } = request;
  clearTimeout(request.timeout);
  pendingPlus = undefined;
  const wasActive = plusActive;
  if (method === 'status') {
    plusChecked = true;
    if (Array.isArray(result?.products)) {
      plusProducts = new Map(result.products.filter(product =>
        plusPlans.some(plan => plan.id === product?.id) && typeof product.price === 'string' && product.price.trim()
      ).map(product => [product.id, product.price]));
    }
  }
  if (typeof result?.active === 'boolean'
      && (method !== 'status' || request.entitlementRevision === entitlementRevision)) {
    plusActive = result.active;
  }
  if (result?.sandbox === true || result?.environment === 'sandbox') plusSandbox = true;

  if (error || !result) {
    plusMessage = method === 'status' ? 'تعذّر تحديث الأسعار من Apple. حاول مرة ثانية.'
      : method === 'manage' ? 'تعذّر فتح إدارة الاشتراك. تقدر تديره من اشتراكات حسابك لدى Apple.'
      : method === 'restore' ? 'تعذّرت استعادة المشتريات من Apple. حاول مرة ثانية.'
      : 'تعذّر إكمال الاشتراك عبر Apple. حاول مرة ثانية.';
  } else {
    switch (method) {
      case 'status':
        plusMessage = !plusActive && !plusProducts.size ? 'الأسعار غير متاحة من Apple حاليًا. حاول مرة ثانية.' : '';
        break;
      case 'purchase':
        plusMessage = result.outcome === 'cancelled' ? 'أُلغيت عملية الشراء.'
          : result.outcome === 'pending' ? 'الشراء بانتظار تأكيد Apple. يُفتح Plus بعد تأكيده.'
          : plusActive ? 'اشتراك Plus مفعّل.' : 'تعذّر التحقق من الاشتراك. جرّب استعادة المشتريات.';
        break;
      case 'restore':
        plusMessage = plusActive ? 'استُعيد اشتراك Plus.' : 'ما لقينا اشتراك Plus نشطًا على حساب Apple هذا.';
        break;
      default:
        plusMessage = '';
    }
  }
  if (route().name === 'plans') renderPlusPlans(method === 'purchase' && plusActive);
  else if (plusActive !== wasActive) refreshForEntitlement();
};

window.masarsaPlusEntitlementChanged = ({ active }) => {
  if (typeof active !== 'boolean') return;
  entitlementRevision += 1;
  if (plusActive === active) return;
  plusActive = active;
  if (plusActive) plusMessage = 'اشتراك Plus مفعّل.';
  else plusMessage = 'انتهى الوصول إلى Plus. تقدر تستمر مع المحتوى المجاني.';
  refreshForEntitlement();
};

window.masarsaPlusRefresh = () => requestPlus('status');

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
    <div class="actions"><a class="button primary" href="#meeting-prep">جهّز اجتماعي ←</a>
    <a class="hero-secondary" href="#practice/${esc(featured.id)}">جرّب محاكاة مجانية</a></div></div>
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
  const available = plusActive ? phrases.length : freePhraseIds.size;
  document.querySelector('#phrase-count').textContent = `عرض ${arabic(visible.length)} من أصل ${arabic(available)} من الجمل المتاحة`;
  document.querySelector('#phrase-count-en').textContent = `Showing ${visible.length} of ${available} available phrases`;
  const content = visible.length ? visible.map(phraseCard).join('') : '<p class="card">ما لقينا جملة مطابقة. جرّب كلمة ثانية أو اختر «الكل».</p>';
  target.innerHTML = content + (plusActive ? '' : `<p class="more-content"><a class="button outline" href="#plans">شاهد خطة المكتبة الكاملة</a></p>`);
}

function practice(id) {
  const scenario = scenarios.find(item => item.id === id);
  if (!scenario) {
    return view('محاكاة المواقف', 'اختر موقفًا، جاوب عن سؤال الاجتماع، وشوف كيف تحسّن ردك.',
      scenarios.map(item => `<a class="card list-link" href="#practice/${esc(item.id)}">
        <div class="split-heading"><h2>${esc(item.title)}</h2>${planTag(item.id === featured.id)}</div>${enLine(item.titleEn)}
        <p class="muted">${esc(item.context)}</p><p class="action-text">${plusActive || item.id === featured.id ? 'ابدأ التمرين ←' : 'اطّلع على الموقف ←'}</p></a>`).join(''), undefined, 'Work Scenarios');
  }
  const back = { href: '#practice', label: 'كل المواقف' };
  if (!plusActive && id !== featured.id) return lockedView(scenario.title, scenario.titleEn, scenario.context, back);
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
  </div>${id === featured.id && !plusActive ? '<p><a class="secondary-link" href="#plans">شاهد الخطط لتجربة بقية المواقف</a></p>' : ''}`;
  feedback.querySelector('h3').focus();
}

function emails(id) {
  const template = emailTemplates.find(item => item.id === id);
  if (!template) {
    return view('قوالب الإيميلات', 'اختر سبب الرسالة وعدّل تفاصيلها بالإنجليزي ثم انسخها.',
      emailTemplates.map(item => `<a class="card list-link" href="#emails/${esc(item.id)}"><div class="split-heading"><h2>${esc(item.title)}</h2>${planTag(item.id === featured.templateId)}</div>${enLine(item.titleEn)}<p class="muted">${esc(item.purpose)}</p><p class="action-text">${plusActive || item.id === featured.templateId ? 'افتح القالب ←' : 'اطّلع على القالب ←'}</p></a>`).join(''), undefined, 'Email Templates');
  }
  const back = { href: '#emails', label: 'كل القوالب' };
  if (!plusActive && id !== featured.templateId) return lockedView(template.title, template.titleEn, template.purpose, back);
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

const noteFields = [
  { key: 'situation', ar: 'وش صار؟', en: 'Situation' },
  { key: 'impact', ar: 'وش تأثيره أو وش يقدر الفريق يكمل؟', en: 'Impact or progress' },
  { key: 'nextStep', ar: 'وش الخطوة الجاية؟', en: 'Next step' },
];

function meetingDraftMarkup(draft, editable) {
  const title = (id, ar, en) => editable
    ? `<label class="prep-title" for="prep-${id}">${ar} <bdi class="tile-en" lang="en">${en}</bdi></label>`
    : `<h2 class="prep-title">${ar} <bdi class="tile-en" lang="en">${en}</bdi></h2>`;
  const reply = editable
    ? `<textarea id="prep-reply" lang="en" dir="ltr" rows="4">${esc(draft.reply)}</textarea>`
    : `<p id="prep-reply" class="english prep-copy" lang="en">${esc(draft.reply)}</p>`;
  const email = editable
    ? `<input id="prep-subject" type="text" lang="en" dir="ltr" value="${esc(draft.subject)}">
       <label for="prep-email">نص الإيميل <bdi class="tile-en" lang="en">Message</bdi></label>
       <textarea id="prep-email" lang="en" dir="ltr" rows="8">${esc(draft.email)}</textarea>`
    : `<p id="prep-subject" class="english" lang="en">${esc(draft.subject)}</p>
       <p id="prep-email" class="english prep-copy" lang="en">${esc(draft.email)}</p>`;
  return `<div class="prep-results">
    <article class="card">${title('reply', 'الرد في الاجتماع', 'What to say')}
      ${reply}<div class="actions">${button('نسخ الرد', 'copy-prep', 'reply', 'outline')}</div></article>
    <article class="card">${title('subject', 'عنوان إيميل المتابعة', 'Subject')}
      ${email}<div class="actions">${button('نسخ الإيميل', 'copy-prep', 'email', 'outline')}</div></article>
    </div>`;
}

function meetingPrep(id) {
  const description = 'اكتب نقاط اجتماعك بالعربي وخذ مسودة رد وإيميل متابعة بالإنجليزي.';
  if (id === 'mine' && plusActive) {
    const type = meetingTypes[0];
    return view('حضّر اجتماعك', description, `<form id="meeting-prep-form" class="card" method="post">
      <label for="meeting-type">نوع الموقف <bdi class="tile-en" lang="en">Meeting type</bdi></label>
      <select id="meeting-type" name="type">${meetingTypes.map(item =>
        `<option value="${esc(item.id)}">${esc(item.titleAr)} · ${esc(item.titleEn)}</option>`).join('')}</select>
      ${noteFields.map(({ key, ar, en }) => `<div class="prep-field">
        <label for="prep-${key}">${ar} <bdi class="tile-en" lang="en">${en}</bdi></label>
        <textarea id="prep-${key}" name="${key}" rows="2" maxlength="240" required placeholder="${esc(type.hints[key])}"></textarea>
      </div>`).join('')}
      <p class="hint">تُترجم النقاط على الآيفون. أول استخدام قد يطلب تنزيل اللغتين من Apple. راجع الأسماء والأرقام والمواعيد قبل استخدام المسودة.</p>
      <div class="actions"><button class="button primary" type="submit">جهّز الرد والإيميل</button>${button('املأ بالمثال', 'fill-prep', '', 'outline')}</div>
      <p id="prep-status" class="hint" role="status" aria-atomic="true"></p>
      </form><div id="prep-output" tabindex="-1" role="region" aria-label="مسودة الاجتماع"></div>`, { href: '#meeting-prep', label: 'جهّز اجتماعي' }, 'Meeting Prep');
  }
  if (id === 'mine') {
    returnFromPlans = location.hash;
    return view('حضّر اجتماعك', description, `<article class="card access-card">
      <h2>اكتب نقاط اجتماعك مع <bdi lang="en">Plus</bdi></h2>
      <div class="actions"><a class="button primary" href="#plans">شاهد خطط Plus</a><a class="button outline" href="#meeting-prep/example">شاهد المثال المجاني</a></div>
      </article>`, { href: '#meeting-prep', label: 'جهّز اجتماعي' }, 'Meeting Prep');
  }
  if (id === 'example') {
    return view('مثال تأخر التوريد', 'شوف كيف تتحوّل ثلاث نقاط بالعربي إلى كلام للاجتماع وإيميل متابعة.', `<article class="card">
      <h2>النقاط بالعربي <bdi class="tile-en" lang="en">Your notes</bdi></h2>
      <ul class="prep-notes">${noteFields.map(field => `<li>${esc(meetingExample.input[field.key])}</li>`).join('')}</ul>
      ${button('اعرض الرد والإيميل', 'show-prep-example', '', 'primary')}
      </article><div id="prep-output" tabindex="-1" role="region" aria-label="مسودة المثال"></div>`, { href: '#meeting-prep', label: 'جهّز اجتماعي' }, 'Free example');
  }
  return view('جهّز اجتماعي', description, `<div class="access-comparison prep-access">
    <article class="card"><h2>مثال تأخر التوريد ${planTag(true)}</h2><p>تدرّب على شرح التأخير ثم انسخ إيميل المتابعة.</p>
      <a class="button primary" href="#meeting-prep/example">جرّب المثال المجاني ←</a></article>
    <article class="card access-card"><h2>حضّر اجتماعك ${planTag(false)}</h2><p>اكتب موقفك، تأثيره، وخطوتك الجاية. عدّل المسودة بالإنجليزي قبل نسخها.</p>
      <a class="button outline" href="#meeting-prep/mine">حضّر اجتماعك ←</a></article></div>`,
    { href: '#home', label: 'الرئيسية' }, 'Meeting Prep');
}

function updateMeetingHints(form) {
  const type = meetingTypes.find(item => item.id === form.elements.namedItem('type').value);
  if (!type) return;
  for (const { key } of noteFields) form.elements[key].placeholder = type.hints[key];
}

const translationErrors = Object.freeze({
  unsupported: 'تحضير اجتماعك يحتاج آيفونًا يدعم الترجمة على الجهاز بنظام iOS 18 أو أحدث. تقدر تتصفح المثال المجاني.',
  cancelled: 'أُلغي تجهيز المسودة. تقدر تحاول مرة ثانية.',
  busy: 'فيه طلب ترجمة جارٍ. انتظر قليلًا وحاول مرة ثانية.',
});
let pendingTranslation;
let translationId = Date.now() * 100;
window.masarsaMeetingPrepResult = ({ id, translated, error }) => {
  if (pendingTranslation?.id !== id) return;
  const { resolve, reject } = pendingTranslation;
  pendingTranslation = undefined;
  if (error) reject(new Error(error));
  else resolve(translated);
};

function translateForMeeting(notes) {
  return new Promise((resolve, reject) => {
    if (!window.MasarsaMeetingPrep) return reject(new Error('unsupported'));
    if (pendingTranslation) return reject(new Error('busy'));
    const id = ++translationId;
    pendingTranslation = { id, resolve, reject };
    try {
      window.MasarsaMeetingPrep.postMessage(JSON.stringify({ id, notes }));
    } catch (error) {
      pendingTranslation = undefined;
      reject(error);
    }
  });
}

async function prepareMeeting(form) {
  if (!plusActive || form.dataset.pending) return;
  const status = form.querySelector('#prep-status');
  const output = document.querySelector('#prep-output');
  const controls = form.querySelectorAll('select, textarea, button');
  const { type, ...notes } = Object.fromEntries(new FormData(form));
  const fields = noteFields.map(({ key }) => notes[key].trim());
  if (fields.some(field => !field) || !fields.some(field => /\p{Script=Arabic}/u.test(field))) {
    status.textContent = 'اكتب النقاط الثلاث. أضف بالعربي على الأقل نقطة واحدة.';
    return;
  }
  form.dataset.pending = 'true';
  controls.forEach(control => { control.disabled = true; });
  status.textContent = 'جارٍ تجهيز مسودتك…';
  output.replaceChildren();
  try {
    const translated = await translateForMeeting(fields);
    if (!Array.isArray(translated) || translated.length !== 3 || translated.some(text => typeof text !== 'string' || !text.trim())) throw new Error('Incomplete translation');
    if (!form.isConnected) return;
    const facts = Object.fromEntries(noteFields.map(({ key }, index) => [key, translated[index]]));
    output.innerHTML = meetingDraftMarkup(formatMeetingDraft({ type, ...facts }), true);
    status.textContent = 'المسودة جاهزة للتعديل والنسخ.';
    output.focus();
  } catch (error) {
    if (form.isConnected) {
      status.textContent = Object.prototype.hasOwnProperty.call(translationErrors, error.message)
        ? translationErrors[error.message]
        : 'تعذّر تجهيز المسودة. نقاطك ما زالت في الحقول. تحقّق من الاتصال لتنزيل اللغتين وحاول مرة ثانية.';
    }
  } finally {
    delete form.dataset.pending;
    controls.forEach(control => { control.disabled = false; });
  }
}

function route() {
  const [name, id] = location.hash.slice(1).split('/');
  return { name: routes.includes(name) ? name : 'home', id };
}

function render({ focus = false, scroll = false } = {}) {
  stopAudio();
  const { name, id } = route();
  if (name !== 'plans') returnFromPlans = undefined;
  const screens = { home, 'meeting-prep': meetingPrep, phrases: phraseLibrary, practice, emails, review, plans };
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
    case 'plus-purchase': requestPlus('purchase', id); break;
    case 'plus-restore': requestPlus('restore'); break;
    case 'plus-manage': requestPlus('manage'); break;
    case 'plus-refresh': requestPlus('status'); break;
    case 'show-prep-example': {
      const output = document.querySelector('#prep-output');
      output.innerHTML = meetingDraftMarkup(meetingExample.draft, false)
        + '<p><a class="button outline" href="#meeting-prep/mine">حضّر اجتماعك مع Plus ←</a></p>';
      control.remove();
      output.focus();
      break;
    }
    case 'fill-prep': {
      const form = control.form;
      if (form.dataset.pending) break;
      form.elements.namedItem('type').value = meetingExample.type;
      for (const { key } of noteFields) form.elements[key].value = meetingExample.input[key];
      updateMeetingHints(form);
      break;
    }
    case 'copy-prep': {
      const text = name => {
        const field = document.getElementById(`prep-${name}`);
        return field.value ?? field.textContent;
      };
      if (id === 'reply') copy(text('reply'), 'نُسخ الرد.');
      else copy(`Subject: ${text('subject')}\n\n${text('email')}`, 'نُسخ الإيميل.');
      break;
    }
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
app.addEventListener('change', event => {
  if (event.target.id === 'meeting-type') updateMeetingHints(event.target.form);
});
app.addEventListener('submit', event => {
  if (event.target.id !== 'meeting-prep-form') return;
  event.preventDefault();
  prepareMeeting(event.target);
});
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#content').focus();
});
window.addEventListener('hashchange', () => {
  render({ focus: true, scroll: true });
  if (route().name === 'plans') window.masarsaPlusRefresh();
});
window.addEventListener('pagehide', stopAudio);
render();
window.masarsaPlusRefresh();
