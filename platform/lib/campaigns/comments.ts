// "Trao đổi": comments on a campaign, or on one creator inside it. Whoever can SEE the campaign may read and write
// (viewers included, by plan A7); a hidden campaign answers 404 like a missing one. Deleting is soft and limited to the
// author or an admin; deleted text is never sent again.
import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import { auditLog, campaignCandidates, campaignComments, campaignEntries, campaignMembers, campaignRejections, users } from "../db/schema";
import { can, PERMS, type Role } from "../auth/roles";
import type { CurrentUser } from "../auth/session";
import { fail } from "../http";
import { visibleCampaign } from "./write";

export const commentOpSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add"), body: z.string().trim().min(1).max(2000), creatorId: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/).nullable().optional() }),
  z.object({ op: z.literal("remove"), id: z.number().int().positive() }),
]);
type CommentOp = z.infer<typeof commentOpSchema>;
type Actor = Pick<CurrentUser, "email" | "name" | "role">;
type Row = typeof campaignComments.$inferSelect;

// Names only: e-mails are not part of what a viewer may see, and the interface does not need them.
const shape = (c: Row, name: string | null, u: Actor) => ({
  id: c.id,
  creatorId: c.creatorId,
  authorName: name ?? "Người dùng cũ",
  body: c.body,
  createdAt: c.createdAt,
  mine: c.authorEmail === u.email,
  canDelete: c.authorEmail === u.email || can(u.role, "admin"),
});

/** Who can see this campaign, for the @ list: owner, invited members, and roles that see every campaign (active users only). */
async function audience(campaignId: string, ownerEmail: string) {
  const members = await db().select({ email: campaignMembers.email }).from(campaignMembers).where(eq(campaignMembers.campaignId, campaignId));
  const seeAll = (Object.keys(PERMS) as Role[]).filter((r) => can(r, "allCampaigns"));
  return db()
    .select({ name: users.name, role: users.role })
    .from(users)
    .where(and(eq(users.status, "active"), or(inArray(users.email, [ownerEmail, ...members.map((m) => m.email)]), inArray(users.role, seeAll))))
    .orderBy(asc(users.name));
}

export async function listComments(u: Actor, campaignId: string) {
  const c = await visibleCampaign(u, campaignId);
  const [rows, people] = await Promise.all([
    db()
      .select({ comment: campaignComments, name: users.name })
      .from(campaignComments)
      .leftJoin(users, eq(users.email, campaignComments.authorEmail))
      .where(and(eq(campaignComments.campaignId, campaignId), isNull(campaignComments.deletedAt)))
      .orderBy(asc(campaignComments.createdAt), asc(campaignComments.id)),
    audience(campaignId, c.ownerEmail),
  ]);
  return {
    comments: rows.map((r) => shape(r.comment, r.name, u)),
    people: people.map((p) => ({ name: p.name })),
    viewers: can(u.role, "edit") ? people.filter((p) => p.role === "viewer").length : undefined, // the team is warned about prices when a guest reads along
  };
}

/** A comment may be about anyone who is or was considered here: candidate, contacted, or rejected. */
async function assertInCampaign(campaignId: string, creatorId: string) {
  for (const t of [campaignCandidates, campaignEntries, campaignRejections]) {
    const [hit] = await db().select({ id: t.creatorId }).from(t).where(and(eq(t.campaignId, campaignId), eq(t.creatorId, creatorId))).limit(1);
    if (hit) return;
  }
  fail(422, "creator_not_in_campaign");
}

export async function applyCommentOp(u: Actor, campaignId: string, op: CommentOp) {
  await visibleCampaign(u, campaignId);
  const now = new Date();
  // audit_log says who did what to which comment, not the text: a deleted comment must not live on in the log.
  const audit = (action: string, after: unknown) => db().insert(auditLog).values({ at: now, actorEmail: u.email, action, target: "campaign:" + campaignId, after: JSON.stringify(after) });

  if (op.op === "add") {
    const creatorId = op.creatorId ?? null;
    if (creatorId) await assertInCampaign(campaignId, creatorId);
    const row = { campaignId, creatorId, authorEmail: u.email, body: op.body, createdAt: now, deletedAt: null };
    const [{ id }] = await db().insert(campaignComments).values(row).$returningId();
    await audit("campaign.comment", { id, creatorId });
    return shape({ id, ...row }, u.name, u);
  }

  const live = and(eq(campaignComments.id, op.id), eq(campaignComments.campaignId, campaignId), isNull(campaignComments.deletedAt));
  const [c] = await db().select().from(campaignComments).where(live).limit(1);
  if (!c) fail(404, "not_found");
  if (c!.authorEmail !== u.email && !can(u.role, "admin")) fail(403, "forbidden");
  await db().update(campaignComments).set({ deletedAt: now }).where(live);
  await audit("campaign.comment_remove", { id: op.id, creatorId: c!.creatorId });
  return null;
}
