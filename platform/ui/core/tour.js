// core/tour.js — HƯỚNG DẪN cho người mới: danh sách checkpoint (mỗi checkpoint = 1 chức năng) + tour spotlight
// khoanh vùng và chỉ từng bước ngay trên màn hình thật, chạy trên DỮ LIỆU MẪU NGẪU NHIÊN (core/demo.js).
// - Lần đầu đăng nhập: tự mở bảng "Bắt đầu nhanh". Sau đó mở lại bằng nút "Hướng dẫn" trên topbar.
// - Bỏ qua bất cứ lúc nào (nút, phím Esc). Xem lại checkpoint đã xong. Tiến độ lưu ở trình duyệt (localStorage).
// - Trong hướng dẫn mọi lời gọi API đi qua demoApi: KHÔNG có request nào ghi lên máy chủ; thoát là nạp lại dữ liệu thật.

import { $, esc, icon, toast, openOverlay, delegate } from "./ui.js";
import { state, can, enterDemo, exitDemo, moveEntry, getList, emit, setPref } from "./store.js";
import { CURRENT, RELEASES } from "../data/releases.js";
import { makeDemo, demoApi } from "./demo.js";
import { inDemo } from "../data/live.js";
import { invalidate as invalidateReports } from "../views/reports.js";
import { invalidateAll as invalidateAdmin } from "../views/admin.js";
import { seenVersion, markSeen } from "../views/about.js";

const KEY = "markus_v2_tour";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...v })); } catch (e) {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Kịch bản: mỗi checkpoint là một chuỗi bước { hash?, sel, title, body, place?, run? } ----------
   QUY TẮC DỰ ÁN (CLAUDE.md): tính năng mới / đổi giao diện → thêm hoặc sửa checkpoint ở đây trong CÙNG lần release,
   ghi `since` = phiên bản (data/releases.js). Checkpoint mới hơn bản người dùng đã xem hiện nhãn "Mới".
   `perm` = chỉ hiện với vai trò có quyền đó. Selector ưu tiên [data-tour=…] để đổi giao diện không làm gãy hướng dẫn. */
export const CHECKPOINTS = [
  { id: "discover", since: "1.0.0", title: "Tìm creator phù hợp", goal: "Lọc kho creator, đọc view trung bình / ER, lưu vào campaign.", steps: [
    { hash: "#/kham-pha", sel: "[data-tour=ask]", title: "Hỏi bằng câu tự nhiên", body: "Gõ như nói chuyện: “creator mẹ bỉm TP.HCM dưới 500K follower, view tốt”. AI đọc câu và đặt bộ lọc giúp bạn (Ctrl K)." },
    { sel: ".disc-side", title: "Bộ lọc chi tiết", body: "Lọc theo nền tảng, tier, ngành, khu vực, giá… Mỗi lựa chọn lọc ngay danh sách bên phải.", place: "right" },
    { sel: ".res-stats, .disc-table tbody", title: "Chỉ số tự cập nhật", body: "View trung bình và ER tính từ các clip gần nhất (YouTube tự đọc mỗi ngày; TikTok, Facebook, Instagram nhập tay). Admin chỉnh công thức được." },
    { sel: "[data-save]", title: "Lưu vào campaign", body: "Bấm để đưa creator vào bước Ứng viên của một campaign (hoặc tạo campaign mới ngay tại đây)." },
    { since: "1.4.0", sel: "[data-tour=view-table]", title: "Xem dạng Bảng", body: "Muốn so nhanh nhiều người thì chuyển sang Bảng: mỗi dòng có view trung bình, ER, kênh, và giá tham khảo nếu bạn được xem giá. Mỗi trang 10 người.", todo: "Xem màn hình tự chuyển sang Bảng, rồi bấm “Tiếp”.", run: demoTable },
    { since: "1.4.0", sel: "[data-tour=row-more]", title: "Xem clip ngay trên dòng", body: "Bấm “Xem clip” để mở các clip gần nhất kèm số view và link trang của creator. Bấm lần nữa để thu gọn." },
    { since: "1.4.0", sel: "[data-tour=pick]", title: "Chọn nhiều người, xuất profile", body: "Tick từ 1 đến 10 người, thanh dưới màn hình hiện nút “Xuất profile”: tải Excel hoặc in / lưu PDF để gửi khách. File không có giá, trừ khi vai trò của bạn xem được giá và tự bật lên." },
  ] },
  { id: "campaign", since: "1.0.0", title: "Tạo & quản lý campaign", goal: "Nháp → Đang chạy → Hoàn thành, cài đặt ngày, ngân sách, các bước.", steps: [
    { hash: "#/campaign", sel: "[data-act=new]", title: "Tạo campaign", body: "Campaign mới luôn bắt đầu ở trạng thái Nháp. Campaign nháp xoá được." },
    { sel: "[data-tour=camp-status-filter]", title: "Lọc theo trạng thái", body: "Xem nhanh campaign Nháp, Đang chạy hay đã Hoàn thành." },
    { sel: "[data-tour=camp-delete]", title: "Xoá campaign", body: "Xoá chỉ ẩn campaign khỏi danh sách và báo cáo — dữ liệu vẫn được giữ, Admin khôi phục được. Campaign đã chạy chỉ Admin xoá." },
    { hash: "#/campaign/demo-run?tab=ung-vien", sel: "[data-tour=camp-lifecycle]", title: "Vòng đời campaign", body: "Từ lên kế hoạch tới đang chạy và hoàn thành. Nút “Hoàn thành campaign” chốt số liệu để báo cáo; mở lại được nếu cần." },
    { sel: "[data-tour=camp-settings]", title: "Cài đặt campaign", body: "Mô tả / brief, KPI view, ngân sách, ngày chạy, khoảng ngày theo dõi bài đăng và thêm / sửa / xoá / sắp xếp các bước liên hệ." },
    { since: "1.4.0", sel: "[data-tour=comments]", title: "Trao đổi chung", body: "Ghi ý kiến về campaign ở đây, bước nào cũng có khung này. Ghi @tên chỉ để tô nổi, người đó không nhận thông báo." },
    { since: "1.4.0", perm: "edit", sel: "[data-tour=comment-share]", title: "Nội bộ hay cho Viewer thấy", body: "Câu bạn viết mặc định là nội bộ, chỉ team đọc được. Muốn khách đọc thì tick ô này trước khi gửi. Mỗi câu có nhãn “Nội bộ” hoặc “Viewer thấy được”." },
  ] },
  { id: "candidates", since: "1.0.0", title: "Chọn & duyệt ứng viên", goal: "So sánh, ước tính KPI, duyệt creator sang bước Liên hệ.", steps: [
    { hash: "#/campaign/demo-run?tab=ung-vien", sel: ".project-bar", title: "Ước tính KPI", body: "View dự kiến của creator đã duyệt so với KPI của campaign — biết ngay còn thiếu bao nhiêu." },
    { since: "1.4.0", perm: "price", sel: "[data-tour=budget]", title: "Cân ngân sách", body: "Tổng giá của creator đã duyệt và ứng viên so với ngân sách campaign, còn lại bao nhiêu và CPV ước tính. Vượt thì thanh chuyển đỏ và ghi rõ vượt mấy đồng. Ai chưa có giá được đếm riêng." },
    { since: "1.4.0", sel: "[data-tour=comment-kol]", title: "Trao đổi về từng creator", body: "Bấm để hỏi hoặc góp ý riêng về creator này. Câu gửi ở đây cũng hiện trong khung Trao đổi cuối trang, kèm tên creator." },
    { perm: "edit", sel: "[data-commit], [data-act=commit-all]", title: "Duyệt ứng viên", body: "Bấm Duyệt để chuyển creator sang bước Liên hệ. Có thể duyệt từng người hoặc cả danh sách." },
    { since: "1.4.0", perm: "edit", sel: "[data-tour=reject]", title: "Loại kèm lý do", body: "Creator không hợp thì bấm Loại và chọn lý do. Cả nhóm thấy lý do nên không đề xuất lại nhầm. Ở bước Liên hệ cũng có nút này." },
    { since: "1.4.0", perm: "edit", sel: "[data-tour=rejected]", title: "Xem lại người đã loại", body: "Mở mục này để xem ai bị loại và vì sao. Bấm “Đưa lại” thì creator về bước Ứng viên. Thêm lại từ Khám phá thì app hỏi trước." },
  ] },
  { id: "contact", since: "1.0.0", title: "Kéo thả tiến độ liên hệ", goal: "Đưa creator qua các bước tới “Đã chốt” bằng kanban.", steps: [
    { hash: "#/campaign/demo-run?tab=lien-he", sel: ".kanban", title: "Kanban các bước", body: "Mỗi cột là một bước (đổi được ở Cài đặt). Kéo thẻ creator sang cột khác để cập nhật — tự ghi vào CRM của creator." },
    { sel: ".kb-card", title: "Thử kéo thả", body: "Xem ví dụ: thẻ này sẽ tự chuyển sang bước kế tiếp. Trên điện thoại / bàn phím dùng ô chọn bước trên thẻ hoặc Alt + ← →.", todo: "Nhìn thẻ được nhấc lên và tự sang cột bên cạnh, rồi bấm “Tiếp”.", run: demoMove },
    { sel: "[data-tour=contact-view]", title: "Kanban hoặc Bảng", body: "Chuyển sang dạng bảng để lọc, chọn nhiều dòng và đổi tiến độ hàng loạt." },
  ] },
  { id: "tracking", since: "1.0.0", title: "Theo dõi bài đăng", goal: "Ghi nhận bài đăng và số view của creator đã chốt.", steps: [
    { hash: "#/campaign/demo-run?tab=theo-doi", sel: "[data-tour=track-head]", title: "View đã giao so với KPI", body: "Tổng view, số bài, tương tác của các bài đã đăng. YouTube tự tìm video trong khoảng ngày theo dõi (bật ở Cài đặt)." },
    { sel: "[data-tour=post-add]", title: "Thêm bài đăng", body: "Dán link TikTok / Facebook / Instagram / YouTube và nhập số liệu; sửa số ngay trên bảng mỗi khi cập nhật." },
  ] },
  { id: "report", since: "1.0.0", title: "Xem báo cáo", goal: "Báo cáo campaign cho khách và tổng quan cho team.", steps: [
    { hash: "#/campaign/demo-run?tab=bao-cao", sel: ".report-kpis", title: "Báo cáo campaign", body: "View đã giao, % KPI, ER, chi phí và CPV (chỉ vai trò xem được giá), hiệu quả từng creator." },
    { sel: "[data-tour=report-csv]", title: "Xuất CSV / In PDF", body: "Gửi khách hoặc mở bằng Excel / Google Sheet." },
    { hash: "#/bao-cao", sel: ".report-kpis", title: "Báo cáo tổng quan", body: "Mọi campaign bạn thấy. Quản lý và Admin có thêm bảng theo người phụ trách." },
  ] },
  { id: "metrics", since: "1.0.0", title: "Chỉ số của creator", goal: "Xem / nhập clip gần đây để tính view trung bình và ER.", steps: [
    { hash: "#/creator/DEMO-005?tab=kenh", sel: "[data-tour=profile-clips]", title: "Clip gần đây & chỉ số", body: "Mở để xem các clip dùng để tính, dán thêm clip mới (TikTok / Facebook / Instagram) hoặc đọc lại YouTube ngay." },
  ] },
  { id: "about", since: "1.0.0", title: "Góp ý, giới thiệu & bản mới", goal: "Gửi góp ý, xem release note và mở lại hướng dẫn.", steps: [
    { hash: "#/gioi-thieu", sel: "#release-notes", title: "Release note", body: "Mỗi phiên bản ghi rõ có gì mới, cải tiến và giới hạn hiện tại. Khi lên bản mới, app báo một lần và đánh dấu ở mục Giới thiệu." },
    { sel: "[data-tour=feedback]", title: "Gửi góp ý", body: "Một góp ý = một vấn đề. Màn hình, vai trò, phiên bản tự ghi kèm; bạn xem được trạng thái xử lý và phản hồi của Admin." },
    { since: "1.4.0", sel: "[data-tour=user-menu]", title: "Menu của bạn", body: "Đổi phong cách, sáng / tối, xem release note và đăng xuất đều nằm trong menu này." },
    { sel: "[data-tour=help]", title: "Xem lại hướng dẫn", body: "Mở lại danh sách checkpoint bất cứ lúc nào. Hướng dẫn cho tính năng mới có nhãn “Mới”." },
  ] },
  { id: "admin", since: "1.0.0", perm: "admin", title: "Quản trị hệ thống", goal: "Theo dõi máy chủ, lịch đồng bộ, góp ý và campaign đã xoá.", steps: [
    { since: "1.2.1", hash: "#/quan-tri?tab=he-thong", sel: "[data-tour=yt-issues]", title: "Kênh YouTube lỗi link", body: "Danh sách kênh không đọc được chỉ số (link không tồn tại, không phải link kênh…). Sửa link trên Google Sheet CREATOR_DB — lượt đọc sau tự cập nhật." },
    { hash: "#/quan-tri?tab=he-thong", sel: ".report-kpis", title: "Tình trạng hệ thống", body: "CPU, RAM, ổ đĩa và số tiến trình so với giới hạn gói hosting (không phải cả máy chủ dùng chung), dung lượng database và lần chạy gần nhất của các việc tự động." },
    { since: "1.3.0", hash: "#/quan-tri?tab=nguoi-dung", sel: "[data-tour=users-views]", title: "Duyệt người xin vào", body: "Ai đăng nhập bằng Google mà không có trong tab Employees sẽ vào “Chờ duyệt”. Chọn vai trò rồi bấm Duyệt; email lạ thì bấm Chặn. Chặn nhầm thì mở “Đã chặn” và bấm Bỏ chặn." },
    { since: "1.2.0", hash: "#/quan-tri?tab=nguoi-dung", sel: "[data-tour=users-table]", title: "Cấp quyền cho người dùng", body: "Người đăng nhập lần đầu luôn là Viewer (chỉ xem). Chọn vai trò ở cột “Vai trò” để cấp thêm quyền; người mới có nhãn “Mới”." },
    { hash: "#/quan-tri?tab=dong-bo", sel: "[data-act=sy-save]", title: "Lịch đồng bộ tự động", body: "Đặt tần suất nhập Google Sheet, đọc chỉ số YouTube, số kênh mỗi lượt và chu kỳ làm mới trên trình duyệt. Có nút chạy ngay." },
    { sel: "[data-tour=tutorial-reset]", title: "Đưa mọi người về hướng dẫn", body: "Cập nhật app không bắt ai xem lại hướng dẫn. Khi có thay đổi lớn, bấm nút này để mọi người thấy lại hộp chào và hướng dẫn từ đầu." },
    { hash: "#/quan-tri?tab=gop-y", sel: ".admin-tabs", title: "Hộp góp ý", body: "Đổi trạng thái (Mới → Đang xử lý → Đã xong) và ghi phản hồi — người gửi thấy ngay trong hộp Góp ý của họ." },
    { hash: "#/quan-tri?tab=da-xoa", sel: ".admin-tabs", title: "Campaign đã xoá", body: "Khôi phục campaign bị xoá nhầm, về đúng trạng thái trước khi xoá." },
  ] },
];

async function demoTable() {
  await sleep(900);
  if (!cur || state.viewMode === "table") return;
  setPref("viewMode", "table"); // trong hướng dẫn không lưu; thoát ra là về kiểu xem cũ
  emit("data");
  const b = document.querySelector("[data-tour=view-table]");
  if (b) place(b);
}

async function demoMove() {
  await sleep(900);
  const l = getList("demo-run");
  const e = l && l.entries.find((x) => x.stage === l.steps[0].key);
  if (!e) return;
  const card = document.querySelector(`[data-card="${e.id}"]`);
  card?.classList.add("tour-lift");
  await sleep(700);
  moveEntry(l.id, e.id, l.steps[1].key, 0); // chỉ đổi trên máy (dữ liệu mẫu)
  await sleep(400);
  const moved = document.querySelector(`[data-card="${e.id}"]`);
  moved?.classList.add("tour-flash");
  if (moved) place(moved);
}

/* ---------- Spotlight ---------- */
let ui = null, cur = null; // cur = { cp, i, all }
function mount() {
  if (ui) return ui;
  const hole = document.createElement("div");
  hole.className = "tour-hole";
  const tip = document.createElement("div");
  tip.className = "tour-tip card";
  tip.setAttribute("role", "dialog");
  tip.setAttribute("aria-live", "polite");
  const banner = document.createElement("div");
  banner.className = "tour-banner";
  banner.setAttribute("role", "status");
  banner.innerHTML = `<span class="tour-banner-mode">${icon("help", 16)}<strong>Chế độ hướng dẫn</strong></span><span class="tour-banner-txt"><span class="hide-m">Dữ liệu mẫu — bạn bấm gì cũng không lưu · </span><span data-tour-count></span></span><button class="btn btn-sm" type="button" data-tour-exit>Thoát hướng dẫn</button>`;
  document.body.append(hole, tip, banner);
  document.documentElement.classList.add("is-tour");
  banner.querySelector("[data-tour-exit]").addEventListener("click", () => stop());
  window.addEventListener("resize", reposition);
  window.addEventListener("scroll", reposition, true);
  document.addEventListener("keydown", onKey);
  ui = { hole, tip, banner };
  return ui;
}
function unmount() {
  if (!ui) return;
  window.removeEventListener("resize", reposition);
  window.removeEventListener("scroll", reposition, true);
  document.removeEventListener("keydown", onKey);
  ui.hole.remove(); ui.tip.remove(); ui.banner.remove();
  document.documentElement.classList.remove("is-tour");
  ui = null;
}
function onKey(e) {
  if (!cur) return;
  if (e.key === "Escape") { e.preventDefault(); stop(); }
  else if (e.key === "ArrowRight" && !e.altKey && !/input|select|textarea/i.test(e.target.tagName)) go(1);
  else if (e.key === "ArrowLeft" && !e.altKey && !/input|select|textarea/i.test(e.target.tagName)) go(-1);
}
let target = null;
function reposition() { if (target && ui) place(target); }
function place(el) {
  target = el;
  const r = el.getBoundingClientRect(), pad = 8;
  const { hole, tip } = ui;
  Object.assign(hole.style, { top: r.top - pad + "px", left: r.left - pad + "px", width: r.width + pad * 2 + "px", height: Math.min(r.height + pad * 2, innerHeight - 16) + "px" });
  const tw = Math.min(360, innerWidth - 32), th = tip.offsetHeight || 180;
  const step = cur.all[cur.i];
  // Điện thoại: thanh "Chế độ hướng dẫn" nằm ở đáy, khung giải thích phải dừng phía trên nó (nếu không nút "Tiếp" bị che).
  const bar = ui.banner.getBoundingClientRect(), floor = bar.top > innerHeight / 2 ? bar.top : innerHeight;
  let top, left;
  if (step.place === "right" && r.right + tw + 24 < innerWidth) { top = Math.max(16, r.top); left = r.right + 16; }
  else if (r.bottom + th + 24 < floor) { top = r.bottom + 14; left = r.left; }
  else if (r.top - th - 24 > 0) { top = r.top - th - 14; left = r.left; }
  else { top = floor - th - 16; left = r.left; }
  left = Math.max(16, Math.min(left, innerWidth - tw - 16));
  Object.assign(tip.style, { top: Math.max(16, top) + "px", left: left + "px", width: tw + "px" });
}
async function waitFor(sel, ms = 3500) {
  const t0 = Date.now();
  for (;;) {
    const el = [...document.querySelectorAll(sel)].find((n) => n.offsetParent !== null || n.getClientRects().length);
    if (el) return el;
    if (Date.now() - t0 > ms) return null;
    await sleep(120);
  }
}
async function show() {
  const step = cur.all[cur.i];
  mount();
  if (step.hash && location.hash !== step.hash) { location.hash = step.hash; await sleep(350); }
  const el = await waitFor(step.sel);
  if (!cur) return;
  if (!el) { if (cur.i < cur.all.length - 1) { cur.i++; return show(); } return finish(); } // bước không có trên màn này → bỏ qua
  el.scrollIntoView({ block: "center", behavior: "smooth" });
  await sleep(300);
  const n = cur.all.length;
  ui.tip.innerHTML = `<div class="tour-tip-top"><span class="badge badge-primary">${esc(step.cpTitle)}</span><span class="faint">${cur.i + 1}/${n}</span></div>
    <strong class="tour-tip-title">${esc(step.title)}</strong><p>${esc(step.body)}</p>
    <p class="tour-do">${icon("chevR", 14)}<span><strong>Việc của bạn:</strong> ${esc(step.todo || (cur.i === n - 1 ? "Bấm “Xong” để hoàn thành." : "Đọc phần được tô sáng, rồi bấm “Tiếp” (hoặc phím →)."))}</span></p>
    <div class="tour-dots" aria-hidden="true">${cur.all.map((_, k) => `<i class="${k === cur.i ? "on" : k < cur.i ? "done" : ""}"></i>`).join("")}</div>
    <div class="row-wrap tour-tip-act"><button class="btn btn-ghost btn-sm" type="button" data-t="skip">Thoát</button><span class="spacer"></span>
      ${cur.i ? `<button class="btn btn-sm" type="button" data-t="back">${icon("chevL", 14)} Trước</button>` : ""}
      <button class="btn btn-primary btn-sm" type="button" data-t="next">${cur.i === n - 1 ? "Xong" : `Tiếp ${icon("chevR", 14)}`}</button></div>`;
  const cnt = ui.banner.querySelector("[data-tour-count]");
  if (cnt) cnt.textContent = `Bước ${cur.i + 1}/${n}`;
  ui.tip.querySelector("[data-t=skip]").onclick = () => stop();
  ui.tip.querySelector("[data-t=back]")?.addEventListener("click", () => go(-1));
  ui.tip.querySelector("[data-t=next]").onclick = () => go(1);
  ui.hole.classList.remove("tour-pulse"); void ui.hole.offsetWidth; ui.hole.classList.add("tour-pulse");
  place(el);
  ui.tip.querySelector("[data-t=next]").focus({ preventScroll: true });
  // checkpoint coi là xong khi đã xem tới bước cuối của nó
  if (step.last) markDone(step.cpId);
  if (step.run) step.run();
}
function go(d) {
  if (!cur) return;
  const n = cur.i + d;
  if (n < 0) return;
  if (n >= cur.all.length) return finish();
  cur.i = n;
  show();
}
function markDone(id) { const done = new Set(read().done || []); done.add(id); write({ done: [...done] }); }

/** Chạy một (hoặc nhiều) checkpoint trên dữ liệu mẫu. */
export async function start(ids, { onlyAfter } = {}) {
  const cps = CHECKPOINTS.filter((c) => ids.includes(c.id));
  if (!cps.length) return;
  // last tính sau khi bỏ bước không hợp quyền: bước cuối chỉ dành cho vai trò khác thì chặng vẫn được tính là xong.
  // "Xem phần mới" (onlyAfter) bỏ các bước cũ; bước mới không có hash riêng thì mượn màn của bước trước nó trong chặng,
  // nếu không show() sẽ bỏ qua bước đó khi người dùng đang ở màn khác.
  const all = cps.flatMap((c) => {
    let screen;
    return c.steps.filter((s) => !s.perm || can(s.perm)).map((s, k, xs) => {
      if (s.hash) screen = s.hash;
      return { ...s, hash: s.hash || (onlyAfter ? screen : undefined), cpId: c.id, cpTitle: c.title, last: k === xs.length - 1 };
    });
  }).filter((s) => (!onlyAfter || newer(s.since || CHECKPOINTS.find((c) => c.id === s.cpId).since || "0", onlyAfter)));
  if (!all.length) return;
  closePanel();
  const back = location.hash;
  if (!inDemo()) { invalidateReports(); invalidateAdmin(); enterDemo(makeDemo(can("edit")), demoApi); }
  cur = { all, i: 0, back, newsOnly: !!onlyAfter };
  show();
}

/* ---------- Bản mới: chỉ báo khi có tính năng liên quan tới người này (theo vai trò) ----------
   Mục release note có thể là chuỗi (mọi người) hoặc { t, perm } (chỉ vai trò có quyền đó); release `notify: false`
   = chỉ sửa lỗi / nội bộ, không báo. Chỉ phần "new" và "improved" được tính là tính năng. */
const itemText = (x) => (typeof x === "string" ? x : x.t);
const forMe = (x) => typeof x === "string" || !x.perm || can(x.perm);
export function newsFor(since) {
  const items = RELEASES.filter((r) => newer(r.version, since) && r.notify !== false)
    .flatMap((r) => [...(r.new || []), ...(r.improved || [])].filter(forMe).map(itemText));
  const steps = visibleCheckpoints().flatMap((c) => c.steps.filter((s) => (!s.perm || can(s.perm)) && newer(s.since || c.since || "0", since)).map(() => c.id));
  return { items, steps: [...new Set(steps)], count: steps.length };
}
function newsDialog(news, since) {
  const o = openOverlay({
    kind: "modal",
    title: `Có gì mới cho bạn ở v${CURRENT.version}`,
    body: `<div class="welcome">
      <p class="welcome-lead">${icon("sparkles", 20)}<span>App vừa được cập nhật. Đây là những thay đổi liên quan tới công việc của bạn:</span></p>
      <ul class="bullets">${news.items.slice(0, 6).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      ${news.items.length > 6 ? `<p class="faint">…và ${news.items.length - 6} thay đổi khác trong release note.</p>` : ""}
      ${news.count ? `<p class="welcome-safe">${icon("help", 16)}<span>Có <strong>${news.count} bước hướng dẫn mới</strong> chỉ đúng phần vừa thay đổi (khoảng 1 phút, trên dữ liệu mẫu). Phần bạn đã xem không phải xem lại.</span></p>` : ""}
    </div>`,
    footer: `<a class="btn btn-ghost" href="#/gioi-thieu" data-n="notes">Xem release note</a><span class="spacer"></span>
      ${news.count ? `<button class="btn" type="button" data-n="close">Để sau</button><button class="btn btn-primary" type="button" data-n="tour" autofocus>${icon("play", 14)} Xem phần mới</button>`
        : `<button class="btn btn-primary" type="button" data-n="close" autofocus>Đã hiểu</button>`}`,
  });
  o.el.classList.add("welcome-modal");
  delegate(o.el, "click", "[data-n]", (e, b) => {
    o.close();
    if (b.dataset.n === "tour") start(news.steps, { onlyAfter: since });
  });
}
async function finish() {
  const newsOnly = cur?.newsOnly;
  await stop(false, true);
  if (newsOnly) toast("Đã xem phần mới", "Bạn đang dùng dữ liệu thật. Hướng dẫn đầy đủ vẫn ở nút “Hướng dẫn” nếu cần.");
  else doneDialog();
}
/** Thoát hướng dẫn. Thoát giữa chừng → báo rõ đã về dữ liệu thật và cách mở lại. */
export async function stop(reopen = false, finished = false) {
  const back = cur?.back;
  const midway = !!cur && !finished;
  cur = null; target = null;
  unmount();
  if (inDemo()) {
    invalidateReports(); invalidateAdmin();
    await exitDemo();
    emit("data"); emit("lists"); emit("shortlist");
    location.hash = back && !/demo-|DEMO-/.test(back) ? back : "#/kham-pha";
  }
  if (midway) toast("Đã thoát hướng dẫn", "Bạn đang dùng dữ liệu thật. Mở lại bất cứ lúc nào ở nút “Hướng dẫn” trên cùng.");
  if (reopen) openPanel();
}

/* ---------- Hộp chào: lần đầu đăng nhập, sau mỗi lần cập nhật app, hoặc khi Admin đưa mọi người về hướng dẫn ---------- */
const firstName = () => String(state.user?.name || "").trim().split(/\s+/).pop() || "bạn";
export function welcome({ returning = false, news = false } = {}) { // news: hiện hộp "Mới · vX" (mặc định tắt)
  closePanel();
  const list = visibleCheckpoints();
  let chosen = false;
  const o = openOverlay({
    kind: "modal",
    title: returning ? `Chào ${firstName()}, mừng bạn quay lại!` : `Chào ${firstName()}, rất vui được gặp bạn!`,
    body: `<div class="welcome">
      <p class="welcome-lead">${icon("sparkles", 20)}<span>${returning
        ? "Admin vừa mời mọi người xem lại hướng dẫn vì app có thay đổi lớn. Đi lại một vòng ngắn nhé — vài phút thôi."
        : "Đây là <strong>Markus Creator OS</strong> — nơi tìm creator, chạy campaign và xem báo cáo ở cùng một chỗ. Mình đi một vòng ngắn nhé?"}</span></p>
      ${news ? `<div class="welcome-news"><span class="badge badge-primary">Mới · v${esc(CURRENT.version)}</span><strong>${esc(CURRENT.title)}</strong><a class="link-btn" href="#/gioi-thieu" data-w="notes">Xem có gì mới</a></div>` : ""}
      <h3 class="welcome-h">Hướng dẫn hoạt động thế nào?</h3>
      <ol class="welcome-steps">
        <li><b>1</b><span><strong>Một vùng trên màn hình được tô sáng</strong>, kèm khung giải thích ngắn bên cạnh.</span></li>
        <li><b>2</b><span><strong>Bấm “Tiếp”</strong> (hoặc phím →) để sang bước sau, “Trước” để quay lại.</span></li>
        <li><b>3</b><span><strong>Muốn dừng?</strong> Bấm “Thoát hướng dẫn” trên thanh tím hoặc phím Esc — lúc nào cũng được.</span></li>
      </ol>
      <p class="welcome-safe">${icon("lock", 16)}<span>Trong lúc hướng dẫn, app dùng <strong>dữ liệu mẫu</strong>: bạn bấm gì cũng không ảnh hưởng dữ liệu thật. Thanh tím <em>“Chế độ hướng dẫn”</em> luôn cho biết bạn đang ở đâu.</span></p>
      ${state.user?.role === "viewer" ? `<p class="welcome-news">${icon("lock", 16)}<span>Bạn đang ở quyền <strong>Viewer</strong> (chỉ xem) — mặc định cho người mới. Cần xem giá, liên hệ hoặc tạo campaign? Nhờ Admin cấp quyền ở <em>Quản trị → Người dùng</em>.</span></p>` : ""}
      <p class="faint">${list.length} chặng ngắn · khoảng ${list.length} phút · bỏ dở thì lần sau xem tiếp được.</p>
    </div>`,
    footer: `<button class="btn btn-ghost" type="button" data-w="later">Để sau</button><span class="spacer"></span>
      <button class="btn" type="button" data-w="pick">Chọn phần muốn xem</button>
      <button class="btn btn-primary" type="button" data-w="start" autofocus>${icon("play", 14)} Bắt đầu hướng dẫn</button>`,
    onClose: () => { if (!chosen) toast("Mở lại bất cứ lúc nào", "Bấm nút “Hướng dẫn” ở thanh trên cùng."); },
  });
  o.el.classList.add("welcome-modal");
  delegate(o.el, "click", "[data-w]", (e, b) => {
    const w = b.dataset.w;
    chosen = w !== "later";
    o.close();
    if (w === "start") start(list.map((c) => c.id));
    else if (w === "pick") openPanel();
  });
}

/* ---------- Hộp kết thúc: khen, nói rõ đã về dữ liệu thật, gợi ý việc tiếp theo ---------- */
function doneDialog() {
  const done = new Set(read().done || []);
  const list = visibleCheckpoints();
  const left = list.filter((c) => !done.has(c.id));
  const o = openOverlay({
    kind: "modal",
    title: left.length ? "Xong chặng này rồi!" : `Tuyệt vời, ${firstName()}! Bạn đã xem hết hướng dẫn`,
    body: `<div class="welcome">
      <p class="welcome-lead">${icon("checkCircle", 20)}<span>Bạn đã xong <strong>${list.length - left.length}/${list.length}</strong> chặng. App đã quay về <strong>dữ liệu thật</strong> — từ giờ mọi thay đổi đều được lưu.</span></p>
      ${left.length ? `<p class="welcome-news"><span class="badge">Chặng tiếp theo</span><strong>${esc(left[0].title)}</strong><span class="faint">${esc(left[0].goal)}</span></p>` : ""}
      <h3 class="welcome-h">Bắt đầu từ đâu?</h3>
      <div class="welcome-next">
        <a class="card welcome-go" href="#/kham-pha" data-d="go">${icon("compass", 18)}<span><strong>Tìm creator</strong><span class="dt-sub">Lọc kho creator hoặc hỏi bằng câu tự nhiên.</span></span></a>
        <a class="card welcome-go" href="#/campaign" data-d="go">${icon("users", 18)}<span><strong>Tạo campaign</strong><span class="dt-sub">Bắt đầu ở trạng thái Nháp, sửa thoải mái.</span></span></a>
        <button class="card welcome-go" type="button" data-d="feedback">${icon("message", 18)}<span><strong>Gửi góp ý</strong><span class="dt-sub">Chỗ nào khó dùng, nói với team một câu.</span></span></button>
      </div>
    </div>`,
    footer: `<button class="btn btn-ghost" type="button" data-d="panel">Danh sách hướng dẫn</button><span class="spacer"></span>
      ${left.length ? `<button class="btn" type="button" data-d="close">Để sau</button><button class="btn btn-primary" type="button" data-d="next" autofocus>${icon("play", 14)} Xem chặng tiếp theo</button>`
        : `<button class="btn btn-primary" type="button" data-d="close" autofocus>Bắt đầu làm việc</button>`}`,
  });
  o.el.classList.add("welcome-modal");
  delegate(o.el, "click", "[data-d]", (e, b) => {
    const d = b.dataset.d;
    o.close();
    if (d === "next") start(left.map((c) => c.id));
    else if (d === "panel") openPanel();
    else if (d === "feedback") $("#btn-feedback")?.click();
  });
}

/* ---------- Bảng checkpoint "Bắt đầu nhanh" ---------- */
let panel = null;
function closePanel() { panel?.remove(); panel = null; }
const newer = (a, b) => { const x = a.split(".").map(Number), y = (b || "0").split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
export const visibleCheckpoints = () => CHECKPOINTS.filter((c) => !c.perm || can(c.perm));
export function openPanel() {
  closePanel();
  const before = read().version; // phiên bản hướng dẫn người dùng đã xem lần trước
  write({ seen: true, version: CURRENT.version });
  const done = new Set(read().done || []);
  const list = visibleCheckpoints();
  const isNew = (c) => before && c.steps.some((s) => newer(s.since || c.since || "0", before));
  panel = document.createElement("section");
  panel.className = "tour-panel card";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Bắt đầu nhanh");
  const pct = Math.round((list.filter((c) => done.has(c.id)).length / list.length) * 100);
  panel.innerHTML = `<header class="tour-panel-head"><span class="tour-ring" style="--p:${pct}"><span>${list.filter((c) => done.has(c.id)).length}/${list.length}</span></span>
      <div><strong>Bắt đầu nhanh</strong><span class="dt-sub">${list.length} checkpoint · mỗi cái 1 phút · chạy trên dữ liệu mẫu, không ảnh hưởng dữ liệu thật</span></div>
      <button class="btn btn-ghost btn-icon btn-sm" type="button" data-p="close" aria-label="Đóng">${icon("xmark", 16)}</button></header>
    <ol class="tour-cps">${list.map((c, i) => `<li class="${done.has(c.id) ? "is-done" : ""}"><span class="tour-cp-n">${done.has(c.id) ? icon("check", 14) : i + 1}</span>
      <span class="tour-cp-txt"><strong>${esc(c.title)}${isNew(c) ? ` <span class="badge badge-primary">Mới</span>` : ""}</strong><span class="dt-sub">${esc(c.goal)}</span></span>
      <button class="btn btn-sm ${done.has(c.id) ? "" : "btn-primary"}" type="button" data-cp="${c.id}">${done.has(c.id) ? "Xem lại" : "Bắt đầu"}</button></li>`).join("")}</ol>
    <footer class="row-wrap tour-panel-foot"><button class="btn btn-primary" type="button" data-p="all">${icon("play", 14)} Xem lần lượt tất cả</button><span class="spacer"></span>
      <a class="btn btn-ghost btn-sm" href="#/gioi-thieu" data-p="about">Giới thiệu & release note</a>${can("admin") ? `<a class="btn btn-ghost btn-sm" href="#/quan-tri" data-p="admin-link">Quản trị</a>` : ""}<button class="btn btn-ghost btn-sm" type="button" data-p="later">Để sau</button>${done.size ? `<button class="btn btn-ghost btn-sm" type="button" data-p="reset">Đặt lại tiến độ</button>` : ""}</footer>`;
  document.body.appendChild(panel);
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button, a");
    if (!b) return;
    if (b.dataset.cp) start([b.dataset.cp]);
    else if (b.dataset.p === "all") { const todo = list.filter((c) => !done.has(c.id)); start((todo.length ? todo : list).map((c) => c.id)); }
    else if (b.dataset.p === "reset") { write({ done: [] }); openPanel(); }
    else closePanel();
  });
  panel.querySelector("[data-cp]")?.focus({ preventScroll: true });
}

/** Gắn nút "Hướng dẫn" vào topbar; lần đầu, sau mỗi lần deploy hoặc khi Admin đặt lại → hộp chào. Trả về true nếu mở hộp chào. */
export function initTour(btn) {
  if (!btn) return false;
  btn.innerHTML = `${icon("help", 18)}<span class="tb-label">Hướng dẫn</span>`;
  btn.addEventListener("click", () => (panel ? closePanel() : openPanel()));
  if (!state.user) return false;
  const t = read();
  const reset = (state.config && state.config.tutorialReset) || "";
  // 1) Chưa xem hướng dẫn bao giờ → hộp chào.
  if (!t.seen) {
    write({ seen: true, version: CURRENT.version, reset, done: [] });
    markSeen();
    setTimeout(() => welcome({}), 700);
    return true;
  }
  // 2) Admin bấm "Đưa mọi người về hướng dẫn ngay" (deploy KHÔNG bao giờ làm việc này).
  if (t.reset === undefined) write({ reset }); // trình duyệt từ bản cũ: ghi nhận lặng lẽ, không bắt xem lại
  else if (reset && t.reset !== reset) {
    write({ reset, done: [], version: CURRENT.version });
    markSeen();
    setTimeout(() => welcome({ returning: true }), 700);
    return true;
  }
  // 3) Bản mới: chỉ báo khi có tính năng liên quan tới người này; còn lại ghi nhận lặng lẽ.
  const since = t.version || seenVersion() || CURRENT.version;
  if (since === CURRENT.version) return false;
  const news = newsFor(since);
  write({ version: CURRENT.version });
  markSeen();
  if (!news.items.length && !news.count) return false;
  setTimeout(() => newsDialog(news, since), 900);
  return true;
}
