const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const ROOT = path.join(__dirname, '..');
const POSTS_DIR = path.join(ROOT, 'blog', 'posts');
const OUT_DIR = path.join(ROOT, 'public', 'blog');
const SITEMAP = path.join(ROOT, 'public', 'sitemap.xml');
const SHELL_SOURCE = path.join(ROOT, 'public', 'about.html');
const BASE_URL = 'https://tradevada.com';
const SIGNUP_URL = 'https://app.tradevada.com/signup';
const DEFAULT_OG = '/img/blog/og-quill.png';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
}

function parseFrontMatter(raw) {
  if (!raw.startsWith('---')) return [{}, raw];
  const parts = raw.split('---');
  if (parts.length < 3) return [{}, raw];
  const meta = {};
  for (const line of parts[1].trim().split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    meta[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  return [meta, parts.slice(2).join('---')];
}

function loadShell() {
  const src = fs.readFileSync(SHELL_SOURCE, 'utf-8');
  const styles = (src.match(/<style[\s\S]*?<\/style>/g) || []).join('\n');
  const navMatch = src.match(/<nav class="top"[\s\S]*?<\/nav>/);
  const footMatch = src.match(/<footer[\s\S]*?<\/footer>/);
  const fontLinks = (src.match(/<link[^>]*(\/fonts\/|fonts\.css)[^>]*>/g) || []).join('\n');
  const iconLinks = (src.match(/<link[^>]*(icon|apple-touch)[^>]*>/g) || []).join('\n');
  const gaMatch = src.match(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script>\s*<script>[\s\S]*?<\/script>/);
  const ga = gaMatch ? gaMatch[0] : '';
  if (!navMatch || !footMatch) throw new Error('could not extract nav/footer from ' + SHELL_SOURCE);
  const absolutize = html => html
    .replace(/href="(?!https?:|\/|#|mailto:)([^"]+)"/g, 'href="/$1"')
    .replace(/src="(?!https?:|\/|data:)([^"]+)"/g, 'src="/$1"');
  return {styles, nav: absolutize(navMatch[0]), footer: absolutize(footMatch[0]), fontLinks, iconLinks: absolutize(iconLinks), ga};
}

const BLOG_CSS = `<style>
.blog-main{max-width:1060px;margin:0 auto;padding:26px 22px 64px}
.blog-hero{text-align:center;padding:10px 0 24px;position:relative;margin:0}
.blog-hero .blog-eyebrow{display:inline-block;font-size:11.5px;font-weight:800;letter-spacing:0.22em;text-transform:uppercase;color:#fff;background:var(--primary-soft);border:1px solid rgba(190,197,207,.25);border-radius:999px;padding:6px 14px;margin-bottom:16px}
.blog-hero h1{font-size:46px;font-weight:800;letter-spacing:-0.035em;margin:0 0 12px;color:var(--text);line-height:1.12}
.blog-hero h1 .accent{background:linear-gradient(135deg,#d2d6dc 0,#aab1bb 55%,#91959b 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.blog-hero p{color:var(--muted);font-size:16px;margin:0}
.blog-hero-banner{margin:0 0 36px;border-radius:18px;overflow:hidden;border:1px solid var(--border);box-shadow:0 22px 54px -22px rgba(12,14,38,0.35)}
.blog-hero-banner img{width:100%;height:300px;object-fit:cover;display:block}
@media (max-width:599px){.blog-hero-banner img{height:170px}}
.blog-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin:0 0 36px}
.blog-card{display:flex;flex-direction:column;gap:10px;background:var(--panel);border:1px solid var(--border);border-radius:16px;padding:22px;box-shadow:0 14px 38px -18px rgba(12,14,38,0.18);transition:border-color .15s,transform .15s,box-shadow .15s;text-decoration:none;position:relative;overflow:hidden}
.blog-card-img{margin:-22px -22px 4px;height:170px;overflow:hidden;border-bottom:1px solid var(--border)}
.blog-card-img img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .25s}
.blog-card:hover .blog-card-img img{transform:scale(1.04)}
.blog-card::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,#d2d6dc,#aab1bb 60%,transparent);opacity:0;transition:opacity .15s}
.blog-card:hover{border-color:var(--primary);transform:translateY(-3px);box-shadow:0 22px 48px -16px rgba(190,197,207,.35)}
.blog-card:hover::before{opacity:1}
.blog-card h2{font-size:19px;font-weight:800;letter-spacing:-0.02em;line-height:1.3;color:var(--text);margin:0}
.blog-card p{color:var(--muted);font-size:13.5px;line-height:1.55;margin:0;flex:1}
.blog-card-meta{color:var(--dim);font-size:11.5px;font-weight:600}
.blog-card.featured{grid-column:1 / -1;flex-direction:row;align-items:stretch;gap:0;padding:0;background:linear-gradient(135deg,rgba(190,197,207,.07),var(--panel) 55%)}
.blog-card.featured .blog-feat-img{flex:0 0 42%;overflow:hidden}
.blog-card.featured .blog-feat-img img{width:100%;height:100%;object-fit:cover;display:block;min-height:280px;transition:transform .25s}
.blog-card.featured:hover .blog-feat-img img{transform:scale(1.03)}
.blog-card.featured .blog-feat-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:30px 32px}
.blog-card.featured h2{font-size:28px;letter-spacing:-0.03em;line-height:1.2}
.blog-card.featured p{font-size:15px;line-height:1.6}
.blog-card.featured .blog-feat-arrow{flex-shrink:0;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#d2d6dc 0,#aab1bb 52%,#91959b 100%);color:#fff;font-size:22px;box-shadow:0 12px 32px -12px rgba(190,197,207,.85)}
@media (max-width:899px){.blog-card.featured{flex-direction:column;align-items:stretch}.blog-card.featured .blog-feat-img{flex:none;max-height:220px}.blog-card.featured .blog-feat-img img{min-height:0;height:220px}.blog-card.featured .blog-feat-arrow{display:none}.blog-card.featured h2{font-size:22px}}
.blog-tag{align-self:flex-start;display:inline-block;padding:3px 10px;border-radius:999px;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:var(--primary-soft);color:#fff;border:1px solid rgba(190,197,207,.30)}
.blog-article{max-width:700px;margin:0 auto;padding:46px 22px 70px}
.blog-article-head{margin-bottom:26px}
.blog-article-hero{margin:0 0 28px;border-radius:16px;overflow:hidden;border:1px solid var(--border);box-shadow:0 14px 38px -18px rgba(12,14,38,0.18)}
.blog-article-hero img{width:100%;height:auto;display:block}
.blog-article-head h1{font-size:34px;font-weight:800;line-height:1.22;letter-spacing:-0.03em;margin:12px 0 10px;color:var(--text)}
.blog-article-meta{color:var(--dim);font-size:13px}
.blog-article-body{font-size:18px;line-height:1.7;color:rgba(31,27,43,.86)}
.blog-article-body h2{font-size:25px;font-weight:800;letter-spacing:-0.02em;color:var(--text);margin:36px 0 14px;line-height:1.3}
.blog-article-body h3{font-size:19px;font-weight:700;color:var(--text);margin:28px 0 10px}
.blog-article-body p{margin:0 0 18px}
.blog-article-body a{color:var(--primary);text-decoration:underline;text-underline-offset:3px}
.blog-article-body ul,.blog-article-body ol{margin:0 0 18px;padding-left:26px}
.blog-article-body li{margin-bottom:8px}
.blog-article-body img{width:100%;height:auto;border-radius:14px;border:1px solid var(--border);margin:6px 0 18px}
.blog-article-body code{background:var(--panel-2);border:1px solid var(--border);border-radius:6px;padding:2px 6px;font-size:15px;font-family:var(--mono)}
.blog-article-body pre{background:var(--panel-2);border:1px solid var(--border);border-radius:12px;padding:16px;overflow-x:auto;margin:0 0 18px}
.blog-article-body pre code{background:transparent;border:0;padding:0}
.blog-article-body blockquote{border-left:3px solid var(--primary);margin:0 0 18px;padding:4px 0 4px 18px;color:var(--muted);font-style:italic}
.blog-article-body table{width:100%;border-collapse:collapse;margin:0 0 18px;font-size:15px}
.blog-article-body th,.blog-article-body td{border:1px solid var(--border);padding:9px 12px;text-align:left}
.blog-article-body th{background:var(--panel-2);color:var(--text)}
@media (max-width:599px){.blog-article-body table{font-size:13px}.blog-article-body th,.blog-article-body td{padding:7px 6px;overflow-wrap:break-word;hyphens:auto}}
.blog-cta{background:var(--panel);border:1px solid var(--border);border-left:3px solid var(--primary);border-radius:14px;padding:22px 24px;margin:30px 0;box-shadow:0 14px 38px -18px rgba(12,14,38,0.18)}
.blog-cta-head{font-size:20px;font-weight:800;letter-spacing:-0.02em;color:var(--text);margin-bottom:8px}
.blog-cta-body{color:var(--muted);font-size:14.5px;line-height:1.6;margin-bottom:16px}
.blog-cta .btn.primary{display:inline-flex}
.blog-related{margin-top:6px}
.blog-related h2{font-size:15px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--text);margin:0 0 10px}
.blog-related a{display:block;color:var(--primary);font-size:14.5px;font-weight:600;text-decoration:none;padding:7px 0;border-bottom:1px solid var(--border)}
.blog-related a:hover{text-decoration:underline}
.blog-related h2{margin-bottom:12px}
.blog-rel-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.blog-related a.blog-rel-card{display:flex;flex-direction:column;padding:0;border:1px solid var(--border);border-radius:12px;overflow:hidden;background:var(--panel);color:var(--text);text-decoration:none;transition:border-color .15s,transform .15s}
.blog-related a.blog-rel-card:hover{border-color:var(--border-strong);transform:translateY(-2px);text-decoration:none}
.blog-rel-card img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;display:block;border-bottom:1px solid var(--border)}
.blog-rel-body{display:flex;flex-direction:column;gap:5px;padding:10px 12px 12px;flex:1}
.blog-rel-tag{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.blog-rel-title{font-size:14px;font-weight:700;line-height:1.3;color:var(--text)}
.blog-rel-meta{margin-top:auto;font-size:11.5px;color:var(--dim)}
@media (max-width:599px){.blog-rel-grid{grid-template-columns:1fr 1fr}.blog-related .blog-rel-grid > a.blog-rel-card:nth-child(3){display:none}}
.blog-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:7px;font-size:12.5px;color:var(--dim);margin:0 0 14px}
.blog-crumbs a{color:var(--muted);text-decoration:none}
.blog-crumbs a:hover{color:var(--text)}
.blog-toc{background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:14px 18px;margin:0 0 26px}
.blog-toc-hd{font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:8px}
.blog-toc ol{margin:0;padding-left:20px;columns:2;column-gap:28px}
.blog-toc li{font-size:14px;line-height:1.45;margin:0 0 6px;break-inside:avoid;color:var(--dim)}
.blog-toc a{color:var(--text);text-decoration:none}
.blog-toc a:hover{text-decoration:underline;text-underline-offset:3px}
@media (max-width:599px){.blog-toc ol{columns:1}}
.blog-article-body h2[id]{scroll-margin-top:84px}
.blog-tool{display:grid;grid-template-columns:auto 1fr;column-gap:12px;row-gap:3px;align-items:baseline;background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:16px 20px;margin:30px 0 0;text-decoration:none;transition:border-color .15s}
.blog-tool:hover{border-color:var(--border-strong)}
.blog-tool-k{grid-row:1 / span 2;align-self:center;font-size:10.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#fff;background:var(--c1,#17181d);border-radius:999px;padding:5px 11px}
.blog-tool-n{font-size:16px;font-weight:800;color:var(--text)}
.blog-tool-b{font-size:13.5px;color:var(--muted);line-height:1.5}
@media (max-width:599px){.blog-tool{grid-template-columns:1fr;row-gap:6px;padding:14px 16px}.blog-tool-k{grid-row:auto;justify-self:start}}
.blog-pagenav{display:flex;justify-content:space-between;gap:14px;margin-top:34px;padding-top:22px;border-top:1px solid var(--border)}
.blog-pagenav a{color:var(--muted);font-size:13.5px;font-weight:600;line-height:1.4;max-width:46%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-decoration:none}
.blog-pagenav a:last-child:not(:first-child){text-align:right}
nav.blog-pagenav a{overflow:hidden!important}
.blog-pagenav a:hover{color:var(--primary)}
@media (max-width:899px){.blog-grid{grid-template-columns:repeat(2,1fr)}}
@media (max-width:599px){.blog-grid{grid-template-columns:1fr}.blog-hero h1{font-size:30px}.blog-article-head h1{font-size:27px}.blog-article-body{font-size:16.5px}}
.blog-news{margin:56px 0 8px;padding:34px 30px;border:1px solid var(--border-strong);border-radius:18px;background:linear-gradient(135deg,rgba(190,197,207,.10),rgba(190,197,207,.03))}
.blog-news-inner{max-width:560px;margin:0 auto;text-align:center}
.blog-news h2{font-size:24px;font-weight:800;letter-spacing:-0.02em;color:var(--text);margin:0 0 8px}
.blog-news p{color:var(--muted);font-size:14.5px;line-height:1.6;margin:0 0 20px}
.blog-news-form{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.blog-news-form input{flex:1 1 190px;min-width:0;padding:12px 14px;border-radius:10px;border:1px solid var(--border-strong);background:rgba(255,255,255,.04);color:var(--text);font-size:14px;font-family:inherit}
.blog-news-form input::placeholder{color:var(--dim)}
.blog-news-form input:focus{outline:none;border-color:var(--primary);background:rgba(255,255,255,.06)}
.blog-news-form button{flex:0 0 auto;padding:12px 24px;border-radius:10px;border:0;background:var(--primary);color:#fff;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer;transition:opacity .18s}
.blog-news-form button:hover{opacity:.88}
.blog-news-form button:disabled{opacity:.55;cursor:default}
.blog-news-msg{min-height:20px;margin-top:12px;font-size:13.5px;font-weight:600}
.blog-news-msg.ok{color:#34D399}
.blog-news-msg.err{color:#F87171}
@media(max-width:560px){.blog-news{padding:26px 18px}.blog-news-form input,.blog-news-form button{flex:1 1 100%}}
</style>`;

const NEWSLETTER_HTML = `<section class="blog-news">
<div class="blog-news-inner">
<h2>Get the weekly edge</h2>
<p>Wheel setups, journaling tactics, and market notes - one email a week. Plus the Tradevada Trading Playbook, free.</p>
<form class="blog-news-form" id="nlform" novalidate>
<input type="text" id="nlname" name="name" placeholder="First name" autocomplete="given-name">
<input type="email" id="nlemail" name="email" placeholder="you@email.com" autocomplete="email" required>
<button type="submit" id="nlbtn">Subscribe</button>
</form>
<div class="blog-news-msg" id="nlmsg" role="status" aria-live="polite"></div>
</div>
<script>
(function(){
  var f=document.getElementById('nlform');if(!f)return;
  var b=document.getElementById('nlbtn'),m=document.getElementById('nlmsg');
  f.addEventListener('submit',function(ev){
    ev.preventDefault();
    var email=(document.getElementById('nlemail').value||'').trim();
    var name=(document.getElementById('nlname').value||'').trim();
    if(!email){m.textContent='Enter your email address.';m.className='blog-news-msg err';return;}
    var label=b.textContent;b.disabled=true;b.textContent='Sending...';
    m.textContent='';m.className='blog-news-msg';
    fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email,name:name})})
      .then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {ok:r.ok,j:j};});})
      .then(function(res){
        if(res.ok&&res.j&&res.j.ok){m.textContent='You are in. Check your inbox for the playbook.';m.className='blog-news-msg ok';f.reset();}
        else{
          var code=res.j&&res.j.error;
          m.textContent=code==='invalid_email'?'That email does not look right.':'Something went wrong. Please try again in a moment.';
          m.className='blog-news-msg err';
        }
      })
      .catch(function(){m.textContent='Network error. Please try again in a moment.';m.className='blog-news-msg err';})
      .then(function(){b.disabled=false;b.textContent=label;});
  });
})();
</script>
</section>`;

const CTA_HTML = `<div class="blog-cta">
<div class="blog-cta-head">Tradevada tracks this automatically.</div>
<div class="blog-cta-body">Win rate by strategy, premium collected, annualized returns - imported straight from your broker.</div>
<a class="btn primary" href="${SIGNUP_URL}">Get Started →</a>
</div>`;

function page(shell, {title, metaHtml, bodyHtml}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<title>${esc(title)}</title>
${metaHtml}
${shell.ga}
${shell.iconLinks}
${shell.fontLinks}
${shell.styles}
${BLOG_CSS}
<link rel="stylesheet" href="/css/steel.css?v=9">
</head>
<body>
${shell.nav}
${bodyHtml}
${shell.footer}
<script src="/js/signup-gate.js?v=3"></script>
</body>
</html>
`;
}

function fmtDate(d) {
  const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return d || '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[parseInt(m[2], 10) - 1]} ${parseInt(m[3], 10)}, ${m[1]}`;
}

function imgSize(rel) {
  try {
    const b = fs.readFileSync(path.join(ROOT, 'public', rel.replace(/^\//, '')));
    if (b[0] === 0x89 && b[1] === 0x50) return {w: b.readUInt32BE(16), h: b.readUInt32BE(20)};
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1], len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return {w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5)};
        i += 2 + len;
      }
    }
  } catch (e) {}
  return null;
}

function slugify(t) {
  return String(t).toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

function withToc(html) {
  const seen = {};
  const heads = [];
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, inner) => {
    let id = slugify(inner) || 'section';
    if (seen[id]) id += '-' + (++seen[id]); else seen[id] = 1;
    heads.push({id, text: inner.replace(/<[^>]+>/g, '')});
    return `<h2 id="${id}">${inner}</h2>`;
  });
  if (heads.length < 3) return {html: out, toc: ''};
  const toc = `<nav class="blog-toc" aria-label="On this page"><div class="blog-toc-hd">On this page</div><ol>${heads.map(h => `<li><a href="#${h.id}">${h.text}</a></li>`).join('')}</ol></nav>`;
  return {html: out, toc};
}

const TOOLS = {
  csp: {href: '/cash-secured-put-calculator', name: 'Cash-Secured Put Calculator', blurb: 'Return on capital, annualized yield and breakeven for any put before you sell it.'},
  calc: {href: '/tools', name: 'Free options calculators', blurb: 'Covered call return, roll credit and new breakeven, and the expected move from IV.'},
  guide: {href: '/wheel-guide', name: 'The Wheel Strategy Guide', blurb: 'Every step of the wheel, from the first put to shares called away, in one page.'},
  lessons: {href: '/lessons', name: '119 short trading lessons', blurb: 'Options, fundamentals and trading psychology in plain English, two minutes each.'},
};

function pickTool(p) {
  const k = (p.slug + ' ' + p.title).toLowerCase();
  if (/cash-secured|csp|\bput\b|annualized/.test(k)) return TOOLS.csp;
  if (/covered call|roll|iv |iv-rank|volatility|theta|greek|strike|sell options|premium|income/.test(k)) return TOOLS.calc;
  if (/wheel/.test(k)) return TOOLS.guide;
  return TOOLS.lessons;
}

function heroExists(rel) {
  if (!rel) return false;
  return fs.existsSync(path.join(ROOT, 'public', rel.replace(/^\//, '')));
}

function loadPosts() {
  const posts = [];
  for (const fn of fs.readdirSync(POSTS_DIR).sort()) {
    if (!fn.endsWith('.md') || fn.toLowerCase() === 'readme.md') continue;
    const raw = fs.readFileSync(path.join(POSTS_DIR, fn), 'utf-8');
    const [meta, body] = parseFrontMatter(raw);
    const slug = meta.slug || fn.replace(/\.md$/, '');
    if (!/^[a-z0-9-]+$/.test(slug)) {
      console.warn(`skipping ${fn} - slug must be lowercase letters, digits and dashes`);
      continue;
    }
    posts.push({
      slug,
      title: meta.title || slug.replace(/-/g, ' '),
      seoTitle: meta.seo_title || meta.title || slug.replace(/-/g, ' '),
      description: meta.description || '',
      metaDescription: meta.meta_description || meta.description || '',
      updated: meta.updated || meta.date || '',
      date: meta.date || '',
      tag: meta.tag || '',
      author: meta.author || 'Tradevada',
      readMinutes: parseInt(meta.read_minutes, 10) || 5,
      ogImage: heroExists(meta.og_image) ? meta.og_image : (heroExists(meta.hero_image) ? meta.hero_image : DEFAULT_OG),
      heroImage: heroExists(meta.hero_image) ? meta.hero_image : '',
      html: marked.parse(body),
    });
  }
  posts.sort((a, b) => b.date.localeCompare(a.date));
  return posts;
}

function seoMeta({title, description, url, ogImage, type, published, modified, section}) {
  const og = imgSize(ogImage);
  let m = `<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Tradevada">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${BASE_URL}${ogImage}">${og ? `\n<meta property="og:image:width" content="${og.w}">\n<meta property="og:image:height" content="${og.h}">` : ''}
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${BASE_URL}${ogImage}">`;
  if (published) m += `\n<meta property="article:published_time" content="${published}">`;
  if (modified) m += `\n<meta property="article:modified_time" content="${modified}">`;
  if (section) m += `\n<meta property="article:section" content="${esc(section)}">`;
  return m;
}

function dims(rel) {
  const d = imgSize(rel);
  return d ? ` width="${d.w}" height="${d.h}"` : '';
}

function ldTag(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
}

function crumbLd(items) {
  return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({'@type': 'ListItem', position: i + 1, name: it[0], item: BASE_URL + it[1]}))};
}

const PUBLISHER = {'@type': 'Organization', name: 'Tradevada', url: BASE_URL, logo: {'@type': 'ImageObject', url: BASE_URL + '/icon-512.png'}};

function buildIndex(shell, posts) {
  const cards = posts.map((p, i) => i === 0
    ? `<a class="blog-card featured" href="/blog/${p.slug}">
${p.heroImage ? `<div class="blog-feat-img"><img src="${p.heroImage}" alt="${esc(p.title)}" loading="eager" fetchpriority="high"${dims(p.heroImage)}></div>` : ''}
<div class="blog-feat-body">
${p.tag ? `<span class="blog-tag tag-${String(p.tag).toLowerCase().replace(/[^a-z]+/g,'-')}">${esc(p.tag)}</span>` : ''}
<h2>${esc(p.title)}</h2>
<p>${esc(p.description)}</p>
<div class="blog-card-meta">${esc(p.author)} · ${fmtDate(p.date)} · ${p.readMinutes} min read</div>
</div>
</a>`
    : `<a class="blog-card" href="/blog/${p.slug}">
${p.heroImage ? `<div class="blog-card-img"><img src="${p.heroImage}" alt="${esc(p.title)}" loading="lazy" decoding="async"${dims(p.heroImage)}></div>` : ''}
${p.tag ? `<span class="blog-tag tag-${String(p.tag).toLowerCase().replace(/[^a-z]+/g,'-')}">${esc(p.tag)}</span>` : ''}
<h2>${esc(p.title)}</h2>
<p>${esc(p.description)}</p>
<div class="blog-card-meta">${esc(p.author)} · ${fmtDate(p.date)} · ${p.readMinutes} min read</div>
</a>`).join('\n');
  const mainHero = heroExists('/img/blog/blog-hero.jpg')
    ? `<div class="blog-hero-banner"><img src="/img/blog/blog-hero.jpg" alt="The Tradevada Blog" loading="eager"${dims('/img/blog/blog-hero.jpg')}></div>`
    : '';
  const body = `<main class="blog-main">
<section class="blog-hero">
<span class="blog-eyebrow">The Tradevada Blog</span>
<h1>Field notes for <span class="accent">wheel traders.</span></h1>
<p>Guides, worked examples, and analytics deep-dives - for traders who track.</p>
</section>
${mainHero}
<section class="blog-grid">
${cards}
</section>
${CTA_HTML}
${NEWSLETTER_HTML}
</main>`;
  return page(shell, {
    title: 'Wheel Strategy & Options Trading Blog | Tradevada',
    metaHtml: seoMeta({
      title: 'The Tradevada Blog',
      description: 'Guides and worked examples on the wheel strategy, cash-secured puts, covered calls, the Greeks, position sizing and trading psychology.',
      url: `${BASE_URL}/blog/`,
      ogImage: DEFAULT_OG,
      type: 'website',
    }) + '\n' + ldTag({
      '@context': 'https://schema.org', '@type': 'Blog', name: 'The Tradevada Blog', url: `${BASE_URL}/blog/`, inLanguage: 'en-US', publisher: PUBLISHER,
      blogPost: posts.map(p => ({'@type': 'BlogPosting', headline: p.title, url: `${BASE_URL}/blog/${p.slug}`, datePublished: p.date, dateModified: p.updated})),
    }) + '\n' + ldTag(crumbLd([['Home', '/'], ['Blog', '/blog/']])),
    bodyHtml: body,
  });
}

function relatedHtml(p, posts) {
  const sameTag = posts.filter(x => x.slug !== p.slug && x.tag === p.tag);
  const rest = posts.filter(x => x.slug !== p.slug && x.tag !== p.tag);
  const picks = sameTag.concat(rest).slice(0, 3);
  if (!picks.length) return '';
  const items = picks.map(x => `<a class="blog-rel-card" href="/blog/${x.slug}">${x.heroImage ? `<img src="${x.heroImage}" alt="" loading="lazy" decoding="async"${dims(x.heroImage)}>` : ''}<span class="blog-rel-body">${x.tag ? `<span class="blog-rel-tag">${esc(x.tag)}</span>` : ''}<span class="blog-rel-title">${esc(x.title)}</span><span class="blog-rel-meta">${x.readMinutes} min read</span></span></a>`).join('\n');
  return `<section class="blog-related">
<h2>Keep reading</h2>
<div class="blog-rel-grid">
${items}
</div>
</section>`;
}

function buildPost(shell, p, older, newer, posts) {
  const url = `${BASE_URL}/blog/${p.slug}`;
  const {html: bodyHtml, toc} = withToc(p.html);
  const words = p.html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  const tool = pickTool(p);
  const ld = ldTag({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: p.title,
    description: p.metaDescription,
    datePublished: p.date,
    dateModified: p.updated,
    image: BASE_URL + p.ogImage,
    mainEntityOfPage: {'@type': 'WebPage', '@id': url},
    url,
    articleSection: p.tag || undefined,
    wordCount: words,
    inLanguage: 'en-US',
    author: {'@type': 'Organization', name: 'Tradevada', url: BASE_URL},
    publisher: PUBLISHER,
  }) + '\n' + ldTag(crumbLd([['Home', '/'], ['Blog', '/blog/'], [p.title, `/blog/${p.slug}`]]));
  const body = `<main class="blog-article">
<article>
<nav class="blog-crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/blog/">Blog</a>${p.tag ? `<span aria-hidden="true">/</span><span>${esc(p.tag)}</span>` : ''}</nav>
<header class="blog-article-head">
${p.tag ? `<span class="blog-tag tag-${String(p.tag).toLowerCase().replace(/[^a-z]+/g,'-')}">${esc(p.tag)}</span>` : ''}
<h1>${esc(p.title)}</h1>
<div class="blog-article-meta">${esc(p.author)} · ${fmtDate(p.date)} · ${p.readMinutes} min read</div>
</header>
${p.heroImage ? `<div class="blog-article-hero"><img src="${p.heroImage}" alt="${esc(p.title)}" fetchpriority="high"${dims(p.heroImage)}></div>` : ''}
${toc}
<div class="blog-article-body">
${bodyHtml}
</div>
<a class="blog-tool" href="${tool.href}"><span class="blog-tool-k">Free tool</span><span class="blog-tool-n">${esc(tool.name)} →</span><span class="blog-tool-b">${esc(tool.blurb)}</span></a>
${CTA_HTML}
${relatedHtml(p, posts)}
</article>
<nav class="blog-pagenav">
${older ? `<a href="/blog/${older.slug}">← ${esc(older.title)}</a>` : '<span></span>'}
${newer ? `<a href="/blog/${newer.slug}">${esc(newer.title)} →</a>` : ''}
</nav>
</main>`;
  return page(shell, {
    title: (p.seoTitle + ' | Tradevada').length <= 62 ? `${p.seoTitle} | Tradevada` : p.seoTitle,
    metaHtml: seoMeta({
      title: p.title,
      description: p.metaDescription,
      url,
      ogImage: p.ogImage,
      type: 'article',
      published: p.date,
      modified: p.updated !== p.date ? p.updated : '',
      section: p.tag,
    }) + '\n' + ld,
    bodyHtml: body,
  });
}

function updateSitemap(posts) {
  let xml = fs.readFileSync(SITEMAP, 'utf-8');
  xml = xml.replace(/\s*<url><loc>https:\/\/(?:www\.)?tradevada\.com\/blog[^<]*<\/loc>.*?<\/url>/g, '');
  const today = new Date().toISOString().slice(0, 10);
  const entries = [`  <url><loc>${BASE_URL}/blog/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`]
    .concat(posts.map(p => `  <url><loc>${BASE_URL}/blog/${p.slug}</loc>${p.date ? `<lastmod>${p.date}</lastmod>` : ''}<changefreq>monthly</changefreq><priority>0.7</priority></url>`));
  xml = xml.replace('</urlset>', entries.join('\n') + '\n</urlset>');
  fs.writeFileSync(SITEMAP, xml);
}

function main() {
  const shell = loadShell();
  const posts = loadPosts();
  fs.rmSync(OUT_DIR, {recursive: true, force: true});
  fs.mkdirSync(OUT_DIR, {recursive: true});
  fs.writeFileSync(path.join(OUT_DIR, 'index.html'), buildIndex(shell, posts));
  posts.forEach((p, i) => {
    const newer = i > 0 ? posts[i - 1] : null;
    const older = i + 1 < posts.length ? posts[i + 1] : null;
    fs.writeFileSync(path.join(OUT_DIR, `${p.slug}.html`), buildPost(shell, p, older, newer, posts));
  });
  updateSitemap(posts);
  console.log(`built ${posts.length} post(s) + index into public/blog/`);
}

main();
