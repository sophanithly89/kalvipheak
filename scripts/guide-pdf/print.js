// HTML → PDF ដោយ Chrome headless (CDP) មានលេខទំព័រខាងក្រោម
const { spawn } = require('child_process'), fs = require('fs');
const [inp, out] = process.argv.slice(2);
const PROF = require('os').tmpdir() + '/chrome-prof-pdf-' + Date.now();
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--remote-debugging-port=9334', '--user-data-dir=' + PROF, '--no-first-run', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch('http://127.0.0.1:9334/json')).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url: 'file://' + inp }); await sleep(2500);
  const f = await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(()=>[...document.fonts].filter(x=>x.status=="loaded").map(x=>x.family+" "+x.weight).join(","))', awaitPromise: true, returnByValue: true });
  console.log('fonts:', f.result.result.value);
  // ReturnAsStream៖ អាន PDF ជាដុំៗ (សារ CDP ធំពេក អាចគាំង)
  const r = await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, transferMode: 'ReturnAsStream',
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;font-size:8px;color:#8a97a8;text-align:center;font-family:sans-serif"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
  const parts = [];
  for (;;) {
    const c = (await send('IO.read', { handle: r.result.stream, size: 1 << 20 })).result;
    parts.push(Buffer.from(c.data, c.base64Encoded ? 'base64' : 'binary'));
    if (c.eof) break;
  }
  await send('IO.close', { handle: r.result.stream });
  fs.writeFileSync(out, Buffer.concat(parts)); console.log('saved', out);
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
