// core/export-profiles.js — dựng file xuất 1-10 hồ sơ KOL: .xlsx thật (OOXML, zip không nén) và trang HTML in khổ A4.
// Hàm thuần, không đụng DOM, không gọi mạng; hộp thoại ở views/export-profiles.js. Test: tests/unit/export-profiles.test.ts.
// LUẬT: showPrice tắt thì giá, nhãn giá và định dạng tiền KHÔNG có mặt ở bất cứ đâu trong file. Thiếu số thì ghi "Chưa có".
// KOL = { name, platform, handle, profileUrl, avatarUrl, followers, avgViews, er, categories, location, price?, priceFor? }

const MIN_CREATORS = 1;
const MAX_CREATORS = 10;
const DEFAULT_TITLE = "Danh sách hồ sơ KOL";
const DEFAULT_PRICE_LABEL = "Giá tham khảo (chưa phải giá bán)";
const METRIC_NOTE = "Số liệu theo kênh chính của từng KOL";
const SHEET_NAME = "Danh sách KOL";
const MISSING_LABEL = "Chưa có";

const PLATFORM_LABELS = Object.freeze({
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  threads: "Threads",
});

// Bảng ký tự điều khiển không hợp lệ theo XML 1.0 (giữ lại \t 0x09, \n 0x0A, \r 0x0D)
// và ký tự surrogate lẻ / noncharacter U+FFFE, U+FFFF.
const INVALID_XML_CONTROL_RE =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u0084\u0086-\u009F\uFFFE\uFFFF]/g;
const LONE_SURROGATE_RE =
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

const FORMULA_TRIGGER_RE = /^[=+\-@]/;

const textEncoder = new TextEncoder();

// --- Các hàm thuần (được export để kiểm thử trực tiếp trong Node) ---

export function validateCreatorCount(count) {
  if (!Number.isInteger(count) || count < MIN_CREATORS) {
    return {
      valid: false,
      reason: "Chưa chọn KOL nào. Vui lòng chọn từ 1 đến 10 KOL để xuất.",
    };
  }
  if (count > MAX_CREATORS) {
    return {
      valid: false,
      reason: `Chỉ hỗ trợ xuất tối đa 10 KOL mỗi lần (hiện đang chọn ${count} KOL). Vui lòng bỏ chọn bớt.`,
    };
  }
  return { valid: true, reason: "" };
}

export function stripControlChars(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(LONE_SURROGATE_RE, "")
    .replace(INVALID_XML_CONTROL_RE, "");
}

export function escapeXml(value) {
  return stripControlChars(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeHtml(value) {
  return escapeXml(value);
}

export function sanitizeUrl(url) {
  if (typeof url !== "string") return null;
  const cleaned = stripControlChars(url).trim();
  if (!cleaned) return null;
  let parsed;
  try {
    parsed = new URL(cleaned);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }
  return parsed.href;
}

function isFiniteMetric(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function formatGroupedInteger(value) {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  const digits = String(Math.abs(rounded));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatNumberVi(value) {
  if (!isFiniteMetric(value)) return MISSING_LABEL;
  if (value === 0) return "0";
  if (Number.isInteger(value)) return formatGroupedInteger(value);
  const sign = value < 0 ? "-" : "";
  const [intPart, decPart] = Math.abs(value)
    .toFixed(2)
    .replace(/\.?0+$/, "")
    .split(".");
  const grouped = formatGroupedInteger(Number(intPart));
  return decPart ? `${sign}${grouped},${decPart}` : `${sign}${grouped}`;
}

export function formatErVi(value) {
  if (!isFiniteMetric(value)) return MISSING_LABEL;
  if (value === 0) return "0%";
  const formatted = value.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
  return `${formatted}%`;
}

export function formatPriceVi(value) {
  if (!isFiniteMetric(value)) return MISSING_LABEL;
  if (value === 0) return "0 VND";
  return `${formatGroupedInteger(value)} VND`;
}

// --- Hàm nội bộ hỗ trợ định dạng & kiểm tra đầu vào ---

function assertValidCreators(creators) {
  if (!Array.isArray(creators)) {
    throw new TypeError("Danh sách KOL phải là một mảng.");
  }
  const check = validateCreatorCount(creators.length);
  if (!check.valid) {
    throw new RangeError(check.reason);
  }
}

function normalizeDate(dateInput) {
  if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
    return dateInput;
  }
  if (typeof dateInput === "string" || typeof dateInput === "number") {
    const parsed = new Date(dateInput);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date();
}

function pad2(num) {
  return String(num).padStart(2, "0");
}

function formatDateVi(date) {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function formatDateForFilename(date) {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

function cleanText(value) {
  return stripControlChars(value).trim();
}

function getPlatformLabel(platform) {
  const key = typeof platform === "string" ? platform.toLowerCase().trim() : "";
  return PLATFORM_LABELS[key] || (key ? cleanText(platform) : MISSING_LABEL);
}

function getHandleLabel(handle) {
  return cleanText(handle) || MISSING_LABEL; // chữ trên Sheet: có khi là tên trang, không tự thêm "@"
}

function getCategoriesLabel(categories) {
  if (!Array.isArray(categories) || categories.length === 0) {
    return MISSING_LABEL;
  }
  const items = categories.map((item) => cleanText(item)).filter(Boolean);
  return items.length > 0 ? items.join(", ") : MISSING_LABEL;
}

function getInitials(name) {
  const cleaned = cleanText(name);
  if (!cleaned) return "K";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function exportFileName(title, dateInput) {
  const date = normalizeDate(dateInput);
  const base = cleanText(title || "ho-so-kol")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const slug = base || "ho-so-kol";
  return `${slug}-${formatDateForFilename(date)}.xlsx`;
}

// --- CRC-32 & ZIP Store thuần JS ---

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosDateTime(date) {
  const year = Math.max(1980, date.getFullYear());
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);
  const dosTime = ((hours & 0x1f) << 11) | ((minutes & 0x3f) << 5) | (seconds & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | ((month & 0x0f) << 5) | (day & 0x1f);
  return { dosTime, dosDate };
}

function buildZipStore(entries, date) {
  const { dosTime, dosDate } = toDosDateTime(date);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = textEncoder.encode(entry.name);
    const dataBytes =
      entry.data instanceof Uint8Array ? entry.data : textEncoder.encode(entry.data);
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method: STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
    cv.setUint16(10, 0, true); // Compression method: STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra field length
    cv.setUint16(32, 0, true); // File comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal attributes
    cv.setUint32(38, 0, true); // External attributes
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // End of central directory signature
  ev.setUint16(4, 0, true); // Disk number
  ev.setUint16(6, 0, true); // Central directory start disk
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true); // Comment length

  const totalLength = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);
  return output;
}

// --- Sinh OOXML (.xlsx) ---

function colIndexToLetter(index) {
  let n = index + 1;
  let result = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function createSharedStrings() {
  const list = [];
  const map = new Map();
  let totalCount = 0;
  return {
    add(raw) {
      totalCount += 1;
      const cleaned = stripControlChars(raw);
      if (map.has(cleaned)) return map.get(cleaned);
      const id = list.length;
      map.set(cleaned, id);
      list.push(cleaned);
      return id;
    },
    toXml() {
      const items = list
        .map((str) => `<si><t xml:space="preserve">${escapeXml(str)}</t></si>`)
        .join("");
      return (
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${totalCount}" uniqueCount="${list.length}">` +
        items +
        `</sst>`
      );
    },
  };
}

function buildStylesXml(includePrice) {
  const numFmts = [
    `<numFmt numFmtId="164" formatCode="#,##0"/>`,
    `<numFmt numFmtId="165" formatCode="0.0%"/>`,
  ];
  if (includePrice) {
    numFmts.push(`<numFmt numFmtId="166" formatCode="#,##0&quot; VND&quot;"/>`);
  }

  const cellXfs = [
    // 0: Mặc định
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`,
    // 1: Tiêu đề bảng
    `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>`,
    // 2: Dòng phụ (ngày xuất / số lượng)
    `<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>`,
    // 3: Dòng tiêu đề cột (in đậm, nền xám nhạt)
    `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`,
    // 4: Chữ thường
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>`,
    // 5: Chữ bắt đầu bằng = + - @ (quotePrefix để Excel luôn coi là văn bản)
    `<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" quotePrefix="1" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>`,
    // 6: Số nguyên (followers, avgViews, STT)
    `<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>`,
    // 7: Phần trăm (ER)
    `<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>`,
    // 8: Hyperlink
    `<xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>`,
    // 9: Thiếu dữ liệu ("Chưa có")
    `<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>`,
  ];
  if (includePrice) {
    // 10: Chi phí (VND) - chỉ thêm khi showPrice = true
    cellXfs.push(
      `<xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>`
    );
  }

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<numFmts count="${numFmts.length}">${numFmts.join("")}</numFmts>` +
    `<fonts count="6">` +
    `<font><sz val="11"/><color rgb="FF1F2937"/><name val="Arial"/></font>` +
    `<font><b/><sz val="11"/><color rgb="FF111827"/><name val="Arial"/></font>` +
    `<font><b/><sz val="14"/><color rgb="FF111827"/><name val="Arial"/></font>` +
    `<font><sz val="10"/><color rgb="FF6B7280"/><name val="Arial"/></font>` +
    `<font><u/><sz val="11"/><color rgb="FF1D4ED8"/><name val="Arial"/></font>` +
    `<font><i/><sz val="11"/><color rgb="FF6B7280"/><name val="Arial"/></font>` +
    `</fonts>` +
    `<fills count="3">` +
    `<fill><patternFill patternType="none"/></fill>` +
    `<fill><patternFill patternType="gray125"/></fill>` +
    `<fill><patternFill patternType="solid"><fgColor rgb="FFEEF2F6"/><bgColor indexed="64"/></patternFill></fill>` +
    `</fills>` +
    `<borders count="2">` +
    `<border><left/><right/><top/><bottom/><diagonal/></border>` +
    `<border>` +
    `<left style="thin"><color rgb="FFD1D5DB"/></left>` +
    `<right style="thin"><color rgb="FFD1D5DB"/></right>` +
    `<top style="thin"><color rgb="FFD1D5DB"/></top>` +
    `<bottom style="thin"><color rgb="FFD1D5DB"/></bottom>` +
    `<diagonal/>` +
    `</border>` +
    `</borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="${cellXfs.length}">${cellXfs.join("")}</cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `</styleSheet>`
  );
}

function buildContentTypesXml() {
  const overrides = [
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`,
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`,
    `<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>`,
  ];
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    overrides.join("") +
    `</Types>`
  );
}

function buildRootRelsXml() {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`
  );
}

function buildWorkbookXml() {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>` +
    `<sheet name="${escapeXml(SHEET_NAME)}" sheetId="1" r:id="rId1"/>` +
    `</sheets>` +
    `</workbook>`
  );
}

function buildWorkbookRelsXml() {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>` +
    `</Relationships>`
  );
}

function buildSheetRelsXml(hyperlinks) {
  const rels = hyperlinks
    .map(
      (link) =>
        `<Relationship Id="${link.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${escapeXml(link.url)}" TargetMode="External"/>`
    )
    .join("");
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    rels +
    `</Relationships>`
  );
}

function textCellXml(ref, value, sharedStrings, styleIndex = 4) {
  const text = stripControlChars(value);
  const trimmed = text.trimStart();
  const resolvedStyle =
    styleIndex === 4 && FORMULA_TRIGGER_RE.test(trimmed) ? 5 : styleIndex;
  const idx = sharedStrings.add(text);
  return `<c r="${ref}" t="s" s="${resolvedStyle}"><v>${idx}</v></c>`;
}

function missingCellXml(ref, sharedStrings) {
  const idx = sharedStrings.add(MISSING_LABEL);
  return `<c r="${ref}" t="s" s="9"><v>${idx}</v></c>`;
}

function numberCellXml(ref, value, styleIndex) {
  return `<c r="${ref}" s="${styleIndex}"><v>${value}</v></c>`;
}

function clampWidth(length, minW, maxW) {
  return Math.max(minW, Math.min(maxW, Math.round(length + 3)));
}

export function buildXlsx(creators, options = {}) {
  assertValidCreators(creators);
  const includePrice = Boolean(options?.showPrice);
  const reportTitle = cleanText(options?.title) || DEFAULT_TITLE;
  const exportDate = normalizeDate(options?.date);
  const sharedStrings = createSharedStrings();

  const columns = [
    { header: "STT", minW: 6, maxW: 8 },
    { header: "Tên KOL", minW: 18, maxW: 36 },
    { header: "Nền tảng", minW: 12, maxW: 16 },
    { header: "Tài khoản", minW: 14, maxW: 26 },
    { header: "Liên kết", minW: 24, maxW: 44 },
    { header: "Người theo dõi", minW: 15, maxW: 20 },
    { header: "Lượt xem TB", minW: 14, maxW: 20 },
    { header: "Tỷ lệ tương tác (ER)", minW: 18, maxW: 22 },
    { header: "Lĩnh vực", minW: 16, maxW: 34 },
    { header: "Khu vực", minW: 14, maxW: 24 },
  ];
  if (includePrice) {
    columns.push({ header: cleanText(options.priceLabel) || DEFAULT_PRICE_LABEL, minW: 20, maxW: 38 }, { header: "Giá cho loại việc", minW: 18, maxW: 28 });
  }

  const maxLens = columns.map((col) => col.header.length);
  const trackWidth = (colIdx, text) => {
    const len = stripControlChars(text).length;
    if (len > maxLens[colIdx]) maxLens[colIdx] = len;
  };

  const lastColLetter = colIndexToLetter(columns.length - 1);
  const rowsXml = [];
  const hyperlinks = [];

  // Dòng 1: tiêu đề chính (merge toàn bảng)
  rowsXml.push(
    `<row r="1" ht="28" customHeight="1">${textCellXml("A1", reportTitle, sharedStrings, 1)}</row>`
  );

  // Dòng 2: ngày xuất & số lượng
  const subtitle = `Ngày xuất: ${formatDateVi(exportDate)} | Số lượng: ${creators.length} KOL | ${METRIC_NOTE}`;
  rowsXml.push(
    `<row r="2" ht="20" customHeight="1">${textCellXml("A2", subtitle, sharedStrings, 2)}</row>`
  );

  // Dòng 3: tiêu đề cột (in đậm, được đóng băng)
  const headerCells = columns.map((col, idx) =>
    textCellXml(`${colIndexToLetter(idx)}3`, col.header, sharedStrings, 3)
  );
  rowsXml.push(`<row r="3" ht="26" customHeight="1">${headerCells.join("")}</row>`);

  // Dữ liệu KOL từ dòng 4 trở đi
  creators.forEach((creator, idx) => {
    const rowNum = 4 + idx;
    const item = creator && typeof creator === "object" ? creator : {};
    const name = cleanText(item.name) || MISSING_LABEL;
    const platform = getPlatformLabel(item.platform);
    const handle = getHandleLabel(item.handle);
    const safeProfileUrl = sanitizeUrl(item.profileUrl);
    const categories = getCategoriesLabel(item.categories);
    const location = cleanText(item.location) || MISSING_LABEL;

    const cells = [];

    // Cột 0: STT
    cells.push(numberCellXml(`A${rowNum}`, idx + 1, 6));
    trackWidth(0, String(idx + 1));

    // Cột 1: Tên KOL (luôn là chuỗi, an toàn trước công thức Excel)
    cells.push(
      name === MISSING_LABEL
        ? missingCellXml(`B${rowNum}`, sharedStrings)
        : textCellXml(`B${rowNum}`, name, sharedStrings, 4)
    );
    trackWidth(1, name);

    // Cột 2: Nền tảng
    cells.push(
      platform === MISSING_LABEL
        ? missingCellXml(`C${rowNum}`, sharedStrings)
        : textCellXml(`C${rowNum}`, platform, sharedStrings, 4)
    );
    trackWidth(2, platform);

    // Cột 3: Tài khoản
    cells.push(
      handle === MISSING_LABEL
        ? missingCellXml(`D${rowNum}`, sharedStrings)
        : textCellXml(`D${rowNum}`, handle, sharedStrings, 4)
    );
    trackWidth(3, handle);

    // Cột 4: Liên kết (chỉ nhận http/https)
    if (safeProfileUrl) {
      const rId = `rId${hyperlinks.length + 1}`;
      hyperlinks.push({ ref: `E${rowNum}`, rId, url: safeProfileUrl });
      cells.push(textCellXml(`E${rowNum}`, safeProfileUrl, sharedStrings, 8));
      trackWidth(4, safeProfileUrl);
    } else {
      cells.push(missingCellXml(`E${rowNum}`, sharedStrings));
      trackWidth(4, MISSING_LABEL);
    }

    // Cột 5: Người theo dõi
    if (isFiniteMetric(item.followers)) {
      cells.push(numberCellXml(`F${rowNum}`, item.followers, 6));
      trackWidth(5, formatNumberVi(item.followers));
    } else {
      cells.push(missingCellXml(`F${rowNum}`, sharedStrings));
      trackWidth(5, MISSING_LABEL);
    }

    // Cột 6: Lượt xem TB
    if (isFiniteMetric(item.avgViews)) {
      cells.push(numberCellXml(`G${rowNum}`, item.avgViews, 6));
      trackWidth(6, formatNumberVi(item.avgViews));
    } else {
      cells.push(missingCellXml(`G${rowNum}`, sharedStrings));
      trackWidth(6, MISSING_LABEL);
    }

    // Cột 7: Tỷ lệ tương tác (ER) - lưu dưới dạng thập phân cho định dạng 0.0%
    if (isFiniteMetric(item.er)) {
      const ratio = Number((item.er / 100).toPrecision(12));
      cells.push(numberCellXml(`H${rowNum}`, ratio, 7));
      trackWidth(7, formatErVi(item.er));
    } else {
      cells.push(missingCellXml(`H${rowNum}`, sharedStrings));
      trackWidth(7, MISSING_LABEL);
    }

    // Cột 8: Lĩnh vực
    cells.push(
      categories === MISSING_LABEL
        ? missingCellXml(`I${rowNum}`, sharedStrings)
        : textCellXml(`I${rowNum}`, categories, sharedStrings, 4)
    );
    trackWidth(8, categories);

    // Cột 9: Khu vực
    cells.push(
      location === MISSING_LABEL
        ? missingCellXml(`J${rowNum}`, sharedStrings)
        : textCellXml(`J${rowNum}`, location, sharedStrings, 4)
    );
    trackWidth(9, location);

    // Cột 10, 11: giá và loại việc. Tắt thì KHÔNG đọc item.price
    if (includePrice) {
      if (isFiniteMetric(item.price)) {
        cells.push(numberCellXml(`K${rowNum}`, item.price, 10));
        trackWidth(10, formatPriceVi(item.price));
      } else {
        cells.push(missingCellXml(`K${rowNum}`, sharedStrings));
        trackWidth(10, MISSING_LABEL);
      }
      const forWhat = isFiniteMetric(item.price) ? cleanText(item.priceFor) : "";
      cells.push(forWhat ? textCellXml(`L${rowNum}`, forWhat, sharedStrings, 4) : missingCellXml(`L${rowNum}`, sharedStrings));
      trackWidth(11, forWhat || MISSING_LABEL);
    }

    rowsXml.push(`<row r="${rowNum}" ht="22" customHeight="1">${cells.join("")}</row>`);
  });

  const colsXml = columns
    .map((col, idx) => {
      const width = clampWidth(maxLens[idx], col.minW, col.maxW);
      return `<col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`;
    })
    .join("");

  const hyperlinksXml =
    hyperlinks.length > 0
      ? `<hyperlinks>${hyperlinks
          .map((link) => `<hyperlink ref="${link.ref}" r:id="${link.rId}"/>`)
          .join("")}</hyperlinks>`
      : "";

  // Thứ tự phần tử con ECMA-376: sheetPr -> dimension -> sheetViews -> cols -> sheetData -> mergeCells -> hyperlinks -> pageMargins -> pageSetup
  const sheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>` +
    `<dimension ref="A1:${lastColLetter}${3 + creators.length}"/>` +
    `<sheetViews>` +
    `<sheetView tabSelected="1" workbookViewId="0">` +
    `<pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/>` +
    `<selection pane="bottomLeft" activeCell="A4" sqref="A4"/>` +
    `</sheetView>` +
    `</sheetViews>` +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${rowsXml.join("")}</sheetData>` +
    `<mergeCells count="2">` +
    `<mergeCell ref="A1:${lastColLetter}1"/>` +
    `<mergeCell ref="A2:${lastColLetter}2"/>` +
    `</mergeCells>` +
    hyperlinksXml +
    `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>` +
    `<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>` + // in từ Excel: A4 ngang, đủ cột trên một trang
    `</worksheet>`;

  const entries = [
    { name: "[Content_Types].xml", data: buildContentTypesXml() },
    { name: "_rels/.rels", data: buildRootRelsXml() },
    { name: "xl/workbook.xml", data: buildWorkbookXml() },
    { name: "xl/_rels/workbook.xml.rels", data: buildWorkbookRelsXml() },
    { name: "xl/styles.xml", data: buildStylesXml(includePrice) },
    { name: "xl/sharedStrings.xml", data: sharedStrings.toXml() },
    { name: "xl/worksheets/sheet1.xml", data: sheetXml },
  ];

  if (hyperlinks.length > 0) {
    entries.push({
      name: "xl/worksheets/_rels/sheet1.xml.rels",
      data: buildSheetRelsXml(hyperlinks),
    });
  }

  return buildZipStore(entries, exportDate);
}

// --- Sinh trang HTML in A4 dọc ---

export function buildPrintHtml(creators, options = {}) {
  assertValidCreators(creators);
  const includePrice = Boolean(options?.showPrice);
  const reportTitle = cleanText(options?.title) || DEFAULT_TITLE;
  const exportDate = normalizeDate(options?.date);
  const dateText = formatDateVi(exportDate);

  const cardsHtml = creators
    .map((creator, idx) => {
      const item = creator && typeof creator === "object" ? creator : {};
      const name = cleanText(item.name) || MISSING_LABEL;
      const platform = getPlatformLabel(item.platform);
      const handle = getHandleLabel(item.handle);
      const safeAvatar = sanitizeUrl(item.avatarUrl);
      const safeProfile = sanitizeUrl(item.profileUrl);
      const categories = getCategoriesLabel(item.categories);
      const location = cleanText(item.location) || MISSING_LABEL;
      const initials = getInitials(name);

      // Ảnh nằm trên chữ cái đầu: ảnh hỏng hoặc chưa tải xong thì vẫn còn chữ
      const avatarHtml = `<div class="avatar avatar-fallback" aria-hidden="true">${escapeHtml(initials)}${safeAvatar ? `<img src="${escapeHtml(safeAvatar)}" alt="" referrerpolicy="no-referrer">` : ""}</div>`;

      const profileHtml = safeProfile
        ? `<a class="profile-link" href="${escapeHtml(safeProfile)}" target="_blank" rel="noopener noreferrer">${escapeHtml(safeProfile)}</a>`
        : `<span class="missing">${escapeHtml(MISSING_LABEL)}</span>`;

      const feeBlock = includePrice
        ? `<div class="fee-row"><span class="label">${escapeHtml(cleanText(options.priceLabel) || DEFAULT_PRICE_LABEL)}</span><span class="value${isFiniteMetric(item.price) ? "" : " missing"}">${escapeHtml(formatPriceVi(item.price))}${isFiniteMetric(item.price) && cleanText(item.priceFor) ? ` · ${escapeHtml(cleanText(item.priceFor))}` : ""}</span></div>`
        : "";

      return (
        `<article class="card">` +
        `<div class="card-head">` +
        avatarHtml +
        `<div class="identity">` +
        `<div class="rank">Hồ sơ #${idx + 1}</div>` +
        `<h2 class="name">${escapeHtml(name)}</h2>` +
        `<div class="sub">${escapeHtml(platform)} | ${escapeHtml(handle)}</div>` +
        `</div>` +
        `</div>` +
        `<div class="metrics">` +
        `<div class="metric"><span class="label">Người theo dõi</span><span class="value${isFiniteMetric(item.followers) ? "" : " missing"}">${escapeHtml(formatNumberVi(item.followers))}</span></div>` +
        `<div class="metric"><span class="label">Lượt xem TB</span><span class="value${isFiniteMetric(item.avgViews) ? "" : " missing"}">${escapeHtml(formatNumberVi(item.avgViews))}</span></div>` +
        `<div class="metric"><span class="label">Tỷ lệ tương tác</span><span class="value${isFiniteMetric(item.er) ? "" : " missing"}">${escapeHtml(formatErVi(item.er))}</span></div>` +
        `</div>` +
        `<dl class="meta">` +
        `<div class="meta-row"><dt>Lĩnh vực</dt><dd${categories === MISSING_LABEL ? ' class="missing"' : ""}>${escapeHtml(categories)}</dd></div>` +
        `<div class="meta-row"><dt>Khu vực</dt><dd${location === MISSING_LABEL ? ' class="missing"' : ""}>${escapeHtml(location)}</dd></div>` +
        `<div class="meta-row"><dt>Liên kết</dt><dd>${profileHtml}</dd></div>` +
        `</dl>` +
        feeBlock +
        `</article>`
      );
    })
    .join("\n");

  const feeCss = includePrice
    ? `.fee-row{margin-top:8px;padding-top:8px;border-top:1px dashed #d1d5db;display:flex;justify-content:space-between;align-items:baseline;font-size:12px;}.fee-row .label{color:#4b5563;}.fee-row .value{font-weight:700;color:#111827;}`
    : "";

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(reportTitle)}</title>
<style>
@page{size:A4 portrait;margin:12mm;}
*{box-sizing:border-box;}
body{margin:0;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#111827;background:#f3f4f6;font-size:12px;line-height:1.4;}
.sheet{max-width:190mm;margin:0 auto;background:#ffffff;padding:14mm;border-radius:8px;box-shadow:0 2px 12px rgba(0,0,0,0.08);}
.doc-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding-bottom:10px;margin-bottom:14px;border-bottom:2px solid #111827;}
.doc-head h1{margin:0;font-size:20px;line-height:1.25;color:#111827;}
.doc-meta{text-align:right;font-size:11px;color:#4b5563;white-space:nowrap;}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
.card{border:1px solid #d1d5db;border-radius:8px;padding:10px;background:#ffffff;break-inside:avoid;page-break-inside:avoid;}
.card-head{display:flex;align-items:center;gap:10px;margin-bottom:8px;}
.avatar{width:44px;height:44px;border-radius:50%;flex-shrink:0;border:1px solid #e5e7eb;position:relative;overflow:hidden;}
.avatar img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.avatar-fallback{display:flex;align-items:center;justify-content:center;background:#e5e7eb;color:#1f2937;font-weight:700;font-size:14px;}
.identity{min-width:0;flex:1;}
.rank{font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:0.04em;}
.name{margin:1px 0 2px;font-size:14px;line-height:1.25;color:#111827;word-break:break-word;}
.sub{font-size:11px;color:#4b5563;word-break:break-word;}
.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px;padding:6px;border-radius:6px;background:#f8fafc;}
.metric{display:flex;flex-direction:column;min-width:0;}
.metric .label{font-size:10px;color:#6b7280;}
.metric .value{font-size:12px;font-weight:700;color:#111827;}
.meta{margin:0;display:flex;flex-direction:column;gap:4px;font-size:11px;}
.meta-row{display:flex;gap:6px;align-items:baseline;}
.meta dt{width:62px;flex-shrink:0;color:#6b7280;}
.meta dd{margin:0;flex:1;min-width:0;color:#1f2937;word-break:break-word;}
.profile-link{color:#1d4ed8;text-decoration:underline;word-break:break-all;}
.missing{color:#6b7280;font-style:italic;font-weight:400;}
${feeCss}
@media print{
  body{background:#ffffff;padding:0;}
  .sheet{max-width:none;padding:0;border-radius:0;box-shadow:none;}
  .card{break-inside:avoid;page-break-inside:avoid;}
}
</style>
</head>
<body>
<main class="sheet">
<header class="doc-head">
<h1>${escapeHtml(reportTitle)}</h1>
<div class="doc-meta"><div>Ngày xuất: ${escapeHtml(dateText)}</div><div>Tổng số: ${creators.length} KOL</div><div>${METRIC_NOTE}</div></div>
</header>
<section class="grid">
${cardsHtml}
</section>
</main>
</body>
</html>`;
}
