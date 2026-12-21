// views/rejection.js — "Đã loại": loại creator khỏi MỘT campaign kèm lý do, mục "Đã loại (N)" cuối campaign, và hỏi lại
// trước khi thêm người đã loại. Dùng chung cho Ứng viên, Liên hệ, Khám phá, menu "Lưu vào campaign" và Trợ lý AI.
// Khác nút ✕ "Bỏ": ✕ là gỡ người thêm nhầm, không để lại dấu; "Loại" ghi nhớ để cả nhóm không đề xuất lại.

import { $, $$, esc, icon, delegate, openOverlay, toast, relTime } from "../core/ui.js";
import { state, can, getCreator, getList, rejectionOf, rejectCreator, unrejectCreator, toggleShortlist, toggleInList } from "../core/store.js";
import { stepLabel } from "../data/live.js";
import { creatorCell } from "../core/parts.js";
import { commentBtn } from "./comments.js";

const REASONS = ["Giá cao", "Không hợp brief", "Khách không chọn", "Từng làm cho đối thủ"];
const MAX = 300;
let openFor = ""; // campaign đang mở mục "Đã loại" (giữ trạng thái khi màn được vẽ lại)
let focusUntil = 0; // vừa loại xong: thẻ vừa bấm không còn, đặt focus vào nơi hoàn tác qua các lần vẽ lại sau khi server trả lời
const focusBox = () => { if (document.activeElement === document.body) $("[data-tour=rejected] summary")?.focus({ preventScroll: true }); };

/** Nút "Loại" trên thẻ / dòng. Màn Campaign bắt sự kiện [data-reject] một lần cho cả hai bước. */
export const rejectBtn = (c, cls = "") => (can("edit") ? `<button class="btn btn-ghost btn-sm ${cls}" type="button" data-reject="${c.id}" data-tour="reject" aria-label="Loại ${esc(c.name)} khỏi campaign, có ghi lý do" title="Loại khỏi campaign kèm lý do. Đưa lại được ở mục “Đã loại” cuối trang.">${icon("ban", 14)} Loại</button>` : "");

/** Nhãn ở Khám phá: creator đã bị loại khỏi campaign đang làm. */
export const rejectedBadge = (creatorId) => {
  const r = rejectionOf(creatorId);
  return r ? `<span class="badge badge-danger" title="Lý do: ${esc(r.reason)}${r.by ? ` · ${esc(r.by)}` : ""}">Đã loại ở campaign này</span>` : "";
};

/** Chỗ cho nhãn trên ở Khám phá: onShortlist() của màn đó vẽ lại khi loại / đưa lại hoặc đổi campaign đang làm. */
export const rejectedSlot = (c) => `<span class="rejected-slot" data-rejected="${c.id}">${rejectedBadge(c.id)}</span>`;

/* ---------- Loại ---------- */
export function askReject(listId, creatorId) {
  const l = getList(listId), c = getCreator(creatorId);
  if (!l || !c || !can("edit")) return;
  if (state.bookings.some((b) => b.listId === listId && b.creatorId === creatorId && b.status !== "cancelled")) {
    openOverlay({
      kind: "modal", title: `Chưa loại được ${c.name}`,
      body: `<div class="banner banner-warning">${icon("alert")}<div><strong>Creator đang có booking trong campaign này</strong>Loại lúc này thì booking còn lại một mình, theo dõi và báo cáo sẽ lệch. Cần huỷ booking trước. App chưa có nút huỷ booking: bấm Góp ý để báo Admin.</div></div>`,
      footer: `<a class="btn" href="#/booking" data-close>Xem booking</a><span class="spacer"></span><button class="btn btn-primary" data-close type="button">Đã hiểu</button>`,
    });
    return;
  }
  const e = l.entries.find((x) => x.id === creatorId);
  const o = openOverlay({
    kind: "modal", title: `Loại ${c.name} khỏi campaign?`,
    body: `<div class="stack">
      <div class="field"><span class="field-label" id="rj-l">Vì sao loại?</span>
        <div class="chip-set rj-chips" role="group" aria-labelledby="rj-l">${REASONS.map((r) => `<button type="button" class="chip" data-rj="${esc(r)}" aria-pressed="false">${esc(r)}</button>`).join("")}<button type="button" class="chip" data-rj="" aria-pressed="false">Khác</button></div></div>
      <div class="field"><label for="rj-text">Lý do (sửa hoặc ghi thêm được)</label>
        <textarea class="textarea rj-text" id="rj-text" rows="2" maxlength="${MAX}" aria-describedby="rj-hint" placeholder="VD: Giá cao, báo 40 triệu cho 1 video"></textarea>
        <span class="field-hint" id="rj-hint" role="status">Người làm campaign này sẽ đọc được lý do. Tối đa ${MAX} ký tự.</span></div>
      <ul class="bullets rj-effects">
        <li><strong>Mất:</strong> ${e ? `bước liên hệ hiện tại (“${esc(stepLabel(l, e.stage))}”) và vị trí trên bảng` : "SOW đang chọn cho creator này"}.</li>
        <li><strong>Vẫn giữ:</strong> hồ sơ, ghi chú và lịch sử liên hệ của creator.</li>
        <li><strong>Hoàn tác:</strong> mở mục “Đã loại” ở cuối campaign, bấm “Đưa lại”. Creator về bước Ứng viên${e ? ", cần duyệt và chọn lại bước liên hệ" : ""}.</li>
      </ul></div>`,
    footer: `<span class="spacer"></span><button class="btn" data-close type="button">Huỷ</button><button class="btn btn-danger" type="button" id="rj-ok">Loại khỏi campaign</button>`,
  });
  const text = $("#rj-text", o.el);
  const mark = () => $$("[data-rj]", o.el).forEach((b) => b.setAttribute("aria-pressed", String(!!b.dataset.rj && text.value.startsWith(b.dataset.rj))));
  delegate(o.el, "click", "[data-rj]", (ev, b) => {
    text.value = b.dataset.rj;
    mark();
    if (!b.dataset.rj) { b.setAttribute("aria-pressed", "true"); text.focus(); }
  });
  text.addEventListener("input", mark);
  $("#rj-ok", o.el).addEventListener("click", () => {
    const reason = text.value.trim();
    if (!reason) {
      const h = $("#rj-hint", o.el);
      h.textContent = "Chọn hoặc ghi một lý do để cả nhóm biết vì sao loại.";
      h.classList.add("rj-need");
      return text.focus();
    }
    o.close();
    focusUntil = Date.now() + 4000;
    rejectCreator(listId, creatorId, reason).then((r) => { if (r) toast(`Đã loại ${c.name}`, `${reason} · đưa lại được ở mục “Đã loại” cuối campaign`); });
  });
}

/* ---------- Thêm lại người đã loại ---------- */
/** Thêm vào campaign (step: "candidate" = Ứng viên, "entry" = Liên hệ). Người đã loại thì hỏi lại, kèm lý do. */
export function addChecked(listId, creatorId, step = "candidate") {
  const add = (confirmed) => (step === "entry" ? toggleInList(listId, creatorId, true, confirmed) : toggleShortlist(creatorId, true, listId, confirmed));
  const r = rejectionOf(creatorId, listId);
  if (!r) return add(false);
  const c = getCreator(creatorId), l = getList(listId);
  const o = openOverlay({
    kind: "modal", title: `${c.name} đã bị loại khỏi campaign này`,
    body: `<div class="stack"><div class="banner banner-warning">${icon("alert")}<div><strong>Lý do: ${esc(r.reason)}</strong>${r.by ? `${esc(r.by)} loại ` : "Loại "}${relTime(r.at)} · campaign ${esc(l.name)}</div></div>
      <p>Thêm lại thì creator rời mục “Đã loại” và vào bước <strong>${step === "entry" ? "Liên hệ" : "Ứng viên"}</strong>. Muốn hoàn tác thì bấm “Loại” lần nữa.</p></div>`,
    footer: `<span class="spacer"></span><button class="btn" data-close type="button" autofocus>Không thêm</button><button class="btn btn-primary" type="button" id="rj-add">Vẫn thêm lại</button>`,
  });
  $("[autofocus]", o.el)?.focus();
  $("#rj-add", o.el).addEventListener("click", () => { o.close(); add(true); toast(`Đã thêm lại ${c.name}`, `${step === "entry" ? "Liên hệ" : "Ứng viên"} · ${l.name}`); });
  return false;
}

/* ---------- Mục "Đã loại (N)" cuối campaign ---------- */
export function rejectedSection(l) {
  const rows = can("edit") ? l.rejected.map((r) => ({ r, c: getCreator(r.id) })).filter((x) => x.c) : [];
  if (!rows.length) return "";
  return `<details class="card rejected-box" data-tour="rejected" ${openFor === l.id ? "open" : ""}>
    <summary><strong>Đã loại (${rows.length})</strong><span class="faint">Không đề xuất lại cho campaign này</span></summary>
    <ul class="rejected-list">${rows.map(({ r, c }) => `<li>
      <div class="rejected-who">${creatorCell(c, `${c.tier} · ${c.region || c.type}`)}</div>
      <div class="rejected-why"><strong>${esc(r.reason)}</strong><span class="dt-sub">${r.by ? `${esc(r.by)} · ` : ""}${relTime(r.at)}</span></div>
      <span class="rejected-acts">${commentBtn(c, l.id)}<button class="btn btn-sm" type="button" data-unreject="${c.id}" aria-label="Đưa ${esc(c.name)} lại bước Ứng viên">${icon("sync", 14)} Đưa lại</button></span></li>`).join("")}</ul>
  </details>`;
}
export function wireRejections(el, l) {
  delegate(el, "click", "[data-reject]", (e, b) => askReject(l.id, b.dataset.reject));
  delegate(el, "click", "[data-unreject]", (e, b) => {
    const c = getCreator(b.dataset.unreject);
    unrejectCreator(l.id, c.id).then((r) => { if (r) toast(`Đã đưa lại ${c.name}`, "Creator ở bước 1 · Ứng viên, chờ duyệt lại"); });
  });
  if (Date.now() < focusUntil) requestAnimationFrame(focusBox);
  $(".rejected-box", el)?.addEventListener("toggle", (e) => { openFor = e.currentTarget.open ? l.id : ""; });
}
