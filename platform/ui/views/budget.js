// views/budget.js — thanh "Ngân sách" cạnh thanh KPI của campaign: tổng giá creator đã chọn so với ngân sách, còn lại hay
// vượt bao nhiêu, CPV ước tính. Chỉ vẽ cho vai trò có quyền "price". Phép tính ở core/budget.js.

import { esc, icon, fmtVnd } from "../core/ui.js";
import { can, canManageList, getCreator, shortlistOf } from "../core/store.js";
import { heroCh, rateFor } from "../core/filters.js";
import { budgetOf, priceOf } from "../core/budget.js";

const viewsOn = (c, platform) => (c.channels[platform] || heroCh(c))?.avgViews.value ?? null;
/** Mọi creator đang chọn: đã duyệt (Liên hệ) + ứng viên. Ứng viên lấy giá của SOW đang chọn; có ở cả hai bước thì tính một lần. */
export function picksOf(l) {
  const entries = l.entries.map((e) => ({ e, c: getCreator(e.id) })).filter((x) => x.c);
  const inEntries = new Set(entries.map((x) => x.c.id));
  const cands = shortlistOf(l.id).map((x) => ({ x, c: getCreator(x.id) })).filter((x) => x.c && !inEntries.has(x.c.id));
  return [
    ...entries.map(({ e, c }) => ({ c, approved: true, views: viewsOn(c, c.hero), ...priceOf(e, rateFor(c)) })),
    ...cands.map(({ x, c }) => { const r = c.rates[x.rateIdx] || c.rates[0]; return { c, approved: false, views: viewsOn(c, r?.platform || c.hero), ...priceOf(null, r) }; }),
  ];
}

const SOURCE = { closed: "giá chốt", quoted: "giá báo", rate: "giá tham khảo trên Sheet" };
const names = (list) => { const n = list.map((p) => p.c.name); return n.slice(0, 3).join(", ") + (n.length > 3 ? ` và ${n.length - 3} người khác` : ""); };

export function budgetBar(l) {
  if (!can("price")) return "";
  const picks = picksOf(l), b = budgetOf(picks, l.budget);
  const vnd = (n) => esc(fmtVnd(n)), full = (n) => esc(fmtVnd(n, true)); // số chính ghi đủ từng đồng, không làm tròn
  const setBtn = (label) => (canManageList(l) ? `<button class="btn btn-sm" type="button" data-act="settings" data-focus="budget">${label}</button>` : `<span class="dt-sub">Nhờ người phụ trách đặt ngân sách ở Cài đặt.</span>`);
  const from = Object.entries(b.sources), split = b.approved != null && b.total > b.approved ? `Đã duyệt ${vnd(b.approved)}, ứng viên ${vnd(b.total - b.approved)}. ` : "";
  const basis = from.length === 1 ? `Tính theo ${SOURCE[from[0][0]]}.` : from.length ? `Gồm ${from.map(([k, n]) => `${n} ${SOURCE[k]}`).join(", ")}.` : "";
  const tone = { over: "bar-danger", exact: "bar-success", under: b.pct >= 90 ? "bar-warning" : "bar-success" }[b.state] || "";
  const gap = b.missing ? `<span class="budget-gap">${icon("alert", 14)} Chưa tính ${b.missing} KOL chưa có giá: ${esc(names(picks.filter((p) => p.amount == null)))}</span>` : "";
  const second = {
    empty: ["Còn lại", b.budget ? full(b.budget) : "Chưa đặt", "Chưa chọn creator nào."],
    unknown: ["Còn lại", "Chưa tính được", ""],
    none: ["Ngân sách", "Chưa đặt", "Đặt ngân sách để biết còn lại bao nhiêu."],
    under: ["Còn lại", full(b.left), `Đã dùng ${b.pct}% ngân sách.`],
    exact: ["Còn lại", "0 ₫", "Vừa đúng ngân sách."],
    over: ["Vượt ngân sách", full(-b.left), b.approved > b.budget ? "Riêng creator đã duyệt đã vượt." : "Vượt nếu duyệt hết ứng viên."],
  }[b.state];
  return `<div class="card card-pad project-bar budget-bar ${b.state === "over" ? "is-over" : ""}" data-tour="budget">
    <div><span class="faint">Ngân sách: giá creator đã chọn</span><strong class="num">${b.total == null ? (b.n ? "Chưa có giá" : "0 ₫") : full(b.total)}${b.budget ? ` <span class="faint">/ ${full(b.budget)}</span>` : ""}</strong>
      ${b.pct != null ? `<span class="bar ${tone}" role="img" aria-label="Đã dùng ${b.pct}% ngân sách"><i style="width:${Math.min(100, b.pct)}%"></i></span>` : ""}
      ${b.total != null ? `<span class="dt-sub">${split}${basis}</span>` : ""}</div>
    <div><span class="${b.state === "over" ? "budget-over" : "faint"}">${b.state === "over" ? icon("alert", 14) + " " : ""}${second[0]}</span><strong class="num">${second[1]}</strong>${second[2] ? `<span class="dt-sub">${second[2]}</span>` : ""}${gap}${b.budget ? "" : setBtn("Đặt ngân sách")}</div>
    <div><span class="faint">CPV ước tính</span><strong class="num">${b.cpv == null ? "Chưa có" : `~${Math.round(b.cpv).toLocaleString("vi-VN")} ₫`}</strong><span class="dt-sub">${b.cpv == null ? "Cần creator có cả giá và view trung bình." : `Giá chia cho view trung bình, trên ${b.cpvN}/${b.n} creator có đủ hai số.`}</span></div>
  </div>`;
}
