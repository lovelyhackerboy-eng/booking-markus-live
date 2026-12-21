// core/comment-box.js — khung bình luận: danh sách + ô nhập có gợi ý @tên. Không biết gì về campaign hay API:
// views/comments.js đưa hàm load / send / remove vào. Chữ người dùng luôn dựng bằng textContent, không qua innerHTML.
// Giữ nguyên khi sửa: bộ gõ tiếng Việt (đang gõ dở thì Enter không chọn, không gửi), gửi lỗi vẫn còn chữ,
// không gửi đôi, destroy() gỡ sạch sự kiện và bỏ kết quả tải về muộn.

import { norm } from "./filters.js";

export const MAX_BODY = 2000;
const COUNTER_FROM = 1600;
const MAX_QUERY = 60;
const EMAIL_OR_WORD = /[\p{L}\p{N}._%+-]/u;
const WORD = /[\p{L}\p{N}_]/u;
const BOUNDARY = /[\s([{“‘"']/;
const URL_RE = /https?:\/\/[^\s<>"']+/gi;

/* ---------- Hàm thuần (tests/unit/comment-box.test.ts) ---------- */

/** Con trỏ đang ở trong "@tên" chưa gõ xong? → { start, end, query }. "@" nằm giữa email thì không tính. */
export function findMentionTrigger(text, cursor = text.length) {
  const pos = Math.max(0, Math.min(text.length, cursor));
  for (let i = pos - 1; i >= 0; i--) {
    if (text[i] === "\n" || text[i] === "\r") return null;
    if (text[i] !== "@") continue;
    if (i > 0 && (EMAIL_OR_WORD.test(text[i - 1]) || !BOUNDARY.test(text[i - 1]))) return null;
    const query = text.slice(i + 1, pos);
    return query.length > MAX_QUERY || /^\s|\s{2,}/.test(query) ? null : { start: i, end: pos, query };
  }
  return null;
}

/** Lọc không phân biệt dấu và hoa thường; tên bắt đầu bằng chữ đang gõ đứng trước, rồi tới đầu một từ, rồi ở giữa. */
export function filterMembers(members, query = "") {
  const q = norm(query).trim();
  const seen = new Set(), hits = [];
  for (const m of members || []) {
    const name = String((m && m.name) || "").trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    const at = norm(name).indexOf(q);
    if (at >= 0) hits.push({ m, rank: at === 0 ? 0 : norm(name)[at - 1] === " " ? 1 : 2 });
  }
  return hits.sort((a, b) => a.rank - b.rank || a.m.name.localeCompare(b.m.name, "vi")).map((x) => x.m);
}

export function applyMention(text, trigger, member) {
  const before = text.slice(0, trigger.start), after = text.slice(trigger.end);
  const insert = `@${member.name.trim()}${/^\s/.test(after) ? "" : " "}`;
  return { value: before + insert + after, cursor: before.length + insert.length + (/^\s/.test(after) ? 1 : 0) };
}

function trimUrl(raw) {
  let url = raw;
  const n = (ch) => url.split(ch).length - 1;
  while (/[.,;:!?]$/.test(url) || (url.endsWith(")") && n(")") > n("(")) || (url.endsWith("]") && n("]") > n("["))) url = url.slice(0, -1);
  return url;
}
const safeHref = (raw) => { try { const u = new URL(raw); return /^https?:$/.test(u.protocol) ? u.href : null; } catch (e) { return null; } };

/** Tách nội dung thành đoạn { type: "text" | "link" | "mention", text, href? }. Tên dài khớp trước ("An Bình" trước "An"). */
export function parseCommentBody(body, members = []) {
  const names = members.map((m) => String((m && m.name) || "").trim().normalize("NFC").toLowerCase()).filter(Boolean).sort((a, b) => b.length - a.length);
  const out = [];
  const text = (s) => { const last = out[out.length - 1]; if (last && last.type === "text") last.text += s; else out.push({ type: "text", text: s }); };
  for (let i = 0; i < body.length;) {
    const prev = i ? body[i - 1] : "";
    if (/h/i.test(body[i]) && !(prev && WORD.test(prev))) {
      URL_RE.lastIndex = i;
      const m = URL_RE.exec(body);
      const url = m && m.index === i ? trimUrl(m[0]) : "", href = url && safeHref(url);
      if (href) { out.push({ type: "link", text: url, href }); i += url.length; continue; }
    }
    if (body[i] === "@" && !(prev && EMAIL_OR_WORD.test(prev))) {
      const rest = body.slice(i + 1);
      const name = names.find((n) => rest.slice(0, n.length).normalize("NFC").toLowerCase() === n && !(rest[n.length] && WORD.test(rest[n.length])));
      if (name) { out.push({ type: "mention", text: body.slice(i, i + 1 + name.length) }); i += 1 + name.length; continue; }
    }
    text(body[i]);
    i++;
  }
  return out;
}

const two = (n) => String(n).padStart(2, "0");
/** Giờ tính theo lúc vẽ, không theo lúc mở trang (relTime của app dùng giờ mở trang nên bình luận mới bị lệch). */
export function commentTime(iso, now = new Date()) {
  const d = new Date(iso);
  if (Number.isNaN(+d)) return { label: "Không rõ thời gian", full: "" };
  const short = `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`;
  const min = Math.floor((now - d) / 6e4);
  const label = min < 1 ? "Vừa xong" : min < 60 ? `${min} phút trước` : min < 1440 ? `${Math.floor(min / 60)} giờ trước` : min < 10080 ? `${Math.floor(min / 1440)} ngày trước` : short;
  return { label, full: short };
}

/** Đếm sau khi bỏ khoảng trắng hai đầu, đúng như máy chủ đếm. */
export function checkBody(raw) {
  const length = String(raw || "").trim().length;
  return { length, ok: length > 0 && length <= MAX_BODY, near: length >= COUNTER_FROM, error: length > MAX_BODY ? `Dài quá ${MAX_BODY} ký tự, hãy rút gọn hoặc tách làm hai.` : "" };
}

/* ---------- Khung trên màn hình ---------- */
const node = (tag, cls = "", text = "") => { const el = document.createElement(tag); if (cls) el.className = cls; if (text) el.textContent = text; return el; };
const button = (cls, text, key) => { const b = node("button", `btn btn-sm ${cls}`, text); b.type = "button"; if (key) b.dataset.key = key; return b; };
let seq = 0;

/**
 * mountCommentBox(root, options) → { refresh(), destroy(), text(), shared() }
 *   load()  → Promise<Comment[]>      send(body, shared) → Promise<Comment>      remove(id) → Promise
 *   Comment = { id, authorName, body, createdAt, canDelete }
 *   members() → [{ name }]            note(shared) → dòng nhắc dưới ô nhập ({ text, warn })
 *   share: chữ của ô tick cạnh ô nhập ("" = không có ô tick) · initialShared: tick dở lần trước
 *   tag(comment) → { text, cls } | null: nhãn ai đọc được bình luận này
 *   about(comment) → { text, open } | null: bình luận này nói về ai (khung chung của campaign)
 *   heading: có dòng tiêu đề không · initial: chữ đang gõ dở lần trước · empty: câu khi chưa có bình luận
 */
export function mountCommentBox(root, { load, send, remove, members = () => [], note = () => null, about = () => null, tag = () => null, share = "", heading = true, initial = "", initialShared = false, empty = "Chưa có bình luận nào." }) {
  const id = "cb" + ++seq;
  const ctl = new AbortController(), on = (el, type, fn) => el.addEventListener(type, fn, { signal: ctl.signal });
  let dead = false, token = 0, comments = [], state = "loading", loadError = "";
  let sending = false, sendError = "", asking = null, deleting = null, deleteError = "";
  let composing = false, trigger = null, options = [], active = 0, first = true;

  const box = node("section", "cb");
  box.setAttribute("aria-label", "Trao đổi");
  const count = node("span", "badge", "0");
  if (heading) { const h = node("header", "cb-head"); h.append(node("h2", "", "Trao đổi"), count); box.append(h); }
  const list = node("ul", "cb-list"), status = node("div", "cb-status"), delErr = node("p", "cb-error");
  status.setAttribute("role", "status");
  delErr.setAttribute("role", "alert");
  const form = node("form", "cb-form"), wrap = node("div", "cb-wrap"), input = node("textarea", "textarea cb-input");
  input.rows = 2;
  input.value = initial;
  input.placeholder = "Viết trao đổi. Gõ @ để ghi tên một người.";
  const pop = node("ul", "cb-pop");
  pop.id = id + "-pop";
  pop.hidden = true;
  pop.setAttribute("role", "listbox");
  pop.setAttribute("aria-label", "Gợi ý người");
  for (const [k, v] of Object.entries({ "aria-label": "Nội dung trao đổi", role: "combobox", "aria-autocomplete": "list", "aria-haspopup": "listbox", "aria-expanded": "false", "aria-controls": pop.id, "aria-describedby": id + "-note" })) input.setAttribute(k, v);
  wrap.append(input, pop);
  const sendErr = node("p", "cb-error"), counter = node("span", "cb-counter"), submit = node("button", "btn btn-sm btn-primary", "Gửi"), hint = node("p", "cb-note");
  sendErr.setAttribute("role", "alert");
  submit.type = "submit";
  hint.id = id + "-note";
  const bar = node("div", "cb-bar"), shareRow = node("label", "check cb-share"), shareBox = node("input");
  shareBox.type = "checkbox";
  shareBox.checked = !!share && initialShared;
  shareBox.setAttribute("aria-describedby", hint.id);
  shareRow.dataset.tour = "comment-share";
  shareRow.append(shareBox, node("span", "", share));
  if (share) bar.append(shareRow);
  bar.append(node("span", "faint cb-keys", "Ctrl/Cmd + Enter để gửi"), counter, node("span", "spacer"), submit);
  form.append(wrap, sendErr, bar, hint);
  box.append(list, status, delErr, form);
  root.replaceChildren(box);

  /* --- ô nhập --- */
  const grow = () => { input.style.height = "auto"; if (input.scrollHeight) input.style.height = Math.min(input.scrollHeight + 2, 220) + "px"; };
  function sync() {
    const c = checkBody(input.value), err = sendError || c.error;
    submit.disabled = sending || !c.ok;
    submit.textContent = sending ? "Đang gửi…" : "Gửi";
    input.readOnly = sending; // không dùng disabled: sẽ mất focus
    counter.hidden = !c.near;
    counter.textContent = `${c.length}/${MAX_BODY}`;
    counter.classList.toggle("is-over", c.length > MAX_BODY);
    sendErr.hidden = !err;
    sendErr.textContent = err;
  }
  const drawNote = () => { const n = note(shareBox.checked); hint.hidden = !n; hint.replaceChildren(...(n ? [...(n.warn ? [node("strong", "", n.warn), " "] : []), n.text] : [])); };

  /* --- gợi ý @tên --- */
  function closePop() {
    trigger = null; options = []; active = 0;
    pop.hidden = true;
    pop.replaceChildren();
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }
  function drawPop() {
    pop.replaceChildren(...options.map((m, i) => {
      const li = node("li", "cb-opt" + (i === active ? " is-active" : ""), m.name);
      li.id = `${id}-o${i}`;
      li.dataset.i = i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === active));
      return li;
    }));
    pop.hidden = false;
    input.setAttribute("aria-expanded", "true");
    input.setAttribute("aria-activedescendant", `${id}-o${active}`);
    // Mở lên trên ô nhập; không đủ chỗ (khung mới, chưa có bình luận) thì mở xuống dưới.
    const top = root.closest(".panel-body")?.getBoundingClientRect().top ?? 64;
    pop.classList.toggle("is-below", input.getBoundingClientRect().top - top < pop.offsetHeight + 8);
    pop.children[active]?.scrollIntoView({ block: "nearest" });
  }
  function suggest() {
    const t = findMentionTrigger(input.value, input.selectionStart);
    const found = t ? filterMembers(members(), t.query) : [];
    if (!found.length) return closePop();
    trigger = t; options = found; active = 0;
    drawPop();
  }
  function choose(i) {
    if (!trigger || !options[i]) return;
    const r = applyMention(input.value, trigger, options[i]);
    input.value = r.value;
    input.focus();
    input.setSelectionRange(r.cursor, r.cursor);
    closePop(); grow(); sync();
  }

  /* --- danh sách --- */
  function bodyNodes(text) {
    return parseCommentBody(text, members()).map((s) => {
      if (s.type === "text") return document.createTextNode(s.text);
      if (s.type === "mention") return node("span", "cb-mention", s.text);
      const a = node("a", "", s.text);
      a.href = s.href; a.target = "_blank"; a.rel = "noopener noreferrer";
      return a;
    });
  }
  function item(c) {
    const li = node("li", "cb-item"), meta = node("div", "cb-meta"), t = commentTime(c.createdAt), when = node("time", "faint", t.label), a = about(c);
    when.dateTime = c.createdAt;
    when.title = t.full;
    const who = tag(c);
    meta.append(node("strong", "", c.authorName), when);
    if (who) meta.append(node("span", `badge cb-who ${who.cls}`, who.text));
    if (a) { const b = node("button", "badge cb-about", a.text); b.type = "button"; b.dataset.key = "about:" + c.id; b.title = "Mở trao đổi về creator này"; b.addEventListener("click", a.open); meta.append(b); }
    if (c.canDelete && asking !== c.id) {
      const b = button("btn-ghost cb-end", "Xoá", "del:" + c.id);
      b.setAttribute("aria-label", `Xoá bình luận của ${c.authorName}, ${t.label}`);
      b.onclick = () => { asking = c.id; deleteError = ""; drawList("no:" + c.id); };
      meta.append(b);
    }
    const p = node("p", "cb-body");
    p.append(...bodyNodes(c.body));
    li.append(meta, p);
    if (c.canDelete && asking === c.id) {
      const q = node("div", "cb-ask"), yes = button("btn-danger", deleting === c.id ? "Đang xoá…" : "Xoá hẳn", "yes:" + c.id), no = button("btn-ghost", "Giữ lại", "no:" + c.id);
      yes.disabled = no.disabled = deleting === c.id;
      yes.onclick = () => del(c.id);
      no.onclick = () => { asking = null; deleteError = ""; drawList("del:" + c.id); };
      q.append(node("span", "", "Xoá bình luận này? Xoá rồi không ai đọc được nữa."), yes, no);
      li.append(q);
    }
    return li;
  }
  function drawList(focusKey = "") {
    if (dead) return;
    const key = focusKey || (list.contains(document.activeElement) && document.activeElement.dataset.key), y = list.scrollTop;
    count.textContent = comments.length;
    list.replaceChildren(...(state === "ready" ? comments.map(item) : []));
    list.hidden = !list.children.length;
    list.scrollTop = y;
    status.hidden = state === "ready" && comments.length > 0;
    status.replaceChildren(node("p", state === "error" ? "cb-error" : "faint", state === "loading" ? "Đang tải bình luận…" : state === "error" ? loadError : empty));
    if (state === "error") { const b = button("", "Thử lại"); b.onclick = refresh; status.append(b); }
    delErr.hidden = !deleteError;
    delErr.textContent = deleteError;
    if (key) list.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }
  const toEnd = () => { list.scrollTop = list.scrollHeight; };

  /** Tải lại. Đang có sẵn danh sách thì giữ nguyên trên màn trong lúc tải, và giữ luôn nếu lần tải này hỏng. */
  async function refresh() {
    if (dead) return;
    const mine = ++token, had = state === "ready";
    if (!had) { state = "loading"; drawList(); }
    try {
      const data = await load();
      if (dead || mine !== token) return;
      comments = data; state = "ready";
    } catch (e) {
      if (dead || mine !== token) return;
      if (!had) { state = "error"; loadError = e.message; }
    }
    drawList(); drawNote();
    if (first && state === "ready") { first = false; toEnd(); }
  }
  async function del(cid) {
    if (dead || deleting !== null) return;
    deleting = cid; deleteError = "";
    drawList();
    try { await remove(cid); token++; comments = comments.filter((c) => c.id !== cid); asking = null; if (!dead) input.focus({ preventScroll: true }); } catch (e) { deleteError = e.message; }
    deleting = null;
    drawList();
  }
  async function submitNow() {
    if (dead || sending || !checkBody(input.value).ok) return;
    sending = true; sendError = "";
    const inside = form.contains(document.activeElement);
    closePop(); sync();
    let made = null;
    try { made = await send(input.value.trim(), shareBox.checked); } catch (e) { sendError = e.message; }
    if (dead) return;
    sending = false;
    if (made) {
      token++; // lượt tải đang chạy dở chưa có bình luận này: bỏ
      if (state === "ready") comments = [...comments, made];
      input.value = "";
      shareBox.checked = false; // mỗi câu tự chọn lại: không để câu sau vô tình cho khách đọc
      grow(); drawNote();
      if (state === "ready") { drawList(); toEnd(); } else refresh();
    }
    sync();
    if (inside && !form.contains(document.activeElement)) input.focus({ preventScroll: true }); // nút Gửi bị khoá lúc đang gửi nên mất focus
  }

  on(input, "compositionstart", () => { composing = true; });
  on(input, "compositionend", () => { composing = false; suggest(); });
  on(input, "input", () => { sendError = ""; grow(); sync(); if (!composing) suggest(); });
  on(input, "click", () => { if (!composing) suggest(); });
  on(input, "keyup", (e) => { if (/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key) && !composing) suggest(); });
  on(input, "focus", () => { composing = false; }); // ô bị gỡ khỏi trang lúc đang gõ dở thì không có compositionend
  on(input, "blur", closePop);
  on(pop, "mousedown", (e) => { e.preventDefault(); const li = e.target.closest("[data-i]"); if (li) choose(+li.dataset.i); });
  on(input, "keydown", (e) => {
    if (composing || e.isComposing || e.keyCode === 229) return;
    const used = () => { e.preventDefault(); e.stopPropagation(); }; // Esc / Tab ở đây là của khung gợi ý, không đóng hộp thoại bên ngoài
    if (options.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { used(); active = (active + (e.key === "ArrowDown" ? 1 : options.length - 1)) % options.length; return drawPop(); }
      if (e.key === "Tab" || (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey)) { used(); return choose(active); }
      if (e.key === "Escape") { used(); return closePop(); }
    }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submitNow(); }
  });
  on(shareBox, "click", (e) => { if (sending) e.preventDefault(); }); // đang gửi thì không đổi được, câu đã gửi theo lựa chọn cũ
  on(shareBox, "change", drawNote);
  on(form, "submit", (e) => { e.preventDefault(); submitNow(); });

  sync(); drawNote(); refresh();
  requestAnimationFrame(() => { if (!dead) grow(); });
  return {
    refresh,
    text: () => (dead ? "" : input.value),
    shared: () => !dead && shareBox.checked,
    destroy() { if (dead) return; dead = true; token++; ctl.abort(); root.replaceChildren(); },
  };
}
