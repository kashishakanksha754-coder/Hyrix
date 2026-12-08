// usage: node cdp-shot.mjs <port> <outPrefix> <w,h> <url> [waitMs] [evalAfter]
const [port, out, size, url, waitMs = '3000', evalAfter = ''] = process.argv.slice(2);
const [w, h] = size.split(',').map(Number);
const list = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(list.webSocketDebuggerUrl);
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.type + ': ' + d.params.args.map(a => a.value ?? a.description).join(' '));
  if (d.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
};
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 760 });
await send('Page.navigate', { url });
await new Promise(r => setTimeout(r, +waitMs));
if (evalAfter) { const r = await send('Runtime.evaluate', { expression: evalAfter, returnByValue: true, awaitPromise: true }); logs.push('EVAL: ' + JSON.stringify(r.result?.result?.value)); await new Promise(r => setTimeout(r, 1200)); }
const shot = await send('Page.captureScreenshot', { format: 'png' });
(await import('node:fs')).writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
const st = await send('Runtime.evaluate', { expression: 'JSON.stringify({y:scrollY,s:window.HyrixEngine&&{p:HyrixEngine.state.p,i:HyrixEngine.state.index,t:HyrixEngine.state.t,v:HyrixEngine.state.hasVideo}, sw:document.documentElement.scrollWidth, iw:innerWidth})', returnByValue: true });
console.log(out.split('/').pop(), st.result.result.value); logs.forEach(l => console.log('  ' + l));
await send('Page.close').catch(()=>{}); ws.close(); process.exit(0);
