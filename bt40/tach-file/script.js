const KEY = 'cliniccare_appointments';
const DEPTS = ['Nội', 'Ngoại', 'Nhi', 'Răng Hàm Mặt'];
const SLOTS = { sang: 'Sáng (08:00 - 11:30)', chieu: 'Chiều (13:30 - 17:00)' };
const SLOT_END = { sang: '11:30', chieu: '17:00' };
const STATUS = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', cancelled: 'Đã hủy' };
const MAX_PER_SLOT = 10; // số lượt tối đa mỗi khoa / buổi

const $ = (s) => document.querySelector(s);
const form = $('#bookingForm');
let sortAsc = true;

/* ---------- Tiện ích ---------- */
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; }
  catch { return []; }
};
const save = (list) => localStorage.setItem(KEY, JSON.stringify(list));
// Dùng giờ địa phương (toISOString trả giờ UTC, dễ lệch ngày)
const dateStr = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const fmtDate = (s) => s.split('-').reverse().join('/');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`); // chống XSS
const timeKey = (a) => a.date + (a.slot === 'sang' ? '0' : '1');
const countSlot = (list, d) => list.filter((a) =>
  a.status !== 'cancelled' && a.dept === d.dept && a.date === d.date && a.slot === d.slot).length;

// Mã lịch hẹn: CC-[4 số ngẫu nhiên]-[ngày khám DDMMYYYY]
function createCode(date, list) {
  const day = date.split('-').reverse().join('');
  let code;
  do {
    code = `CC-${Math.floor(1000 + Math.random() * 9000)}-${day}`;
  } while (list.some((a) => a.code === code));
  return code;
}

function openModal(title, html, okText = 'Đóng', onOk) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = html;
  $('#modalOk').textContent = okText;
  $('#modalCancel').hidden = !onOk;
  $('#modalOk').onclick = () => { $('#modal').close(); onOk?.(); };
  $('#modal').showModal();
}
$('#modalCancel').onclick = () => $('#modal').close();

/* ---------- Giao diện 1: Đặt lịch ---------- */
const ICONS = ['🩺', '🩹', '🧸', '🦷'];
const choice = (name, value, text, icon) =>
  `<label class="choice"><input type="radio" name="${name}" value="${value}"><span><i>${icon}</i>${text}</span></label>`;
$('#deptChoices').innerHTML = DEPTS.map((d, i) => choice('dept', d, d, ICONS[i])).join('');
$('#slotChoices').innerHTML = Object.entries(SLOTS).map(([v, t]) => choice('slot', v, t, v === 'sang' ? '☀️' : '🌙')).join('');
Object.entries(STATUS).forEach(([v, t]) => $('#statusFilter').add(new Option(t, v)));
form.date.min = dateStr();

function validate(d, list) {
  const e = {};
  if (d.name.length < 2) e.name = 'Vui lòng nhập họ tên (ít nhất 2 ký tự).';
  if (!/^0\d{9}$/.test(d.phone)) e.phone = 'SĐT gồm 10 chữ số, bắt đầu bằng 0.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.email = 'Email chưa đúng định dạng.';
  if (!d.dept) e.dept = 'Vui lòng chọn khoa.';
  if (!d.date) e.date = 'Vui lòng chọn ngày khám.';
  else if (d.date < dateStr()) e.date = 'Không được chọn ngày trong quá khứ.';
  if (!d.slot) e.slot = 'Vui lòng chọn khung giờ.';
  else if (d.date === dateStr() && new Date().toTimeString().slice(0, 5) >= SLOT_END[d.slot])
    e.slot = 'Khung giờ này hôm nay đã kết thúc.';
  else if (countSlot(list, d) >= MAX_PER_SLOT) e.slot = 'Khung giờ đã đủ lượt, hãy chọn giờ khác.';
  else if (list.some((a) => a.status !== 'cancelled' && a.phone === d.phone && timeKey(a) === timeKey(d)))
    e.slot = 'SĐT này đã có lịch trong khung giờ trên.';
  if (!d.symptom) e.symptom = 'Vui lòng mô tả triệu chứng.';
  return e;
}

const getData = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));

function showHint() {
  const d = getData();
  $('#slotHint').textContent = d.dept && d.date && d.slot
    ? `Còn ${Math.max(0, MAX_PER_SLOT - countSlot(load(), d))}/${MAX_PER_SLOT} lượt` : '';
}
form.addEventListener('input', (ev) => {
  const box = ev.target.closest('.field');
  box.classList.remove('invalid');
  box.querySelector('small').textContent = '';
  showHint();
});

form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const data = getData();
  const list = load();
  const errors = validate(data, list);
  form.querySelectorAll('.field').forEach((box) => {
    const { name } = box.querySelector('[name]');
    box.classList.toggle('invalid', !!errors[name]);
    box.querySelector('small').textContent = errors[name] || '';
  });
  if (Object.keys(errors).length) return form.querySelector('.invalid [name]').focus();

  const item = { ...data, code: createCode(data.date, list), status: 'pending' };
  try { save([...list, item]); }
  catch { return openModal('Chưa lưu được lịch hẹn', '<p>Trình duyệt đang chặn hoặc đầy bộ nhớ.</p>'); }
  form.reset();
  showHint();
  openModal('Đặt lịch thành công', `<div class="check">✓</div><p>Mã lịch hẹn của bạn</p><b class="code">${item.code}</b>
    <p>Khoa ${item.dept}, ngày ${fmtDate(item.date)}<br>${SLOTS[item.slot]}</p>`);
});

/* ---------- Giao diện 2: Tra cứu & quản lý ---------- */
function renderTable() {
  const q = $('#search').value.trim().toLowerCase();
  const status = $('#statusFilter').value;
  const list = load()
    .filter((a) => (a.phone.includes(q) || a.code.toLowerCase().includes(q)) && (!status || a.status === status))
    .sort((a, b) => timeKey(a).localeCompare(timeKey(b)) * (sortAsc ? 1 : -1));
  $('#sortBtn').textContent = `Ngày khám: ${sortAsc ? 'tăng dần ↑' : 'giảm dần ↓'}`;

  const btn = (a, to, text, cls = '') => `<button class="btn sm ${cls}" data-code="${esc(a.code)}" data-to="${to}">${text}</button>`;
  const td = (label, html) => `<td data-label="${label}">${html}</td>`;
  $('#rows').innerHTML = list.map((a) => `<tr>
    ${td('Mã', `<b>${esc(a.code)}</b>`)}
    ${td('Họ tên', `<span class="who"><i>${esc(a.name.split(' ').pop()[0])}</i>${esc(a.name)}</span>`)}
    ${td('SĐT', esc(a.phone))}
    ${td('Khoa', esc(a.dept))}
    ${td('Ngày giờ', `${fmtDate(esc(a.date))}<br>${SLOTS[a.slot]}`)}
    ${td('Trạng thái', `<span class="badge ${a.status}">${STATUS[a.status]}</span>`)}
    ${td('Thao tác', `<span>${a.status === 'pending' ? btn(a, 'confirmed', 'Xác nhận') : ''}${a.status !== 'cancelled' ? btn(a, 'cancelled', 'Hủy', 'danger') : '-'}</span>`)}
  </tr>`).join('') || '<tr><td colspan="7">Không có lịch hẹn phù hợp.</td></tr>';
}

function setStatus(code, status) {
  save(load().map((a) => (a.code === code ? { ...a, status } : a)));
  renderTable();
}
$('#rows').addEventListener('click', (ev) => {
  const { code, to } = ev.target.dataset;
  if (!code) return;
  if (to === 'cancelled')
    openModal('Hủy lịch hẹn?', `<p>Lịch ${esc(code)} sẽ chuyển sang "Đã hủy".</p>`, 'Hủy lịch', () => setStatus(code, to));
  else setStatus(code, to);
});
$('#search').addEventListener('input', renderTable);
$('#statusFilter').addEventListener('change', renderTable);
$('#sortBtn').addEventListener('click', () => { sortAsc = !sortAsc; renderTable(); });

/* ---------- Giao diện 3: Thống kê ---------- */
function renderStats() {
  const list = load();
  const active = list.filter((a) => a.status !== 'cancelled');
  $('#stats').innerHTML = [['', 'Tổng lịch hẹn'], ...Object.entries(STATUS)]
    .map(([k, t]) => `<div class="${k}"><b>${list.filter((a) => !k || a.status === k).length}</b>${t}</div>`).join('');

  const share = (s) => (list.filter((a) => a.status === s).length / (list.length || 1)) * 100;
  const p = share('pending');
  const c = p + share('confirmed');
  $('#donut').dataset.total = list.length;
  $('#donut').style.background = list.length
    ? `conic-gradient(#f2b134 0 ${p}%, #2fb36b ${p}% ${c}%, #e5675a ${c}% 100%)` : '#e3ecee';

  const counts = DEPTS.map((d) => active.filter((a) => a.dept === d).length);
  const max = Math.max(1, ...counts);
  $('#chart').innerHTML = DEPTS.map((d, i) =>
    `<div class="bar"><span>${d}</span><i style="width:${(counts[i] / max) * 100}%"></i><b>${counts[i]}</b></div>`).join('');

  $('#upcoming').innerHTML = active
    .filter((a) => a.date >= dateStr() && a.date <= dateStr(7))
    .sort((a, b) => timeKey(a).localeCompare(timeKey(b)))
    .map((a) => `<li><b>${fmtDate(esc(a.date))}</b>, ${SLOTS[a.slot]}<br>${esc(a.name)}, khoa ${esc(a.dept)}</li>`)
    .join('') || '<li>Chưa có lịch trong 7 ngày tới.</li>';
}

$('#exportBtn').addEventListener('click', () => {
  const list = load();
  if (!list.length) return openModal('Chưa có dữ liệu', '<p>Hãy đặt lịch trước khi xuất file.</p>');
  // Chặn công thức Excel từ dữ liệu người dùng
  const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = list.map((a) => [cell(a.code), cell(a.name), `="${a.phone}"`, cell(a.email), cell(a.dept),
    cell(fmtDate(a.date)), cell(SLOTS[a.slot]), cell(STATUS[a.status]), cell(a.symptom)].join(','));
  const csv = '\ufeff' + ['Mã,Họ tên,SĐT,Email,Khoa,Ngày khám,Khung giờ,Trạng thái,Triệu chứng', ...rows].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = 'lich-hen.csv';
  link.click();
  URL.revokeObjectURL(link.href);
});

$('#sampleBtn').addEventListener('click', () => {
  const list = load();
  ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Minh Châu', 'Phạm Thu Dung'].forEach((name, i) => {
    const date = dateStr(i + 1);
    list.push({ name, phone: `090000000${i + 1}`, email: `mau${i + 1}@example.com`, dept: DEPTS[i],
      date, slot: i % 2 ? 'chieu' : 'sang', symptom: 'Dữ liệu mẫu', code: createCode(date, list),
      status: i % 2 ? 'confirmed' : 'pending' });
  });
  save(list);
  renderStats();
});

/* ---------- Điều hướng SPA ---------- */
function route() {
  const id = ['dat-lich', 'tra-cuu', 'thong-ke'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'dat-lich';
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('show', v.id === id));
  document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('active', a.hash === '#' + id));
  renderTable();
  renderStats();
}
window.addEventListener('hashchange', route);
window.addEventListener('storage', route); // đồng bộ giữa các tab
route();
