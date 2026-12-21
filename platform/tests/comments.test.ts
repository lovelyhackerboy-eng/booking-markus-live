// "Trao đổi" (campaign comments) against a real MariaDB: who reads and writes, what a viewer receives (shared comments and
// their own, no trace of the rest), soft delete.
import { readFileSync } from "node:fs";
import path from "node:path";
import { and, desc, eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setDirectoryForTests } from "@/lib/auth/directory";
import { createSession } from "@/lib/auth/session";
import { closeDb, db } from "@/lib/db/client";
import { auditLog, campaignComments, users } from "@/lib/db/schema";
import { assertLocalDatabase, SEED_USERS, seedAll } from "@/lib/db/seed-data";

const TEST_DB = process.env.TEST_DATABASE_URL;
const ORIGIN = "http://localhost:3100";
const CAMPAIGNS = "@/app/api/campaigns/route";
const CAMPAIGN = "@/app/api/campaigns/[id]/route";
const SNAPSHOT = "@/app/api/snapshot/route";
const REPORT = "@/app/api/campaigns/[id]/report/route";
const COMMENTS = "@/app/api/campaigns/[id]/comments/route";
type Comment = { id: number; creatorId: string | null; authorName: string; body: string; mine: boolean; canDelete: boolean; viewerVisible?: boolean };

describe.skipIf(!TEST_DB)("campaign comments (Trao đổi)", () => {
  const cookies: Record<string, { cookie: string; csrf: string }> = {};
  const call = async (as: string | null, mod: string, method: "GET" | "POST", body?: unknown, campaign?: string, headers: Record<string, string> = {}) => {
    const m = (await import(mod)) as Record<string, (r: Request, c?: unknown) => Promise<Response>>;
    const h = { ...(as ? { cookie: cookies[as].cookie, "x-csrf-token": cookies[as].csrf } : {}), origin: ORIGIN, "content-type": "application/json", ...headers };
    const res = await m[method](new Request(`${ORIGIN}/v2/api/x`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), { params: Promise.resolve({ id: campaign }) });
    const text = await res.text();
    return { status: res.status, text, json: JSON.parse(text) as Record<string, any> };
  };
  const read = (as: string, campaign = id) => call(as, COMMENTS, "GET", undefined, campaign);
  const write = (as: string, body: unknown, campaign = id) => call(as, COMMENTS, "POST", body, campaign);
  const add = async (as: string, body: string, creatorId?: string, viewerVisible?: boolean) => (await write(as, { op: "add", body, creatorId, viewerVisible })).json.comment as Comment;
  const bodies = async (as: string) => (await read(as)).json.comments.map((c: Comment) => c.body) as string[];
  const op = (body: unknown) => call("planner", CAMPAIGN, "POST", body, id);
  let id = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB;
    process.env.APP_ORIGIN = ORIGIN;
    process.env.DIRECTORY = "db";
    assertLocalDatabase(TEST_DB, process.env.NODE_ENV);
    setDirectoryForTests(undefined);
    await migrate(db(), { migrationsFolder: path.resolve(__dirname, "..", "drizzle") });
    await seedAll(db());
    for (const [k, email] of [["planner", "ngocanh@markus.test"], ["other", "khanhvy@markus.test"], ["manager", "haiyen@markus.test"], ["admin", "admin@markus.test"], ["viewer", "khach@markus.test"]]) {
      const u = SEED_USERS.find((x) => x.email === email)!;
      const s = await createSession({ email: u.email, name: u.name, role: u.role as "planner" });
      cookies[k] = { cookie: s.cookie.split(";")[0], csrf: s.csrf };
    }
  });
  // Fresh campaign of the planner per test, with the viewer invited; CR-0003 candidate, CR-0004 in contact.
  beforeEach(async () => {
    id = (await call("planner", CAMPAIGNS, "POST", { name: "Comment test" })).json.campaign.id;
    await op({ op: "members", emails: ["khach@markus.test"] });
    await op({ op: "addCandidate", creatorId: "CR-0003" });
    await op({ op: "addEntry", creatorId: "CR-0004" });
  });
  afterAll(async () => {
    await closeDb();
  });

  it("everyone who sees the campaign writes; shared comments reach all of them, oldest first; names only, no e-mail in the answer", async () => {
    await add("planner", "  Khách muốn thêm 2 bạn mẹ bỉm  ", undefined, true);
    await add("manager", "Đồng ý", "CR-0003", true);
    expect((await write("viewer", { op: "add", body: "Bên em ưu tiên Hà Nội" })).status).toBe(201);
    const r = await read("viewer");
    expect(r.status).toBe(200);
    expect(r.json.comments.map((c: Comment) => [c.authorName, c.body, c.creatorId, c.mine, c.canDelete])).toEqual([
      ["Ngọc Anh", "Khách muốn thêm 2 bạn mẹ bỉm", null, false, false],
      ["Hải Yến", "Đồng ý", "CR-0003", false, false],
      ["Khách xem", "Bên em ưu tiên Hà Nội", null, true, true],
    ]);
    for (const as of ["viewer", "planner"]) expect((await read(as)).text).not.toContain("@markus.test");
  });

  it("the team's comment is internal unless it says otherwise; the whole team reads both kinds", async () => {
    const a = await add("planner", "Không gửi cờ");
    const b = await add("manager", "Cờ tắt", "CR-0003", false);
    const c = await add("planner", "Cho khách đọc", "CR-0003", true);
    expect([a, b, c].map((x) => x.viewerVisible)).toEqual([false, false, true]);
    expect((await write("planner", { op: "add", body: "x", viewerVisible: "1" })).status).toBe(422);
    for (const as of ["planner", "manager", "admin"]) {
      expect((await read(as)).json.comments.map((x: Comment) => [x.body, x.viewerVisible])).toEqual([["Không gửi cờ", false], ["Cờ tắt", false], ["Cho khách đọc", true]]);
    }
    expect(await bodies("viewer")).toEqual(["Cho khách đọc"]);
  });

  it("a viewer gets no trace of internal comments: answers with and without them are the same bytes", async () => {
    await add("planner", "Cho khách đọc", undefined, true);
    const before = await read("viewer");
    const hidden = [await add("planner", "NOIBO-41 giá mua 5tr"), await add("manager", "NOIBO-42", "CR-0003"), await add("admin", "NOIBO-43", "CR-0004", false)];
    const after = await read("viewer");
    expect(after.text).toBe(before.text);
    expect(Object.keys(after.json).sort()).toEqual(["comments", "ok", "people"]);
    expect(Object.keys(after.json.comments[0]).sort()).toEqual(["authorName", "body", "canDelete", "createdAt", "creatorId", "id", "mine"]);
    // The other answers a viewer gets about this campaign do not mention comments at all.
    for (const [mod, campaign] of [[SNAPSHOT, undefined], [CAMPAIGNS, undefined], [REPORT, id]] as const) {
      const r = await call("viewer", mod, "GET", undefined, campaign);
      expect([mod, r.status]).toEqual([mod, 200]);
      expect(r.text).toContain(id);
      expect(r.text).not.toMatch(/NOIBO|viewerVisible|viewer_visible/);
    }
    for (const c of hidden) expect(after.json.comments.map((x: Comment) => x.id)).not.toContain(c.id);
  });

  it("a viewer's comment is visible to all, whatever flag they send; the answer carries no flag", async () => {
    for (const viewerVisible of [false, true, undefined]) {
      const r = await write("viewer", { op: "add", body: "Khách viết", viewerVisible });
      expect(r.status).toBe(201);
      expect(r.text).not.toContain("viewerVisible");
    }
    const rows = await db().select({ v: campaignComments.viewerVisible }).from(campaignComments).where(eq(campaignComments.campaignId, id));
    expect(rows.map((r) => r.v)).toEqual([1, 1, 1]);
    expect((await read("planner")).json.comments.every((c: Comment) => c.viewerVisible)).toBe(true);
  });

  it("a viewer deleting an internal comment by a guessed id gets exactly the answer for an id that does not exist", async () => {
    const c = await add("planner", "Nội bộ");
    const guess = await write("viewer", { op: "remove", id: c.id });
    const none = await write("viewer", { op: "remove", id: 2_000_000_000 });
    expect([guess.status, guess.text]).toEqual([404, none.text]);
    expect(none.status).toBe(404);
    expect(await bodies("planner")).toEqual(["Nội bộ"]); // still there
  });

  it("rejected creator: internal comments stay hidden, and a viewer cannot find out who was rejected by writing about them", async () => {
    await add("planner", "Loại vì giá", "CR-0003");
    await op({ op: "reject", creatorId: "CR-0003", reason: "Giá cao" });
    await add("planner", "Vẫn nội bộ", "CR-0003");
    expect((await read("viewer")).json.comments).toEqual([]);
    const rejected = await write("viewer", { op: "add", body: "x", creatorId: "CR-0003" });
    const outside = await write("viewer", { op: "add", body: "x", creatorId: "CR-0009" });
    expect([rejected.status, rejected.text]).toEqual([422, outside.text]);
    await add("planner", "Khách hỏi về bạn này", "CR-0003", true); // shared: now the viewer may answer in that thread
    expect((await write("viewer", { op: "add", body: "Dạ em hiểu", creatorId: "CR-0003" })).status).toBe(201);
    expect(await bodies("viewer")).toEqual(["Khách hỏi về bạn này", "Dạ em hiểu"]);
    expect(await bodies("planner")).toHaveLength(4);
  });

  it("migration 0011: comments written before it become internal; a viewer still reads their own", async () => {
    await db().execute(sql.raw("ALTER TABLE campaign_comments DROP COLUMN viewer_visible")); // the table as 0010 left it
    try {
      for (const [email, body] of [["ngocanh@markus.test", "Câu cũ của team"], ["khach@markus.test", "Câu cũ của khách"]]) {
        await db().execute(sql`INSERT INTO campaign_comments (campaign_id, author_email, body, created_at) VALUES (${id}, ${email}, ${body}, NOW(3))`);
      }
    } finally {
      await db().execute(sql.raw(readFileSync(path.resolve(__dirname, "..", "drizzle", "0011_comment_viewer_visible.sql"), "utf8")));
    }
    expect((await read("planner")).json.comments.map((c: Comment) => [c.body, c.viewerVisible])).toEqual([["Câu cũ của team", false], ["Câu cũ của khách", false]]);
    expect(await bodies("viewer")).toEqual(["Câu cũ của khách"]);
  });

  it("someone who cannot see the campaign gets 404 for reading, writing and deleting; signed out 401", async () => {
    const c = await add("planner", "Nội bộ nhóm 55");
    for (const r of [await read("other"), await write("other", { op: "add", body: "x" }), await write("other", { op: "remove", id: c.id })]) {
      expect(r.status).toBe(404);
      expect(r.text).not.toContain("Nội bộ nhóm 55");
    }
    expect((await call(null, COMMENTS, "GET", undefined, id)).status).toBe(401);
    expect((await read("planner", "cp_khong_co")).status).toBe(404);
    await op({ op: "members", emails: [] }); // no longer invited → no longer reads
    expect((await read("viewer")).status).toBe(404);
  });

  it("a deleted campaign hides its comments from everyone, admin included", async () => {
    await add("planner", "x");
    await op({ op: "delete" });
    for (const as of ["planner", "admin"]) expect((await read(as)).status).toBe(404);
  });

  it("writing needs the CSRF token and the app's own origin", async () => {
    const body = { op: "add", body: "x" };
    expect((await call("planner", COMMENTS, "POST", body, id, { "x-csrf-token": "sai" })).json.error).toBe("csrf_invalid");
    expect((await call("planner", COMMENTS, "POST", body, id, { origin: "https://evil.example" })).json.error).toBe("bad_origin");
    expect((await read("planner")).json.comments).toEqual([]);
  });

  it("body: 2000 characters pass; 2001, blank, missing → 422 and nothing is stored", async () => {
    for (const body of ["x".repeat(2001), "  \n\t ", undefined, 5]) expect((await write("planner", { op: "add", body })).status).toBe(422);
    expect((await read("planner")).json.comments).toHaveLength(0);
    expect((await add("planner", ` ${"ế".repeat(2000)} `)).body).toHaveLength(2000);
  });

  it("text comes back exactly as typed: quotes, HTML and emoji are data, not markup", async () => {
    const body = `<img src=x onerror=alert(1)> "a" 'b' 🎉\n@Ngọc Anh https://example.com/?a=1&b=2`;
    await add("planner", body);
    expect((await read("manager")).json.comments[0].body).toBe(body);
  });

  it("about a creator: candidate, contacted and rejected are accepted; outside the campaign → 422", async () => {
    await add("planner", "Ứng viên", "CR-0003");
    await add("planner", "Liên hệ", "CR-0004");
    for (const creatorId of ["CR-0009", "khong-co", ""]) expect((await write("planner", { op: "add", body: "x", creatorId })).status).toBe(422);
    await op({ op: "reject", creatorId: "CR-0003", reason: "Giá cao" });
    await add("planner", "Khách hỏi lại", "CR-0003");
    expect((await read("planner")).json.comments.map((c: Comment) => c.body)).toEqual(["Ứng viên", "Liên hệ", "Khách hỏi lại"]); // the earlier one is still readable
  });

  it("only the author or an admin deletes; the text is never sent again, but the row stays", async () => {
    const c = await add("planner", "Câu lỡ tay 77", undefined, true);
    for (const as of ["viewer", "manager"]) {
      const r = await write(as, { op: "remove", id: c.id });
      expect([as, r.status, r.json.error]).toEqual([as, 403, "forbidden"]);
    }
    expect((await write("planner", { op: "remove", id: c.id })).status).toBe(200);
    expect((await read("planner")).text).not.toContain("Câu lỡ tay 77");
    expect((await write("planner", { op: "remove", id: c.id })).status).toBe(404); // twice
    const [row] = await db().select().from(campaignComments).where(eq(campaignComments.id, c.id));
    expect(row.body).toBe("Câu lỡ tay 77");
    expect(row.deletedAt).toBeInstanceOf(Date);

    const v = await add("viewer", "Của khách");
    expect((await read("admin")).json.comments).toMatchObject([{ id: v.id, mine: false, canDelete: true }]);
    expect((await write("admin", { op: "remove", id: v.id })).status).toBe(200);
  });

  it("a comment cannot be deleted through another campaign", async () => {
    const c = await add("planner", "x");
    const two = (await call("planner", CAMPAIGNS, "POST", { name: "Second" })).json.campaign.id;
    expect((await write("planner", { op: "remove", id: c.id }, two)).status).toBe(404);
    expect((await read("planner")).json.comments).toHaveLength(1);
  });

  it("the @ list = people who see this campaign; the team is told how many guests read along, a guest is not", async () => {
    const team = (await read("planner")).json;
    expect(team.people.map((p: { name: string }) => p.name).sort()).toEqual(["Admin Demo", "Hải Yến", "Khách xem", "Ngọc Anh"].sort());
    expect(team.viewers).toBe(1);
    expect((await read("viewer")).json).not.toHaveProperty("viewers");
    await db().update(users).set({ status: "blocked" }).where(eq(users.email, "khach@markus.test"));
    const after = (await read("planner")).json;
    await db().update(users).set({ status: "active" }).where(eq(users.email, "khach@markus.test"));
    expect(after.people.map((p: { name: string }) => p.name)).not.toContain("Khách xem");
  });

  it("audit_log records who and which comment, never the text", async () => {
    const c = await add("planner", "BIMAT-99", "CR-0003");
    await write("planner", { op: "remove", id: c.id });
    const rows = await db().select().from(auditLog).where(and(eq(auditLog.target, "campaign:" + id), eq(auditLog.actorEmail, "ngocanh@markus.test"))).orderBy(desc(auditLog.id)).limit(2);
    expect(rows.map((r) => [r.action, r.after])).toEqual([
      ["campaign.comment_remove", JSON.stringify({ id: c.id, creatorId: "CR-0003" })],
      ["campaign.comment", JSON.stringify({ id: c.id, creatorId: "CR-0003", viewerVisible: 0 })],
    ]);
  });
});
