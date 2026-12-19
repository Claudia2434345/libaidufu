let ALL = [];
const PAGE_SIZE = 20;
const CHUNKS = 10;
let filtered = [];
let page = 1;

async function load() {
  const parts = await Promise.all(
    Array.from({ length: CHUNKS }, (_, i) =>
      fetch(`data/matches_${String(i + 1).padStart(2, "0")}.json`)
        .then(r => r.json())
    )
  );
  ALL = parts.flat();
  renderStats();
  bindControls();
  applyFilter();
}

function renderStats() {
  const lb = new Set(ALL.map(x => x.libai_title).filter(Boolean));
  const df = new Set(ALL.map(x => x.dufu_title).filter(Boolean));
  const avg = ALL.reduce((s, x) => s + x.similarity, 0) / ALL.length;
  document.getElementById("stats").innerHTML = `
    <div class="stat-card"><div class="label">诗句匹配总数</div><div class="value">${ALL.length.toLocaleString()}</div></div>
    <div class="stat-card"><div class="label">李白作品数</div><div class="value">${lb.size.toLocaleString()}</div></div>
    <div class="stat-card"><div class="label">杜甫作品数</div><div class="value">${df.size.toLocaleString()}</div></div>
    <div class="stat-card"><div class="label">平均相似度</div><div class="value">${(avg * 100).toFixed(2)}%</div></div>`;
}

function bindControls() {
  document.getElementById("searchBox").addEventListener("input", applyFilter);
  const range = document.getElementById("scoreRange");
  range.addEventListener("input", () => {
    document.getElementById("scoreLabel").textContent = range.value + "%";
    applyFilter();
  });
  document.getElementById("prevBtn").addEventListener("click", () => { if (page > 1) { page--; renderCards(); } });
  document.getElementById("nextBtn").addEventListener("click", () => {
    const total = Math.ceil(filtered.length / PAGE_SIZE);
    if (page < total) { page++; renderCards(); }
  });
}

function applyFilter() {
  const q = document.getElementById("searchBox").value.trim();
  const min = document.getElementById("scoreRange").value / 100;
  filtered = ALL.filter(x => {
    if (x.similarity < min) return false;
    // 原应用：关键词只搜索两句诗，不搜诗名
    if (q && !(x.libai_verse.includes(q) || x.dufu_verse.includes(q))) return false;
    return true;
  });
  // 默认相似度从高到低，稳定排序
  filtered.sort((a, b) => b.similarity - a.similarity);
  page = 1;
  renderCards();
}

function esc(s) {
  return (s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderCards() {
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (page > totalPages) page = totalPages;
  const start = (page - 1) * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  document.getElementById("resultCount").innerHTML = `找到 <b>${filtered.length.toLocaleString()}</b> 条匹配记录`;
  document.getElementById("pageInfo").textContent = `第 ${page} 页 / 共 ${totalPages} 页`;

  const box = document.getElementById("cards");
  if (slice.length === 0) {
    box.innerHTML = "<p style='color:#887B67'>没有找到符合条件的诗句。请尝试更换关键词或降低相似度门槛。</p>";
    return;
  }

  box.innerHTML = slice.map(x => `
    <div class="card">
      <div class="match-id">${esc(x.match_id)}</div>
      <div class="pair">
        <div>
          <div class="poet-label libai-label">${esc(x.libai_author || "李白")}</div>
          <div class="poem-title">${esc(x.libai_title) || "作品名称未提供"}</div>
          <div class="poem-verse">${esc(x.libai_verse) || "诗句内容未提供"}</div>
        </div>
        <div>
          <div class="poet-label dufu-label">${esc(x.dufu_author || "杜甫")}</div>
          <div class="poem-title">${esc(x.dufu_title) || "作品名称未提供"}</div>
          <div class="poem-verse">${esc(x.dufu_verse) || "诗句内容未提供"}</div>
        </div>
      </div>
      <div class="score-line">相似度 <span class="score-number">${(x.similarity * 100).toFixed(2)}%</span></div>
      <details class="details">
        <summary>查看诗句 ID</summary>
        <div class="id-grid">
          <div><strong>李白</strong><br>诗 ID：${esc(x.libai_poem_id) || "—"}<br>句 ID：${esc(x.libai_verse_id) || "—"}</div>
          <div><strong>杜甫</strong><br>诗 ID：${esc(x.dufu_poem_id) || "—"}<br>句 ID：${esc(x.dufu_verse_id) || "—"}</div>
        </div>
      </details>
    </div>`).join("");
}

load();
