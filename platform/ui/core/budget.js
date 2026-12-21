// core/budget.js — tính tiền của một campaign ở phía giao diện. Hàm thuần, có test: tests/unit/budget.test.ts.
// Luật chung: thiếu giá / thiếu view thì ĐẾM RIÊNG, không coi là 0. Số 0 thật (hàng đổi, không thu phí) vẫn là 0.

/** NƠI DUY NHẤT quyết định giá của một creator trong campaign: giá chốt → giá báo → giá tham khảo trên Sheet (rate card).
 *  entry = dòng ở bước Liên hệ (null khi còn là ứng viên). closedAmount / quotedAmount chưa có trong database (việc A3):
 *  API trả thêm hai trường này trong entries là chạy, không phải sửa gì ở đây (toList đã chuyển sẵn). */
export function priceOf(entry, rate) {
  for (const [source, amount] of [["closed", entry?.closedAmount], ["quoted", entry?.quotedAmount], ["rate", rate?.amount]]) if (amount != null) return { amount, source };
  return { amount: null, source: null };
}

/** Cộng các số có thật. Không có số nào → sum = null (chưa biết), không phải 0. */
export function sumKnown(values) {
  const known = values.filter((v) => v != null);
  return { sum: known.length ? known.reduce((s, v) => s + v, 0) : null, missing: values.length - known.length };
}

/**
 * picks = [{ amount, source, views, approved }] — mọi creator đang chọn (ứng viên + đã duyệt).
 * state: "empty" chưa chọn ai · "unknown" chưa ai có giá · "none" chưa đặt ngân sách · "under" · "exact" · "over"
 * left < 0 khi vượt. cpv chỉ tính trên người có đủ cả giá lẫn view, để tử số và mẫu số cùng một nhóm người.
 */
export function budgetOf(picks, budget) {
  const all = sumKnown(picks.map((p) => p.amount));
  const set = budget > 0 ? budget : null;
  const both = picks.filter((p) => p.amount != null && p.views != null);
  const views = both.reduce((s, p) => s + p.views, 0);
  const left = set != null && all.sum != null ? set - all.sum : null;
  return {
    n: picks.length, total: all.sum, missing: all.missing,
    approved: sumKnown(picks.filter((p) => p.approved).map((p) => p.amount)).sum,
    sources: picks.reduce((m, p) => (p.source ? { ...m, [p.source]: (m[p.source] || 0) + 1 } : m), {}),
    budget: set, left, pct: left == null ? null : Math.round((all.sum / set) * 100),
    state: !picks.length ? "empty" : all.sum == null ? "unknown" : set == null ? "none" : left < 0 ? "over" : left === 0 ? "exact" : "under",
    cpv: views > 0 ? both.reduce((s, p) => s + p.amount, 0) / views : null, cpvN: views > 0 ? both.length : 0,
  };
}
