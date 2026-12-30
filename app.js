const API = 'https://script.google.com/macros/s/AKfycbzeJo5-aGUZEGDvG44L9LtVgMMs4rfiPo0kG-9FMrbYIPvv6F7zvkFbEhTDPDwpjyOOMw/exec';
const MENU = [{"file":"data-induk.html","title":"Data Induk","tabs":[["Products","Produk"],["Materials","Bahan Baku"],["Item_Units","Kemasan & Harga"],["Units","Satuan"],["Suppliers","Pemasok"],["Customers","Pelanggan"],["Warehouses","Gudang"],["Equipment","Peralatan"]]},{"file":"pembelian.html","title":"Pembelian","tabs":[["Purchase_Requests","Permintaan Pembelian"],["Purchase_Orders","Pesanan Pembelian"],["Goods_Receipts","Penerimaan Barang"]]},{"file":"persediaan.html","title":"Persediaan","tabs":[["Stock_Movements","Stok Masuk/Keluar"],["Stock_Adjustments","Penyesuaian Stok"]]},{"file":"produksi.html","title":"Produksi","tabs":[["Production_Plans","Rencana Produksi"],["Production_Batches","Batch Produksi"]]},{"file":"mutu.html","title":"Mutu","tabs":[["QC_Inspections","Pemeriksaan QC"],["QC_Releases","Rilis Batch"],["Customer_Complaints","Keluhan"],["Calibration_Records","Kalibrasi"],["Recall_Records","Penarikan Produk"]]},{"file":"penjualan.html","title":"Penjualan","tabs":[["Sales_Orders","Pesanan Penjualan"],["Deliveries","Pengiriman"]]},{"file":"keuangan.html","title":"Keuangan","tabs":[["Cash_Accounts","Kas"],["Cash_Transactions","Transaksi Kas"],["Receivables","Piutang"],["Payables","Utang"],["Payments","Pembayaran"],["Journal_Entries","Jurnal"],["Budgets","Anggaran"],["Accounts","Akun Keuangan"],["Expense_Categories","Kategori Biaya"]]},{"file":"halal.html","title":"Halal & CPPOB","tabs":[["Halal_Material_Checks","Halal Bahan"],["Halal_Production_Checks","Halal Produksi"],["Halal_Records","Catatan Halal"],["CPPOB_Records","Catatan CPPOB"],["Sanitation_Logs","Sanitasi"],["Hygiene_Logs","Higiene"],["Nonconformities","Temuan & Perbaikan"]]},{"file":"sdm.html","title":"SDM & Dokumen","tabs":[["Employees","Karyawan"],["Departments","Departemen"],["Training_Records","Pelatihan"],["Documents","Dokumen"]]},{"file":"hpp.html","title":"HPP","tabs":[["HPP_Costs","Biaya"],["HPP_Volume","Volume"],["HPP_Report","Laporan"]]},{"file":"pengaturan.html","title":"Pengaturan","tabs":[["@akun","Kelola Akun"],["Internal_Audits","Audit Internal"]]}];
// Rincian yang dibuka dari tabel induk: [tabel, judul, kolom penghubung]
const DETAIL = {
  Purchase_Requests:[['Purchase_Request_Details','Barang diminta','request_id']],
  Purchase_Orders:[['Purchase_Order_Details','Barang dipesan','po_id']],
  Goods_Receipts:[['Goods_Receipt_Details','Barang diterima','receipt_id']],
  Stock_Adjustments:[['Stock_Adjustment_Details','Barang disesuaikan','adjustment_id']],
  Sales_Orders:[['Sales_Order_Details','Barang dijual','so_id']],
  Deliveries:[['Delivery_Details','Barang dikirim','delivery_id']],
  Production_Batches:[['Batch_Materials','Bahan','batch_id'],['Production_Stages','Tahapan','batch_id'],['Production_Outputs','Hasil','batch_id']],
  Journal_Entries:[['Journal_Lines','Baris jurnal','journal_id']],
  Nonconformities:[['Corrective_Actions','Tindakan perbaikan','nc_id']]
};
const ROLES = ['WAKIL_MANAJEMEN','ADMIN_KEUANGAN','ADMIN_UMUM','AUDIT_INTERNAL','PRODUKSI','PEMASARAN','QUALITY_CONTROL','PENYELIA_HALAL','SYSTEM_ADMIN'];
const app = document.getElementById('app'), PAGE = document.body.dataset.page;
let token = sessionStorage.getItem('sp_session_token') || '';

function el(tag, text, props) {
  const e = Object.assign(document.createElement(tag), props);
  if (text != null) e.textContent = text;
  return e;
}
const msg = el('p', '', { className: 'msg', role: 'status' });
const say = t => msg.textContent = t || '';
const button = (text, onclick, cls) => el('button', text, { type: 'button', onclick, className: cls || '' });

async function api(action, data) {
  let r;
  try {
    r = await (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token, ...data }) })).json();
  } catch { throw new Error('Server tidak bisa dihubungi.'); }
  if (r.ok) return r.data;
  if (r.code === 'SESSION') { sessionStorage.clear(); if (PAGE !== 'index.html') location.href = 'index.html'; }
  throw new Error(r.error);
}

// Form sederhana. fields: {name,label,type,options,required,value}
function form(fields, submitText, onSubmit) {
  const f = el('form');
  for (const d of fields) {
    const wrap = el('label', d.label + (d.required ? ' *' : ''));
    let options = d.options;
    if (d.type === 'bool') options = [{ value: 'true', label: 'Ya' }, { value: 'false', label: 'Tidak' }];
    let input;
    if (options) {
      input = el('select');
      input.append(el('option', 'Pilih…', { value: '' }));
      for (const o of options) input.append(el('option', o.label ?? o, { value: o.value ?? o }));
    } else {
      const type = { date: 'date', datetime: 'datetime-local', money: 'number', qty: 'number', int: 'number', password: 'password' }[d.type] || 'text';
      input = el('input', null, { type });
      if (type === 'number') input.step = 'any';
    }
    input.name = d.name; input.required = !!d.required; input.value = d.value || '';
    wrap.append(input); f.append(wrap);
  }
  const save = el('button', submitText, { className: 'main' });
  f.append(save);
  f.onsubmit = async e => {
    e.preventDefault(); save.disabled = true; say('Memproses…');
    try { await onSubmit(Object.fromEntries(new FormData(f))); } catch (err) { say(err.message); }
    save.disabled = false;
  };
  return f;
}

/* ---------- Login dan beranda ---------- */
function loginView() {
  document.getElementById('who').textContent = '';
  app.replaceChildren(el('h1', 'Masuk'), form([
    { name: 'username', label: 'Nama pengguna', required: true },
    { name: 'password', label: 'Kata sandi', type: 'password', required: true }
  ], 'Masuk', async d => {
    const r = await api('login', { ...d, device: navigator.userAgent });
    token = r.token; sessionStorage.setItem('sp_session_token', token);
    await start();
  }), msg);
}

function passwordView() {
  say('');
  app.replaceChildren(el('h1', 'Ganti password'), form([
    { name: 'oldPassword', label: 'Password lama', type: 'password', required: true },
    { name: 'newPassword', label: 'Password baru (minimal 10 karakter)', type: 'password', required: true },
    { name: 'repeat', label: 'Ulangi password baru', type: 'password', required: true }
  ], 'Simpan', async d => {
    if (d.newPassword !== d.repeat) throw new Error('Ulangan password tidak sama.');
    await api('changePassword', d);
    sessionStorage.removeItem('sp_info');
    await start(); say('Password tersimpan.');
  }), msg);
}

// Info akun disimpan per sesi agar pindah halaman tidak memanggil server berulang.
async function info() {
  const saved = sessionStorage.getItem('sp_info');
  if (saved) return JSON.parse(saved);
  const user = await api('me');
  if (user.mustChangePassword) return { user };
  const boot = await api('bootstrap');
  const data = { user, sheets: boot.categories.flatMap(c => c.sheets) };
  sessionStorage.setItem('sp_info', JSON.stringify(data));
  return data;
}

const allowed = (i, key) => key === '@akun' ? i.user.permissions.includes('USER_ADMIN.VIEW') : i.sheets.includes(key);

function homeView(i) {
  const grid = el('div', null, { className: 'grid' });
  for (const m of MENU) if (m.tabs.some(t => allowed(i, t[0]))) grid.append(el('a', m.title, { href: m.file, className: 'tile' }));
  app.replaceChildren(el('h1', 'Beranda'), grid, el('p'), button('Ganti password', passwordView),
    button('Keluar', async () => {
      try { await api('logout'); } catch {}
      sessionStorage.clear(); token = ''; loginView(); say('Anda sudah keluar.');
    }), msg);
}

/* ---------- Halaman menu ---------- */
function menuView(i) {
  const m = MENU.find(x => x.file === PAGE);
  const tabs = el('nav', null, { className: 'tabs' }), body = el('div');
  const list = m.tabs.filter(t => allowed(i, t[0]));
  for (const [key, title] of list) {
    const b = button(title, () => {
      tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      say(''); key === '@akun' ? accounts(body, i) : table(body, key, title);
    });
    tabs.append(b);
  }
  app.replaceChildren(el('a', '‹ Beranda', { href: 'index.html' }), el('h1', m.title), tabs, msg, body);
  if (list.length) tabs.firstChild.click(); else say('Anda tidak punya akses ke menu ini.');
}

let request = 0; // abaikan balasan lama jika pengguna sudah pindah tab
async function table(box, sheet, title, parent, back) {
  const id = ++request;
  const search = el('input', null, { placeholder: 'Cari…', type: 'search' });
  const tools = el('div'), rows = el('div');
  box.replaceChildren(el('h2', title), tools, search, rows);
  if (back) tools.append(button('‹ Kembali', back));
  const load = async () => {
    const mine = ++request; say('Memuat…');
    try {
      const r = await api('tableData', { sheet, search: parent ? parent.id : search.value });
      if (mine !== request) return;
      rows.replaceChildren(...r.rows.map(row => {
        const card = el('div', null, { className: 'card' }), dl = el('dl');
        for (const h of r.headers.slice(1)) {
          if (row[h] === '' || (parent && h === parent.column)) continue;
          dl.append(el('dt', h.replace(/_/g, ' ')), el('dd', String(row[h])));
        }
        card.append(dl);
        for (const [child, name, column] of DETAIL[sheet] || []) {
          card.append(button(name, () => table(box, child, name, { id: row[r.headers[0]], column },
            () => table(box, sheet, title))));
        }
        return card;
      }));
      say(r.totalMatched ? r.totalMatched + ' data' + (r.totalMatched > r.limit ? ', tampil ' + r.limit : '') : 'Belum ada data.');
      if (r.canCreate && !tools.querySelector('.main')) tools.append(button('+ Tambah', addForm, 'main'));
    } catch (e) { say(e.message); }
  };
  const addForm = async () => {
    const mine = ++request; say('Menyiapkan formulir…');
    try {
      const s = await api('formSchema', { sheet });
      if (mine !== request) return;
      const fields = s.fields.filter(f => !parent || f.name !== parent.column);
      rows.replaceChildren(form(fields, 'Simpan', async d => {
        if (parent) d[parent.column] = parent.id;
        await api('createRecord', { sheet, record: d });
        await load(); say('Data tersimpan.');
      }), button('Batal', load));
      say('');
    } catch (e) { say(e.message); }
  };
  search.onchange = load;
  search.hidden = !!parent;
  if (id <= request) await load();
}

async function accounts(box, i) {
  ++request;
  box.replaceChildren(); say('Memuat…');
  const can = p => i.user.permissions.includes('USER_ADMIN.' + p);
  const reload = () => accounts(box, i);
  const showPassword = (name, password) => box.prepend(el('div', 'Password sementara ' + name + ': ' + password + ' (catat sekarang)', { className: 'card' }));
  try {
    const users = await api('listUsers');
    say('');
    if (can('CREATE')) box.append(form([
      { name: 'username', label: 'Nama pengguna baru', required: true },
      { name: 'roleName', label: 'Peran', options: ROLES, required: true }
    ], 'Buat akun', async d => {
      const r = await api('createUser', d);
      await reload(); showPassword(r.username, r.temporaryPassword);
    }));
    for (const u of users) {
      const card = el('div', null, { className: 'card' });
      card.append(el('p', u.username + ' · ' + u.role.replace(/_/g, ' ') + ' · ' + u.status));
      const act = (text, fn) => card.append(button(text, async () => {
        say('Memproses…');
        try { await fn(); } catch (e) { say(e.message); }
      }));
      if (can('UPDATE') && u.userId !== i.user.userId) {
        act('Reset password', async () => {
          const r = await api('resetPassword', { userId: u.userId });
          await reload(); showPassword(u.username, r.temporaryPassword);
        });
        const off = u.status === 'INACTIVE';
        act(off ? 'Aktifkan' : 'Nonaktifkan', async () => {
          await api('setUserStatus', { userId: u.userId, status: off ? 'ACTIVE' : 'INACTIVE' });
          await reload();
        });
      }
      box.append(card);
    }
  } catch (e) { say(e.message); }
}

async function start() {
  if (!token) return PAGE === 'index.html' ? loginView() : location.replace('index.html');
  try {
    if (PAGE === 'index.html') sessionStorage.removeItem('sp_info');
    const i = await info();
    if (i.user.mustChangePassword) return PAGE === 'index.html' ? passwordView() : location.replace('index.html');
    document.getElementById('who').textContent = i.user.username;
    PAGE === 'index.html' ? homeView(i) : menuView(i);
  } catch (e) {
    if (!sessionStorage.getItem('sp_session_token')) { token = ''; loginView(); }
    else app.replaceChildren(msg, button('Coba lagi', () => location.reload()));
    say(e.message);
  }
}
start();
