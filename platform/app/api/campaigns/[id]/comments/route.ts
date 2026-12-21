// GET  /v2/api/campaigns/:id/comments → the comments this caller may read (viewers: shared ones and their own), plus the names that can be tagged.
// POST /v2/api/campaigns/:id/comments { op: add | remove } (same origin + CSRF; no `edit` needed: whoever sees it may write).
import { requireUser, requireWrite } from "@/lib/auth/session";
import { applyCommentOp, commentOpSchema, listComments } from "@/lib/campaigns/comments";
import { fail, handle, json } from "@/lib/http";

export const dynamic = "force-dynamic";
const idOk = (id: string) => /^[A-Za-z0-9_-]{1,40}$/.test(id);

export const GET = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(req);
  const { id } = await ctx.params;
  if (!idOk(id)) fail(404, "not_found");
  return json({ ok: true, ...(await listComments(u, id)) });
});

export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireWrite(req);
  const { id } = await ctx.params;
  if (!idOk(id)) fail(404, "not_found");
  const parsed = commentOpSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) fail(422, "bad_request");
  const comment = await applyCommentOp(u, id, parsed.data!);
  return json({ ok: true, comment }, { status: comment ? 201 : 200 });
});
