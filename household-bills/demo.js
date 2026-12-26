/* Ten made-up bills for the demo. Loaded only at ?demo, which has its own storage, apart from real bills. */
window.demoBills = () => {
  const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ago = (n, years = 0) => { const d = new Date(); d.setDate(d.getDate() - n); d.setFullYear(d.getFullYear() + years); return iso(d); };
  const G = 'Groceries', S = 'Sundry', A = 'Appliances', O = 'Other';
  // days ago, shop, paid by, bill number, items [name, category, qty, amount, warranty years], extras, tags
  return [
    [1, 'Sample Fresh Market', "Touch 'n Go", 'SFM-1042', [['Rice 5kg', G, 1, 32.9], ['Eggs, tray of 30', G, 1, 14.5], ['Fresh milk 1L', G, 3, 23.7]], [], ['fresh food']],
    [4, 'Sample Restaurant', 'DuitNow QR', 'T07-318', [['Nasi lemak set', O, 2, 25.8], ['Teh tarik', O, 2, 6.4]], [['Service charge', 3.22]], ['eating out']],
    [9, 'Sample Mini Mart', 'Cash', 'MM-5521', [['Dishwashing liquid 900ml', S, 2, 13.8], ['Laundry detergent 3kg', S, 1, 27.5], ['Tissue rolls, pack of 10', S, 1, 15.9]], [], ['cleaning']],
    [16, 'Sample Electrical Store', 'Visa card', 'SES-20871', [['Rice cooker 1.8L', A, 1, 169, 1]], [['Discount', -10]], ['kitchen']],
    [33, 'Sample Wet Market', 'Cash', '', [['Chicken 2kg', G, 1, 23.8], ['Fish 1kg', G, 1, 18], ['Vegetables', G, 4, 16.6]], [], ['fresh food']],
    [47, 'Sample Pharmacy', 'MyDebit card', 'PH-90315', [['Toothpaste twin pack', S, 1, 17.9], ['Shampoo 650ml', S, 1, 21.9]], [], ['toiletries']],
    [68, 'Sample Fan and Lighting', 'Mastercard', 'FL-3306', [['Ceiling fan 56 inch', A, 2, 518, 2], ['LED bulb 12W', A, 6, 47.4]], [], ['lighting and fans']],
    [95, 'Sample Fresh Market', 'Cash', 'SFM-0876', [['Cooking oil 5kg', G, 1, 31.5], ['Sugar 1kg', G, 2, 5.7], ['Coffee powder 500g', G, 1, 18.9]], [['Rounding', 0]], ['kitchen']],
    [124, 'Sample Hardware', 'Cash', 'HW-1187', [['Wall paint 5L', S, 1, 78], ['Paint brush set', S, 1, 12.5]], [], ['home repair']],
    [158, 'Sample Repair Service', 'Bank transfer', 'RS-0452', [['Air conditioner cleaning', O, 2, 200]], [], ['repair']]
  ].map(([d, shop, payment, bill_no, items, extra, tags], i) => {
    const date = ago(d), its = items.map(([name, category, qty, amount, w]) => ({ name, category, qty, unit: '', amount, warranty_until: w ? ago(d, w) : null })), adjustments = extra.filter(e => e[1]).map(([label, amount]) => ({ label, amount }));
    const total = Math.round([...its, ...adjustments].reduce((s, x) => s + x.amount * 100, 0)) / 100;
    return { id: 'demo-' + pad(i + 1), shop, date, bill_no, payment, currency: 'RM', total, items: its, adjustments, tags, notes: '', status: 'ok', error: '', created: date + 'T04:00:00.000Z', updated: date + 'T04:00:00.000Z', pdf: '' };
  });
};
/* a drawn receipt that stands in for the photo */
window.demoPhoto = b => new Promise(done => {
  const lines = [...b.items.map(i => [`${i.qty} x ${i.name}`, i.amount]), ...b.adjustments.map(a => [a.label, a.amount])], c = document.createElement('canvas'), W = c.width = 900, H = c.height = 560 + lines.length * 62, x = c.getContext('2d');
  const t = (s, X, Y, f, al = 'left') => { x.font = f; x.textAlign = al; x.fillText(s, X, Y); }, F = 'ui-monospace,Menlo,"Courier New",monospace', cut = y => { x.setLineDash([10, 8]); x.beginPath(); x.moveTo(110, y); x.lineTo(W - 110, y); x.stroke(); };
  x.fillStyle = '#75665a'; x.fillRect(0, 0, W, H); x.translate(W / 2, H / 2); x.rotate(-.012); x.translate(-W / 2, -H / 2);
  x.fillStyle = '#fdfcf8'; x.fillRect(60, 45, W - 120, H - 90); x.fillStyle = '#2b2b2b'; x.strokeStyle = '#8a8a8a'; x.lineWidth = 2;
  t(b.shop.toUpperCase(), W / 2, 125, `700 38px ${F}`, 'center'); t('MADE-UP BILL FOR THE DEMO', W / 2, 168, `24px ${F}`, 'center');
  t('Date: ' + b.date.split('-').reverse().join('/'), 110, 235, `28px ${F}`); t(b.bill_no ? 'No: ' + b.bill_no : '', W - 110, 235, `28px ${F}`, 'right'); cut(265);
  lines.forEach(([n, a], i) => { t(n, 110, 325 + i * 62, `28px ${F}`); t(a.toFixed(2), W - 110, 325 + i * 62, `28px ${F}`, 'right'); });
  const y = 325 + lines.length * 62; cut(y - 25); t('TOTAL RM', 110, y + 35, `700 38px ${F}`); t(b.total.toFixed(2), W - 110, y + 35, `700 38px ${F}`, 'right'); t('Paid by ' + b.payment, 110, y + 95, `28px ${F}`);
  c.toBlob(done, 'image/jpeg', .85);
});
