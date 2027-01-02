/* Turns the text found on a bill into shop, date, items, amounts, category and tags. */
(root => {
const pad = n => String(n).padStart(2, '0');
const MONEY = /^(?:RM|MYR|\$)?\s*(-?\d{1,3}(?:[, ]\d{3})+[.,]\d{2}|-?\d+[.,]\d{2})(-?)\s*(?:[A-Z*]{1,2})?$/i;
const money = s => { const m = MONEY.exec(s.replace(/^[:=\s]+/, '').trim()); if (!m) return null; const t = m[1].replace(/[ ,](?=\d{3})/g, '').replace(',', '.'); return Number(t) * (m[2] ? -1 : 1); };
const cents = n => Math.round(n * 100);
const MON = 'jan feb mac apr mei jun jul ogo sep okt nov dis'.split(' '), MONE = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');

const TOTAL = [/\b(grand|nett?|final)\s*(total|amt|amount)|total\s*(payable|due|amount\s*due|incl|\(?incl|sales\s*\(?incl|bill)|amount\s*(due|payable)|amt\s*(due|payable)|jumlah\s*(besar|bayaran|perlu)/i, /\btotai?l?\b|\bjumlah\b/i, /\bbalance\b|\bbaki perlu\b/i];
const NOTOTAL = /sub\s*-?\s*total|total\s*(qty|quantity|item|disc|sav|tax|gst|sst|excl|point|pcs|kuantiti)|(qty|item|disc\w*|tax|sst|gst|sav\w*)\s*total|jumlah\s*(kecil|item|kuantiti)/i;
const STOP = /sub\s*-?\s*total|\b(grand|nett?|gross|total)\b|\bjumlah\b|svr?\.?\s*charge|serv\w*\s*(charge|tax)|\brounding|round(l|i)ng|round adj|\b(sst|gst)\b.*\d|discount|diskaun|\b(change|received|tender\w*|cash|balance|amount due)\b|\bvisa\b|mastercard/i;
const ADJ = [[/svr?\.?\s*charge|service\s*charge|caj\s*perkhidmatan/i, 'Service charge'], [/service\s*tax|\bs\.?s\.?t\b|sales\s*tax|cukai/i, 'SST'], [/\bg\.?s\.?t\b/i, 'GST'], [/round/i, 'Rounding'], [/disc(ount)?\b|diskaun|voucher|rebate/i, 'Discount'], [/deliver|shipping|penghantaran/i, 'Delivery']];
const META = /\b(tel|phone|fax|hotline|jalan|jln|lorong|taman|reg|gst|sst|co\.?\s*no|date|tarikh|time|masa|cashier|juruwang|table|meja|pax|invoice|receipt|resit|bill\s*no|payment|member|terminal|counter|sales\s*person|walk|customer|sold|order|page|www|email|tin)\b|@|\.com/i;

const PAY = [[/touch\s*.?n.?\s*go|\btng\b/i, "Touch 'n Go"], [/grab\s*pay/i, 'GrabPay'], [/shopee\s*pay/i, 'ShopeePay'], [/\bboost\b/i, 'Boost'], [/duit\s*now|\bqr\s*pay/i, 'DuitNow QR'], [/my\s*debit/i, 'MyDebit card'], [/visa/i, 'Visa card'], [/master\s*card/i, 'Mastercard'], [/\bamex\b|american express/i, 'Amex card'], [/debit\s*card/i, 'Debit card'], [/credit\s*card|\bcard\b(?!\s*issuer)/i, 'Card'], [/online\s*transfer|bank\s*transfer|\bfpx\b/i, 'Bank transfer'], [/\bcash\b(?!\s*(bill|sale|ier))|\btunai\b/i, 'Cash']];
// a line that only says how the bill was paid: "Payment", "24/12/2026 Debit Card"
const PAID = /\bpayments?\b|\bbayaran\b|\b(debit|credit)\s*card\b|\bvisa\b|master\s*card|my\s*debit|\bamex\b|touch\s*.?n.?\s*go|\btng\b|grab\s*pay|shopee\s*pay|duit\s*now|\bqr\s*pay|\bfpx\b|(online|bank)\s*transfer|\be-?wallet\b|\bcash\b|\btunai\b/i;
const payLine = t => PAID.test(t) && (t.replace(new RegExp(PAID.source, 'gi'), ' ').replace(/\b(rm|myr|am|pm|by|via|date|time|type|method|mode|details?|amount|amt|paid|ref(erence)?|no|approval|auth|code|card|qr|sale|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/gi, ' ').match(/\p{L}/gu) || []).length < 2;
const WORDS = {
  Appliances: /\b(fan|kipas|kettle|cerek|cooker|periuk|fridge|refrigerator|freezer|washer|washing machine|dryer|vacuum|iron|seterika|blender|mixer|oven|microwave|toaster|television|tv|speaker|laptop|printer|phone|charger|adapter|powerbank|router|air\s*cond\w*|aircon|heater|lamp|lampu|led|light|bulb|mentol|air fryer|dispenser|purifier|camera|cable|battery|bateri|remote|monitor|keyboard|mouse)\b/i,
  Sundry: /\b(soap|sabun|detergent|softener|pencuci|bleach|clorox|dettol|tissue|tisu|napkin|towel|tuala|toothpaste|colgate|toothbrush|shampoo|syampu|conditioner|lotion|razor|pads?|diapers?|lampin|sponge|span|brush|berus|broom|penyapu|mop|bucket|baldi|bag|plastic|foil|cling|candle|lilin|matches|pen|pencil|book|paper|kertas|glue|gam|tape|nail|paku|screw|skru|hammer|paint|cat|hose|pipe|valve|lock|key|tool|gloves?|mask|insect\w*|ridsect|shieldtox|dishwash\w*|cleaner|freshener|hanger|cup|plate|bottle)\b/i,
  Groceries: /\b(rice|beras|milk|susu|eggs?|telur|bread|roti|gardenia|butter|cheese|yogh?urt|sugar|gula|salt|garam|flour|tepung|oil|minyak|onion|bawang|garlic|ginger|halia|potato|kentang|tomato|carrot|vege\w*|sayur|fruit|apple|orange|banana|pisang|grapes?|chicken|ayam|beef|daging|fish|ikan|prawn|udang|mutton|kambing|noodles?|mee|maggi|bihun|pasta|sauce|sos|kicap|curry|kari|spice|rempah|dhall?|biscuits?|biskut|cookies?|snacks?|chips|chocolate|coklat|milo|coffee|kopi|nescafe|tea|teh|juice|jus|water|air mineral|drink|cola|coke|100plus|cereal|oats|honey|madu|jam|kaya|santan|coconut|kelapa|tofu|tauhu|tempe|sardine|tuna|ice cream)\b/i };
const EAT = /restau?rant|restoran|cafe|kafe|coffee|kopitiam|bistro|kitchen|dapur|\bfood\b|pizza|burger|kfc|mcdonald|starbucks|nasi kandar|mamak|bakery|catering|dim sum/i;
const SHOP = [[EAT, 'Other'], [/mart|market|grocer|pasar|mydin|lotus|aeon|econsave|giant|tesco|jaya|provision|runcit|fresh/i, 'Groceries'], [/electric|elektrik|lighting|senheng|harvey|digital|computer|appliance|audio/i, 'Appliances'], [/hardware|\bdiy\b|pharma|farmasi|guardian|watson|stationer|book|daiso|household|kedai besi/i, 'Sundry']];
const TAGS = [[EAT, 'eating out'], [/take\s*-?\s*away|tapau|bungkus/i, 'takeaway'], [/lamp|light|led\b|bulb|fan\b|kipas/i, 'lighting and fans'], [/soap|detergent|clean|bleach|mop|sabun|dishwash/i, 'cleaning'], [/shampoo|tooth|lotion|razor|soap|colgate/i, 'toiletries'], [/diaper|baby|lampin/i, 'baby'], [/pharma|farmasi|panadol|vitamin|tablet/i, 'health'], [/hardware|paint|screw|pipe|nail|cement|\bdiy\b/i, 'home repair'], [/kettle|cooker|blender|oven|fridge|fryer/i, 'kitchen'], [/chicken|fish|ayam|ikan|beef|vege|sayur|fruit|onion|egg|telur/i, 'fresh food'], [/petrol|petronas|shell|diesel/i, 'fuel'], [/laptop|phone|charger|computer|printer/i, 'electronics']];

// household bills that arrive by post: the paper is full of addresses and payment notes, so the bill is one clear line
const UTIL = [['Electricity bill', /tenaga\s*nasional|\btnb\b|bil\s*elektrik|electricity\s*bill|sabah\s*electricity|sarawak\s*energy/i, /electric|elektrik/i], ['Sewerage bill', /indah\s*water|bil\s*pembet/i, /sewer|water/i], ['Water bill', /air\s*selangor|syabas|bil\s*air\b|water\s*bill|ranhill\s*saj|perbadanan\s*bekalan\s*air/i, /water|\bair\b/i], ['Internet bill', /\bunifi\b|telekom\s*malaysia|time\s*dotcom/i, /internet|wifi|unifi|phone/i], ['Phone bill', /\b(maxis|celcom|celcomdigi|digi|u\s*mobile)\b.*\b(bil|bill|statement)\b|\b(bil|bill)\b.*\b(maxis|celcom|celcomdigi|digi|u\s*mobile)\b/i, /phone|mobile|telefon/i], ['Gas bill', /gas\s*malaysia|bil\s*gas/i, /\bgas\b/i]];
const UTILPAPER = /no\.?\s*ak(aun|aim)|account\s*(no|number)|no\.?\s*invois|\bbil\s*(elektrik|air|semasa|anda)\b|current\s*(bill|charges)|caj\s*semasa|tunggakan|bill\s*(date|statement)|tarikh\s*bil|tempoh\s*bil|kwh/i;
const utility = (text, head) => UTILPAPER.test(text) && !/\b(qty|kuantiti)\b/i.test(text) ? UTIL.find(u => u[1].test(head)) || UTIL.find(u => u[1].test(text.replace(/\n/g, '  ')) && /\bbil\b|\bbill\b|kwh/i.test(text) && /account|akaun|invois|invoice/i.test(text)) : null;

const title = s => s.replace(/\s+/g, ' ').trim().replace(/[A-Za-z][A-Za-z']*/g, w => w === w.toUpperCase() && w.length > 1 && !/^(LED|DC|AC|TV|KFC|DIY|PVC|USB|KL|II|III|UHT)$/.test(w) && /[AEIOUY]/.test(w) || /^(SDN|BHD)$/.test(w) ? w[0] + w.slice(1).toLowerCase() : w);

const rowsOf = r => { // boxes on one printed line, allowing for a tilted photo
  const L = r.lines.filter(l => l.text).map(l => ({ ...l, x0: l.cx - l.w / 2, x1: l.cx + l.w / 2 })).sort((a, b) => a.cy - b.cy), rows = [];
  const ang = L.filter(l => l.w > l.h * 5).map(l => l.a).sort((a, b) => a - b), tilt = Math.tan(ang[ang.length >> 1] || 0);
  for (const l of L) l.y = l.cy - tilt * l.cx;
  L.sort((a, b) => a.y - b.y);
  for (const l of L) {
    let best = null, d = 1e9;
    for (const row of rows.slice(-6)) { if (row.some(o => Math.min(o.x1, l.x1) - Math.max(o.x0, l.x0) > .3 * Math.min(o.w, l.w))) continue; const near = row.reduce((a, b) => Math.abs(b.cx - l.cx) < Math.abs(a.cx - l.cx) ? b : a), g = Math.abs(near.y - l.y); if (g < .55 * Math.min(near.h, l.h) + .1 * Math.max(near.h, l.h) && g < d) { d = g; best = row; } }
    best ? best.push(l) : rows.push([l]);
  }
  for (const row of rows) { row.sort((a, b) => a.x0 - b.x0); row.y = row.reduce((s, l) => s + l.y, 0) / row.length; row.text = row.map(l => l.text).join('  '); }
  return rows.sort((a, b) => a.y - b.y);
};
const cells = row => row.flatMap(l => { // split "2 13.00 26.00" or "Milk 1L 7.50" into words and numbers
  if (money(l.text) != null) return [{ ...l, n: money(l.text) }];
  const out = [], parts = l.text.split(/\s+/), tail = []; while (parts.length > 1 && money(parts[parts.length - 1]) != null && !/^(x|@)$/i.test(parts[parts.length - 2])) tail.unshift(parts.pop());
  if (/^(RM|MYR)$/i.test(parts[parts.length - 1]) && tail.length) parts.pop();
  const cw = l.w / Math.max(1, l.text.length); if (parts.length) out.push({ ...l, text: parts.join(' '), x1: l.x0 + cw * parts.join(' ').length });
  let x = l.x1; for (const t of [...tail].reverse()) { out.push({ ...l, text: t, n: money(t), x1: x, x0: x - cw * t.length }); x -= cw * (t.length + 1); } return out.sort((a, b) => a.x0 - b.x0); });

const dates = (text, today) => { const out = [], add = (y, m, d) => { y = +y; if (y < 100) y += 2000; m = +m; d = +d; const t = new Date(y, m - 1, d); if (y > 2000 && y < 2100 && t.getMonth() === m - 1 && t.getDate() === d) out.push(`${y}-${pad(m)}-${pad(d)}`); };
  for (const m of text.matchAll(/(?<!\d)(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/g)) add(m[1], m[2], m[3]);
  for (const m of text.matchAll(/(?<![\d./-])(\d{1,2})\s?[-/.]\s?(\d{1,2})\s?[-/.]\s?(\d{4}|\d{2})(?![\d./-]*\d{3})/g)) { const n = out.length; add(m[3], m[2], m[1]); if (out.length === n) { add(m[3], m[1], m[2]); if (out.length === n) add(m[1], m[2], m[3]); } }
  for (const m of text.matchAll(/(\d{1,2})[\s-]*([A-Za-z]{3})[a-z]*[\s,'-]*(\d{4}|\d{2})\b/g)) { const k = m[2].toLowerCase(), i = Math.max(MON.indexOf(k), MONE.indexOf(k)); if (i >= 0) add(m[3], i + 1, m[1]); }
  return out.map(d => ({ d, gap: Math.round((Date.parse(today) - Date.parse(d)) / 864e5) })); };

const parseBill = (pages, { today, past = [], mine = [] }) => {
  const rows = pages.flatMap((p, i) => rowsOf(p).map(r => (r.page = i, r))), all = rows.map(r => r.text).join('\n');
  const out = { shop: '', date: null, bill_no: '', payment: '', currency: /\bSGD\b|S\$/.test(all) ? 'SGD' : /\bUSD\b|US\$/.test(all) ? 'USD' : 'RM', total: null, items: [], adjustments: [], tags: [], notes: '' };

  // table heading, items, totals
  const isHead = r => { const t = r.map(l => l.text).filter(t => !/:\s*\d|\d{4}/.test(t)).join('  '); return /\b(qty|quantity|kuantiti)\b/i.test(t) && /price|amount|amt|total|harga|jumlah|description|item|u\/p/i.test(t) || /\b(item|description|perihal|particulars?)\b/i.test(t) && /\b(amount|amt|price|harga|jumlah|total)\b/i.test(t); };
  const letters = s => (s.replace(/\b(rm|myr|x|pcs?|unit|kg|ea)\b/gi, '').match(/\p{L}/gu) || []).length;
  let hi = rows.findIndex(r => isHead(r) && money(r.at(-1).text) == null), right = Infinity, qx = null;
  if (hi >= 0) { const h = rows[hi]; let i = hi; // the heading can be split over two close rows
    const near = rows.filter(r => r.page === h.page && (r === h || Math.abs(r.y - h.y) < h[0].h * .9 && !cells(r).some(c => c.n != null))); const hs = near.flat().filter(l => /item|desc|qty|quant|price|disc|am(oun)?t|total|remark|harga|jumlah|^no\b|u\/|code/i.test(l.text) && !/\d{3,}/.test(l.text));
    right = Math.max(...hs.map(l => l.x1)) + 30; for (const r of near) i = Math.max(i, rows.indexOf(r)); hi = i;
    const q = hs.find(l => /qty|quant|kuant/i.test(l.text)); if (q) { const at = q.text.search(/qty|quant|kuant/i); qx = q.x0 + q.w * (at + 1.5) / q.text.length; } }
  const inside = r => r.filter(l => l.x0 < right || r.page !== rows[hi]?.page);
  const isStop = r => inside(r).some(l => STOP.test(l.text) && letters(l.text) < 40 && !/^\s*\d+[.)]/.test(l.text));
  let from = hi + 1;
  if (hi < 0) { // no heading: items start after the shop's details
    const firstMoney = rows.findIndex(r => cells(r).some(c => c.n != null) && !META.test(r.text)); from = firstMoney < 0 ? rows.length : firstMoney;
    if (rows[from] && letters(rows[from].text) < 3) for (let k = 0; k < 3 && from > 1 && letters(rows[from - 1].text) > 1 && !META.test(rows[from - 1].text) && !dates(rows[from - 1].text, today).length; k++) from--; }
  let to = rows.findIndex((r, i) => i >= from && isStop(r) && (cells(inside(r)).some(c => c.n != null) || rows.slice(i, i + 2).some(q => cells(q).some(c => c.n != null)))); if (to < 0) to = rows.length;
  { let seen = false; for (let i = from; i < to; i++) { const r = inside(rows[i]), m = cells(r).some(c => c.n != null); if (seen && payLine(r.map(l => l.text).join(' '))) { to = i; break; } if (m) seen = true; } }

  const zone = rows.slice(from, to).map(r => { const cs = cells(inside(r)); const nums = cs.filter(c => c.n != null); const amount = nums.at(-1); return { cs, nums, amount, y: r.y, h: r[0]?.h || 30, text: cs.filter(c => c.n == null).map(c => c.text).join(' ').trim() }; }).filter(r => r.cs.length);
  const INDEX = /^(\d{1,3})\s*[.)]\s*(?=\D|$)|^(\d{1,3})$/, own = zone.filter(r => r.amount && letters(r.text) > 2).length, priced = zone.filter(r => r.amount).length;
  const indexed = zone.filter(r => { const m = /^(\d{1,3})\s*[.)]?(\s|$|\D)/.exec(r.text); return m; }).map(r => parseInt(r.text)).join(',').includes('1,2') || zone.some(r => /^1\s*[.)]/.test(r.text)) || (priced === 1 && /^1\s/.test(zone[0]?.text || ''));
  if (indexed) for (let k = 1, n = 1, above = false; k < zone.length; k++) { // tilted photo: the amount can land just above its numbered line
    const r = zone[k], up = zone[k - 1], first = z => parseInt((/^(\d{1,3})(\s*[.)]|\s|$)/.exec(z.text) || [])[1]);
    if (first(up) === n) n++;
    if (first(r) === n && !r.amount && letters(r.text) > 1 && up.amount && first(up) !== n - 1 && (n === 1 || above) && r.y - up.y < 1.5 * Math.max(r.h, up.h)) { above = true; const loose = c => c.n != null || letters(c.text) < 1; r.cs = [...r.cs, ...up.cs.filter(loose)]; r.nums = up.nums; r.amount = up.amount; up.cs = up.cs.filter(c => !loose(c)); up.nums = []; up.amount = null; up.text = up.cs.map(c => c.text).join(' ').trim(); if (n === 1) { r.text += ' ' + up.text; up.text = ''; } } }
  let cur = null, pend = [], seq = 1; const items = []; const start = () => (cur = { words: [], qty: null, amount: null }, items.push(cur), cur);
  for (const r of zone) {
    let t = r.text, fresh = false;
    if (indexed && !/^\d+\s*(pcs?|unit)?\s*[x@*]\s*/i.test(t)) { const m = /^(\d{1,3})(\s*[.)]\s*|\s+|$)/.exec(t); if (m && +m[1] === seq && (letters(t) > 2 || /[.)]/.test(m[2]))) { fresh = true; seq++; t = t.slice(m[0].length); } else if (m && +m[1] === seq && r.amount) { fresh = true; seq++; t = t.slice(m[0].length); } }
    const code = letters(t) < 3;
    let qty = null; const am = r.amount?.n;
    if (r.amount) {
      const prices = r.nums.slice(0, -1).map(c => c.n), ints = r.cs.filter(c => c.n == null).flatMap(c => c.text.split(/\s+/).filter(w => /^\d{1,4}(\.\d{1,3})?$/.test(w)).map(w => ({ v: Number(w), x: (c.x0 + c.x1) / 2, w }))), x = /(\d+(?:\.\d+)?)\s*(?:pcs?|unit|kg|ea)?\s*[x@*]\s*(?:RM)?\s*(\d+(?:[.,]\d{2}))/i.exec(r.cs.map(c => c.text).join(' '));
      if (x && Math.abs(cents(x[1] * Number(x[2].replace(',', '.'))) - cents(am)) < 3) { qty = +x[1]; t = t.replace(x[0], '').replace(/\d+\s*[x@*]\s*$/i, ''); }
      if (qty == null) { const f = ints.find(i => i.v > 0 && prices.some(p => Math.abs(cents(i.v * p) - cents(am)) < 3)); if (f) { qty = f.v; t = t.replace(new RegExp('(^|\\s)' + f.w.replace('.', '\\.') + '(?=\\s|$)(?!.*\\s' + f.w.replace('.', '\\.') + '(\\s|$))'), ' '); } }
      if (qty == null && qx != null) { const f = ints.find(i => Math.abs(i.x - qx) < 60); if (f) { qty = f.v; t = t.replace(new RegExp('\\s' + f.w + '\\s*$'), ''); } }
      if (qty == null && prices.length && prices.at(-1) > 0) { const q = am / prices.at(-1); if (q >= 1 && Math.abs(q - Math.round(q)) < .001) qty = Math.round(q); }
      if (qty == null) { const m = /^(\d{1,2})\s*x?\s+(?=\p{L})/iu.exec(t); if (m && !indexed) { qty = +m[1]; t = t.slice(m[0].length); } }
    } else { const x = /^\s*(\d+(?:\.\d+)?)\s*(?:pcs?|unit|kg|ea)?\s*[x@*]\s*(?:RM)?\s*(\d+[.,]\d{2})/i.exec(r.text); if (x) { if (cur && cur.amount != null && Math.abs(cents(x[1] * Number(x[2].replace(',', '.'))) - cents(cur.amount)) < 3) cur.qty = +x[1]; continue; } }
    t = t.replace(/^[\s^*#]+|[\s:]+$/g, '').replace(/\s*\^\s*/g, ' ').replace(/\d+\s*(year|yr|month|mth|tahun|bulan)s?.{0,12}(warranty|waranti)|^[A-Z]{2}\d{2}\s*-\s*\d+$/gi, '').replace(/^\d{6,14}\s*|\s\d+\s*[x@*]$/i, '').trim();
    const good = letters(t) > 1 && !/^rem\S{1,5}:?$/i.test(t) ? t : '';
    if (fresh) start();
    if (r.amount) {
      if (/^(less|disc)/i.test(t) || am < 0) { if (cur) { out.adjustments.push({ label: 'Discount', amount: -Math.abs(am) }); continue; } }
      if (indexed ? !cur || cur.amount != null && !fresh : true) { if (!(indexed && fresh)) { if (own * 2 < priced || !good) { const words = pend; pend = []; start(); cur.words.push(...words); } else { if (pend.length && !cur) pend = []; start(); } } }
      if (good && !(code && cur.words.length)) cur.words.push(good); cur.amount = am; cur.qty = qty;
    } else if (good) { if (indexed) cur?.words.push(good); else if (own * 2 >= priced || /^[-+*]/.test(good)) cur && !META.test(good) && cur.words.push(good); else pend.push(good); }
  }
  out.items = items.filter(i => i.amount).map(i => ({ name: title(i.words.join(' ').replace(/(\s\d{1,3})?\s\d{1,3},\d{1,2}[.,]\d{2}(?=\s|$)/g, '')).slice(0, 200) || 'Item not readable', qty: i.qty, unit: '', amount: i.amount, warranty_until: null }));

  // totals: value nearest to the right of its label
  const valued = []; rows.forEach((r, i) => { if (i < Math.max(from - 1, 0) && hi >= 0) return; const cs = cells(r); cs.forEach((c, k) => { if (c.n != null) return; let v = cs.slice(k + 1).find(o => o.n != null); if (cs.slice(k + 1).some(o => o.n == null && (letters(o.text) > 2) && o.x0 < (v?.x0 ?? 0))) v = null; if (!v) { const m = /(-?\d[\d,]*\.\d{2})\s*$/.exec(c.text); if (m) v = { n: money(m[1]) }; } if (v) valued.push({ label: c.text, n: v.n, i }); }); });
  for (const re of TOTAL) { const c = valued.filter(v => v.i >= to - 1 && re.test(v.label) && !NOTOTAL.test(v.label) && v.n > 0); if (c.length) { const count = n => c.filter(v => v.n === n).length; out.total = c.reduce((a, b) => count(b.n) > count(a.n) || count(b.n) === count(a.n) && b.n > a.n ? b : a).n; break; } }
  const listed = a => cents(a.reduce((s, i) => s + i.amount, 0)); if (out.total != null && out.items.length > 1 && listed(out.items) === 2 * cents(out.total)) { const l = out.items, n = l.length / 2, k = l.findLastIndex(i => cents(i.amount) === cents(out.total)), bad = l.findIndex(i => cents(i.amount) === cents(out.total) && i.name === 'Item not readable'); if (n % 1 === 0 && l.slice(0, n).every((i, x) => cents(i.amount) === cents(l[n + x].amount))) out.items = l[0].name === 'Item not readable' && n === 1 ? l.slice(1) : l.slice(0, n); else if (k >= 0) out.items = l.filter((_, i) => i !== (bad >= 0 ? bad : k)); }
  let sum = cents(out.items.reduce((s, i) => s + i.amount, 0)), cand = [...out.adjustments]; out.adjustments = [];
  valued.filter(v => v.i >= to).forEach(v => { if (NOTOTAL.test(v.label) && /sub/i.test(v.label) || /\btotal\b/i.test(v.label) || !v.n) return; const a = ADJ.find(([re]) => re.test(v.label)); if (a && !cand.some(c => c.label === a[1] && Math.abs(c.amount) === Math.abs(v.n))) cand.push({ label: a[1], amount: a[1] === 'Discount' ? -Math.abs(v.n) : v.n }); });
  // no total printed, but the amount paid is exactly what the items add up to
  if (out.total == null && out.items.length && valued.some(v => v.i >= to && cents(v.n) === sum && payLine(rows[v.i].text))) out.total = sum / 100;
  if (out.total == null && out.items.length) out.notes = 'The total was not readable on the photo.';
  const c = cand.slice(0, 8); let pick = null;
  // the line amount was not read and the price of one piece took its place: multiply, but only when that makes the bill add up exactly
  if (out.total != null) { const sums = Array.from({ length: 1 << c.length }, (_, m) => c.reduce((t, a, k) => t + (m >> k & 1 ? cents(a.amount) : 0), 0)), fits = s => sums.some(x => s + x === cents(out.total)), many = out.items.filter(i => i.qty > 1).slice(0, 6), more = i => cents(i.qty * i.amount) - cents(i.amount);
    if (!fits(sum)) for (let m = 1; m < 1 << many.length; m++) { const set = many.filter((_, k) => m >> k & 1), s = sum + set.reduce((t, i) => t + more(i), 0); if (fits(s)) { for (const i of set) i.amount = cents(i.qty * i.amount) / 100; sum = s; break; } } }
  for (let m = 0; m < 1 << c.length && out.total != null; m++) { const s = c.filter((_, k) => m >> k & 1); if (sum + s.reduce((t, a) => t + cents(a.amount), 0) === cents(out.total) && (!pick || s.length < pick.length)) pick = s; }
  if (!pick) for (let m = 0; m < 1 << c.length && out.total != null; m++) { const s = c.map((a, k) => m >> k & 1 && a.label === 'Rounding' ? { ...a, amount: -a.amount } : a); if (sum + s.reduce((t, a) => t + cents(a.amount), 0) === cents(out.total)) { pick = s; break; } }
  const subsets = !pick && out.total != null && out.items.length ? Array.from({ length: 1 << c.length }, (_, m) => c.filter((_, k) => m >> k & 1)).sort((a, b) => a.length - b.length) : [], left = s => cents(out.total) - sum - s.reduce((t, a) => t + cents(a.amount), 0);
  // a charge with another name (packing, tips, parking), kept only when it makes the bill add up exactly
  const extra = valued.filter(v => v.i >= to && v.n > 0 && letters(v.label) > 2 && !ADJ.some(([re]) => re.test(v.label)) && !/total|amount|amt|jumlah|cash|tunai|change|baki|balance|paid|pay|tender|receiv|visa|master|card|debit|credit|sav|point|excl|incl|taxable|qty|price|deposit|wallet|\btng\b/i.test(v.label));
  for (const s of subsets) { const g = left(s), e = g > 0 && extra.find(v => cents(v.n) === g); if (e) { pick = [...s, { label: title(e.label.replace(/[\s:]+$/, '')).slice(0, 80), amount: e.n }]; break; } }
  // cash bills in RM are rounded to 5 sen, often without printing it
  if (!pick && out.currency === 'RM' && cents(out.total) % 5 === 0) for (const s of subsets) { const g = left(s); if (g && Math.abs(g) <= 2) { pick = [...s, { label: 'Rounding', amount: g / 100 }]; break; } }
  out.adjustments = pick || c.filter(a => a.label !== 'SST' && a.label !== 'GST');

  // shop: the biggest heading near the top
  const head = rows.slice(0, hi >= 0 ? hi : Math.max(4, Math.min(from, 12))).filter(r => r.page === 0), hmax = Math.max(1, ...head.map(r => Math.max(...r.map(l => l.h))));
  const names = head.flatMap((r, i) => r.map(l => { const t = l.text; if (letters(t) < 3 || /^(tax\s*)?(invoice|receipt|sales order|cash bill|customer copy|resit|official|welcome|thank)/i.test(t)) return null; return { t, y: r.y, l, s: l.h / Math.max(20, hmax) * 2 + (/sdn|bhd|enterprise|trading|restau?rant|restoran|mart|store|kedai|pharmacy|farmasi|hardware|cafe|electric/i.test(t) ? 1.2 : 0) + (i < 3 ? .8 : i < 6 ? .3 : 0) - (META.test(t) ? 2 : 0) - (/\d{4,}/.test(t) ? 1 : 0) - (/bank/i.test(t) ? 1 : 0) }; }).filter(Boolean)).sort((a, b) => b.s - a.s);
  if (names[0]?.s > .8) out.shop = title(names[0].t.replace(/\(?\b\d{6,}.*$/, '').trim());

  const util = utility(all, rows.slice(0, 8).map(r => r.text).join('  '));
  if (util) { const one = out.items.length === 1 ? out.items[0].amount : null, n = one && !out.adjustments.length ? one : out.total ?? one;
    out.items = n ? [{ name: util[0], qty: null, unit: '', amount: n, warranty_until: null }] : []; out.adjustments = []; out.util = util;
    if (util[0] === 'Electricity bill' && !/sabah\s*elec|sarawak\s*energy|\bsesb\b/i.test(all)) out.shop = 'Tenaga Nasional (TNB)'; else if (/^(bil|bill)\b/i.test(out.shop)) out.shop = ''; }
  const inv = util && /no\.?\s*invois\D{0,12}(\d{6,})/i.exec(all);

  const ds = rows.flatMap((r, i) => dates(r.text, today).map(d => ({ ...d, lab: /date|tarikh/i.test(r.text), i }))), okd = ds.filter(d => d.gap >= -1 && d.gap < 400);
  out.date = (okd.find(d => d.lab) || okd[0] || ds.find(d => d.gap >= -1))?.d || null;
  for (const r of rows) { for (const [k, l] of r.entries()) { const m = /\b(?:invoice|inv|bill|receipt|rcpt|resit|document|doc|order|trans(?:action)?|trx|ref(?:erence)?|slip|cash\s*bill)\.?\s*(?:no|num(?:ber)?|id|#)?\s*\.?\s*[:#.]?\s*(.*)$|^no\.?\s*:\s*(.*)$/i.exec(l.text); if (!m || !/no|num|#|:|id/i.test(l.text) || /table|phone|tel/i.test(l.text)) continue; const v = [(m[1] ?? m[2]) || '', r[k + 1]?.text || ''].map(s => s.replace(/^[:\s.]+/, '').split(/\s{1,}/)[0]).find(s => /\d{2,}/.test(s) && !dates(s, today).length); if (v) { out.bill_no = v; break; } } if (out.bill_no) break; }
  const pr = rows.find(r => /payment|bayaran|paid by/i.test(r.text) && PAY.some(([re]) => re.test(r.text)));
  out.payment = (PAY.find(([re]) => re.test(pr ? pr.text : all.replace(/online transfer can.*|cash\s*(back|bill|sale)/gi, ''))) || [])[1] || '';

  const w = /(\d{1,2})\s*-?\s*(year|yr|tahun|month|mth|bulan)s?\b[^\n]{0,25}(warranty|waranti|jaminan)|(?:warranty|waranti|jaminan)[^\n\d]{0,20}(\d{1,2})\s*-?\s*(year|yr|tahun|month|mth|bulan)/i.exec(all);
  if (w && out.date) { const n = +(w[1] || w[4]), yr = /y|tahun/i.test(w[2] || w[5]), d = new Date(+out.date.slice(0, 4) + (yr ? n : 0), +out.date.slice(5, 7) - 1 + (yr ? 0 : n), +out.date.slice(8)), s = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; if (out.items.length === 1) out.items[0].warranty_until = s; else out.notes = `The bill mentions a warranty of ${n} ${yr ? 'year' : 'month'}${n > 1 ? 's' : ''}. Add it to the right item.`; }

  // category: what this person chose before, then the item's words, then the kind of shop
  const key = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), before = new Map(), shops = {}; for (const b of past) for (const i of b.items || []) { before.set(key(i.name), i.category); if (key(b.shop || '') === key(out.shop)) shops[i.category] = (shops[i.category] || 0) + 1; }
  const usual = Object.entries(shops).sort((a, b) => b[1] - a[1])[0]?.[0], eat = EAT.test(out.shop), kind = SHOP.find(([re]) => re.test(out.shop))?.[1];
  for (const i of out.items) i.category = before.get(key(i.name)) || mine.find(c => key(c).length > 2 && key(i.name + ' ' + out.shop).includes(key(c))) || (mine.includes(usual) && shops[usual] * 2 > Object.values(shops).reduce((a, b) => a + b, 0) ? usual : '') || (eat ? usual || 'Other' : kind === 'Appliances' ? usual || kind : ['Sundry', 'Appliances', 'Groceries'].find(k => WORDS[k].test(i.name)) || usual || kind || 'Other');
  if (util) { const c = mine.find(c => util[2].test(c)) || mine.find(c => /utilit/i.test(c)); if (c) for (const i of out.items) i.category = c; else for (const i of out.items) i.category = usual || 'Other'; }
  const hay = out.shop + '\n' + out.items.map(i => i.name).join('\n'); if (inv) out.bill_no = inv[1]; out.tags = util ? ['utilities'] : TAGS.filter(([re], k) => (!eat || k < 2) && re.test(hay)).map(t => t[1]).slice(0, 4); delete out.util;
  return out;
};
root.parseBill = parseBill; root.billRows = rowsOf; if (typeof module !== 'undefined') module.exports = { parseBill, rowsOf };
})(typeof self !== 'undefined' ? self : globalThis);
