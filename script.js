const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let bills = JSON.parse(localStorage.getItem('billbook-bills') || '[]');
let billNo = bills.length ? Math.max(...bills.map((b) => b.no)) + 1 : 1001;

function addRow(name = '', qty = 1, rate = '') {
  const row = document.createElement('div');
  row.className = 'item-row';
  row.innerHTML = `
    <input class="i-name" placeholder="Item name" value="${esc(name)}">
    <input class="i-qty" type="number" min="1" step="1" value="${qty}" aria-label="Quantity">
    <input class="i-rate" type="number" min="0" step="0.01" placeholder="Rate ₹" value="${rate}" aria-label="Rate">
    <button class="del" title="Remove item">✕</button>`;
  row.querySelector('.del').onclick = () => { row.remove(); update(); };
  row.addEventListener('input', update);
  $('itemRows').appendChild(row);
}
function collect() {
  const items = [...document.querySelectorAll('.item-row')].map((r) => ({
    name: r.querySelector('.i-name').value.trim(),
    qty: Math.max(0, +r.querySelector('.i-qty').value || 0),
    rate: Math.max(0, +r.querySelector('.i-rate').value || 0)
  })).filter((i) => i.name || i.rate > 0);
  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const gstRate = Math.min(100, Math.max(0, +$('gstRate').value || 0));
  const gst = subtotal * gstRate / 100;
  const discount = Math.min(subtotal + gst, Math.max(0, +$('discount').value || 0));
  return {
    no: billNo, shop: $('shopName').value.trim() || 'My Store',
    customer: $('customer').value.trim(), date: $('billDate').value,
    gstRate, discount, items, subtotal, gst, total: subtotal + gst - discount
  };
}
function update() {
  const b = collect();
  $('invShop').textContent = b.shop;
  $('invNo').textContent = b.no;
  $('invDate').textContent = b.date
    ? new Date(b.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  $('invCustomer').textContent = b.customer || 'Walk-in customer';
  $('invItems').innerHTML = b.items.length ? b.items.map((i, idx) => `
    <tr><td>${idx + 1}</td><td>${esc(i.name || 'Item')}</td><td>${i.qty}</td>
    <td>${money(i.rate)}</td><td>${money(i.qty * i.rate)}</td></tr>`).join('')
    : '<tr><td colspan="5" style="text-align:center;color:#7a6f5f">Add items to see them here</td></tr>';
  $('tSub').textContent = money(b.subtotal);
  $('tGstLabel').textContent = `GST (${b.gstRate}%)`;
  $('tGst').textContent = money(b.gst);
  $('tDisc').textContent = '− ' + money(b.discount);
  $('tGrand').textContent = money(b.total);
}
function renderSaved() {
  $('savedList').innerHTML = bills.length ? bills.slice().reverse().map((b) => `
    <li><div><strong>#${b.no} · ${esc(b.customer || 'Walk-in')}</strong>
      <small>${b.date} · ${money(b.total)}</small></div>
      <div><button class="load" data-load="${b.no}">Open</button>
      <button class="del-bill" data-del="${b.no}">Delete</button></div></li>`).join('')
    : '<li class="none">No saved bills yet</li>';
}
function loadBill(b) {
  billNo = b.no;
  $('shopName').value = b.shop; $('customer').value = b.customer;
  $('billDate').value = b.date; $('gstRate').value = b.gstRate; $('discount').value = b.discount;
  $('itemRows').innerHTML = '';
  (b.items.length ? b.items : [{}]).forEach((i) => addRow(i.name || '', i.qty || 1, i.rate || ''));
  update();
}
$('addItemBtn').onclick = () => { addRow(); update(); };
['shopName', 'customer', 'billDate', 'gstRate', 'discount'].forEach((id) => $(id).addEventListener('input', update));
$('saveBtn').onclick = () => {
  const b = collect();
  if (!b.items.length) { alert('Add at least one item before saving.'); return; }
  bills = bills.filter((x) => x.no !== b.no);
  bills.push(b);
  localStorage.setItem('billbook-bills', JSON.stringify(bills));
  renderSaved();
  alert(`Bill #${b.no} saved.`);
};
$('newBillBtn').onclick = () => {
  billNo = bills.length ? Math.max(...bills.map((b) => b.no)) + 1 : 1001;
  $('customer').value = ''; $('discount').value = 0;
  $('billDate').value = new Date().toISOString().slice(0, 10);
  $('itemRows').innerHTML = ''; addRow(); update();
};
$('printBtn').onclick = () => window.print();
$('savedList').addEventListener('click', (e) => {
  const load = e.target.closest('[data-load]'), del = e.target.closest('[data-del]');
  if (load) loadBill(bills.find((b) => b.no === +load.dataset.load));
  if (del && confirm('Delete this saved bill?')) {
    bills = bills.filter((b) => b.no !== +del.dataset.del);
    localStorage.setItem('billbook-bills', JSON.stringify(bills));
    renderSaved();
  }
});
$('billDate').value = new Date().toISOString().slice(0, 10);
addRow('Notebook A4', 2, 85);
addRow('Gel Pen (pack of 5)', 1, 120);
update(); renderSaved();
