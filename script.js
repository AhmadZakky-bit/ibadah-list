/* ============================================================
   IBADAH TRACKER – script.js
   Modular, event-driven, LocalStorage-based ibadah tracker
   ============================================================ */

'use strict';

/* ── Data: Daftar Ibadah Default ────────────────────────── */
// Setiap objek: { id, label, icon, type, category, ramadhanOnly }
const DEFAULT_IBADAH = [
  // Wajib
  { id: 'subuh',   label: 'Sholat Subuh',   icon: '🌅', type: 'wajib',  category: 'sholat', ramadhanOnly: false },
  { id: 'dzuhur',  label: 'Sholat Dzuhur',  icon: '☀️', type: 'wajib',  category: 'sholat', ramadhanOnly: false },
  { id: 'ashar',   label: 'Sholat Ashar',   icon: '🌤', type: 'wajib',  category: 'sholat', ramadhanOnly: false },
  { id: 'maghrib', label: 'Sholat Maghrib', icon: '🌇', type: 'wajib',  category: 'sholat', ramadhanOnly: false },
  { id: 'isya',    label: 'Sholat Isya',    icon: '🌙', type: 'wajib',  category: 'sholat', ramadhanOnly: false },
  // Sunnah
  { id: 'dhuha',    label: 'Sholat Dhuha',        icon: '🌞', type: 'sunnah', category: 'sholat', ramadhanOnly: false },
  { id: 'tahajud',  label: 'Sholat Tahajud',       icon: '🌌', type: 'sunnah', category: 'sholat', ramadhanOnly: false },
  { id: 'tarawih',  label: 'Sholat Tarawih',       icon: '🕌', type: 'sunnah', category: 'sholat', ramadhanOnly: true  },
  { id: 'quran',    label: "Baca Al-Qur'an",        icon: '📖', type: 'sunnah', category: 'amal',   ramadhanOnly: false },
  { id: 'dzikir',   label: 'Dzikir',               icon: '📿', type: 'sunnah', category: 'amal',   ramadhanOnly: false },
  { id: 'belajar',  label: 'Belajar',              icon: '📚', type: 'sunnah', category: 'amal',   ramadhanOnly: false },
  { id: 'sedekah',  label: 'Sedekah',              icon: '🤲', type: 'sunnah', category: 'amal',   ramadhanOnly: false },
];

/* ── State ───────────────────────────────────────────────── */
let state = {
  isRamadhan: false,
  isDark: false,
  selectedDate: getTodayString(),
  ibadahList: deepClone(DEFAULT_IBADAH),   // includes custom items
  records: {},  // { 'YYYY-MM-DD': { [id]: boolean } }
};

/* ── Utility Functions ───────────────────────────────────── */
function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function formatDateLabel(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Ambil record untuk tanggal tertentu */
function getRecord(dateStr) {
  if (!state.records[dateStr]) state.records[dateStr] = {};
  return state.records[dateStr];
}

/** Hitung progress untuk tanggal tertentu */
function calcProgress(dateStr) {
  const record = getRecord(dateStr);
  // Tentukan ibadah yang relevan (ramadhan filter per-hari tidak disimpan, gunakan state saat ini)
  const relevant = state.ibadahList.filter(i => !i.ramadhanOnly || state.isRamadhan);
  const total    = relevant.length;
  const done     = relevant.filter(i => record[i.id]).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

/* ── LocalStorage ────────────────────────────────────────── */
function saveToStorage() {
  const payload = {
    isRamadhan: state.isRamadhan,
    isDark:     state.isDark,
    ibadahList: state.ibadahList,
    records:    state.records,
  };
  localStorage.setItem('ibadahTracker_v1', JSON.stringify(payload));
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem('ibadahTracker_v1');
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.isRamadhan !== undefined) state.isRamadhan = saved.isRamadhan;
    if (saved.isDark     !== undefined) state.isDark     = saved.isDark;
    if (saved.ibadahList) state.ibadahList = saved.ibadahList;
    if (saved.records)    state.records    = saved.records;
  } catch (e) {
    console.warn('Gagal memuat data:', e);
  }
}

/* ── Toast Notification ──────────────────────────────────── */
let toastTimer = null;
function showToast(msg, emoji = '✅') {
  const el = document.getElementById('toast');
  el.textContent = `${emoji} ${msg}`;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ── Streak Calculation ──────────────────────────────────── */
// Streak = hari berturut-turut ke belakang di mana setidaknya 1 ibadah selesai
function calcStreak() {
  let streak = 0;
  let d = new Date(state.selectedDate + 'T00:00:00');
  while (true) {
    const key = d.toISOString().slice(0, 10);
    const rec = state.records[key];
    const hasAny = rec && Object.values(rec).some(Boolean);
    if (!hasAny) break;
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/* ── Render: Header & Mode ───────────────────────────────── */
function applyMode() {
  const body = document.body;
  if (state.isRamadhan) {
    body.classList.add('mode-ramadhan');
    body.classList.remove('mode-harian');
    document.getElementById('brandIcon').textContent = '🌙';
    document.getElementById('brandSub').textContent = 'Mode Ramadhan';
  } else {
    body.classList.remove('mode-ramadhan');
    body.classList.add('mode-harian');
    document.getElementById('brandIcon').textContent = '☀️';
    document.getElementById('brandSub').textContent = 'Mode Harian';
  }
}

function applyTheme() {
  const body = document.body;
  body.dataset.theme = state.isDark ? 'dark' : 'light';
  document.getElementById('darkToggle').textContent = state.isDark ? '☀️' : '🌙';
}

/* ── Render: Progress ─────────────────────────────────────── */
function renderProgress() {
  const { done, total, pct } = calcProgress(state.selectedDate);
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('progressPct').textContent = pct + '%';
  document.getElementById('progressCount').textContent = `${done} / ${total} ibadah selesai`;

  // Stat cards
  document.getElementById('statToday').textContent = done;

  // Streak
  const streak = calcStreak();
  document.getElementById('streakText').textContent = `${streak} hari streak`;
  document.getElementById('statStreak').textContent = streak + ' 🔥';

  renderWeeklyStats();
}

/* ── Render: Ibadah List ─────────────────────────────────── */
function renderIbadahList() {
  const record = getRecord(state.selectedDate);

  // Pisahkan per kategori
  const wajibItems  = state.ibadahList.filter(i => i.type === 'wajib');
  const sunnahItems = state.ibadahList.filter(i => i.type === 'sunnah');
  const customItems = state.ibadahList.filter(i => i.type === 'custom');

  renderCategory('listWajib',  wajibItems,  record);
  renderCategory('listSunnah', sunnahItems, record);
  renderCategory('listCustom', customItems, record);
}

function renderCategory(containerId, items, record) {
  const ul = document.getElementById(containerId);
  ul.innerHTML = '';
  items.forEach(item => {
    const li = createIbadahItem(item, record[item.id] || false);
    ul.appendChild(li);
  });
}

function createIbadahItem(item, checked) {
  const li = document.createElement('li');
  li.className = [
    'ibadah-item',
    item.type,
    item.ramadhanOnly ? 'tarawih-item' : '',
    checked ? 'checked' : ''
  ].join(' ').trim();
  li.dataset.id = item.id;

  const checkEl = document.createElement('div');
  checkEl.className = 'ibadah-check';

  const iconEl  = document.createElement('span');
  iconEl.className = 'ibadah-icon';
  iconEl.textContent = item.icon;

  const labelEl = document.createElement('span');
  labelEl.className = 'ibadah-label';
  labelEl.textContent = item.label;

  li.appendChild(checkEl);
  li.appendChild(iconEl);
  li.appendChild(labelEl);

  // Tombol hapus untuk custom
  if (item.type === 'custom') {
    const delBtn = document.createElement('button');
    delBtn.className = 'ibadah-delete';
    delBtn.textContent = '✕';
    delBtn.title = 'Hapus kegiatan';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteCustomItem(item.id);
    });
    li.appendChild(delBtn);
  }

  // Toggle check saat item diklik
  li.addEventListener('click', () => toggleIbadah(item.id));

  return li;
}

/* ── Toggle Ibadah ───────────────────────────────────────── */
function toggleIbadah(id) {
  const record = getRecord(state.selectedDate);
  record[id] = !record[id];
  saveToStorage();
  renderIbadahList();
  renderProgress();
  showToast(record[id] ? 'Ibadah ditandai selesai!' : 'Ibadah dibatalkan', record[id] ? '✅' : '↩️');
}

/* ── Custom Item ─────────────────────────────────────────── */
function addCustomItem() {
  const input = document.getElementById('customInput');
  const label = input.value.trim();
  if (!label) return;

  // Cegah duplikasi label
  const exists = state.ibadahList.some(i => i.label.toLowerCase() === label.toLowerCase());
  if (exists) {
    showToast('Kegiatan sudah ada!', '⚠️');
    return;
  }

  const newItem = {
    id:          'custom_' + Date.now(),
    label,
    icon:        '⭐',
    type:        'custom',
    category:    'custom',
    ramadhanOnly: false,
  };
  state.ibadahList.push(newItem);
  input.value = '';
  saveToStorage();
  renderIbadahList();
  renderProgress();
  showToast('Kegiatan berhasil ditambahkan!', '✨');
}

function deleteCustomItem(id) {
  state.ibadahList = state.ibadahList.filter(i => i.id !== id);
  // Hapus record di semua tanggal
  Object.keys(state.records).forEach(date => {
    delete state.records[date][id];
  });
  saveToStorage();
  renderIbadahList();
  renderProgress();
  showToast('Kegiatan dihapus', '🗑️');
}

/* ── Reset Hari Ini ──────────────────────────────────────── */
function resetToday() {
  if (!confirm(`Reset semua ibadah untuk ${formatDateLabel(state.selectedDate)}?`)) return;
  state.records[state.selectedDate] = {};
  saveToStorage();
  renderIbadahList();
  renderProgress();
  renderWeeklyStats();
  showToast('Data hari ini direset', '🔄');
}

/* ── Weekly Stats ────────────────────────────────────────── */
let chartInstance = null;

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function renderWeeklyStats() {
  const days  = getLast7Days();
  const labels = days.map(d => formatDateLabel(d));
  const data   = days.map(d => calcProgress(d).pct);
  const totalDone = days.reduce((sum, d) => sum + calcProgress(d).done, 0);

  document.getElementById('statWeek').textContent = totalDone;

  // Chart
  const ctx = document.getElementById('weeklyChart').getContext('2d');
  const textColor   = getComputedStyle(document.body).getPropertyValue('--text').trim();
  const accentColor = getComputedStyle(document.body).getPropertyValue('--accent').trim();
  const surfaceColor= getComputedStyle(document.body).getPropertyValue('--surface-2').trim();

  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Progress (%)',
        data,
        backgroundColor: data.map(v =>
          v >= 75 ? (state.isRamadhan ? '#2ecf8a88' : '#c8a96e88')
                  : v >= 40 ? (state.isRamadhan ? '#d4a84366' : '#c8a96e44')
                            : '#e0505044'
        ),
        borderColor: accentColor,
        borderWidth: 2,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: { color: textColor, font: { size: 10 }, callback: v => v + '%' },
          grid: { color: surfaceColor }
        },
        x: {
          ticks: { color: textColor, font: { size: 9 }, maxRotation: 30 },
          grid: { display: false }
        }
      }
    }
  });

  // Weekly Table
  const tbody = document.getElementById('weeklyTableBody');
  tbody.innerHTML = '';
  days.forEach(d => {
    const { done, total, pct } = calcProgress(d);
    const tr   = document.createElement('tr');
    const cls  = pct >= 75 ? 'pct-high' : pct >= 40 ? 'pct-mid' : 'pct-low';
    const isToday = d === getTodayString() ? ' style="font-weight:700"' : '';
    tr.innerHTML = `
      <td${isToday}>${formatDateLabel(d)}</td>
      <td>${done}</td>
      <td>${total}</td>
      <td><span class="pct-pill ${cls}">${pct}%</span></td>
    `;
    tbody.appendChild(tr);
  });
}

/* ── Export CSV ──────────────────────────────────────────── */
function exportCSV() {
  const rows = [['Tanggal', 'ID Ibadah', 'Nama Ibadah', 'Tipe', 'Selesai']];
  const allDates = Object.keys(state.records).sort();

  allDates.forEach(date => {
    const record = state.records[date];
    state.ibadahList.forEach(item => {
      rows.push([
        date,
        item.id,
        item.label,
        item.type,
        record[item.id] ? 'Ya' : 'Tidak'
      ]);
    });
  });

  // Jika belum ada data, ekspor hari ini saja
  if (allDates.length === 0) {
    const record = getRecord(state.selectedDate);
    state.ibadahList.forEach(item => {
      rows.push([state.selectedDate, item.id, item.label, item.type, record[item.id] ? 'Ya' : 'Tidak']);
    });
  }

  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `ibadah_tracker_${getTodayString()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Data berhasil diekspor!', '⬇️');
}

/* ── Import CSV ──────────────────────────────────────────── */
function importCSV(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const lines = e.target.result.replace(/^\uFEFF/, '').split('\n').filter(Boolean);
      // Skip header
      const dataLines = lines.slice(1);
      let imported = 0;

      dataLines.forEach(line => {
        // Parse CSV sederhana (quoted fields)
        const cols = line.match(/(".*?"|[^,]+)(?=,|$)/g);
        if (!cols || cols.length < 5) return;
        const [date, id, , , done] = cols.map(c => c.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
        if (!date || !id) return;
        if (!state.records[date]) state.records[date] = {};
        state.records[date][id] = done === 'Ya';
        imported++;
      });

      saveToStorage();
      renderIbadahList();
      renderProgress();
      showToast(`${imported} baris berhasil diimpor!`, '📂');
    } catch (err) {
      showToast('Gagal mengimpor file!', '⚠️');
      console.error(err);
    }
  };
  reader.readAsText(file, 'UTF-8');
}

/* ── Full Render ─────────────────────────────────────────── */
function fullRender() {
  applyMode();
  applyTheme();
  renderIbadahList();
  renderProgress();
}

/* ── Event Listeners ─────────────────────────────────────── */
function initEventListeners() {
  // Mode toggle
  document.getElementById('modeToggle').addEventListener('change', function () {
    state.isRamadhan = this.checked;
    saveToStorage();
    fullRender();
    showToast(state.isRamadhan ? 'Mode Ramadhan aktif! 🌙' : 'Mode Harian aktif ☀️', state.isRamadhan ? '🌙' : '☀️');
  });

  // Dark mode toggle
  document.getElementById('darkToggle').addEventListener('click', () => {
    state.isDark = !state.isDark;
    saveToStorage();
    applyTheme();
    // Re-render chart dengan warna baru
    renderWeeklyStats();
  });

  // Date picker
  document.getElementById('datePicker').addEventListener('change', function () {
    state.selectedDate = this.value;
    renderIbadahList();
    renderProgress();
  });

  // Add custom ibadah
  document.getElementById('btnAddCustom').addEventListener('click', addCustomItem);
  document.getElementById('customInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addCustomItem();
  });

  // Reset hari ini
  document.getElementById('btnReset').addEventListener('click', resetToday);

  // Export CSV
  document.getElementById('btnExport').addEventListener('click', exportCSV);

  // Import CSV
  document.getElementById('importFile').addEventListener('change', function () {
    importCSV(this.files[0]);
    this.value = ''; // reset input agar bisa import ulang file yang sama
  });
}

/* ── Init ────────────────────────────────────────────────── */
function init() {
  loadFromStorage();

  // Set tanggal hari ini di picker
  const datePicker = document.getElementById('datePicker');
  datePicker.value = state.selectedDate;
  datePicker.max   = getTodayString(); // tidak bisa pilih masa depan

  // Sinkronkan toggle mode dengan state
  document.getElementById('modeToggle').checked = state.isRamadhan;

  initEventListeners();
  fullRender();
}

// Jalankan saat DOM siap
document.addEventListener('DOMContentLoaded', init);