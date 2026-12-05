// A small stand-in for RapidPro's flow engine, for testing flows/pathfinder-rapidpro.json without a RapidPro workspace.
// It walks the exported flow the way RapidPro does: sends messages (in the contact's language), waits for replies,
// routes them, calls the real Pathfinder webhooks over HTTP, and sets contact fields and groups.
// It only understands the actions, tests and expressions this flow file uses. The real check is still an import into RapidPro.
//
//   node flows/simulate.mjs <pathfinder_url> <token> <flow name> <reply> <reply> …
//   e.g. node flows/simulate.mjs http://localhost:4173 demo plan 3 21 "I sell provisions" 1 2 1 2 2 2 1
//   A question sent outside any flow (the catch-all): node flows/simulate.mjs http://localhost:4173 demo questions "is it free?"

const ISO = { en: 'eng', pcm: 'pcm', ha: 'hau', yo: 'yor' };

export function createContact() { return { language: 'eng', fields: {}, groups: new Set() }; }

export async function runFlow(exp, flowName, replies, { globals, contact = createContact(), fetchImpl = fetch, trigger = null } = {}) {
  const flow = exp.flows.find(f => f.name === flowName || f.name.toLowerCase().includes(flowName.toLowerCase()));
  if (!flow) throw new Error('no flow called ' + flowName);
  const byUuid = new Map(flow.nodes.map(n => [n.uuid, n]));
  const results = {}, out = [], queue = [...replies];
  let webhook = null, input = trigger;   // trigger: the message that started the flow (catch-all)

  const get = path => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), { results, fields: contact.fields, webhook, globals, input: { text: input }, contact: { language: contact.language } });
  const tmpl = s => String(s)
    .replace(/@\(now\(\)\)/g, new Date().toISOString())
    .replace(/@\(json\(object\((.*)\)\)\)/s, (_, args) => {
      const parts = [...args.matchAll(/"([^"]*)"|([a-z_][\w.]*)/gi)].map(m => (m[1] !== undefined ? { lit: m[1] } : { ref: m[2] }));
      const obj = {};
      for (let i = 0; i < parts.length; i += 2) { const v = parts[i + 1]; obj[parts[i].lit] = v.lit !== undefined ? v.lit : get(v.ref) ?? ''; }
      return JSON.stringify(obj);
    })
    .replace(/@\(if\(results\.lang\.category[^@]*\)\)\)\)/s, () => ISO[get('results.lang.category')] || 'eng')
    .replace(/@([a-z_]+(?:\.[a-z_]+)+)/gi, (_, p) => { const v = get(p); return v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); });
  const localise = a => (flow.localization[contact.language] || {})[a.uuid] || {};
  const test = (c, text) => {
    const s = String(text ?? '').trim().toLowerCase(), words = s.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (c.type === 'has_any_word') return c.arguments[0].toLowerCase().split(/\s+/).some(w => words.includes(w));
    if (c.type === 'has_only_text') return s === c.arguments[0].toLowerCase();
    if (c.type === 'has_text') return s.length > 0;
    if (c.type === 'has_number_between') { const n = Number((s.match(/\d+/) || [])[0]); return !Number.isNaN(n) && n >= Number(c.arguments[0]) && n <= Number(c.arguments[1]); }
    throw new Error('test not supported here: ' + c.type);
  };

  let node = flow.nodes[0], steps = 0;
  while (node) {
    if (++steps > 200) throw new Error('flow looped');
    let exitIdx = 0;
    for (const a of node.actions || []) {
      if (a.type === 'send_msg') { const l = localise(a); out.push({ from: 'bot', text: tmpl((l.text || [a.text])[0]), quick: l.quick_replies || a.quick_replies }); }
      else if (a.type === 'set_contact_language') contact.language = tmpl(a.language);
      else if (a.type === 'set_contact_field') contact.fields[a.field.key] = tmpl(a.value);
      else if (a.type === 'add_contact_groups') a.groups.forEach(g => contact.groups.add(g.name));
      else if (a.type === 'remove_contact_groups') a.groups.forEach(g => contact.groups.delete(g.name));
      else if (a.type === 'call_webhook') {
        const headers = Object.fromEntries(Object.entries(a.headers).map(([k, v]) => [k, tmpl(v)]));
        let category = 'Failure';
        try {
          const r = await fetchImpl(tmpl(a.url), { method: a.method, headers, body: tmpl(a.body) });
          webhook = await r.json().catch(() => null);
          if (r.ok) category = 'Success';
          out.push({ from: 'webhook', url: tmpl(a.url), status: r.status });
        } catch (e) { webhook = null; out.push({ from: 'webhook', url: tmpl(a.url), error: e.message }); }
        results[a.result_name] = { category, value: category };
      } else throw new Error('action not supported here: ' + a.type);
    }
    const r = node.router;
    if (r) {
      let operand;
      if (r.wait) {
        if (!queue.length) return { out, contact, results, waiting: true };
        input = queue.shift(); out.push({ from: 'user', text: input }); operand = input;
      } else operand = tmpl(r.operand);
      const hit = (r.cases || []).find(c => test(c, operand));
      const cat = r.categories.find(c => c.uuid === (hit ? hit.category_uuid : r.default_category_uuid));
      if (r.result_name && r.wait) results[r.result_name] = { category: cat.name, value: input };
      exitIdx = node.exits.findIndex(e => e.uuid === cat.exit_uuid);
    }
    const dest = node.exits[exitIdx] && node.exits[exitIdx].destination_uuid;
    node = dest ? byUuid.get(dest) : null;
    if (dest && !node) throw new Error('exit points to a missing node');
  }
  return { out, contact, results, waiting: false };
}

// Command line: print a conversation
if (import.meta.url === `file://${process.argv[1]}`) {
  const [url, token, name, ...replies] = process.argv.slice(2);
  if (!url || !token || !name) { console.log('usage: node flows/simulate.mjs <pathfinder_url> <token> <plan|check-in|delete|report|questions> <reply> …'); process.exit(1); }
  const { readFileSync } = await import('node:fs');
  const exp = JSON.parse(readFileSync(new URL('./pathfinder-rapidpro.json', import.meta.url)));
  const catchAll = /question/i.test(name);
  const r = await runFlow(exp, name, catchAll ? [] : replies, { trigger: catchAll ? replies.join(' ') : null, globals: { pathfinder_url: url.replace(/\/+$/, ''), pathfinder_token: token } });
  for (const m of r.out) console.log(m.from === 'bot' ? `\nPathfinder: ${m.text}` : m.from === 'user' ? `\nYou: ${m.text}` : `   [webhook ${m.url} → ${m.status ?? m.error}]`);
  console.log(`\n[${r.waiting ? 'waiting for a reply' : 'flow ended'}] fields: ${JSON.stringify(r.contact.fields)} groups: ${[...r.contact.groups].join(', ') || 'none'}`);
}
