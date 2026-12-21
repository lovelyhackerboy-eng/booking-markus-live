// The profile export (ui/core/export-profiles.js): a real .xlsx and a print page. The .xlsx is unzipped here and every part
// is checked, so a price can not hide in an unused style, a comment or a second sheet.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain browser module, no types
import { buildPrintHtml, buildXlsx, escapeHtml, exportFileName, formatErVi, formatNumberVi, formatPriceVi, sanitizeUrl, stripControlChars, validateCreatorCount } from "../../ui/core/export-profiles.js";

const utf8 = new TextDecoder("utf-8");
const PRICE_LABEL = "Giá tham khảo (chưa phải giá bán)";
const SHEET = "xl/worksheets/sheet1.xml";
type Kol = Record<string, unknown>;
const kol = (over: Kol = {}): Kol => ({
  name: "KOL Mẫu 01", avatarUrl: "https://example.com/a.jpg", platform: "tiktok", handle: "@kolmau01", profileUrl: "https://example.com/kol-01",
  followers: 245000, avgViews: 68500, er: 4.2, categories: ["Làm đẹp", "Phong cách sống"], location: "TP.HCM", price: 987654321, priceFor: "Livestream", ...over,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => kol({ name: `KOL ${i}` }));

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const b of bytes) {
    crc ^= b;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
/** Reads the zip through its central directory, checking sizes, names and CRC of every entry. */
function unzip(bytes: Uint8Array) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), end = bytes.length - 22;
  expect(v.getUint32(end, true)).toBe(0x06054b50);
  const files = new Map<string, string>();
  let at = v.getUint32(end + 16, true);
  expect(at + v.getUint32(end + 12, true)).toBe(end);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    expect(v.getUint32(at, true)).toBe(0x02014b50);
    const crc = v.getUint32(at + 16, true), size = v.getUint32(at + 24, true), nameLen = v.getUint16(at + 28, true), local = v.getUint32(at + 42, true);
    const name = utf8.decode(bytes.subarray(at + 46, at + 46 + nameLen)), start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    expect(v.getUint32(local, true)).toBe(0x04034b50);
    expect(utf8.decode(bytes.subarray(local + 30, local + 30 + nameLen))).toBe(name);
    const data = bytes.subarray(start, start + size);
    expect([name, crc32(data)]).toEqual([name, crc]);
    files.set(name, utf8.decode(data));
    at += 46 + nameLen;
  }
  return files;
}
const xlsx = (list: Kol[], options?: Kol) => unzip(buildXlsx(list, options));

describe("formatting", () => {
  it("missing is 'Chưa có', a real 0 stays 0", () => {
    for (const v of [null, undefined, NaN, Infinity]) for (const f of [formatNumberVi, formatErVi, formatPriceVi]) expect(f(v)).toBe("Chưa có");
    expect([formatNumberVi(0), formatErVi(0), formatPriceVi(0)]).toEqual(["0", "0%", "0 VND"]);
    expect([formatNumberVi(245000), formatNumberVi(-0.5), formatErVi(4.2), formatPriceVi(15e6)]).toEqual(["245.000", "-0,5", "4,2%", "15.000.000 VND"]);
  });
  it("links: only http(s)", () => {
    expect(sanitizeUrl("https://example.com/a")).toBe("https://example.com/a");
    for (const u of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html,x", "ftp://example.com/f", "  ", null, 5]) expect(sanitizeUrl(u)).toBeNull();
  });
  it("control characters and lone surrogates are dropped, markup is escaped", () => {
    expect(stripControlChars("A\u0000B\u0007C\u000BD\u001FE\u007FF\uFFFEG\uD800H 🎉\n")).toBe("ABCDEFGH 🎉\n");
    expect(escapeHtml(`<img src=x onerror="a(1)">&'`)).toBe("&lt;img src=x onerror=&quot;a(1)&quot;&gt;&amp;&#39;");
  });
  it("1 to 10 people", () => {
    expect([0, 1, 10, 11].map((n) => validateCreatorCount(n).valid)).toEqual([false, true, true, false]);
    for (const build of [buildXlsx, buildPrintHtml]) {
      for (const n of [0, 11]) expect(() => build(many(n))).toThrow(RangeError);
      for (const n of [1, 10]) expect(build(many(n)).length).toBeGreaterThan(0);
    }
  });
  it("file name: no accents, has the date", () => {
    expect(exportFileName("Đề xuất creator: Tết 2027", new Date(2026, 11, 22))).toBe("de-xuat-creator-tet-2027-20261222.xlsx");
    expect(exportFileName("///")).toMatch(/^ho-so-kol-\d{8}\.xlsx$/);
  });
});

describe("PRICE must not leak when it is off", () => {
  const secret = [987654321, 123456789, 555111222].map((price, i) => kol({ name: `KOL ${i}`, price, priceFor: "Livestream" }));
  const traces = ["987654321", "987.654.321", "123456789", "123.456.789", "555111222", "555.111.222", "VND", "Giá", "Livestream", "Chi phí", 'numFmtId="166"', "fee-row", PRICE_LABEL];

  it.each([["no options", undefined], ["false", { showPrice: false }], ["label given but off", { showPrice: false, priceLabel: PRICE_LABEL }]])("xlsx, %s: no trace in any part or in the raw bytes", (_name, options) => {
    const bytes = buildXlsx(secret, options as Kol), parts = [["raw", utf8.decode(bytes)], ...unzip(bytes)];
    expect(parts.length).toBeGreaterThan(7);
    for (const [part, text] of parts) for (const t of traces) expect([part, t, text.includes(t)]).toEqual([part, t, false]);
  });
  it("print page: no trace", () => {
    for (const options of [undefined, { showPrice: false, priceLabel: PRICE_LABEL }]) for (const t of traces) expect([t, buildPrintHtml(secret, options).includes(t)]).toEqual([t, false]);
  });
  it("on: the label says it is not the selling price; 0 is 0, missing is 'Chưa có'", () => {
    const list = [kol(), kol({ price: 0 }), kol({ price: null }), { name: "Không có khoá price" }], options = { showPrice: true, priceLabel: PRICE_LABEL };
    const f = xlsx(list, options), sheet = f.get(SHEET)!;
    expect(f.get("xl/sharedStrings.xml")).toContain(PRICE_LABEL);
    expect(f.get("xl/sharedStrings.xml")).toContain("Livestream");
    for (const cell of ['<c r="K4" s="10"><v>987654321</v></c>', '<c r="K5" s="10"><v>0</v></c>', '<c r="K6" t="s" s="9">', '<c r="K7" t="s" s="9">', '<c r="L6" t="s" s="9">']) expect(sheet).toContain(cell);
    const html = buildPrintHtml(list, options);
    for (const t of ["987.654.321 VND · Livestream", "0 VND", PRICE_LABEL]) expect(html).toContain(t);
  });
});

describe(".xlsx", () => {
  it("has every part, counts, frozen header, links and exact percentages", () => {
    const f = xlsx([kol({ profileUrl: "https://example.com/1?a=1&b=2" }), kol({ profileUrl: "https://example.com/2" })], { title: "Đề xuất tháng 12", date: new Date("2026-12-22T09:00:00Z") });
    expect([...f.keys()].sort()).toEqual(["[Content_Types].xml", "_rels/.rels", "xl/_rels/workbook.xml.rels", "xl/sharedStrings.xml", "xl/styles.xml", "xl/workbook.xml", "xl/worksheets/_rels/sheet1.xml.rels", SHEET].sort());
    const sst = f.get("xl/sharedStrings.xml")!, [, total, unique] = sst.match(/count="(\d+)" uniqueCount="(\d+)"/)!.map(Number);
    expect(unique).toBe(sst.match(/<si>/g)!.length);
    expect(total).toBeGreaterThan(unique);
    const sheet = f.get(SHEET)!;
    for (const x of ['<dimension ref="A1:J5"/>', '<pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/>', '<hyperlink ref="E4" r:id="rId1"/><hyperlink ref="E5" r:id="rId2"/>', '<c r="H4" s="7"><v>0.042</v></c>']) expect(sheet).toContain(x);
    expect(f.get("xl/worksheets/_rels/sheet1.xml.rels")).toContain('Target="https://example.com/1?a=1&amp;b=2" TargetMode="External"');
    for (const xml of f.values()) expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#39;)/); // well-formed
  });
  it("no valid link → no link part", () => {
    const f = xlsx([kol({ profileUrl: "javascript:alert(1)" })]);
    expect(f.has("xl/worksheets/_rels/sheet1.xml.rels")).toBe(false);
    expect(f.get(SHEET)).not.toContain("<hyperlinks>");
  });
  it("names that look like formulas stay text; null and 0 differ", () => {
    const f = xlsx([kol({ name: "=1+1", followers: 0, avgViews: 0, er: 0 }), kol({ name: "+CMD|' /C calc'!A0", followers: null, avgViews: null, er: null }), kol({ name: "-2+3" }), kol({ name: "@SUM(A1:A2)" }), kol({ name: 'Tên <img onerror="x">\u0000\u0007' })]);
    const sheet = f.get(SHEET)!;
    expect(sheet).not.toContain("<f");
    for (const row of [4, 5, 6, 7]) expect(sheet).toContain(`<c r="B${row}" t="s" s="5">`);
    for (const cell of ['<c r="F4" s="6"><v>0</v></c>', '<c r="H4" s="7"><v>0</v></c>', '<c r="F5" t="s" s="9">', '<c r="G5" t="s" s="9">', '<c r="H5" t="s" s="9">']) expect(sheet).toContain(cell);
    expect(f.get("xl/sharedStrings.xml")).toContain("Tên &lt;img onerror=&quot;x&quot;&gt;</t>");
  });
  it("the handle is written as on the Sheet, no '@' invented", () => {
    const sst = xlsx([kol({ handle: "Trang Mẹ Bắp" })]).get("xl/sharedStrings.xml")!;
    expect(sst).toContain(">Trang Mẹ Bắp<");
    expect(sst).not.toContain("@Trang");
  });
});

describe("print page", () => {
  it("A4 portrait, two columns, cards are not split across pages", () => {
    const html = buildPrintHtml([kol()], { title: "Hồ sơ gửi khách", date: new Date("2026-12-22T09:00:00Z") });
    for (const x of ['lang="vi"', "@page{size:A4 portrait;", "@media print", "repeat(2,minmax(0,1fr))", "break-inside:avoid", "22/12/2026", "Tổng số: 1 KOL"]) expect(html).toContain(x);
  });
  it("hostile names and links are inert; photo sits on top of the initials", () => {
    const html = buildPrintHtml([kol({ name: '<img onerror="alert(1)">\u0000', avatarUrl: "javascript:alert(2)", profileUrl: "javascript:alert(3)", followers: 0, avgViews: null, er: 0 })], { title: "</title><script>x</script>" });
    expect(html).not.toMatch(/<img|<script|javascript:/);
    for (const x of ['<span class="value">0</span>', '<span class="value missing">Chưa có</span>', '<span class="value">0%</span>', "avatar-fallback"]) expect(html).toContain(x);
    expect(buildPrintHtml([kol()])).toContain('<img src="https://example.com/a.jpg" alt="" referrerpolicy="no-referrer">');
  });
});
