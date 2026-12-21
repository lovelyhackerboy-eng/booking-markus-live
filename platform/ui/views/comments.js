// views/comments.js — "Trao đổi" của campaign: khung chung cuối trang campaign (mọi bước) và ngăn riêng cho từng creator.
// Khung chung hiện MỌI bình luận của campaign (có nhãn creator nào), ngăn riêng chỉ hiện bình luận về creator đó.
// Màn campaign vẽ lại sau mỗi thao tác: khung chung được GIỮ NGUYÊN phần tử và gắn sang màn mới, nên chữ đang gõ không mất.
// Rời campaign thì gỡ khung; chữ gõ dở nhớ trong máy tới khi tải lại trang.

import { $, $$, esc, icon, delegate, openOverlay } from "../core/ui.js";
import { can, getCreator } from "../core/store.js";
import { api } from "../data/live.js";
import { mountCommentBox } from "../core/comment-box.js";

const cache = new Map(); // campaignId → { comments, people, viewers }: số đếm có ngay khi màn vẽ lại
const drafts = new Map(); // "campaignId/creatorId" → chữ gõ dở
let dock = null; // khung chung đang mở: { id, host, box, focused, scroll, at }
let thread = null; // ngăn riêng đang mở: { close }
const STALE = 15000;

const ERR = {
  not_found: "Bạn không còn xem được campaign này, hoặc bình luận đã bị xoá.", forbidden: "Chỉ người viết hoặc Admin xoá được bình luận này.",
  unauthenticated: "Phiên đăng nhập đã hết. Chép lại nội dung rồi tải lại trang.", csrf_invalid: "Phiên đăng nhập đã đổi. Chép lại nội dung rồi tải lại trang.",
  creator_not_in_campaign: "Creator này không còn trong campaign nên chưa gửi được.", bad_request: "Nội dung chưa hợp lệ (1 đến 2000 ký tự).",
};
const call = (listId, body) => api(`/campaigns/${encodeURIComponent(listId)}/comments`, body ? { method: "POST", body } : {})
  .catch((e) => { throw new Error(ERR[e.message] || `Không kết nối được máy chủ (${e.message}). Thử lại sau ít phút.`); });

const all = (listId) => cache.get(listId)?.comments || [];
const nOf = (listId, creatorId) => all(listId).filter((c) => c.creatorId === creatorId).length;

/* ---------- Số bình luận trên các nút: vẽ lại tại chỗ, không vẽ lại màn ---------- */
const countText = (n) => (n ? ` (${n})` : "");
function syncCounts(listId) {
  $$(`[data-comments][data-list="${CSS.escape(listId)}"]`).forEach((b) => { $("[data-n]", b).textContent = countText(nOf(listId, b.dataset.comments)); });
  $$("[data-comments-all]").forEach((s) => { s.textContent = countText(all(listId).length); });
}
/** Nút "Trao đổi" của một creator trong campaign, có số bình luận. */
export const commentBtn = (c, listId, cls = "") => `<button class="btn btn-ghost btn-sm cm-btn ${cls}" type="button" data-comments="${esc(c.id)}" data-list="${esc(listId)}" data-tour="comment-kol" title="Trao đổi về ${esc(c.name)} trong campaign này">${icon("message", 14)} Trao đổi<span data-n>${countText(nOf(listId, c.id))}</span></button>`;
/** Nút ở đầu trang: nhảy xuống khung chung. */
export const commentsJump = (listId) => `<button class="btn" type="button" data-act="comments">${icon("message", 16)} Trao đổi<span data-comments-all>${countText(all(listId).length)}</span></button>`;

/* ---------- Nối khung với API ---------- */
async function fetchAll(listId) {
  const r = await call(listId);
  cache.set(listId, { comments: r.comments, people: r.people, viewers: r.viewers || 0 });
  syncCounts(listId);
  return r.comments;
}
const change = (listId, fn) => { const d = cache.get(listId); if (d) d.comments = fn(d.comments); syncCounts(listId); };
function note(listId) {
  const d = cache.get(listId);
  if (!d) return null;
  const names = d.people.map((p) => p.name), shown = names.slice(0, 4).join(", ");
  return {
    text: `${names.length} người thấy campaign này đều đọc được: ${shown}${names.length > 4 ? ` và ${names.length - 4} người khác` : ""}. Ghi @tên chỉ để tô nổi, người đó không nhận thông báo.`,
    warn: !can("edit") ? "" : d.viewers ? `Trong đó có ${d.viewers} Viewer (chỉ xem, có thể là khách): đừng ghi giá mua hay số điện thoại.` : "Nếu sau này mời Viewer, họ đọc được cả bình luận cũ: đừng ghi giá mua.",
  };
}
const mount = (host, listId, creatorId, extra) => mountCommentBox(host, {
  load: async () => { const xs = await fetchAll(listId); return creatorId ? xs.filter((c) => c.creatorId === creatorId) : xs; },
  send: async (body) => { const { comment } = await call(listId, { op: "add", body, ...(creatorId ? { creatorId } : {}) }); change(listId, (xs) => [...xs, comment]); return comment; },
  remove: async (id) => { await call(listId, { op: "remove", id }); change(listId, (xs) => xs.filter((c) => c.id !== id)); },
  members: () => cache.get(listId)?.people || [],
  note: () => note(listId),
  initial: drafts.get(`${listId}/${creatorId || ""}`) || "",
  ...extra,
});
const keepDraft = (listId, creatorId, box) => { const k = `${listId}/${creatorId || ""}`, t = box.text(); if (t.trim()) drafts.set(k, t); else drafts.delete(k); };

/* ---------- Ngăn riêng cho một creator ---------- */
function openThread(listId, creatorId) {
  const c = getCreator(creatorId);
  let box = null;
  const o = openOverlay({
    kind: "drawer", title: `Trao đổi về ${c ? c.name : "creator"}`, body: `<div id="cm-thread"></div>`,
    onClose: () => { keepDraft(listId, creatorId, box); box.destroy(); thread = null; if (dock && dock.id === listId) dock.box.refresh(); },
  });
  box = mount($("#cm-thread", o.el), listId, creatorId, { heading: false, empty: "Chưa ai trao đổi về creator này trong campaign." });
  thread = o;
  $("textarea", o.el).focus();
}

/* ---------- Khung chung ---------- */
function closeDock() {
  if (!dock) return;
  keepDraft(dock.id, "", dock.box);
  dock.box.destroy();
  dock = null;
}
function newDock(l) {
  closeDock();
  const host = document.createElement("div");
  const d = (dock = { id: l.id, host, box: null, focused: false, scroll: 0, at: Date.now() });
  host.addEventListener("focusin", () => { d.focused = true; });
  // Màn vẽ lại cũng làm mất focus; đợi xong lượt vẽ mới biết người dùng có thật sự rời ô không.
  host.addEventListener("focusout", () => setTimeout(() => { if (!host.contains(document.activeElement)) d.focused = false; }, 0));
  host.addEventListener("scroll", (e) => { if (host.isConnected && e.target.matches(".cb-list")) d.scroll = e.target.scrollTop; }, true);
  d.box = mount(host, l.id, "", {
    empty: "Chưa có trao đổi nào. Ghi ý kiến của khách hoặc cấp trên ở đây để cả nhóm cùng thấy.",
    about: (c) => (c.creatorId ? { text: getCreator(c.creatorId)?.name || "Creator đã gỡ khỏi kho", open: () => openThread(l.id, c.creatorId) } : null),
  });
}
/** Gọi mỗi lần màn campaign vẽ (kể cả vẽ lại). el = màn vừa vẽ, có sẵn chỗ #camp-comments. */
export function wireComments(el, l) {
  const slot = $("#camp-comments", el);
  if (dock && dock.id === l.id) {
    slot.append(dock.host);
    const list = $(".cb-list", dock.host);
    list.scrollTop = dock.scroll;
    if (dock.focused) dock.input?.focus({ preventScroll: true });
    if (Date.now() - dock.at > STALE) { dock.at = Date.now(); dock.box.refresh(); }
  } else {
    newDock(l);
    slot.append(dock.host);
  }
  dock.input = $("textarea", dock.host);
  delegate(el, "click", "[data-comments]", (e, b) => openThread(l.id, b.dataset.comments));
  delegate(el, "click", "[data-act=comments]", () => { dock.host.scrollIntoView({ block: "center", behavior: "smooth" }); dock.input.focus({ preventScroll: true }); });
}
// Rời campaign (đợi router vẽ xong màn mới) → gỡ khung, bỏ mọi sự kiện và lượt tải dở.
window.addEventListener("hashchange", () => setTimeout(() => {
  thread?.close();
  if (dock && !dock.host.isConnected) closeDock();
}, 0));
