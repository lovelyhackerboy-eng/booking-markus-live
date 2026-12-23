// "Đã loại" (campaign rejections) against a real MariaDB: who may reject, what a viewer receives, and that NO path
// (button, bulk approve, booking, AI) quietly brings a rejected creator back.
import path from "node:path";
import { and, desc, eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setDirectoryForTests } from "@/lib/auth/directory";
import { createSession } from "@/lib/auth/session";
import { setFetcherForTests } from "@/lib/ai/deepseek";
import { closeDb, db } from "@/lib/db/client";
import { auditLog, bookings, campaignRejections, notes, posts } from "@/lib/db/schema";
import { assertLocalDatabase, SEED_USERS, seedAll } from "@/lib/db/seed-data";

const TEST_DB = process.env.TEST_DATABASE_URL;
const ORIGIN = "http://localhost:3100";
const CAMPAIGNS = "@/app/api/campaigns/route";
const CAMPAIGN = "@/app/api/campaigns/[id]/route";
const BOOKINGS = "@/app/api/bookings/route";
const SNAPSHOT = "@/app/api/snapshot/route";
const AGENT = "@/app/api/ai/agent/route";
type Row = { creatorId: string; reason: string; by: string; at: string };

describe.skipIf(!TEST_DB)("campaign rejections (Đã loại)", () => {
  const cookies: Record<string, { cookie: string; csrf: string }> = {};
  const call = async (as: string, mod: string, method: "GET" | "POST", body?: unknown, id?: string) => {
    const m = (await import(mod)) as Record<string, (r: Request, c?: unknown) => Promise<Response>>;
    const headers = { cookie: cookies[as].cookie, "x-csrf-token": cookies[as].csrf, origin: ORIGIN, "content-type": "application/json" };
    const res = await m[method](new Request(`${ORIGIN}/v2/api/x`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), { params: Promise.resolve({ id }) });
    const text = await res.text();
    return { status: res.status, text, json: JSON.parse(text) as Record<string, any> };
  };
  const op = (body: unknown, as = "planner", campaign = id) => call(as, CAMPAIGN, "POST", body, campaign);
  const where = (c: Record<string, any>) => ({
    candidates: c.candidates.map((x: Row) => x.creatorId) as string[],
    entries: c.entries.map((x: Row) => x.creatorId) as string[],
    rejected: c.rejected.map((x: Row) => x.creatorId) as string[],
  });
  const stored = (creatorId: string) => db().select().from(campaignRejections).where(and(eq(campaignRejections.campaignId, id), eq(campaignRejections.creatorId, creatorId)));
  const lastAudit = async (action: string) => (await db().select().from(auditLog).where(and(eq(auditLog.target, "campaign:" + id), eq(auditLog.action, action))).orderBy(desc(auditLog.id)).limit(1))[0];
  let id = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DB;
    process.env.APP_ORIGIN = ORIGIN;
    process.env.DIRECTORY = "db";
    process.env.DEEPSEEK_API_KEY = "test-key";
    assertLocalDatabase(TEST_DB, process.env.NODE_ENV);
    setDirectoryForTests(undefined);
    await migrate(db(), { migrationsFolder: path.resolve(__dirname, "..", "drizzle") });
    await seedAll(db());
    for (const [k, email] of [["planner", "ngocanh@markus.test"], ["other", "khanhvy@markus.test"], ["manager", "haiyen@markus.test"], ["viewer", "khach@markus.test"]]) {
      const u = SEED_USERS.find((x) => x.email === email)!;
      const s = await createSession({ email: u.email, name: u.name, role: u.role as "planner" });
      cookies[k] = { cookie: s.cookie.split(";")[0], csrf: s.csrf };
    }
  });
  // Fresh campaign per test: CR-0003 is a candidate, CR-0004 is in contact at step "quoted".
  beforeEach(async () => {
    id = (await call("planner", CAMPAIGNS, "POST", { name: "Reject test", brand: "B" })).json.campaign.id;
    await op({ op: "addCandidate", creatorId: "CR-0003", sow: "video" });
    await op({ op: "addEntry", creatorId: "CR-0004" });
    await op({ op: "setStage", creatorId: "CR-0004", stage: "quoted" });
  });
  afterAll(async () => {
    setFetcherForTests(null);
    delete process.env.DEEPSEEK_API_KEY;
    await closeDb();
  });

  it("rejects from either step with a reason, records who / when / what was removed, and tells the creator's timeline", async () => {
    let r = await op({ op: "reject", creatorId: "CR-0003", reason: "  Giá cao  " });
    expect(r.status).toBe(200);
    expect(where(r.json.campaign)).toEqual({ candidates: [], entries: ["CR-0004"], rejected: ["CR-0003"] });
    r = await op({ op: "reject", creatorId: "CR-0004", reason: "Khách không chọn" });
    expect(where(r.json.campaign)).toEqual({ candidates: [], entries: [], rejected: expect.arrayContaining(["CR-0003", "CR-0004"]) });
    const row = (r.json.campaign.rejected as Row[]).find((x) => x.creatorId === "CR-0003")!;
    expect(row).toMatchObject({ reason: "Giá cao", by: "Ngọc Anh" }); // trimmed; a name, never the e-mail
    expect(r.text).not.toContain("ngocanh@markus.test");
    expect((await stored("CR-0003"))[0]).toMatchObject({ rejectedBy: "ngocanh@markus.test" });
    const a = await lastAudit("campaign.reject");
    expect(a).toMatchObject({ actorEmail: "ngocanh@markus.test", after: JSON.stringify({ creatorId: "CR-0004", reason: "Khách không chọn" }) });
    expect(JSON.parse(a.before!)).toMatchObject({ candidate: null, entry: { stage: "quoted" } });
    const [n] = await db().select().from(notes).where(and(eq(notes.campaignId, id), eq(notes.creatorId, "CR-0004"))).orderBy(desc(notes.id)).limit(1);
    expect(n.body).toContain("Khách không chọn");
  });

  it("unreject → back to step Ứng viên, whatever the step before; audited; a second time → 404", async () => {
    await op({ op: "reject", creatorId: "CR-0004", reason: "Giá cao" });
    const r = await op({ op: "unreject", creatorId: "CR-0004" });
    expect(where(r.json.campaign)).toEqual({ candidates: expect.arrayContaining(["CR-0003", "CR-0004"]), entries: [], rejected: [] });
    expect(await lastAudit("campaign.unreject")).toMatchObject({ actorEmail: "ngocanh@markus.test", after: JSON.stringify({ creatorId: "CR-0004" }) });
    expect((await op({ op: "unreject", creatorId: "CR-0004" })).status).toBe(404);
  });

  it("twice → 409 and the first reason stays; someone not in the campaign → 404", async () => {
    await op({ op: "reject", creatorId: "CR-0003", reason: "Giá cao" });
    const again = await op({ op: "reject", creatorId: "CR-0003", reason: "Khác" }, "manager");
    expect([again.status, again.json.error]).toEqual([409, "already_rejected"]);
    expect(await stored("CR-0003")).toMatchObject([{ reason: "Giá cao", rejectedBy: "ngocanh@markus.test" }]);
    expect((await op({ op: "reject", creatorId: "CR-0009", reason: "Giá cao" })).status).toBe(404);
  });

  it("two people reject at the same moment: one wins, one row, no 500", async () => {
    const rs = await Promise.all([op({ op: "reject", creatorId: "CR-0003", reason: "A" }), op({ op: "reject", creatorId: "CR-0003", reason: "B" }, "manager")]);
    expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await stored("CR-0003")).toHaveLength(1);
  });

  it("reason: 300 characters pass, 301 / blank / missing → 422 and nothing changes", async () => {
    for (const reason of ["x".repeat(301), "   ", undefined]) expect((await op({ op: "reject", creatorId: "CR-0003", reason })).status).toBe(422);
    expect(await stored("CR-0003")).toHaveLength(0);
    expect((await op({ op: "reject", creatorId: "CR-0003", reason: "ế".repeat(300) })).status).toBe(200);
    expect((await stored("CR-0003"))[0].reason).toHaveLength(300);
  });

  it("permissions: viewer 403; planner outside the campaign 404; manager may", async () => {
    for (const o of [{ op: "reject", creatorId: "CR-0003", reason: "x" }, { op: "unreject", creatorId: "CR-0003" }]) {
      expect((await op(o, "viewer")).status).toBe(403);
      expect((await op(o, "viewer", "L1")).status).toBe(403); // even in the campaign they are invited to
      expect((await op(o, "other")).status).toBe(404);
    }
    expect(await stored("CR-0003")).toHaveLength(0);
    expect((await op({ op: "reject", creatorId: "CR-0003", reason: "x" }, "manager")).status).toBe(200);
  });

  it("a viewer invited to the campaign gets neither the rejected list nor the reason", async () => {
    const cand = (await call("planner", CAMPAIGNS, "GET")).json.campaigns.find((c: { id: string }) => c.id === "L1").candidates[0].creatorId;
    expect((await op({ op: "reject", creatorId: cand, reason: "LYDO-NOIBO-77" }, "planner", "L1")).status).toBe(200);
    for (const mod of [CAMPAIGNS, SNAPSHOT]) {
      const v = await call("viewer", mod, "GET");
      expect(v.text).toContain("Vinamilk");
      expect(v.text).not.toContain("LYDO-NOIBO-77");
      expect(v.text).not.toContain('"rejected"');
      expect((await call("planner", mod, "GET")).text).toContain("LYDO-NOIBO-77"); // negative control
      expect((await call("other", mod, "GET")).text).not.toContain("LYDO-NOIBO-77");
    }
    await op({ op: "unreject", creatorId: cand }, "planner", "L1");
  });

  it("no path adds a rejected creator quietly: candidate, contact, bulk approve, booking → 409; explicit confirmation works", async () => {
    await op({ op: "reject", creatorId: "CR-0003", reason: "Giá cao" });
    await op({ op: "reject", creatorId: "CR-0004", reason: "Giá cao" });
    await op({ op: "addCandidate", creatorId: "CR-0005" });
    for (const o of [{ op: "addCandidate", creatorId: "CR-0003" }, { op: "addEntry", creatorId: "CR-0003" }, { op: "approve", creatorIds: ["CR-0005", "CR-0003"] }]) {
      const r = await op(o);
      expect([o.op, r.status, r.json.error]).toEqual([o.op, 409, "rejected_creator"]);
    }
    const bk = await call("planner", BOOKINGS, "POST", { campaignId: id, items: [{ creatorId: "CR-0005" }, { creatorId: "CR-0003" }] });
    expect([bk.status, bk.json.error]).toEqual([409, "rejected_creator"]);
    expect(await db().select().from(bookings).where(eq(bookings.campaignId, id))).toHaveLength(0); // the whole batch rolled back
    const now = (await call("planner", CAMPAIGNS, "GET")).json.campaigns.find((c: { id: string }) => c.id === id);
    expect(where(now)).toEqual({ candidates: ["CR-0005"], entries: [], rejected: expect.arrayContaining(["CR-0003", "CR-0004"]) });

    let r = await op({ op: "addCandidate", creatorId: "CR-0003", confirmRejected: true });
    expect(where(r.json.campaign)).toEqual({ candidates: expect.arrayContaining(["CR-0003", "CR-0005"]), entries: [], rejected: ["CR-0004"] });
    r = await op({ op: "addEntry", creatorId: "CR-0004", confirmRejected: true });
    expect(where(r.json.campaign)).toMatchObject({ entries: ["CR-0004"], rejected: [] });
    expect((await lastAudit("campaign.addEntry")).after).toContain('"confirmRejected":true');
    // Bringing a rejected creator back keeps who rejected and why in the audit log (as "Đưa lại" does).
    const back = await lastAudit("campaign.unreject");
    expect(back.after).toContain('"readded":true');
    expect(back.before).toContain('"reason"');
  });

  it("rejecting in one campaign does not touch another", async () => {
    await op({ op: "reject", creatorId: "CR-0003", reason: "Giá cao" });
    const two = (await call("planner", CAMPAIGNS, "POST", { name: "Second" })).json.campaign.id;
    expect((await op({ op: "addCandidate", creatorId: "CR-0003" }, "planner", two)).status).toBe(200);
  });

  it("a live booking or a counted post blocks the rejection; cancelled / excluded ones do not", async () => {
    const b = (await call("planner", BOOKINGS, "POST", { campaignId: id, items: [{ creatorId: "CR-0004" }] })).json.bookings[0];
    let r = await op({ op: "reject", creatorId: "CR-0004", reason: "x" });
    expect([r.status, r.json.error]).toEqual([409, "has_booking"]);
    await db().update(bookings).set({ status: "cancelled" }).where(eq(bookings.id, b.id));
    const now = new Date();
    await db().insert(posts).values({ id: "po_rejtest", campaignId: id, creatorId: "CR-0004", platform: "tiktok", url: "https://www.tiktok.com/@x/video/1", externalId: "x1", source: "manual", excluded: 0, createdAt: now, updatedAt: now });
    r = await op({ op: "reject", creatorId: "CR-0004", reason: "x" });
    expect([r.status, r.json.error]).toEqual([409, "has_posts"]);
    expect(await stored("CR-0004")).toHaveLength(0);
    await db().update(posts).set({ excluded: 1 }).where(eq(posts.id, "po_rejtest"));
    expect((await op({ op: "reject", creatorId: "CR-0004", reason: "x" })).status).toBe(200);
  });

  it("AI assistant: a rejected creator is neither ranked nor proposed, and the reason never leaves the server", async () => {
    await op({ op: "reject", creatorId: "CR-0003", reason: "LYDO-NOIBO-88" });
    const sent: string[] = [];
    const script = [
      { content: null, tool_calls: [{ id: "a", type: "function", function: { name: "rank_for_brief", arguments: JSON.stringify({ categories: ["Mẹ & Bé"], count: 20 }) } }, { id: "b", type: "function", function: { name: "get_campaign", arguments: "{}" } }] },
      { content: null, tool_calls: [{ id: "c", type: "function", function: { name: "propose_candidates", arguments: JSON.stringify({ items: [{ id: "CR-0003", reason: "hợp" }, { id: "CR-0005", reason: "hợp" }] }) } }] },
      { content: "Xong." },
    ];
    setFetcherForTests((async (_u: unknown, init?: RequestInit) => {
      sent.push(String(init?.body));
      return Response.json({ model: "m", choices: [{ message: script.shift() }], usage: {} });
    }) as typeof fetch);
    const r = await call("planner", AGENT, "POST", { campaignId: id, messages: [{ role: "user", content: "Gợi ý thêm" }] });
    expect(r.status).toBe(200);
    expect(r.json.proposals.map((p: { id: string }) => p.id)).toEqual(["CR-0005"]);
    const tool = (JSON.parse(sent[1]).messages as { role: string; tool_call_id?: string; content: string }[]).filter((m) => m.role === "tool");
    expect(tool.find((m) => m.tool_call_id === "a")!.content).not.toContain("CR-0003");
    expect(JSON.parse(tool.find((m) => m.tool_call_id === "b")!.content).rejected).toHaveLength(1);
    expect(sent.join("")).not.toContain("LYDO-NOIBO-88");
  });
});
