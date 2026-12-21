// Pure logic of ui/core/comment-box.js: @ suggestions, text → segments, time labels, length rule.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain browser module, no types
import { applyMention, checkBody, commentTime, filterMembers, findMentionTrigger, MAX_BODY, parseCommentBody } from "../../ui/core/comment-box.js";

const PEOPLE = ["Đạt", "An", "An Bình", "Minh Anh"].map((name) => ({ name }));
const names = (q: string) => filterMembers(PEOPLE, q).map((m: { name: string }) => m.name);
const parts = (body: string, type: string) => parseCommentBody(body, PEOPLE).filter((s: { type: string }) => s.type === type).map((s: { text: string }) => s.text);

describe("@ suggestions", () => {
  it("ignores accents and case; start of name first, then start of a word", () => {
    expect(names("dat")).toEqual(["Đạt"]);
    expect(names("DAT")).toEqual(["Đạt"]);
    expect(names("an")).toEqual(["An", "An Bình", "Minh Anh"]);
    expect(names("")).toHaveLength(4);
    expect(names("zz")).toEqual([]);
    expect(filterMembers([...PEOPLE, { name: "An" }, { name: " " }, null], "an")).toHaveLength(3); // duplicates and blanks dropped
  });

  it("opens after a line start, a space or a bracket; never inside an e-mail", () => {
    expect(findMentionTrigger("@dat")).toEqual({ start: 0, end: 4, query: "dat" });
    expect(findMentionTrigger("Chào @dat nhé", 9)).toEqual({ start: 5, end: 9, query: "dat" });
    expect(findMentionTrigger("(@dat")).toMatchObject({ start: 1 });
    expect(findMentionTrigger("a@b.com @dat")).toMatchObject({ start: 8 });
    for (const t of ["a@b.com", "@ dat", "@an  binh", "@dat\nxin chào", "không có"]) expect(findMentionTrigger(t)).toBeNull();
  });

  it("inserts the name with exactly one space after it, cursor behind that space", () => {
    const pick = (text: string, at: number) => applyMention(text, findMentionTrigger(text, at), PEOPLE[0]);
    expect(pick("Chào @dat", 9)).toEqual({ value: "Chào @Đạt ", cursor: 10 });
    expect(pick("Chào @dat nhé", 9)).toEqual({ value: "Chào @Đạt nhé", cursor: 10 });
  });
});

describe("comment text", () => {
  it("highlights the longest matching name; @Anh is not An; e-mails stay text", () => {
    const body = "Chào @An Bình, @An và @Anh. Liên hệ a@b.com hoặc @đạt!";
    expect(parts(body, "mention")).toEqual(["@An Bình", "@An", "@đạt"]);
    expect(parseCommentBody(body, PEOPLE).map((s: { text: string }) => s.text).join("")).toBe(body); // nothing lost
  });

  it("links only http(s), without the punctuation around them", () => {
    const body = 'Xem (https://example.com/a?x=1). http://example.com! javascript:alert(1) <img onerror="x"> abchttps://example.com';
    expect(parts(body, "link")).toEqual(["https://example.com/a?x=1", "http://example.com"]);
    expect(parts(body, "text").join("")).toContain('<img onerror="x">');
    expect(parts("https://vi.example/Đà_Nẵng_(thành_phố)", "link")).toEqual(["https://vi.example/Đà_Nẵng_(thành_phố)"]);
  });

  it("counts like the server: after trimming, 1 to 2000", () => {
    expect(checkBody("  \n\t ").ok).toBe(false);
    expect(checkBody("a".repeat(1599)).near).toBe(false);
    expect(checkBody("a".repeat(1600)).near).toBe(true);
    expect(checkBody(` ${"a".repeat(MAX_BODY)} \n`)).toMatchObject({ ok: true, length: MAX_BODY });
    expect(checkBody("a".repeat(MAX_BODY + 1))).toMatchObject({ ok: false, error: expect.stringContaining("2000") });
  });

  it("time labels", () => {
    const now = new Date("2026-12-22T10:00:00Z");
    const label = (iso: string) => commentTime(iso, now).label;
    expect(label("2026-12-22T09:59:30Z")).toBe("Vừa xong");
    expect(label("2026-12-22T10:00:20Z")).toBe("Vừa xong"); // server clock slightly ahead
    expect(label("2026-12-22T09:55:00Z")).toBe("5 phút trước");
    expect(label("2026-12-22T08:00:00Z")).toBe("2 giờ trước");
    expect(label("2026-12-19T10:00:00Z")).toBe("3 ngày trước");
    expect(label("2026-12-10T10:00:00Z")).toMatch(/^10\/12\/2026 \d\d:\d\d$/);
    expect(label("hỏng")).toBe("Không rõ thời gian");
  });
});
