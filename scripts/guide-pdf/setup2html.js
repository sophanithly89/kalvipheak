// SETUP_GUIDE.md → HTML សៀវភៅ (ទំព័រក្រប មាតិកា ជំហាននីមួយៗចាប់ទំព័រថ្មី) សម្រាប់ print ទៅ PDF ដោយ print.js
const fs = require('fs'), path = require('path');
const [src, out] = process.argv.slice(2);
const root = path.dirname(path.resolve(src));
const REPO = 'https://github.com/sophanithly89/kalvipheak/blob/main/';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => `<a href="${/^https?:/.test(u) ? u : REPO + u}">${t}</a>`);
const LIST = /^(- \[[ x]\] |- |\d+\. )/, IMG = /^!\[([^\]]*)\]\(([^)]+)\)$/;
const heads = [];
let hid = 0;

function blocks(lines) {
  const html = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if (l.startsWith('```')) { const b = []; i++; while (i < lines.length && !lines[i].startsWith('```')) b.push(esc(lines[i++])); i++; html.push(`<pre>${b.join('\n')}</pre>`); continue; }
    if ((m = l.match(/^(#{1,3}) (.*)/))) {
      const n = m[1].length, id = 'h' + (++hid);
      if (n === 2) heads.push({ id, t: m[2] });
      html.push(`<h${n} id="${id}"${n === 2 && /^ជំហាន|^បញ្ជីពិនិត្យ/.test(m[2]) ? ' class="pb"' : ''}>${inline(m[2])}</h${n}>`); i++; continue;
    }
    if (IMG.test(l)) { const f = []; while (i < lines.length && (m = lines[i].match(IMG))) { f.push(m); i++; while (i < lines.length && !lines[i].trim() && IMG.test(lines[i + 1] || '')) i++; }
      const phone = f.every(x => x[2].includes('docs/img/'));
      html.push(`<div class="figs${phone ? ' phone' : ''}">${f.map(x => `<figure><img src="file://${root}/${x[2]}"><figcaption>${inline(x[1])}</figcaption></figure>`).join('')}</div>`); continue; }
    if (l.startsWith('>')) { const b = []; while (i < lines.length && lines[i].startsWith('>')) b.push(inline(lines[i++].replace(/^> ?/, ''))); html.push(`<blockquote>${b.join('<br>')}</blockquote>`); continue; }
    if (l.startsWith('|')) { const rows = []; while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()));
      html.push(`<table><thead><tr>${cells(rows[0]).map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.slice(2).map(r => `<tr>${cells(r).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`); continue; }
    if (LIST.test(l)) {
      const ol = /^\d/.test(l), check = l.startsWith('- ['), items = [];
      while (i < lines.length) {
        const x = lines[i];
        if (LIST.test(x) && /^\d/.test(x) === ol) { items.push([x.replace(LIST, '')]); i++; continue; }
        if (/^ {2,}/.test(x)) { items[items.length - 1].push(x.replace(/^ {3,4}/, '')); i++; continue; }
        if (!x.trim() && i + 1 < lines.length && (/^ {2,}/.test(lines[i + 1]) || (LIST.test(lines[i + 1]) && /^\d/.test(lines[i + 1]) === ol))) { items[items.length - 1].push(''); i++; continue; }
        break;
      }
      const li = it => { const rest = blocks(it.slice(1)); return `<li>${check ? '<span class="box"></span>' : ''}${inline(it[0])}${rest}</li>`; };
      html.push(`<${ol ? 'ol' : 'ul'}${check ? ' class="check"' : ''}>${items.map(li).join('')}</${ol ? 'ol' : 'ul'}>`); continue;
    }
    const b = []; while (i < lines.length && lines[i].trim() && !/^(#|\||>|```|!\[)/.test(lines[i]) && !LIST.test(lines[i])) b.push(inline(lines[i++])); html.push(`<p>${b.join(' ')}</p>`);
  }
  return html.join('\n');
}

const md = fs.readFileSync(src, 'utf8').split('\n');
const title = md[0].replace(/^# /, '');
const body = blocks(md.slice(1));
const toc = heads.map(h => `<li><a href="#${h.id}">${inline(h.t)}</a></li>`).join('');
fs.writeFileSync(out, `<!DOCTYPE html><html lang="km"><head><meta charset="utf-8"><title>${esc(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;600;700&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:16mm 15mm 18mm}
*{box-sizing:border-box}
body{font-family:'Kantumruy Pro','Noto Sans Khmer',sans-serif;font-size:10.5pt;line-height:1.75;color:#1b2430;margin:0}
.cover{height:250mm;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;break-after:page}
.cover svg{width:34mm;height:34mm;margin-bottom:10mm}
.cover h1{font-size:26pt;line-height:1.5;color:#14213a;margin:0 0 4mm}
.cover p{color:#5b6b7e;font-size:12pt;margin:0}
.tocp{break-after:page}
.tocp ol{font-size:12pt;line-height:2.2}
h2{font-size:16pt;color:#14213a;margin:18pt 0 6pt;padding-bottom:3pt;border-bottom:2px solid #dbe3ee;break-after:avoid;line-height:1.5}
h2.pb{break-before:page;margin-top:0}
h3{font-size:12.5pt;color:#1d3b66;margin:14pt 0 4pt;break-after:avoid;line-height:1.5}
blockquote{margin:0 0 10pt;padding:6pt 10pt;background:#f1f5fa;border-radius:8px;color:#45566b;break-inside:avoid}
a{color:#1d5fbf;text-decoration:none}
code{background:#eef1f5;padding:0 3pt;border-radius:4px;font-size:9.5pt}
pre{background:#1e2430;color:#e6edf5;border-radius:8px;padding:7pt 10pt;font-size:10pt;line-height:1.6;break-inside:avoid;margin:4pt 0 8pt;white-space:pre-wrap}
table{width:100%;border-collapse:collapse;margin:6pt 0 10pt;font-size:10pt}
th,td{border:1px solid #dde3ea;padding:4pt 7pt;text-align:left;vertical-align:top}
th{background:#eef3f9}
tr{break-inside:avoid}
p,li{margin:0 0 5pt}
ul,ol{padding-left:18pt;margin:0 0 8pt}
li>ul,li>ol{margin-top:4pt}
ul.check{list-style:none;padding-left:4pt}
.box{display:inline-block;width:10pt;height:10pt;border:1.5px solid #5b6b7e;border-radius:2px;margin-right:6pt;vertical-align:-1pt}
.figs{display:flex;flex-direction:column;align-items:center;gap:10pt;margin:8pt 0 12pt}
.figs figure{break-inside:avoid}
.figs.phone{flex-direction:row;justify-content:center;gap:14pt;break-inside:avoid}
.figs figure{margin:0;text-align:center;width:84%}
.figs img{width:100%;border:1px solid #e3e8ee;border-radius:10px;display:block}
.figs.phone figure{width:46mm}
.figs.phone img{border-radius:12px;border-color:#d6dde6}
figcaption{font-size:9pt;color:#5b6b7e;margin-top:3pt}
</style></head><body>
<div class="cover">
<svg viewBox="0 0 88 88"><rect x="8" y="14" width="72" height="64" rx="14" fill="#14213a"/><rect x="8" y="14" width="72" height="20" rx="10" fill="#1d5fbf"/><rect x="24" y="6" width="8" height="16" rx="4" fill="#14213a"/><rect x="56" y="6" width="8" height="16" rx="4" fill="#14213a"/><g fill="#fff"><rect x="20" y="44" width="12" height="10" rx="3"/><rect x="38" y="44" width="12" height="10" rx="3"/><rect x="56" y="44" width="12" height="10" rx="3"/><rect x="20" y="60" width="12" height="10" rx="3"/><rect x="38" y="60" width="12" height="10" rx="3"/></g></svg>
<h1>${esc(title)}</h1><p>សៀវភៅណែនាំម្តងមួយជំហាន · មិនចាំបាច់ចេះសរសេរកូដ</p></div>
<div class="tocp"><h2 style="border:0">មាតិកា</h2><ol>${toc}</ol></div>
${body}</body></html>`);
