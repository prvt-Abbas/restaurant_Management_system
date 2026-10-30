// FIX: when served by the backend on :5000 use relative /api (no CORS/port issue).
// When served on another port (e.g. Live Server :3000) use localhost:5000.
const API = (window.location.port === '5000' ? '' : 'http://localhost:5000') + '/api';
const fmt = n => 'Rs ' + Number(n || 0).toLocaleString('en-PK');

let menu = [], categories = [], tables = [], orders = [], cart = {}, activeCategory = 'All';

// Demo data shown only if the backend is not running yet, so you can see the UI instantly
const DEMO_MENU = [
  { id: 1, name: 'Chicken Karahi', description: 'Traditional desi karahi', price: 1450, category: 'Main Course', is_available: 1 },
  { id: 2, name: 'Chicken Biryani', description: 'Basmati biryani with raita', price: 550, category: 'Main Course', is_available: 1 },
  { id: 3, name: 'Zinger Burger', description: 'Crispy zinger with fries', price: 750, category: 'Burgers & Fast Food', is_available: 1 },
  { id: 4, name: 'Chocolate Lava Cake', description: 'Warm cake, molten chocolate', price: 500, category: 'Desserts', is_available: 1 },
  { id: 5, name: 'Mint Margarita', description: 'Fresh mint, lemon and soda', price: 300, category: 'Drinks', is_available: 1 },
];

async function api(path, opts) {
  const r = await fetch(API + path, opts);
  if (!r.ok) { let msg = await r.text(); try { msg = JSON.parse(msg).error || msg; } catch {} throw new Error(msg); }
  return r.json();
}

function showTab(name) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  document.getElementById('pageTitle').textContent = name[0].toUpperCase() + name.slice(1).replace('neworder', 'New Order');
}
document.querySelectorAll('.nav-btn').forEach(b => b.onclick = () => showTab(b.dataset.tab));

function renderMenu() {
  const q = (document.getElementById('searchInput').value || '').toLowerCase();
  const list = menu.filter(m =>
    (activeCategory === 'All' || m.category === activeCategory) &&
    m.name.toLowerCase().includes(q));
  document.getElementById('menuGrid').innerHTML = list.map(m => `
    <div class="menu-card">
      <h3>${m.name}</h3>
      <p class="muted">${m.description || ''}</p>
      <p><span class="price">${fmt(m.price)}</span> · ${m.category}</p>
      <button class="primary" onclick="addToCart(${m.id})">+ Add to Order</button>
      <button onclick="toggleAvail(${m.id})">${m.is_available ? 'Mark Sold Out' : 'Mark Available'}</button>
      <button onclick="deleteItem(${m.id})">🗑️</button>
    </div>`).join('') || '<p class="muted">No items found.</p>';

  document.getElementById('orderMenu').innerHTML = menu.filter(m => m.is_available).map(m => `
    <div class="menu-card"><h3>${m.name}</h3><p class="price">${fmt(m.price)}</p>
    <button class="primary" onclick="addToCart(${m.id})">+ Add</button></div>`).join('');
}
function renderFilters() {
  const cats = ['All', ...new Set(menu.map(m => m.category))];
  document.getElementById('categoryFilters').innerHTML = cats.map(c =>
    `<button class="${c === activeCategory ? 'active' : ''}" onclick="setCategory('${c}')">${c}</button>`).join('');
  document.getElementById('categorySelect').innerHTML = categories.map(c =>
    `<option value="${c.id}">${c.name}</option>`).join('');
}
function setCategory(c) { activeCategory = c; renderFilters(); renderMenu(); }
document.getElementById('searchInput').oninput = renderMenu;

function addToCart(id) { cart[id] = (cart[id] || 0) + 1; renderCart(); showTab('neworder'); }
function renderCart() {
  let total = 0;
  document.getElementById('cartList').innerHTML = Object.entries(cart).map(([id, qty]) => {
    const m = menu.find(x => x.id == id); if (!m) return '';
    total += m.price * qty;
    return `<li>${m.name} × ${qty} — ${fmt(m.price * qty)} <button onclick="cart[${id}]--; if(cart[${id}]<=0) delete cart[${id}]; renderCart()">−</button></li>`;
  }).join('') || '<li class="muted">Cart is empty. Add items from Menu.</li>';
  document.getElementById('cartTotal').textContent = fmt(total);
}

async function loadAll() {
  try {
    const [m, c, t] = await Promise.all([api('/menu'), api('/menu/categories'), api('/tables')]);
    menu = m; categories = c; tables = t;
    document.getElementById('apiStatus').textContent = '✅ Connected to backend (port 5000)';
    try {
      const d = await api('/dashboard');
      document.getElementById('statSales').textContent = fmt(d.today_sales);
      document.getElementById('statOrders').textContent = d.today_orders;
      document.getElementById('statActive').textContent = d.active_orders;
      document.getElementById('statMenu').textContent = d.menu_items;
      document.getElementById('topItems').innerHTML = d.topItems.map(x => `<li>${x.name} — ${x.sold} sold</li>`).join('') || '<li>No sales yet</li>';
      document.getElementById('lowStock').innerHTML = d.lowStock.map(x => `<li>${x.name}: ${x.quantity} ${x.unit} left</li>`).join('') || '<li>All stock OK</li>';
    } catch {}
  } catch {
    menu = DEMO_MENU; categories = [{ id: 1, name: 'Main Course' }, { id: 2, name: 'Burgers & Fast Food' }];
    tables = [1, 2, 3, 4, 5, 6].map(n => ({ id: n, table_number: n, seats: 4, status: 'available' }));
    document.getElementById('apiStatus').textContent = '⚠️ Demo mode: backend not reachable at ' + API + '. Start the backend (npm start in backend/) and refresh. Demo data below is NOT saved to MySQL.';
    document.getElementById('statMenu').textContent = menu.length;
  }
  renderFilters(); renderMenu(); renderCart();
  document.getElementById('orderTable').innerHTML = tables.map(t =>
    `<option value="${t.id}">Table ${t.table_number} (${t.seats} seats)</option>`).join('');
  document.getElementById('tablesGrid').innerHTML = tables.map(t => `
    <div class="table-card ${t.status}" onclick="cycleTable(${t.id}, '${t.status}')">
      <h3>Table ${t.table_number}</h3><p>${t.seats} seats</p><strong>${t.status}</strong></div>`).join('');
  loadOrders();
}

async function loadOrders() {
  try {
    orders = await api('/orders');
  } catch { orders = []; }
  document.getElementById('ordersList').innerHTML = orders.map(o => `
    <div class="order-card">
      <div><strong>Order #${o.id}</strong> · Table ${o.table_number || '-'} · ${o.order_type} · ${o.customer_name}
      <br><span class="muted">${(o.items || []).map(i => `${i.name} × ${i.quantity}`).join(', ')}</span>
      <br><strong>${fmt(o.total_amount)}</strong></div>
      <div>
        <span class="pill ${o.status}">${o.status}</span><br><br>
        <select onchange="changeStatus(${o.id}, this.value)">
          ${['pending', 'preparing', 'ready', 'served', 'completed', 'cancelled'].map(s =>
            `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <button class="btn-primary" onclick="payOrder(${o.id}, ${o.total_amount})">Pay & Complete</button>
      </div>
    </div>`).join('') || '<p class="muted">No orders yet. Create one in New Order.</p>';
}

async function changeStatus(id, status) { try { await api(`/orders/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); loadOrders(); } catch (e) { alert(e.message); } }
async function payOrder(id, amount) { try { await api(`/orders/${id}/payment`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ method: 'cash', amount }) }); loadOrders(); loadAll(); } catch (e) { alert('Start the backend first, then pay. ' + e.message); } }
async function toggleAvail(id) { try { await api(`/menu/${id}/availability`, { method: 'PUT' }); loadAll(); } catch { alert('Start backend to change availability.'); } }
async function deleteItem(id) { if (!confirm('Delete this item?')) return; try { await api(`/menu/${id}`, { method: 'DELETE' }); loadAll(); } catch { alert('Start backend to delete.'); } }
async function cycleTable(id, status) {
  const next = { available: 'occupied', occupied: 'reserved', reserved: 'available' }[status] || 'available';
  try { await api(`/tables/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) }); loadAll(); } catch { alert('Start backend to change table status.'); }
}

document.getElementById('placeOrderBtn').onclick = async () => {
  const items = Object.entries(cart).map(([menu_item_id, quantity]) => ({ menu_item_id: Number(menu_item_id), quantity }));
  if (!items.length) return alert('Add at least one item.');
  try {
    const r = await api('/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ table_id: Number(document.getElementById('orderTable').value), order_type: document.getElementById('orderType').value, customer_name: document.getElementById('customerName').value || 'Walk-in', items }) });
    document.getElementById('orderMsg').textContent = `✅ Order #${r.id} placed! Total ${fmt(r.total_amount)}`;
    cart = {}; renderCart(); loadAll(); showTab('orders');
  } catch (e) { alert('Start the backend first (see README). ' + e.message); }
};

document.getElementById('addItemForm').onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    await api('/menu', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category_id: Number(f.get('category_id')), name: f.get('name'), description: f.get('description'), price: Number(f.get('price')) }) });
    e.target.reset(); loadAll();
  } catch (err) { alert('Start backend to add items. ' + err.message); }
};

document.getElementById('loginBtn').onclick = async () => {
  try {
    const u = await api('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: document.getElementById('loginEmail').value, password: document.getElementById('loginPass').value }) });
    document.getElementById('loginMsg').textContent = `✅ Welcome, ${u.name} (${u.role})`;
  } catch (e) { document.getElementById('loginMsg').textContent = '❌ Login failed. Is the backend running?'; }
};

loadAll();
