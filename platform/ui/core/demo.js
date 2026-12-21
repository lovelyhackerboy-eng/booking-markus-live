// core/demo.js — DỮ LIỆU MẪU NGẪU NHIÊN cho phần hướng dẫn (core/tour.js) + bộ trả lời API giả.
// Không chứa người thật: tên ghép ngẫu nhiên, handle @demo_…, không số điện thoại / email. Mỗi lần mở hướng dẫn là
// một bộ mới. demoApi() trả lời mọi lời gọi api() khi đang ở chế độ hướng dẫn: GET trả dữ liệu mẫu, ghi thì
// "thành công" trên máy nhưng không gửi gì lên máy chủ.

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => Math.round(a + Math.random() * (b - a));
const HO = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Võ", "Đặng", "Bùi", "Đỗ", "Ngô"];
const DEM = ["Minh", "Thu", "Gia", "Bảo", "Ngọc", "Khánh", "Hải", "Thảo", "Anh", "Quỳnh"];
const TEN = ["An", "Vy", "Linh", "Nam", "Trang", "Phúc", "Hân", "Long", "Mai", "Tú", "Nhi", "Khoa"];
const CATS = ["Beauty", "Mẹ & bé", "Food", "Lifestyle", "Tech", "Fashion", "Travel", "Fitness"];
const CITIES = ["Thành phố Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Cần Thơ", "Hải Phòng"];
const PLATS = ["tiktok", "tiktok", "tiktok", "youtube", "facebook", "instagram"];
const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
const ymd = (n) => day(n).slice(0, 10);

let DB = null; // bộ dữ liệu của lần hướng dẫn hiện tại

/** team = người xem hướng dẫn sửa được campaign; Viewer chỉ nhận bình luận mẫu được chia sẻ, giống máy chủ thật. */
export function makeDemo(team = true) {
  const used = new Set();
  const creators = Array.from({ length: 24 }, (_, i) => {
    let name;
    do name = `${pick(HO)} ${pick(DEM)} ${pick(TEN)}`; while (used.has(name));
    used.add(name);
    const id = `DEMO-${String(i + 1).padStart(3, "0")}`;
    const hero = pick(PLATS);
    const f = pick([rnd(8e3, 9e4), rnd(1e5, 4.5e5), rnd(5e5, 1.2e6)]);
    const views = Math.round(f * (0.08 + Math.random() * 0.4));
    const channels = { [hero]: { url: `https://example.com/@demo_${i + 1}`, label: `@demo_${i + 1}`, followers: f, followersSource: "sheet", followersUpdatedAt: day(rnd(1, 20)) } };
    if (hero !== "tiktok" && Math.random() < 0.5) channels.tiktok = { url: `https://example.com/@demo_${i + 1}_tt`, label: `@demo_${i + 1}`, followers: Math.round(f * 0.6), followersSource: "sheet", followersUpdatedAt: day(5) };
    return {
      id, name, alias: "", tier: f >= 1e6 ? "Celeb" : f >= 5e5 ? "Macro" : f >= 1e5 ? "Mid-Tier" : "Micro",
      primaryCategory: pick(CATS), secondaryCategory: "", creatorType: pick(["KOL", "KOC", "Creator"]), castingProfile: "",
      gender: pick(["Nữ", "Nam"]), yearOfBirth: null, baseLocation: pick(CITIES), representation: pick(["Tự quản lý", "Manager", "MCN"]),
      heroPlatform: hero, relationshipStatus: pick(["Đã hợp tác", "Đã báo giá", "Chưa liên hệ"]), owner: "", note: "",
      channels,
      metrics: { [hero]: { avgViews: views, er: Math.round((2 + Math.random() * 8) * 100) / 100, sampleSize: 10, source: hero === "youtube" ? "auto" : "manual", computedAt: day(rnd(0, 3)), avatarUrl: null, followersSeen: null } },
      rates: [{ platform: hero, sow: "video", amount: Math.round((f / 1000) * rnd(25, 60)) * 1000, amountText: "", terms: "", source: "Demo", updatedAt: day(10) }],
      contact: {}, notes: [], syncedAt: day(1), updatedAt: day(1),
    };
  });
  const ids = creators.map((c) => c.id);
  const steps = [
    { key: "none", label: "Chưa liên hệ", final: false }, { key: "zalo", label: "Đã liên hệ qua Zalo", final: false },
    { key: "manager", label: "Qua Manager / MCN", final: false }, { key: "quoted", label: "Đã báo giá", final: false }, { key: "closed", label: "Đã chốt", final: true },
  ];
  const camp = (id, name, brand, status, cand, ent, extra = {}) => ({
    id, name, brand, owner: "Bạn", members: [], isMine: true, canManage: true, status, steps, kpiViews: extra.kpiViews ?? 2_000_000,
    description: extra.description || "", budget: extra.budget ?? 150_000_000, startDate: extra.startDate || null, endDate: extra.endDate || null,
    autoTrack: !!extra.trackFrom, trackFrom: extra.trackFrom || null, trackTo: extra.trackTo || null, doneAt: extra.doneAt || null,
    candidates: cand.map((c) => ({ creatorId: c, sow: "video" })),
    entries: ent.map(([c, stage], i) => ({ creatorId: c, stage, position: i, addedAt: day(rnd(2, 12)) })),
    rejected: (extra.rejected || []).map(([c, reason]) => ({ creatorId: c, reason, by: "Bạn", at: day(rnd(1, 5)) })),
    createdAt: day(20),
  });
  const campaigns = [
    camp("demo-run", "Demo · Sữa chua Tết 2027", "Brand A", "running", ids.slice(0, 4), [[ids[4], "none"], [ids[5], "none"], [ids[6], "zalo"], [ids[7], "manager"], [ids[8], "quoted"], [ids[9], "closed"], [ids[10], "closed"]],
      { description: "Ví dụ: 6–8 creator mẹ & bé, video 60s, đăng trong tháng 12.", startDate: ymd(10), endDate: ymd(-20), trackFrom: ymd(7), trackTo: ymd(-14), rejected: [[ids[20], "Giá cao"], [ids[21], "Khách không chọn"]] }),
    camp("demo-draft", "Demo · Ra mắt son mới (nháp)", "Brand B", "draft", ids.slice(11, 16), []),
    camp("demo-done", "Demo · Back to school (đã xong)", "Brand C", "done", [], [[ids[16], "closed"], [ids[17], "closed"], [ids[18], "closed"], [ids[19], "quoted"]],
      { startDate: ymd(60), endDate: ymd(30), trackFrom: ymd(55), trackTo: ymd(30), doneAt: day(28), kpiViews: 1_500_000 }),
  ];
  const post = (cid, c, n, plat, views) => ({ id: `po_demo_${cid}_${n}`, campaignId: cid, creatorId: c.id, platform: plat, url: `https://example.com/demo/${c.id}/${n}`, externalId: `${c.id}-${n}`, title: `Clip ${n} · ${c.name}`, postedAt: day(rnd(1, 6)), views, likes: Math.round(views * 0.05), comments: Math.round(views * 0.004), shares: Math.round(views * 0.002), source: plat === "youtube" ? "auto" : "manual", excluded: 0 });
  const byId = new Map(creators.map((c) => [c.id, c]));
  const posts = {
    "demo-run": [post("demo-run", byId.get(ids[9]), 1, byId.get(ids[9]).heroPlatform, rnd(150e3, 450e3)), post("demo-run", byId.get(ids[10]), 1, byId.get(ids[10]).heroPlatform, rnd(80e3, 300e3))],
    "demo-draft": [],
    "demo-done": [16, 17, 18].map((k, i) => post("demo-done", byId.get(ids[k]), i + 1, byId.get(ids[k]).heroPlatform, rnd(200e3, 600e3))),
  };
  const said = (id, creatorId, authorName, body, h, viewerVisible) => ({ id, creatorId, authorName, body, createdAt: day(h / 24), mine: false, canDelete: false, viewerVisible });
  const comments = [
    said(1, null, "Account mẫu", "Khách muốn ưu tiên creator ở miền Nam, đăng trước 20/1.", 50, true),
    said(2, ids[0], "Quản lý mẫu", "Bạn này hợp brief, @Bạn hỏi thêm lịch quay nhé.", 26, false),
    said(3, ids[4], "Khách mẫu", "Bên em đã xem hồ sơ và thích bạn này.", 3, true),
  ].filter((c) => team || c.viewerVisible);
  DB = { creators, campaigns, posts, byId, comments, team };
  return { creators, campaigns, bookings: [], activeListId: "demo-run" };
}

const SETTINGS = { sampleSize: 10, maxAgeDays: 90, method: "median", trimPct: 10, minSample: 3, erBase: "views", erLikes: true, erComments: true, erShares: true, autoRefresh: true };
const sum = (xs) => xs.reduce((s, x) => s + (x || 0), 0);

function report(c) {
  const final = "closed";
  const pst = DB.posts[c.id] || [];
  const views = sum(pst.map((p) => p.views)), inter = sum(pst.map((p) => p.likes + p.comments + p.shares));
  const booked = c.entries.filter((e) => e.stage === final);
  const exp = (id) => Object.values(DB.byId.get(id)?.metrics || {})[0]?.avgViews || 0;
  const cost = sum(booked.map((e) => DB.byId.get(e.creatorId)?.rates[0]?.amount));
  const out = { id: c.id, name: c.name, brand: c.brand, status: c.status, kpiViews: c.kpiViews, creators: c.entries.length, booked: booked.length, posts: pst.length,
    expectedViews: sum(booked.map((e) => exp(e.creatorId))), views, interactions: inter, er: views ? Math.round((inter / views) * 10000) / 100 : null,
    kpiPct: c.kpiViews ? Math.round((views / c.kpiViews) * 1000) / 10 : null, budget: c.budget, cost, budgetPct: c.budget ? Math.round((cost / c.budget) * 1000) / 10 : null,
    cpv: views && cost ? Math.round((cost / views) * 100) / 100 : null, cpm: views && cost ? Math.round((cost / views) * 1000) : null };
  return out;
}

export function demoApi(path, method, body) {
  const fail = (code) => { const e = new Error(code); e.status = 503; e.body = {}; return Promise.reject(e); };
  if (!DB) return fail("demo_off");
  if (path.startsWith("/ai/")) return fail("ai_unavailable"); // AI không chạy trên dữ liệu mẫu → giao diện dùng bộ lọc theo luật
  let m;
  if ((m = path.match(/^\/campaigns\/([^/]+)\/comments$/))) {
    if (method === "GET") return Promise.resolve({ ok: true, comments: m[1] === "demo-run" ? [...DB.comments] : [], people: [{ name: "Bạn" }, { name: "Account mẫu" }, { name: "Quản lý mẫu" }, { name: "Khách mẫu" }], viewers: 1 });
    if (body.op === "remove") { DB.comments = DB.comments.filter((c) => c.id !== body.id); return Promise.resolve({ ok: true, comment: null }); }
    const comment = { id: DB.comments.length + 100, creatorId: body.creatorId || null, authorName: "Bạn", body: body.body, createdAt: new Date().toISOString(), mine: true, canDelete: true, viewerVisible: !DB.team || !!body.viewerVisible };
    if (m[1] === "demo-run") DB.comments.push(comment);
    return Promise.resolve({ ok: true, comment });
  }
  if ((m = path.match(/^\/campaigns\/([^/]+)\/posts$/))) return Promise.resolve({ ok: true, result: { added: 0, updated: 0, creators: 0 }, posts: DB.posts[decodeURIComponent(m[1])] || [] });
  if ((m = path.match(/^\/campaigns\/([^/]+)\/report$/))) {
    const c = DB.campaigns.find((x) => x.id === decodeURIComponent(m[1]));
    if (!c) return fail("not_found");
    const label = new Map(c.steps.map((s) => [s.key, s.label]));
    const rows = c.entries.map((e) => {
      const pst = (DB.posts[c.id] || []).filter((p) => p.creatorId === e.creatorId), v = sum(pst.map((p) => p.views)), it = sum(pst.map((p) => p.likes + p.comments + p.shares));
      const cr = DB.byId.get(e.creatorId), cost = e.stage === "closed" ? cr?.rates[0]?.amount : null;
      return { creatorId: e.creatorId, name: cr?.name || "?", platform: cr?.heroPlatform, stage: e.stage, stageLabel: label.get(e.stage), booked: e.stage === "closed", expectedViews: Object.values(cr?.metrics || {})[0]?.avgViews ?? null, posts: pst.length, views: v, interactions: it, er: v ? Math.round((it / v) * 10000) / 100 : null, cost, cpv: v && cost ? Math.round((cost / v) * 100) / 100 : null };
    });
    const daily = new Map();
    for (const p of DB.posts[c.id] || []) daily.set(p.postedAt.slice(0, 10), (daily.get(p.postedAt.slice(0, 10)) || 0) + p.views);
    return Promise.resolve({ ok: true, campaign: report(c), funnel: c.steps.map((s) => ({ ...s, count: c.entries.filter((e) => e.stage === s.key).length })), rows, daily: [...daily.entries()].sort().map(([d, views]) => ({ day: d, views })), price: true });
  }
  if (path === "/reports") {
    const rows = DB.campaigns.map(report);
    const per = new Map();
    for (const p of Object.values(DB.posts).flat()) { const x = per.get(p.creatorId) || { views: 0, posts: 0, campaigns: new Set() }; x.views += p.views; x.posts++; x.campaigns.add(p.campaignId); per.set(p.creatorId, x); }
    return Promise.resolve({ ok: true, scope: "team", price: true,
      totals: { campaigns: rows.length, byStatus: { draft: 1, running: 1, done: 1 }, creators: new Set(DB.campaigns.flatMap((c) => c.entries.map((e) => e.creatorId))).size, booked: sum(rows.map((r) => r.booked)), posts: sum(rows.map((r) => r.posts)), views: sum(rows.map((r) => r.views)), cost: sum(rows.map((r) => r.cost)), budget: sum(rows.map((r) => r.budget)) },
      campaigns: rows, team: [{ owner: "Bạn", campaigns: 3, running: 1, done: 1, booked: sum(rows.map((r) => r.booked)), views: sum(rows.map((r) => r.views)), cost: sum(rows.map((r) => r.cost)) }],
      topCreators: [...per.entries()].sort((a, b) => b[1].views - a[1].views).slice(0, 10).map(([id, x]) => ({ creatorId: id, name: DB.byId.get(id)?.name || "?", views: x.views, posts: x.posts, campaigns: x.campaigns.size })) });
  }
  if ((m = path.match(/^\/creators\/([^/]+)\/clips$/))) {
    const c = DB.byId.get(decodeURIComponent(m[1]));
    if (!c) return fail("not_found");
    const p = c.heroPlatform, avg = Object.values(c.metrics)[0]?.avgViews || 10000;
    const clips = Array.from({ length: 6 }, (_, i) => { const v = Math.round(avg * (0.6 + Math.random() * 0.8)); return { id: i + 1, platform: p, url: `https://example.com/demo/${c.id}/clip${i + 1}`, title: `Clip mẫu ${i + 1}`, publishedAt: day(i * 4 + 1), views: v, likes: Math.round(v * 0.05), comments: Math.round(v * 0.004), shares: Math.round(v * 0.002), source: p === "youtube" ? "auto" : "manual", fetchedAt: day(1) }; });
    return Promise.resolve({ ok: true, clips, settings: SETTINGS, creator: c });
  }
  if (path === "/admin/metrics") return Promise.resolve({ ok: true, settings: SETTINGS, defaults: SETTINGS, recomputed: 0 });
  const SYNC = { importMinutes: 15, metricsHours: 1, metricsBatch: 25, youtubeRefreshHours: 20, clientRefreshMinutes: 15 };
  if (path === "/admin/sync") return Promise.resolve({ ok: true, settings: SYNC, defaults: SYNC, options: { importMinutes: [0, 15, 30, 60, 120, 240, 720, 1440], metricsHours: [0, 1, 2, 3, 6, 12, 24], clientRefreshMinutes: [0, 5, 10, 15, 30, 60] } });
  if (path === "/admin/users") return Promise.resolve({ ok: true, users: [
    { email: "khach@ngoai.test", name: "Người xin vào (mẫu)", role: "viewer", status: "pending", requestedAt: day(0.05), createdAt: day(0.05) },
    { email: "doitac@ngoai.test", name: "Đối tác (mẫu)", role: "viewer", status: "pending", requestedAt: day(0.3), createdAt: day(0.3) },
    { email: "ban@demo.test", name: "Bạn", role: "admin", status: "active", lastLoginAt: day(0), createdAt: day(30) },
    { email: "minh@demo.test", name: "Người mới (mẫu)", role: "viewer", status: "active", lastLoginAt: day(0.1), createdAt: day(0.1) },
    { email: "lan@demo.test", name: "Planner mẫu", role: "planner", status: "active", approvedAt: day(5), lastLoginAt: day(2), createdAt: day(20) },
    { email: "spam@la.test", name: "Email lạ (mẫu)", role: "viewer", status: "blocked", blockedAt: day(1), blockedBy: "ban@demo.test", createdAt: day(1.2) },
  ] });
  if (path === "/admin/tutorial") return Promise.resolve({ ok: true, settings: { resetAt: null } });
  if (path === "/admin/system") {
    const run = (kind, h, extra) => ({ kind, startedAt: day(h / 24), finishedAt: day(h / 24 - 0.0003), status: "ok", rowsRead: 0, rowsImported: 0, rowsSkipped: 0, error: null, ...extra });
    const m = (used, limit) => ({ used, limit });
    return Promise.resolve({ ok: true, app: { version: "demo", build: "demo", node: "v22", uptimeSec: 3 * 86400 + 5000, rss: 210 * 1048576, heapUsed: 90 * 1048576, cpuPct: 4 },
      plan: { cpu: m(22, 150), memory: m(420 * 1048576, 1536 * 1048576), processes: m(31, 120), entryProcesses: m(3, 100), io: m(120 * 1024, 15 * 1048576), iops: m(4, 1500), disk: m(7.8 * 2 ** 30, 12 * 2 ** 30), mysqlDisk: m(340 * 1048576, 4.75 * 2 ** 30), at: day(0) },
      folders: { app: 95 * 1048576, state: 310 * 1048576 },
      youtubeIssues: [
        { creatorId: "DEMO-003", name: "Creator mẫu 3", url: "https://www.youtube.com/@kenh-da-doi-ten", error: "page_404", at: day(0.2) },
        { creatorId: "DEMO-007", name: "Creator mẫu 7", url: "https://www.youtube.com/watch?v=demo", error: "not_a_channel_url", at: day(0.4) },
      ],
      database: { bytes: 18 * 1048576, creators: 24, campaigns: 3, campaignsDeleted: 1, clips: 140, posts: 5, creatorsWithMetrics: 24, feedbackNew: 2, sessions: 4 },
      jobs: { import: { startedAt: day(0.005), status: "ok", rows: 24 }, metrics: { startedAt: day(0.02), status: "ok" } }, sync: SYNC, checkedAt: day(0),
      runs: [run("sheet_import", 0.1, { rowsImported: 24 }), run("metrics", 0.5, { rowsRead: 25, rowsImported: 1 }), run("sheet_import", 0.35, { rowsImported: 24 })] });
  }
  if (path.startsWith("/feedback")) return Promise.resolve({ ok: true, feedback: [
    { id: 1, createdAt: day(1), name: "Người dùng mẫu", role: "planner", screen: "Khám phá", route: "#/kham-pha", kind: "ux", prio: "should", doing: "Lọc creator mẹ & bé", want: "Lưu bộ lọc hay dùng", actual: "Phải chọn lại mỗi lần", status: "new", adminNote: null },
    { id: 2, createdAt: day(3), name: "Người dùng mẫu", role: "manager", screen: "Báo cáo", route: "#/bao-cao", kind: "feature", prio: "nice", doing: "Gửi báo cáo cho khách", want: "Logo khách trên PDF", status: "doing", adminNote: "Đang làm, dự kiến bản sau." },
  ] });
  if (path === "/admin/campaigns") return Promise.resolve({ ok: true, campaigns: [{ id: "demo-old", name: "Demo · Campaign xoá nhầm", brand: "Brand D", owner: "Bạn", statusBefore: "draft", deletedAt: day(2), deletedBy: "Bạn", entries: 3 }] });
  if (method !== "GET") return Promise.resolve({ ok: true, demo: true }); // ghi: chỉ đổi trên máy, không lưu
  return fail("demo_no_data");
}
