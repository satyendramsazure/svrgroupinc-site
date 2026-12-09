// Generates static sector detail pages into site/sectors/.
// Run:  node tools/build-sectors.mjs
// Sectors follow the group's startup/brand categories (AI & Enterprise, Fintech, AgriTech,
// Green Mobility, E-commerce, Consumer, Civic, Waste Management). Edit SECTORS below, then re-run this script.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'site', 'sectors');

// SDG names
const SDG = {
  '02': 'Zero Hunger', '03': 'Good Health', '08': 'Decent Work', '09': 'Industry & Infrastructure',
  '10': 'Reduced Inequality', '11': 'Sustainable Cities', '12': 'Responsible Consumption',
  '16': 'Peace, Justice & Institutions',
};

// The "Every Day Every Need" day: one moment per need, each served by a sector
const DAY = [
  { time: '6 AM', moment: 'Wake', sector: 'consumer' },
  { time: '7 AM', moment: 'Eat', sector: 'agritech' },
  { time: '8 AM', moment: 'Commute', sector: 'mobility' },
  { time: '10 AM', moment: 'Work', sector: 'ai-enterprise' },
  { time: '1 PM', moment: 'Pay', sector: 'fintech' },
  { time: '4 PM', moment: 'Shop', sector: 'ecommerce' },
  { time: '7 PM', moment: 'Engage', sector: 'civic' },
  { time: '9 PM', moment: 'Family', sector: 'consumer' },
  { time: '10 PM', moment: 'Recycle', sector: 'waste-management' },
];

// Roadmap
const ROADMAP = {
  foundation: { n: '01', name: 'Foundation', text: 'Lead lines in AgriTech, Fintech, E-commerce and Consumer.' },
  expansion: { n: '02', name: 'Expansion', text: 'Scale AI & Enterprise, Green Mobility, Civic and Waste Management.' },
};

// Sectors = the group's startup/brand categories. Each brand is listed under exactly one sector.
// `img` names the illustration in site/assets/art/ (built by tools/build-sector-art.mjs).
const SECTORS = [
  {
    slug: 'ai-enterprise', n: '01', short: 'AI & Enterprise', title: 'AI & Enterprise', img: 'ai-enterprise', photo: 'technology',
    alt: 'Illustration: a microchip with gold circuit traces',
    tagline: 'Intelligent software that helps every business run better.',
    focus: ['Applied AI products & platforms', 'Enterprise software & data services', 'Media & content technology'],
    sdgs: ['08', '09'], pair: 'fintech', roadmap: 'expansion',
    ventures: ['ORE AI', 'Consmat', 'Dreamhome', 'COREiNGO AI', 'Film Faqtory', 'S3 Datacom'],
  },
  {
    slug: 'fintech', n: '02', short: 'Fintech', title: 'Fintech', img: 'fintech', photo: 'hero',
    alt: 'Illustration: stacks of gold coins beside a payment card',
    tagline: 'Payments, credit and capital within reach of every household.',
    focus: ['Digital payments & payroll', 'Lending, savings & investment access', 'Startup financing & venture building'],
    sdgs: ['08', '10'], pair: 'ai-enterprise', roadmap: 'foundation',
    ventures: ['IN-FiN8', 'PayMasteR', 'Brigfin', 'BoNDaGe', 'SVR "8" Startup Cycle', 'CurE8'],
  },
  {
    slug: 'agritech', n: '03', short: 'AgriTech', title: 'AgriTech', img: 'agritech', photo: 'food',
    alt: 'Illustration: a bowl of grain beside a wheat sheaf',
    tagline: 'Fresh, affordable and traceable food, from farm to table.',
    focus: ['AI-driven farm intelligence', 'Farmer services & aggregation', 'Fresh produce & grocery supply'],
    sdgs: ['02', '12'], pair: 'ecommerce', roadmap: 'foundation',
    ventures: ['Agromine AI', 'Growcery', 'SmartFarmerS', 'Good Farmer / SSM&M'],
  },
  {
    slug: 'mobility', n: '04', short: 'Green Mobility', title: 'Green Mobility', img: 'mobility', photo: 'hero',
    alt: 'Illustration: a car on a route marked with gold waypoints',
    tagline: 'Clean, safe and affordable ways to move people and goods.',
    focus: ['Ride & commute services', 'Vehicle care & ownership services', 'Travel & logistics platforms'],
    sdgs: ['09', '11'], pair: 'consumer', roadmap: 'expansion',
    ventures: ['CroozE', 'UrCrGo', 'SOPS', 'CarZCarE', 'HooLaLaA', 'DiSco AiR'],
  },
  {
    slug: 'ecommerce', n: '05', short: 'E-commerce', title: 'E-commerce', img: 'ecommerce', photo: 'clothing',
    alt: 'Illustration: stacked parcels beside a gold shopping bag',
    tagline: 'Everyday products delivered to every doorstep.',
    focus: ['Fashion & kidswear brands', 'Lifestyle & heritage products', 'Fast delivery & last-mile commerce'],
    sdgs: ['08', '12'], pair: 'agritech', roadmap: 'foundation',
    ventures: ['Kamaladhala', 'DeScO Kids Couture', 'Weslife', 'Sanathana Bandhu', '72Hours', 'Trumpetz', 'TinyZiantS', 'TinyLogs'],
  },
  {
    slug: 'consumer', n: '06', short: 'Consumer', title: 'Consumer', img: 'consumer', photo: 'essentials',
    alt: 'Illustration: folded bedsheets, soap and toothbrushes in a cup',
    tagline: 'Services that make family life easier, every day.',
    focus: ['Family & community platforms', 'Home & personal services', 'Wellbeing, safety & personal data'],
    sdgs: ['03', '10'], pair: 'mobility', roadmap: 'foundation',
    ventures: ['Communei', 'The Family Circle (TFC)', 'WashNPress', 'World of Weddings (WoW)', 'NiRaMaYaH', 'Care n Share', 'TaskMaster', 'TaZKForcE', 'PenGuiN', 'ATWOZ', 'LiZoN', 'FaMiLiA F&F', 'Open Up', 'MyDatA', 'UN(i)SaFe'],
  },
  {
    slug: 'civic', n: '07', short: 'Civic', title: 'Civic', img: 'civic', photo: 'internet',
    alt: 'Illustration: a pillared civic hall with a gold roof',
    tagline: 'Platforms for informed citizens and engaged communities.',
    focus: ['Civic information & engagement', 'Public & community digital platforms', 'Citizen services & participation'],
    sdgs: ['11', '16'], pair: 'waste-management', roadmap: 'expansion',
    ventures: ['PoliticalGuru.com', 'Bharatham'],
  },
  {
    slug: 'waste-management', n: '08', short: 'Waste Management', title: 'Waste Management', img: 'waste-management', photo: 'essentials',
    alt: 'Illustration: a recycling bin with gold arrows beside sorted cans',
    tagline: 'Collection, recycling and reuse that keep communities clean.',
    focus: ['Recycling & material recovery', 'Household & community waste collection', 'Circular products from recovered materials'],
    sdgs: ['11', '12'], pair: 'civic', roadmap: 'expansion',
    ventures: ['ReCyclO'],
  },
];

const COUNT = ['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
const bySlug = Object.fromEntries(SECTORS.map((s) => [s.slug, s]));

// Cross-document view transitions: each sector photo shares a name with its card on the
// homepage and with the "complementary system" card, so the photo morphs between pages.
export const vtName = (slug) => `view-transition-name: sector-${slug}; view-transition-class: sector-photo`;

// Runs before first render.
// - When arriving through a view transition, scroll-reveal content already in the viewport is
//   shown immediately (no transition), so the morph lands on visible content.
// - The hero photo gets its own fade-and-settle ("direct-load") unless it is actually morphing
//   in from a matching photo on the previous page (i.e. an old snapshot with its name exists).
export const VT_HEAD_SCRIPT = `(function(){var d=document.documentElement;d.classList.add('js');setTimeout(function(){if(!window.svrReady)document.documentElement.classList.add('no-reveal');},3000);addEventListener('pagereveal',function(e){var vt=e.viewTransition;if(!vt){d.classList.add('direct-load');return;}d.classList.add('vt-arrive');document.querySelectorAll('.reveal').forEach(function(el){var r=el.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)el.classList.add('is-visible');});vt.ready.then(function(){var p=document.querySelector('.sector-photo');if(!p)return;var old='::view-transition-old('+getComputedStyle(p).viewTransitionName+')';var morph=document.getAnimations().some(function(a){return a.effect&&a.effect.pseudoElement===old;});if(!morph)d.classList.add('direct-load');}).catch(function(){d.classList.add('direct-load');});vt.finished.finally(function(){d.classList.remove('vt-arrive');});});})();`;
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const header = `
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="container header-inner">
      <a href="../index.html" class="wordmark" aria-label="SVR Group Inc. home"><img src="../assets/brand/logo.png" alt="" width="36" height="36">SVR Group Inc.</a>
      <nav class="main-nav" id="main-nav" aria-label="Main">
        <ul>
          <li><a href="../index.html#purpose">Purpose</a></li>
          <li><a href="../index.html#model">Model</a></li>
          <li><a href="../index.html#sectors" aria-current="true">Sectors</a></li>
          <li><a href="../index.html#esg">ESG</a></li>
          <li><a href="../sdgs.html">SDGs</a></li>
          <li><a href="../index.html#brands">Brands</a></li>
          <li><a href="../index.html#roadmap">Roadmap</a></li>
        </ul>
        <a href="../contact.html" class="btn btn-gold btn-sm">Contact</a>
      </nav>
      <button class="nav-toggle" aria-expanded="false" aria-controls="main-nav" aria-label="Open menu">
        <span></span><span></span><span></span>
      </button>
    </div>
  </header>`;

const footer = `
  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <a href="../index.html" class="wordmark"><img src="../assets/brand/logo.png" alt="" width="36" height="36">SVR Group Inc.</a>
        <p class="footer-tag">Every Day Every Need: a multi-sector investment model for everyday living.</p>
      </div>
      <nav aria-label="Sectors">
        <h3>Sectors</h3>
        <ul>
${SECTORS.slice(0, 4).map((s) => `          <li><a href="${s.slug}.html">${esc(s.short)}</a></li>`).join('\n')}
        </ul>
      </nav>
      <nav aria-label="More sectors">
        <h3>&nbsp;</h3>
        <ul>
${SECTORS.slice(4).map((s) => `          <li><a href="${s.slug}.html">${esc(s.short)}</a></li>`).join('\n')}
        </ul>
      </nav>
      <div>
        <h3>Contact</h3>
        <ul>
          <!-- TODO: confirm official contact email and phone -->
          <li><a href="mailto:info@svrgroupinc.com">info@svrgroupinc.com</a></li>
          <li><a href="tel:+918927999999">+91 89279 99999</a></li>
          <li><a href="https://www.svrgroupinc.com">www.svrgroupinc.com</a></li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <p>© <span id="year">2026</span> SVR Group Inc. All rights reserved.</p>
      <ul>
        <li><a href="../privacy.html">Privacy</a></li>
        <li><a href="../terms.html">Terms</a></li>
      </ul>
    </div>
  </footer>`;

function page(s, i) {
  const prev = SECTORS[(i + SECTORS.length - 1) % SECTORS.length];
  const next = SECTORS[(i + 1) % SECTORS.length];
  const pair = bySlug[s.pair];
  const moments = DAY.filter((d) => d.sector === s.slug);
  const phase = s.roadmap ? ROADMAP[s.roadmap] : null;
  const desc = `${s.title}: ${s.tagline} An Every Day Every Need sector of SVR Group Inc.`;

  const dayHtml = DAY.map((d) => {
    const on = d.sector === s.slug;
    const inner = `<time>${d.time}</time><h3>${esc(d.moment)}</h3><p>${esc(bySlug[d.sector].short)}</p>`;
    return on
      ? `          <li class="is-sector" aria-current="true">${inner}</li>`
      : `          <li><a href="${d.sector}.html">${inner}</a></li>`;
  }).join('\n');

  const venturesHtml = `
          <div class="brand-row reveal"><h4>${esc(s.title)}</h4><ul class="chips">${s.ventures.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(s.title)} | SVR Group Inc.</title>
  <meta name="description" content="${esc(desc)}">
  <meta property="og:title" content="${esc(s.title)} | SVR Group Inc.">
  <meta property="og:description" content="${esc(s.tagline)}">
  <meta property="og:type" content="website">
  <meta property="og:image" content="../assets/img/${s.photo}.jpg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../css/styles.css">
  <link rel="icon" type="image/png" sizes="32x32" href="../assets/brand/favicon-32.png">
  <link rel="apple-touch-icon" href="../assets/brand/apple-touch-icon.png">
  <script>${VT_HEAD_SCRIPT}</script>
</head>
<body class="sector-page">
${header}

  <main id="main">
    <!-- ============ SECTOR HERO ============ -->
    <section class="sector-hero">
      <div class="container sector-hero-inner">
        <div>
          <nav class="crumbs" aria-label="Breadcrumb">
            <a href="../index.html">Home</a><span aria-hidden="true">/</span><a href="../index.html#sectors">Sectors</a><span aria-hidden="true">/</span><span aria-current="page">${esc(s.short)}</span>
          </nav>
          <p class="label">Sector ${s.n} / ${String(SECTORS.length).padStart(2, '0')}</p>
          <h1><span class="line"><span>${esc(s.title)}</span></span></h1>
          <p class="sector-lede">${esc(s.tagline)}</p>
          <ul class="sector-meta">
            <li><span>In the day</span>${moments.map((m) => `${m.time} · ${esc(m.moment)}`).join('<br>')}</li>
            <li><span>SDGs</span>${s.sdgs.map((g) => `<a href="../sdgs.html#sdg-${g}">SDG ${g}</a>`).join(' · ')}</li>
            ${phase ? `<li><span>Roadmap</span>${phase.n} · ${phase.name}</li>` : ''}
          </ul>
        </div>
        <div class="sector-photo-frame">
          <img class="sector-photo" src="../assets/art/${s.img}.svg" width="372" height="436" alt="${esc(s.alt)}" style="${vtName(s.slug)}">
        </div>
      </div>
    </section>

    <!-- ============ FOCUS AREAS ============ -->
    <section class="section">
      <div class="container">
        <header class="section-head reveal">
          <p class="label">Focus areas</p>
          <h2>What we build in ${esc(s.title)}.</h2>
        </header>
        <ol class="layers focus-grid">
${s.focus.map((f, k) => `          <li class="tile reveal"><span class="num">0${k + 1}</span><h3>${esc(f)}</h3></li>`).join('\n')}
        </ol>
      </div>
    </section>

    <!-- ============ PLACE IN THE DAY ============ -->
    <section class="section alt">
      <div class="container">
        <header class="section-head reveal">
          <p class="label">Daily relevance</p>
          <h2>Where ${esc(s.short)} fits in the day.</h2>
          <p class="sub">${cap(COUNT[DAY.length])} moments. ${cap(COUNT[SECTORS.length])} connected sectors. One household-centered investment thesis.</p>
        </header>
        <ol class="timeline timeline-sector reveal">
${dayHtml}
        </ol>
      </div>
    </section>

    <!-- ============ SDGs ============ -->
    <section class="section">
      <div class="container">
        <header class="section-head reveal">
          <p class="label">Global alignment</p>
          <h2>The goals this sector moves.</h2>
          <p class="sub">Impact is tied to the sector where it can be measured directly.</p>
        </header>
        <ul class="sdg-grid sdg-grid-sector">
${s.sdgs.map((g) => `          <li class="filled reveal"><span class="num-lg">${g}</span><h3>${esc(SDG[g])}</h3><p>SDG ${g}</p></li>`).join('\n')}
        </ul>
      </div>
    </section>

    <!-- ============ VENTURES ============ -->
    <section class="section alt">
      <div class="container">
        <header class="section-head reveal">
          <p class="label">Group brands</p>
          <h2>Ventures in this sector.</h2>
        </header>
        <div class="brand-group">${venturesHtml}
        </div>
      </div>
    </section>

    <!-- ============ STANDARD ============ -->
    <section class="section dark">
      <div class="container">
        <header class="section-head reveal">
          <p class="label">Investment gate</p>
          <h2>Held to the same standard as every SVR business.</h2>
          <p class="sub">Every business is screened, built and reported against the same ESG discipline, and each line must meet four tests.</p>
        </header>
        <ol class="columns-4">
          <li class="reveal"><span class="num">01</span><h3>Common-man relevance</h3><p>Serves an everyday, mass-market need.</p></li>
          <li class="reveal"><span class="num">02</span><h3>ESG &amp; SDG fit</h3><p>Impact is measurable and improvable.</p></li>
          <li class="reveal"><span class="num">03</span><h3>Cross-sector synergy</h3><p>Strengthens another SVR business line.</p></li>
          <li class="reveal"><span class="num">04</span><h3>Sustainable economics</h3><p>Works at accessible pricing.</p></li>
        </ol>
      </div>
    </section>

    <!-- ============ PAIR + NAV ============ -->
    <section class="section">
      <div class="container">
        <a class="pair-card reveal" href="${pair.slug}.html">
          <div class="pair-media" style="${vtName(pair.slug)}"><img src="../assets/art/${pair.img}.svg" alt="" width="372" height="436" loading="lazy"></div>
          <div>
            <p class="label">Complementary sector</p>
            <h2>${esc(pair.title)}</h2>
            <p class="sub">${esc(pair.tagline)}</p>
            <span class="link-arrow">Explore ${esc(pair.short)} <span aria-hidden="true">→</span></span>
          </div>
        </a>
        <nav class="pager" aria-label="Sector navigation">
          <a href="${prev.slug}.html" class="pager-prev"><span>Previous sector</span>${prev.n} · ${esc(prev.short)}</a>
          <a href="../index.html#sectors" class="pager-all">All ${COUNT[SECTORS.length]} sectors</a>
          <a href="${next.slug}.html" class="pager-next"><span>Next sector</span>${next.n} · ${esc(next.short)}</a>
        </nav>
      </div>
    </section>

    <!-- ============ CTA ============ -->
    <section class="closing closing-compact" id="contact">
      <div class="closing-text">
        <p class="label reveal">Every Day Every Need</p>
        <h2 class="reveal">Build ${esc(s.short)} with us.</h2>
        <p class="closing-sub reveal">Partners, founders and investors aligned with common-man-first ${esc(s.title)} businesses: we'd like to hear from you.</p>
        <div class="hero-actions reveal">
          <a href="../contact.html?sector=${s.slug}#pitch" class="btn btn-gold">Submit a business plan</a>
          <a href="../contact.html" class="btn btn-outline-light">Get in touch</a>
        </div>
      </div>
      <div class="closing-img reveal" aria-hidden="true"></div>
    </section>
  </main>
${footer}

  <script src="../js/main.js" defer></script>
</body>
</html>
`;
}

mkdirSync(outDir, { recursive: true });
SECTORS.forEach((s, i) => {
  writeFileSync(join(outDir, `${s.slug}.html`), page(s, i));
  console.log(`sectors/${s.slug}.html`);
});
