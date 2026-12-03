/* ============================================================
   LOGIC CỦA TRANG WEB (hiển thị sản phẩm, lọc, ghi chú danh sách quan tâm)
   Thông thường bạn KHÔNG cần sửa file này.
   Đổi SĐT / link mạng xã hội ở phần CONFIG bên dưới.

   enableList:
     true  = khách có thể "Ghi chú món này" rồi sao chép danh sách gửi Zalo/FB
     false = tắt hẳn ghi chú, chỉ còn nút "Hỏi qua Zalo" (web thuần giới thiệu)
   ============================================================ */

const CONFIG = {
  phone: "0384940597",
  zalo: "https://zalo.me/0384940597",
  facebook: "https://www.facebook.com/lannnnanhhhh",
  tiktok: "https://www.tiktok.com/@lananh113388",
  enableList: true,
};

const EMOJI = {
  lamsach: "🧼", skincare: "💧", chongnang: "☀️", nen: "🎨",
  ma: "🌸", mat: "👁️", son: "💄", khac: "🎀",
};

const $ = (s) => document.querySelector(s);
const money = (n) => n.toLocaleString("vi-VN") + "đ";
const statusText = (p) => (p.status === "seal" ? "Nguyên seal" : "Test 1 lần");

if (!CONFIG.enableList) document.body.classList.add("no-list");

let state = { cat: "all", q: "", status: "all", sort: "default" };

/* Danh sách quan tâm: lưu TÊN sản phẩm (không lưu số thứ tự) để thêm/xóa sản phẩm không làm lệch */
let list = [];
try { list = JSON.parse(localStorage.getItem("lanem_list") || "[]"); } catch (e) { list = []; }
if (!Array.isArray(list)) list = [];

/* ---------- Tabs danh mục ---------- */
function renderTabs() {
  const box = $("#tabs");
  const left = box.scrollLeft; // giữ vị trí cuộn khi bấm đổi danh mục
  box.innerHTML = CATEGORIES.map(
    (c) => `<button class="tab ${c.id === state.cat ? "on" : ""}" data-cat="${c.id}">${c.emoji} ${c.label}</button>`
  ).join("");
  box.scrollLeft = left;
}

/* Kéo chuột để cuộn ngang thanh danh mục (trên điện thoại vuốt tay như bình thường) */
(function enableTabDrag() {
  const box = $("#tabs");
  let down = false, moved = false, startX = 0, startLeft = 0;
  box.addEventListener("mousedown", (e) => {
    down = true; moved = false; startX = e.pageX; startLeft = box.scrollLeft;
  });
  window.addEventListener("mousemove", (e) => {
    if (!down) return;
    const dx = e.pageX - startX;
    if (!moved && Math.abs(dx) > 5) { moved = true; box.classList.add("dragging"); }
    if (moved) box.scrollLeft = startLeft - dx;
  });
  window.addEventListener("mouseup", () => { down = false; box.classList.remove("dragging"); });
  // Vừa kéo xong thì không tính là bấm vào tab
  box.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  // Lăn chuột dọc trên thanh danh mục -> cuộn ngang
  box.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && box.scrollWidth > box.clientWidth) {
      const atStart = box.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = box.scrollLeft + box.clientWidth >= box.scrollWidth - 1 && e.deltaY > 0;
      if (!atStart && !atEnd) { e.preventDefault(); box.scrollLeft += e.deltaY; }
    }
  }, { passive: false });
})();

/* ---------- Danh sách sản phẩm ---------- */
function bỏDấu(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
}

function getFiltered() {
  const q = bỏDấu(state.q.trim());
  let items = PRODUCTS.filter((p) =>
    (state.cat === "all" || p.cat === state.cat) &&
    (state.status === "all" || p.status === state.status) &&
    (!q || bỏDấu(p.name).includes(q))
  );
  if (state.sort === "asc") items.sort((a, b) => (a.sale ?? 1e12) - (b.sale ?? 1e12));
  if (state.sort === "desc") items.sort((a, b) => (b.sale ?? -1) - (a.sale ?? -1));
  return items;
}

function renderGrid() {
  const items = getFiltered();
  $("#resultCount").textContent = `${items.length} sản phẩm`;
  if (!items.length) {
    $("#grid").innerHTML = `<div class="empty">Không tìm thấy sản phẩm 😢<br>Nhắn mình, biết đâu còn món chưa kịp đăng nè!</div>`;
    return;
  }
  $("#grid").innerHTML = items.map((p) => {
    const off = p.orig && p.sale && p.sale < p.orig ? Math.round((1 - p.sale / p.orig) * 100) : 0;
    const emoji = EMOJI[p.cat] || "🎀";
    const thumb = p.img
      ? `<img src="${p.img}" alt="${p.name}" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="fit-${p.fit}" onerror="this.replaceWith(document.createTextNode('${emoji}'))" />`
      : emoji;
    const price = p.sale
      ? `<b>${money(p.sale)}</b>${p.orig && p.orig !== p.sale ? `<s>${money(p.orig)}</s>` : ""}`
      : `<b>Liên hệ</b>`;
    const action = CONFIG.enableList
      ? (list.includes(p.name)
          ? `<button class="add on" data-note="${p.id}">✓ Đã ghi chú</button>`
          : `<button class="add" data-note="${p.id}">📝 Ghi chú món này</button>`)
      : `<a class="ask" href="${CONFIG.zalo}" target="_blank" rel="noopener">💬 Hỏi qua Zalo</a>`;
    return `
      <article class="card">
        <div class="thumb">${thumb}
          <span class="badge ${p.status}">${statusText(p)}</span>
          ${off ? `<span class="off">-${off}%</span>` : ""}
        </div>
        <div class="info">
          <h3>${p.name}</h3>
          <div class="price">${price}</div>
          <div class="actions">${action}</div>
        </div>
      </article>`;
  }).join("");
}

/* ---------- Danh sách quan tâm ---------- */
function saveList() {
  try { localStorage.setItem("lanem_list", JSON.stringify(list)); } catch (e) {}
  renderList();
  renderGrid();
}

function toggleNote(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return;
  if (list.includes(p.name)) {
    list = list.filter((n) => n !== p.name);
    toast("Đã bỏ khỏi danh sách");
  } else {
    list.push(p.name);
    const el = $("#listCount");
    el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
    toast("Đã ghi chú 💕");
  }
  saveList();
}

function removeNote(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return;
  list = list.filter((n) => n !== p.name);
  saveList();
}

function listProducts() {
  return list.map((n) => PRODUCTS.find((x) => x.name === n)).filter(Boolean);
}

function renderList() {
  const items = listProducts();
  $("#listCount").textContent = items.length;
  if (!items.length) {
    $("#listItems").innerHTML = `<div class="cart-empty">Chưa có món nào được ghi chú 📝</div>`;
    return;
  }
  $("#listItems").innerHTML = items.map((p) => `
    <div class="cart-row">
      <div class="nm">${p.name}<div class="pr">Giá tham khảo: ${p.sale ? money(p.sale) : "Liên hệ"} · ${statusText(p)}</div></div>
      <button class="rm" data-rm="${p.id}" aria-label="Bỏ món này">✕</button>
    </div>`).join("");
}

function listText() {
  const items = listProducts();
  return (
    "Chào Lan Anh, mình đang quan tâm các sản phẩm sau, bạn tư vấn giúp mình nhé:\n" +
    items.map((p, i) => `${i + 1}. ${p.name} (${statusText(p).toLowerCase()}) - giá tham khảo trên web: ${p.sale ? money(p.sale) : "liên hệ"}`).join("\n") +
    "\nCảm ơn bạn!"
  );
}

function openList(open) {
  $("#drawer").classList.toggle("open", open);
  $("#overlay").classList.toggle("show", open);
}

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1600);
}

/* ---------- Sự kiện ---------- */
document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.dataset.cat) { state.cat = t.dataset.cat; renderTabs(); renderGrid(); }
  if (t.dataset.note) toggleNote(+t.dataset.note);
  if (t.dataset.rm) removeNote(+t.dataset.rm);
  if (t.closest("#navLinks")) $("#navLinks").classList.remove("open");
});

$("#search").addEventListener("input", (e) => { state.q = e.target.value; renderGrid(); });
$("#statusFilter").addEventListener("change", (e) => { state.status = e.target.value; renderGrid(); });
$("#sortBy").addEventListener("change", (e) => { state.sort = e.target.value; renderGrid(); });
$("#listBtn").addEventListener("click", () => openList(true));
$("#closeList").addEventListener("click", () => openList(false));
$("#overlay").addEventListener("click", () => openList(false));
$("#burger").addEventListener("click", () => $("#navLinks").classList.toggle("open"));
$("#clearList").addEventListener("click", () => { list = []; saveList(); });

$("#copyList").addEventListener("click", async () => {
  if (!listProducts().length) return toast("Chưa có món nào được ghi chú");
  const text = listText();
  try { await navigator.clipboard.writeText(text); toast("Đã sao chép! Dán vào Zalo nhé 💕"); }
  catch (err) { prompt("Sao chép danh sách này rồi gửi cho mình nhé:", text); }
  setTimeout(() => window.open(CONFIG.zalo, "_blank"), 600);
});

/* Đổi "active" trên menu khi cuộn */
const sections = ["top", "san-pham", "ve-minh", "lien-he"];
window.addEventListener("scroll", () => {
  let cur = "top";
  sections.forEach((id) => {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top < 140) cur = id;
  });
  document.querySelectorAll("#navLinks a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + cur));
}, { passive: true });

$("#year").textContent = new Date().getFullYear();
renderTabs(); renderGrid(); renderList();
