// "Đã loại": creators turned down for ONE campaign, with a reason, so nobody proposes them again by accident.
// A creator is in at most one of: candidates / entries, or rejections. Every change here runs in one transaction that
// first locks the campaign row, so a rejection and an "add" of the same creator cannot interleave.
// Permission and campaign visibility are checked by the caller (lib/campaigns/write.ts, lib/bookings/write.ts).
import { and, eq, inArray, ne } from "drizzle-orm";
import { db } from "../db/client";
import { auditLog, bookings, campaignCandidates, campaignEntries, campaignRejections, campaigns, notes, posts } from "../db/schema";
import type { CurrentUser } from "../auth/session";
import { fail } from "../http";

type Actor = Pick<CurrentUser, "email" | "name">;
type Campaign = { id: string; name: string };
type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];

const lock = (tx: Tx, campaignId: string) => tx.select({ id: campaigns.id }).from(campaigns).where(eq(campaigns.id, campaignId)).for("update");

/** Every path that adds a creator to a campaign calls this first. Rejected creators → 409 `rejected_creator`, unless the
 *  user confirmed bringing them back: then the rejection is removed in the same transaction and, like `unrejectCreator`,
 *  the old reason and who rejected stay in the audit log and the creator's notes (`by` = who confirmed, which campaign). */
export async function guardRejected(tx: Tx, campaignId: string, creatorIds: string[], confirmed = false, by?: { actor: Actor; campaign: Campaign }) {
  await lock(tx, campaignId);
  const hit = and(eq(campaignRejections.campaignId, campaignId), inArray(campaignRejections.creatorId, creatorIds));
  const rows = await tx.select().from(campaignRejections).where(hit);
  if (!rows.length) return;
  if (!confirmed) fail(409, "rejected_creator");
  await tx.delete(campaignRejections).where(hit);
  if (!by) return;
  const now = new Date();
  for (const r of rows) {
    await finish(tx, by.actor, by.campaign, "unreject", r.creatorId, `Thêm lại vào campaign “${by.campaign.name}” dù đã loại trước đó.`, now, { creatorId: r.creatorId, readded: true }, r);
  }
}

export async function rejectCreator(actor: Actor, c: Campaign, creatorId: string, reason: string) {
  const now = new Date();
  await db().transaction(async (tx) => {
    await lock(tx, c.id);
    const [again] = await tx.select().from(campaignRejections).where(and(eq(campaignRejections.campaignId, c.id), eq(campaignRejections.creatorId, creatorId))).limit(1);
    if (again) fail(409, "already_rejected"); // keep the first reason and author
    const isCandidate = and(eq(campaignCandidates.campaignId, c.id), eq(campaignCandidates.creatorId, creatorId));
    const isEntry = and(eq(campaignEntries.campaignId, c.id), eq(campaignEntries.creatorId, creatorId));
    const [candidate] = await tx.select().from(campaignCandidates).where(isCandidate).limit(1);
    const [entry] = await tx.select().from(campaignEntries).where(isEntry).limit(1);
    if (!candidate && !entry) fail(404, "not_found");
    // Live bookings and counted posts would be left without their creator in the campaign (tracking, report rows).
    const [bk] = await tx.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.campaignId, c.id), eq(bookings.creatorId, creatorId), ne(bookings.status, "cancelled"))).limit(1);
    if (bk) fail(409, "has_booking");
    const [po] = await tx.select({ id: posts.id }).from(posts).where(and(eq(posts.campaignId, c.id), eq(posts.creatorId, creatorId), eq(posts.excluded, 0))).limit(1);
    if (po) fail(409, "has_posts");
    await tx.delete(campaignCandidates).where(isCandidate);
    await tx.delete(campaignEntries).where(isEntry);
    await tx.insert(campaignRejections).values({ campaignId: c.id, creatorId, reason, rejectedBy: actor.email, rejectedAt: now });
    // The removed rows survive in audit_log.before (step, position, SOW), in case someone needs them back.
    await finish(tx, actor, c, "reject", creatorId, `Loại khỏi campaign “${c.name}”. Lý do: ${reason}`, now, { creatorId, reason }, { candidate: candidate ?? null, entry: entry ?? null });
  });
}

/** Back to step 1 · Ứng viên, whatever step the creator was in when rejected. */
export async function unrejectCreator(actor: Actor, c: Campaign, creatorId: string) {
  const now = new Date();
  await db().transaction(async (tx) => {
    await lock(tx, c.id);
    const mine = and(eq(campaignRejections.campaignId, c.id), eq(campaignRejections.creatorId, creatorId));
    const [r] = await tx.select().from(campaignRejections).where(mine).limit(1);
    if (!r) fail(404, "not_found");
    await tx.delete(campaignRejections).where(mine);
    await tx.insert(campaignCandidates).values({ campaignId: c.id, creatorId, sow: null, addedBy: actor.email, addedAt: now });
    await finish(tx, actor, c, "unreject", creatorId, `Đưa lại vào Ứng viên của campaign “${c.name}”.`, now, { creatorId }, r);
  });
}

async function finish(tx: Tx, actor: Actor, c: Campaign, op: "reject" | "unreject", creatorId: string, note: string, now: Date, after: unknown, before: unknown) {
  await tx.insert(notes).values({ creatorId, authorEmail: actor.email, authorName: actor.name, body: note, kind: "", campaignId: c.id, createdAt: now });
  await tx.update(campaigns).set({ updatedAt: now }).where(eq(campaigns.id, c.id));
  await tx.insert(auditLog).values({ at: now, actorEmail: actor.email, action: "campaign." + op, target: "campaign:" + c.id, before: JSON.stringify(before), after: JSON.stringify(after) });
}
