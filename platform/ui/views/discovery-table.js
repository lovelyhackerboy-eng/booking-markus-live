// views/discovery-table.js — kiểu xem "Bảng" của Khám phá: giá, view trung bình, ER trên từng dòng; bấm "Xem clip" mở
// dòng con có clip gần nhất và link trang của creator; chia trang (mặc định 10 người).
// Cột giá chỉ vẽ cho vai trò có quyền "price", cột quan hệ cho quyền "contact" (máy chủ cũng không gửi cho vai trò khác).
// Clip không nằm trong snapshot: chỉ tải của creator vừa mở, không tải cho cả bảng.

import { $, $$, esc, icon, delegate, toast, fmtNum, fmtPct, fmtDate, relTime } from "../core/ui.js";
import { state, can, setPref, getCreator, pendingOf, activeList, rejectionOf, inShortlist, addCandidates } from "../core/store.js";
import { api } from "../data/live.js";
import { PLATFORMS } from "../data/catalog.js";
import { channelOrder, metricPlatform, rateFor, SOW_KINDS, totalFollowers } from "../core/filters.js";
import { brandChips, channelCells, creatorCell, money, plat, relBadge, repBadge, scorePill, stars, tierBadge, whyHtml } from "../core/parts.js";
import { rejectedSlot } from "./rejection.js";
import { saveLabel } from "./lists.js";
import { openExportProfiles } from "./export-profiles.js";

const SIZES = [10, 20, 50];
const CLIPS = 5;
const NONE = `<span class="faint">Chưa có</span>`;
const val = (v, fmt) => (v == null ? NONE : `<strong class="num">${fmt(v)}</strong>`);
const safe = (url) => (/^https?:\/\//i.test(url || "") ? esc(url) : "");

/* ---------- Chọn nhiều: tick để xuất profile hoặc thêm vào Ứng viên; giữ qua các trang và khi đổi bộ lọc ---------- */
const picked = new Set();
const pickedList = () => [...picked].map(getCreator).filter(Boolean); // bỏ id không còn trong kho (vd. dữ liệu mẫu của hướng dẫn)
export const pickedCount = () => pickedList().length;

/* ---------- Dòng ---------- */
/** Giá thấp nhất trên Sheet; đang lọc theo loại SOW thì lấy giá của loại đó. Giá chỉ ghi bằng chữ thì dẫn tới hồ sơ. */
function priceCell(c) {
  const kind = state.filters.rateSow, r = rateFor(c, kind);
  if (r) return `<strong>${money(r.amount)}</strong><span class="dt-sub">${esc(r.sow)}</span>`;
  if (!kind && c.rates.some((x) => x.text)) return `<a href="#/creator/${c.id}?tab=thuong-mai">Xem hồ sơ</a><span class="dt-sub">Giá ghi bằng chữ</span>`;
  return `${NONE}${kind ? `<span class="dt-sub">giá ${SOW_KINDS[kind]}</span>` : ""}`;
}
const columns = (active) => 6 + (can("price") ? 1 : 0) + (can("contact") ? 1 : 0) + (active ? 1 : 0); // cột brand ẩn bằng CSS vẫn tính

function rowHtml(r, active, flagBrands) {
  const c = r.c, mp = metricPlatform(c, state.filters), h = c.channels[mp], on = picked.has(c.id), pend = pendingOf(c.id);
  const why = whyHtml(r, active), open = expanded.has(c.id), from = `${PLATFORMS[mp].label}${h.sample ? ` · ${h.sample} clip` : ""}`;
  return `<tbody class="${on ? "is-selected" : ""} ${c.rel.status === "dnr" ? "is-flagged" : ""}">
    <tr>
      <td class="t-check"><label class="check"><input type="checkbox" data-pick="${c.id}" data-tour="pick" ${on ? "checked" : ""} aria-label="Chọn ${esc(c.name)}" /></label></td>
      <td class="t-main">${creatorCell(c)}<span class="row-acts">${tierBadge(c.tier)}${rejectedSlot(c)}${repBadge(c)}</span>
        <span class="row-acts"><button class="btn btn-sm row-more" type="button" data-more="${c.id}" data-tour="row-more" aria-expanded="${open}" aria-controls="more-${c.id}" aria-label="Xem clip và link của ${esc(c.name)}">${icon("chevD", 14)} Xem clip</button><button class="btn btn-sm btn-primary" type="button" data-save="${c.id}" data-compact aria-haspopup="menu" title="Lưu vào campaign">${saveLabel(c.id, true)}</button></span></td>
      ${can("price") ? `<td data-label="Giá tham khảo" class="t-right">${priceCell(c)}</td>` : ""}
      <td data-label="View trung bình" class="t-right">${val(h.avgViews.value, fmtNum)}<span class="dt-sub">${from}</span></td>
      <td data-label="ER" class="t-right">${val(h.er.value, fmtPct)}<span class="dt-sub">${PLATFORMS[mp].label}</span></td>
      <td data-label="Kênh" class="t-ch">${channelCells(c)}<span class="dt-sub">tổng ~${fmtNum(totalFollowers(c))} · ${relTime(c.lastSynced)}${pend ? " · chờ duyệt" : ""}</span></td>
      <td data-label="Brand đã hợp tác" class="t-full" data-f="brands">${brandChips(c, 3, flagBrands)}</td>
      ${can("contact") ? `<td data-label="Quan hệ">${relBadge(c.rel.status)}<span class="dt-sub"><span data-f="metricsExtra">${stars(c.rel.score)} · </span>${esc(c.rel.owner)}</span></td>` : ""}
      ${active ? `<td data-label="Độ phù hợp (AI)">${scorePill(r)}</td>` : ""}
    </tr>${why ? `<tr class="dt-why"><td colspan="${columns(active)}" class="t-full">${why}</td></tr>` : ""}${open ? moreRow(c, columns(active)) : ""}
  </tbody>`;
}

export function tableHtml(list, active, flagBrands) {
  return `<div class="dt-wrap" id="${"tbl" + (active ? "-fit" : "")}"><table class="dt disc-table">
    <thead><tr><th class="t-check"><label class="check" title="Chọn cả trang"><input type="checkbox" data-pick-all ${list.every((r) => picked.has(r.c.id)) ? "checked" : ""} aria-label="Chọn cả trang này" /></label></th><th>Creator</th>${can("price") ? `<th class="t-right">Giá tham khảo</th>` : ""}<th class="t-right">View trung bình</th><th class="t-right"><abbr title="Engagement rate: tỉ lệ tương tác">ER</abbr></th><th title="Bấm vào từng kênh để mở trang của creator">Kênh ${icon("external", 12)}</th><th data-f="brands">Brand đã hợp tác</th>${can("contact") ? "<th>Quan hệ</th>" : ""}${active ? "<th>Phù hợp</th>" : ""}</tr></thead>
    ${list.map((r) => rowHtml(r, active, flagBrands)).join("")}
  </table></div>`;
}
/** Dòng giải thích số trong bảng: nói thẳng giá là giá gì, cho việc gì. */
export const tableNote = () => `<p class="faint tbl-note">${can("price") ? "<strong>Giá tham khảo</strong> là giá thấp nhất đang ghi trên Google Sheet, cho loại việc ghi ngay dưới số. Đây là giá mua, chưa thương lượng. " : ""}View trung bình và ER tính trên kênh chính, hoặc trên nền tảng bạn đang lọc.</p>`;

/** Thanh nổi khi đang chọn: đứng thay thanh "N ứng viên" để không chồng hai thanh. */
export function pickDock() {
  const n = pickedCount(), l = activeList();
  return `<div class="dock dock-pick" role="region" aria-label="Creator đang chọn">
    <span>${icon("checkCircle", 16)} Đã chọn <strong>${n}</strong></span><button class="btn btn-sm btn-ghost" type="button" data-pick-clear>Bỏ chọn</button><span class="spacer"></span>
    ${can("edit") && l ? `<button class="btn btn-sm" type="button" data-pick-add title="Thêm vào Ứng viên của campaign ${esc(l.name)}">${icon("plus", 14)} Thêm vào Ứng viên</button>` : ""}
    <button class="btn btn-sm btn-primary" type="button" data-pick-export>${icon("export", 14)} Xuất ${n} profile</button></div>`;
}
/** Thêm người đã chọn vào Ứng viên của campaign đang làm. Người từng bị loại thì không thêm lặng lẽ: nêu tên để thêm từng người. */
async function addPicked() {
  const l = activeList(), list = pickedList(), no = list.filter((c) => rejectionOf(c.id, l.id));
  const fresh = list.filter((c) => !no.includes(c) && !inShortlist(c.id, l.id) && !l.entries.some((e) => e.id === c.id));
  const here = list.length - no.length - fresh.length;
  if (fresh.length && !(await addCandidates(l.id, fresh.map((c) => c.id)))) return;
  fresh.forEach((c) => picked.delete(c.id));
  const dnr = fresh.filter((c) => c.rel.status === "dnr");
  if (dnr.length) toast("Lưu ý: Do-Not-Recommend", `${dnr.map((c) => c.name).join(", ")} đang bị đánh dấu không đề xuất.`, "danger");
  if (no.length) toast(`Chưa thêm ${no.length} người đã bị loại`, `${no.map((c) => c.name).join(", ")}. Bấm “Lưu” trên từng dòng nếu vẫn muốn thêm lại.`, "warning");
  toast(fresh.length ? `Đã thêm ${fresh.length} creator vào Ứng viên` : "Không có ai mới để thêm", `${l.name}${here ? ` · ${here} người đã có sẵn trong campaign` : ""}`, fresh.length ? "" : "warning");
}

/* ---------- Dòng con: clip gần nhất + link trang ---------- */
const expanded = new Set(); // creator đang mở (giữ khi bảng vẽ lại)
const clips = new Map(); // creatorId → { state: "loading" | "ready" | "error", rows }
export const forgetClips = () => clips.clear(); // vào lại màn thì đọc số mới

function moreBody(c) {
  const d = clips.get(c.id), links = channelOrder(c).filter((p) => safe(c.channels[p].url));
  const list = !d || d.state === "loading" ? `<p class="faint" role="status">Đang tải clip…</p>`
    : d.state === "error" ? `<p class="faint" role="alert">Chưa tải được clip. <button class="btn btn-sm" type="button" data-more-retry="${c.id}">Thử lại</button></p>`
    : !d.rows.length ? `<p class="faint">Chưa có clip nào của ${esc(c.name)} trong hệ thống.${can("edit") ? ` <a href="#/creator/${c.id}?tab=kenh">Thêm clip ở hồ sơ</a>` : " Mở trang của creator ở bên để xem nội dung."}</p>`
    : `<ul class="clip-mini">${d.rows.map((x) => { const t = esc(x.title || `Clip ${PLATFORMS[x.platform]?.label || ""}${x.publishedAt ? " ngày " + fmtDate(x.publishedAt) : ""}`), u = safe(x.url);
        return `<li>${plat(x.platform, 18)}${u ? `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>` : `<span>${t}</span>`}<strong class="num">${x.views == null ? "Chưa có view" : fmtNum(x.views) + " view"}</strong><span class="faint">${x.publishedAt ? fmtDate(x.publishedAt) : "chưa rõ ngày"}</span></li>`; }).join("")}</ul>`;
  return `<div class="more-grid">
    <section aria-label="Clip gần nhất của ${esc(c.name)}"><h3>Clip gần nhất</h3>${list}</section>
    <section aria-label="Trang của ${esc(c.name)}"><h3>Trang của creator</h3><div class="row-wrap">${links.map((p) => `<a class="btn btn-sm" href="${safe(c.channels[p].url)}" target="_blank" rel="noopener noreferrer">${plat(p, 16)} ${PLATFORMS[p].label} ${icon("external", 12)}</a>`).join("") || `<span class="faint">Chưa có link kênh.</span>`}<a class="btn btn-sm" href="#/creator/${c.id}">${icon("person", 14)} Hồ sơ đầy đủ</a><button class="btn btn-sm" type="button" data-lookalike="${c.id}">${icon("similar", 14)} Tìm tương tự</button></div></section>
  </div>`;
}
const moreRow = (c, cols) => `<tr class="dt-more" id="more-${c.id}"><td colspan="${cols}" class="t-full"><div class="more-in">${moreBody(c)}</div></td></tr>`;
function fetchClips(id) {
  clips.set(id, { state: "loading", rows: [] });
  api(`/creators/${encodeURIComponent(id)}/clips`)
    .then((r) => clips.set(id, { state: "ready", rows: r.clips.slice(0, CLIPS) })) // máy chủ trả mới nhất trước
    .catch(() => clips.set(id, { state: "error", rows: [] }))
    .then(() => { const box = $(`[id="more-${id}"] .more-in`); if (box) box.innerHTML = moreBody(getCreator(id)); });
}
/** Mở / đóng ngay trên dòng, không vẽ lại bảng: nút giữ nguyên focus. */
function toggleMore(btn) {
  const id = btn.dataset.more, open = !expanded.has(id), body = btn.closest("tbody");
  btn.setAttribute("aria-expanded", String(open));
  if (!open) { expanded.delete(id); return body.querySelector(".dt-more")?.remove(); }
  expanded.add(id);
  if (clips.get(id)?.state !== "ready") fetchClips(id);
  body.insertAdjacentHTML("beforeend", moreRow(getCreator(id), body.closest("table").tHead.rows[0].cells.length));
}

/* ---------- Chia trang ---------- */
let page = 1, lastKey = "";
/** Cắt đúng trang đang xem. Đổi bộ lọc / cách sắp xếp thì về trang 1. */
export function pageOf(list) {
  const key = JSON.stringify([state.filters, state.sort, state.sortDir, state.tableSize]);
  if (key !== lastKey) { lastKey = key; page = 1; }
  const pages = Math.max(1, Math.ceil(list.length / state.tableSize));
  page = Math.min(page, pages);
  const from = (page - 1) * state.tableSize;
  return { rows: list.slice(from, from + state.tableSize), from, pages, last: page === pages };
}
export function pagerHtml(p, total) {
  if (total <= SIZES[0]) return "";
  return `<nav class="pager" aria-label="Chia trang kết quả">
    <span role="status">Đang xem <strong class="num">${p.from + 1}–${p.from + p.rows.length}</strong> trong <strong class="num">${total}</strong> creator</span><span class="spacer"></span>
    <label class="faint" for="tbl-size">Mỗi trang</label><select class="select" id="tbl-size">${SIZES.map((n) => `<option ${n === state.tableSize ? "selected" : ""}>${n}</option>`).join("")}</select>
    <button class="btn btn-sm" type="button" data-page="-1" ${page === 1 ? "disabled" : ""}>${icon("chevL", 14)} Trước</button><span class="num">Trang ${page}/${p.pages}</span><button class="btn btn-sm" type="button" data-page="1" ${p.last ? "disabled" : ""}>Sau ${icon("chevR", 14)}</button></nav>`;
}

/** Gắn sự kiện một lần cho cả màn. redraw = vẽ lại kết quả. */
export function wireTable(root, redraw, drawDock) {
  const sync = () => {
    $$("[data-pick]", root).forEach((cb) => { cb.checked = picked.has(cb.dataset.pick); cb.closest("tbody").classList.toggle("is-selected", cb.checked); });
    $$("[data-pick-all]", root).forEach((cb) => { cb.checked = $$("[data-pick]", cb.closest("table")).every((x) => x.checked); });
    drawDock();
  };
  const flip = (id, on) => { if (on) picked.add(id); else picked.delete(id); };
  delegate(root, "change", "[data-pick]", (e, cb) => { flip(cb.dataset.pick, cb.checked); sync(); });
  delegate(root, "change", "[data-pick-all]", (e, cb) => { $$("[data-pick]", cb.closest("table")).forEach((x) => flip(x.dataset.pick, cb.checked)); sync(); });
  delegate(root, "click", "[data-pick-clear]", () => { picked.clear(); sync(); $("[data-pick]", root)?.focus({ preventScroll: true }); });
  delegate(root, "click", "[data-pick-export]", () => openExportProfiles(pickedList().map((c) => ({ c }))));
  delegate(root, "click", "[data-pick-add]", async (e, b) => { b.disabled = true; await addPicked(); sync(); });
  delegate(root, "click", "[data-more]", (e, b) => toggleMore(b));
  delegate(root, "click", "[data-more-retry]", (e, b) => { const id = b.dataset.moreRetry; fetchClips(id); $(`[id="more-${id}"] .more-in`, root).innerHTML = moreBody(getCreator(id)); $(`[data-more="${id}"]`, root).focus(); });
  delegate(root, "click", "[data-page]", (e, b) => {
    page += +b.dataset.page;
    redraw();
    // Sang trang thì bắt đầu đọc từ dòng đầu bảng.
    $("#results", root).scrollIntoView({ block: "start" });
    $$("[data-more]", root)[0]?.focus({ preventScroll: true });
  });
  delegate(root, "change", "#tbl-size", (e, s) => { setPref("tableSize", +s.value); redraw(); $("#tbl-size", root)?.focus(); });
}
/** Dòng đang mở nhưng chưa có dữ liệu (vừa vào lại màn, vừa sang trang) → tải. */
export const loadOpenRows = (root) => $$(".dt-more", root).forEach((tr) => { const id = tr.id.slice(5); if (!clips.has(id)) fetchClips(id); });
