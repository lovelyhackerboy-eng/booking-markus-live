// views/export-profiles.js — hộp "Xuất profile": chọn lại người, đặt tiêu đề, có hiện giá hay không, rồi tải Excel hoặc in / lưu PDF.
// Mở từ bảng Khám phá (người đã tick) và từ bước Ứng viên. File dựng ngay trên máy (core/export-profiles.js), không gửi đi đâu.

import { $, $$, esc, icon, delegate, openOverlay, toast, downloadFile } from "../core/ui.js";
import { can } from "../core/store.js";
import { heroCh, rateFor } from "../core/filters.js";
import { avatar } from "../core/parts.js";
import { PLATFORMS } from "../data/catalog.js";
import { buildPrintHtml, buildXlsx, exportFileName, validateCreatorCount } from "../core/export-profiles.js";

/* CHỖ DUY NHẤT quyết định giá nào được đưa vào file. Hiện app chỉ có giá tham khảo trên Sheet = GIÁ MUA.
   Khi có giá bán (việc A8): đổi of() sang giá bán, đổi label và bỏ warn. */
const EXPORT_PRICE = {
  label: "Giá tham khảo (chưa phải giá bán)",
  warn: "Đây là giá mua tham khảo nội bộ, chưa phải giá bán cho khách. Chỉ bật khi bạn chắc người nhận được phép thấy.",
  of: ({ c, rate }) => { const r = rate || rateFor(c); return { price: r?.amount ?? null, priceFor: r?.sow || "" }; },
};
/** Chỉ các trường gửi khách được. Không thêm liên hệ, ghi chú, lý do loại, người phụ trách vào đây. */
function toProfile(item, showPrice) {
  const { c } = item, h = heroCh(c);
  return {
    name: c.name, platform: c.hero, handle: h.handle, profileUrl: h.url, avatarUrl: c.photoUrl,
    followers: h.followers.value, avgViews: h.avgViews.value, er: h.er.value, categories: c.categories, location: c.region,
    ...(showPrice ? EXPORT_PRICE.of(item) : {}),
  };
}

/** Mở cửa sổ mới rồi gọi in. Trả về false nếu trình duyệt chặn cửa sổ. */
function printPage(html) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.opener = null;
  let done = false;
  const go = () => { if (done || w.closed) return; done = true; w.focus(); w.print(); };
  w.document.open();
  w.document.write(html);
  w.addEventListener("load", go); // đợi ảnh đại diện tải xong
  w.document.close();
  setTimeout(go, 4000); // ảnh quá chậm thì vẫn in, chỗ đó hiện chữ cái đầu
  return true;
}

/** items = [{ c: creator, rate?: giá của SOW đang chọn }] · name = tên campaign nếu xuất từ campaign. */
export function openExportProfiles(items, name = "") {
  const on = new Set(items.map((x) => x.c.id));
  const o = openOverlay({
    kind: "modal", title: "Xuất profile creator",
    body: `<div class="stack">
      <div id="xp-msg" role="status"></div>
      <div class="field"><label for="xp-title">Tiêu đề trong file (khách sẽ thấy)</label><input class="input" id="xp-title" maxlength="120" value="${esc(name ? `Đề xuất creator: ${name}` : "Đề xuất creator")}" /></div>
      <div class="field"><span class="field-label" id="xp-l">Người được xuất</span>
        <ul class="xp-list" aria-labelledby="xp-l">${items.map(({ c }) => `<li><label><input type="checkbox" data-xp="${esc(c.id)}" checked />${avatar(c)}<span><strong>${esc(c.name)}</strong><span class="dt-sub">${esc(PLATFORMS[c.hero].label)} · ${esc(heroCh(c).handle || c.region)}</span></span></label></li>`).join("")}</ul></div>
      ${can("price") ? `<div class="xp-price"><label class="check"><input type="checkbox" id="xp-price" aria-describedby="xp-warn" /> Hiện giá trong file</label><div id="xp-warn"></div></div>` : ""}
      <p class="field-hint">Mỗi người có: ảnh, tên, kênh chính, follower, view trung bình, ER, lĩnh vực, khu vực, link. File không có số điện thoại, email hay ghi chú nội bộ.</p>
    </div>`,
    footer: `<button class="btn" data-close type="button">Đóng</button><span class="spacer"></span><button class="btn xp-foot-btn" type="button" id="xp-print">${icon("doc", 16)} In / Lưu PDF</button><button class="btn btn-primary xp-foot-btn" type="button" id="xp-xlsx">${icon("download", 16)} Tải Excel</button>`,
  });
  const showPrice = () => can("price") && !!$("#xp-price", o.el)?.checked;
  const chosen = () => items.filter((x) => on.has(x.c.id));
  const message = (html, show = false) => { const m = $("#xp-msg", o.el); m.innerHTML = html; if (show) m.scrollIntoView({ block: "nearest" }); }; // ở đầu hộp: nút bị khoá thì thấy ngay lý do
  function sync() {
    const list = chosen(), ok = validateCreatorCount(list.length).valid;
    $$("#xp-print, #xp-xlsx", o.el).forEach((b) => { b.disabled = !ok; });
    message(ok ? `<p class="faint">Sẽ xuất ${list.length} người.</p>`
      : `<div class="banner banner-warning">${icon("alert")}<div>${list.length ? `<strong>Mỗi lần xuất tối đa 10 người</strong>Đang chọn ${list.length}. Bỏ tick ${list.length - 10} người, hoặc xuất làm nhiều lần.` : "<strong>Chưa chọn ai</strong>Tick ít nhất 1 người để xuất."}</div></div>`);
    const w = $("#xp-warn", o.el), none = list.filter((x) => EXPORT_PRICE.of(x).price == null).length;
    if (w) w.innerHTML = showPrice() ? `<div class="banner banner-warning">${icon("alert")}<div><strong>File sẽ có cột “${EXPORT_PRICE.label}”</strong>${EXPORT_PRICE.warn}${none ? ` ${none} người chưa có giá sẽ ghi “Chưa có”.` : ""}</div></div>` : `<span class="field-hint">Đang tắt: file không có giá.</span>`;
  }
  const build = (fn) => { const p = showPrice(), title = $("#xp-title", o.el).value.trim() || "Đề xuất creator"; return { title, out: fn(chosen().map((x) => toProfile(x, p)), { title, date: new Date(), showPrice: p, priceLabel: EXPORT_PRICE.label }) }; };
  delegate(o.el, "change", "[data-xp]", (e, cb) => { if (cb.checked) on.add(cb.dataset.xp); else on.delete(cb.dataset.xp); sync(); });
  $("#xp-price", o.el)?.addEventListener("change", sync);
  $("#xp-xlsx", o.el).addEventListener("click", () => {
    const { title, out } = build(buildXlsx), file = exportFileName(title);
    downloadFile(file, out, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    toast("Đã tải file Excel", `${file} · ${chosen().length} người · ${showPrice() ? "có giá" : "không có giá"}`);
  });
  $("#xp-print", o.el).addEventListener("click", () => {
    if (printPage(build(buildPrintHtml).out)) return;
    message(`<div class="banner banner-danger" role="alert">${icon("alert")}<div><strong>Trình duyệt đang chặn cửa sổ in</strong>Bấm biểu tượng chặn cửa sổ bật lên ở thanh địa chỉ, chọn “Luôn cho phép” cho trang này, rồi bấm “In / Lưu PDF” lại. Hoặc dùng “Tải Excel”.</div></div>`, true);
  });
  sync();
}
