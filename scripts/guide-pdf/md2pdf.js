// USER_GUIDE.md → HTML (សម្រាប់ print ទៅ PDF ដោយ Chrome headless)
const fs = require('fs'), path = require('path');
const [src, out] = process.argv.slice(2);
const root = path.dirname(path.resolve(src));
const md = fs.readFileSync(src, 'utf8').split('\n');
const REPO = 'https://github.com/sophanithly89/kalvipheak/blob/main/';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ids = {};
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => {
    if (u.startsWith('#')) { ids[t] = u.slice(1); return `<a href="${u}">${t}</a>`; }
    if (!/^https?:/.test(u)) u = REPO + u;
    return `<a href="${u}">${t}</a>`;
  });
let html = [], i = 0;
while (i < md.length) {
  const l = md[i];
  if (!l.trim()) { i++; continue; }
  if (l.startsWith('```')) { const b = []; i++; while (!md[i].startsWith('```')) b.push(esc(md[i++])); i++; html.push(`<pre>${b.join('\n')}</pre>`); continue; }
  if (l.startsWith('<p')) { const b = []; while (!md[i].startsWith('</p>')) b.push(md[i++]); i++;
    const imgs = b.join('\n').replace(/src="([^"]+)"/g, (m, u) => `src="file://${root}/${u}"`).match(/<img[^>]+>/g);
    html.push(`<div class="shots">${imgs.map(x => { const a = x.match(/alt="([^"]*)"/)[1]; return `<figure>${x.replace(/ width="\d+"/, '')}<figcaption>${a}</figcaption></figure>`; }).join('')}</div>`); continue; }
  let m;
  if ((m = l.match(/^(#{1,3}) (.*)/))) { html.push({ h: m[1].length, t: m[2] }); i++; continue; }
  if (l.startsWith('>')) { const b = []; while (i < md.length && md[i].startsWith('>')) b.push(inline(md[i++].replace(/^> ?/, ''))); html.push(`<blockquote>${b.join('<br>')}</blockquote>`); continue; }
  if (l.startsWith('|')) { const rows = []; while (i < md.length && md[i].startsWith('|')) rows.push(md[i++]);
    const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()));
    html.push(`<table><thead><tr>${cells(rows[0]).map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(2).map(r => `<tr>${cells(r).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`); continue; }
  if (/^(- |\d+\. )/.test(l)) { const ol = /^\d/.test(l), b = []; while (i < md.length && /^(- |\d+\. )/.test(md[i])) b.push(inline(md[i++].replace(/^(- |\d+\. )/, ''))); html.push(`<${ol ? 'ol' : 'ul'}>${b.map(x => `<li>${x}</li>`).join('')}</${ol ? 'ol' : 'ul'}>`); continue; }
  const b = []; while (i < md.length && md[i].trim() && !/^(#|\||>|- |\d+\. |```|<p)/.test(md[i])) b.push(inline(md[i++])); html.push(`<p>${b.join(' ')}</p>`);
}
let first = true;
const body = html.map(x => typeof x === 'string' ? x : (x.h === 1 ? `<h1>${inline(x.t)}</h1>` :
  (x.t === 'មាតិកា' ? `<h2 class="toc">${x.t}</h2>` : `<h2 id="${ids[x.t] || ''}">${inline(x.t)}</h2>`))).join('\n');
fs.writeFileSync(out, `<!DOCTYPE html><html lang="km"><head><meta charset="utf-8"><title>សៀវភៅណែនាំប្រើប្រាស់ «កាលវិភាគ»</title>
<link href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;600;700&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:16mm 15mm 18mm}
*{box-sizing:border-box}
body{font-family:'Kantumruy Pro','Noto Sans Khmer',sans-serif;font-size:10.5pt;line-height:1.75;color:#1b2430;margin:0}
h1{font-size:22pt;margin:0 0 6pt;color:#14213a;line-height:1.5}
h2{font-size:15pt;color:#14213a;margin:20pt 0 6pt;padding-bottom:3pt;border-bottom:2px solid #dbe3ee;break-after:avoid;line-height:1.5}
.toc+ul{break-after:page}
blockquote{margin:0 0 10pt;padding:6pt 10pt;background:#f1f5fa;border-radius:8px;color:#45566b}
a{color:#1d5fbf;text-decoration:none}
code{background:#eef1f5;padding:0 3pt;border-radius:4px;font-size:9.5pt}
pre{background:#f4f6f8;border:1px solid #e3e8ee;border-radius:8px;padding:8pt 10pt;font-family:inherit;font-size:10pt;line-height:1.7;break-inside:avoid}
table{width:100%;border-collapse:collapse;margin:6pt 0 10pt;font-size:10pt}
th,td{border:1px solid #dde3ea;padding:4pt 7pt;text-align:left;vertical-align:top}
th{background:#eef3f9}
tr{break-inside:avoid}
p,li{margin:0 0 6pt}
ul,ol{padding-left:18pt;margin:0 0 8pt}
.shots{display:flex;justify-content:center;gap:16pt;margin:8pt 0 12pt;break-inside:avoid}
figure{margin:0;text-align:center}
figure img{width:48mm;border:1px solid #d6dde6;border-radius:12px;display:block}
figcaption{font-size:9pt;color:#5b6b7e;margin-top:3pt}
</style></head><body>${body}</body></html>`);
console.log('ok', out);
