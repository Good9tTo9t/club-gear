import demoData from "../migrations/0002_demo_data.sql";
import { hashPassword, randomToken, sha256, verifyPassword } from "./crypto";

interface Env {
  DB: D1Database;
}

interface User {
  id: number;
  username: string;
  name: string;
  role: "member" | "officer";
  is_demo: number;
}

interface Ctx {
  req: Request;
  db: D1Database;
  user: User | null;
  id: number; // the :id part of the path, or 0
  url: URL;
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const SESSION_DAYS = 7;
const MAX_LOAN_DAYS = 14;
const MAX_DAYS_AHEAD = 90;
const COOKIE = "cg_session";

// ---------- helpers ----------

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

// The club is in Taiwan (UTC+8, no daylight saving), so "today" is the date there.
const today = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);

const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86400_000).toISOString().slice(0, 10);

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

async function readBody(req: Request): Promise<Record<string, unknown>> {
  // Requiring JSON also stops other sites from posting forms with the user's cookie.
  if (!req.headers.get("Content-Type")?.includes("application/json"))
    throw new HttpError(415, "Send JSON.");
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new HttpError(400, "Invalid JSON.");
  return body as Record<string, unknown>;
}

function text(value: unknown, label: string, max: number, required = true): string {
  const result = typeof value === "string" ? value.trim() : "";
  if (required && !result) throw new HttpError(400, `${label} is required.`);
  if (result.length > max) throw new HttpError(400, `${label} can be at most ${max} characters.`);
  return result;
}

function whole(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max)
    throw new HttpError(400, `${label} must be a whole number from ${min} to ${max}.`);
  return value;
}

function signedIn(ctx: Ctx): User {
  if (!ctx.user) throw new HttpError(401, "Please sign in first.");
  return ctx.user;
}

function officer(ctx: Ctx): User {
  const user = signedIn(ctx);
  if (user.role !== "officer") throw new HttpError(403, "Only club officers can do this.");
  return user;
}

// ---------- availability ----------
// These build SQL for equipment row `e`. Parameters: ?1 today, ?2 range start, ?3 range end.
// Only approved loans hold stock. An overdue loan keeps holding it until it is returned.

const loadOn = (day: string) => `COALESCE((
  SELECT SUM(l.quantity) FROM requests l
  WHERE l.equipment_id = e.id AND l.status = 'approved'
    AND l.start_date <= ${day} AND MAX(l.end_date, ?1) >= ${day}), 0)`;

// The busiest day in a range is its first day or a day on which some loan starts.
const PEAK_LOAD = `MAX(${loadOn("?2")}, COALESCE((
  SELECT MAX(${loadOn("d.start_date")}) FROM requests d
  WHERE d.equipment_id = e.id AND d.status = 'approved'
    AND d.start_date BETWEEN ?2 AND ?3), 0))`;

const IN_REPAIR = `COALESCE((
  SELECT SUM(m.units_out) FROM reports m
  WHERE m.equipment_id = e.id AND m.status = 'in_repair'), 0)`;

const AVAILABLE = `(e.quantity - ${IN_REPAIR} - ${PEAK_LOAD})`;

const EQUIPMENT_COLUMNS = `e.id, e.name, e.category, e.description, e.location, e.image_url,
  e.quantity, ${IN_REPAIR} AS in_repair, ${loadOn("?1")} AS on_loan, MAX(0, ${AVAILABLE}) AS available`;

// ---------- sessions ----------

async function getUser(req: Request, db: D1Database): Promise<User | null> {
  const token = req.headers.get("Cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`))?.[1];
  if (!token) return null;
  return db
    .prepare(
      `SELECT u.id, u.username, u.name, u.role, u.is_demo
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
    )
    .bind(await sha256(token), Date.now())
    .first<User>();
}

const cookie = (ctx: Ctx, value: string, maxAge: number) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}` +
  (ctx.url.protocol === "https:" ? "; Secure" : "");

async function startSession(ctx: Ctx, userId: number): Promise<Response> {
  const token = randomToken();
  await ctx.db.batch([
    ctx.db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(Date.now()),
    ctx.db
      .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(await sha256(token), userId, Date.now() + SESSION_DAYS * 86400_000),
  ]);
  const user = await ctx.db
    .prepare("SELECT id, username, name, role, is_demo FROM users WHERE id = ?")
    .bind(userId)
    .first();
  return json({ user }, 200, { "Set-Cookie": cookie(ctx, token, SESSION_DAYS * 86400) });
}

// ---------- auth routes ----------

async function register(ctx: Ctx) {
  const body = await readBody(ctx.req);
  const name = text(body.name, "Display name", 40);
  const username = text(body.username, "Username", 20).toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(username))
    throw new HttpError(400, "Username needs 3 to 20 letters, numbers or underscores.");
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 8 || password.length > 100)
    throw new HttpError(400, "Password needs at least 8 characters.");

  const result = await ctx.db
    .prepare("INSERT OR IGNORE INTO users (username, name, password_hash) VALUES (?, ?, ?)")
    .bind(username, name, await hashPassword(password))
    .run();
  if (!result.meta.changes) throw new HttpError(409, "That username is taken.");
  return startSession(ctx, result.meta.last_row_id);
}

async function login(ctx: Ctx) {
  const body = await readBody(ctx.req);
  const username = text(body.username, "Username", 20).toLowerCase();
  const password = typeof body.password === "string" ? body.password.slice(0, 100) : "";
  const row = await ctx.db
    .prepare("SELECT id, password_hash, active FROM users WHERE username = ?")
    .bind(username)
    .first<{ id: number; password_hash: string; active: number }>();
  if (!row || !(await verifyPassword(password, row.password_hash)))
    throw new HttpError(401, "Wrong username or password.");
  if (!row.active) throw new HttpError(403, "This account is disabled. Ask a club officer.");
  return startSession(ctx, row.id);
}

// One-click demo accounts, so classmates can try the site without registering.
async function demoLogin(ctx: Ctx) {
  const { role } = await readBody(ctx.req);
  if (role !== "member" && role !== "officer") throw new HttpError(400, "Unknown demo role.");
  const row = await ctx.db
    .prepare("SELECT id FROM users WHERE is_demo = 1 AND role = ?")
    .bind(role)
    .first<{ id: number }>();
  if (!row) throw new HttpError(404, "Demo account not found.");
  return startSession(ctx, row.id);
}

async function logout(ctx: Ctx) {
  const token = ctx.req.headers.get("Cookie")?.match(new RegExp(`${COOKIE}=([\\w-]+)`))?.[1];
  if (token)
    await ctx.db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  return json({ ok: true }, 200, { "Set-Cookie": cookie(ctx, "", 0) });
}

// ---------- member routes ----------

function rangeFromQuery(url: URL): [string, string] {
  const from = url.searchParams.get("from") ?? today();
  const to = url.searchParams.get("to") ?? from;
  if (!isDate(from) || !isDate(to) || to < from) throw new HttpError(400, "Invalid date range.");
  return [from, to];
}

async function listEquipment(ctx: Ctx) {
  const { results } = await ctx.db
    .prepare(`SELECT ${EQUIPMENT_COLUMNS} FROM equipment e WHERE e.archived = 0 ORDER BY e.id`)
    .bind(today(), ...rangeFromQuery(ctx.url))
    .all();
  return json({ equipment: results });
}

async function getEquipment(ctx: Ctx) {
  const now = today();
  const item = await ctx.db
    .prepare(`SELECT ${EQUIPMENT_COLUMNS} FROM equipment e WHERE e.archived = 0 AND e.id = ?4`)
    .bind(now, ...rangeFromQuery(ctx.url), ctx.id)
    .first();
  if (!item) throw new HttpError(404, "This equipment does not exist or was removed.");
  // Dates and quantities only. Who borrowed it is not public.
  const loans = await ctx.db
    .prepare(
      `SELECT start_date, MAX(end_date, ?1) AS end_date, quantity FROM requests
       WHERE equipment_id = ?2 AND status = 'approved'`,
    )
    .bind(now, ctx.id)
    .all();
  return json({ item, loans: loans.results });
}

async function createRequest(ctx: Ctx) {
  const user = signedIn(ctx);
  const body = await readBody(ctx.req);
  const equipmentId = whole(body.equipment_id, "Equipment", 1, Number.MAX_SAFE_INTEGER);
  const quantity = whole(body.quantity, "Quantity", 1, 999);
  const purpose = text(body.purpose, "Purpose", 200);
  const { start_date: start, end_date: end } = body;
  const now = today();
  if (!isDate(start) || !isDate(end)) throw new HttpError(400, "Choose a borrow and a return date.");
  if (start < now) throw new HttpError(400, "The borrow date cannot be in the past.");
  if (end < start) throw new HttpError(400, "The return date must be on or after the borrow date.");
  if (end > addDays(start, MAX_LOAN_DAYS - 1))
    throw new HttpError(400, `A loan can last at most ${MAX_LOAN_DAYS} days.`);
  if (start > addDays(now, MAX_DAYS_AHEAD))
    throw new HttpError(400, `You can book at most ${MAX_DAYS_AHEAD} days ahead.`);

  const result = await ctx.db
    .prepare(
      `INSERT INTO requests (equipment_id, user_id, quantity, start_date, end_date, purpose)
       SELECT e.id, ?5, ?6, ?2, ?3, ?7 FROM equipment e
       WHERE e.id = ?4 AND e.archived = 0 AND ${AVAILABLE} >= ?6`,
    )
    .bind(now, start, end, equipmentId, user.id, quantity, purpose)
    .run();
  if (!result.meta.changes)
    throw new HttpError(409, "Not enough units are available on those dates.");
  return json({ id: result.meta.last_row_id }, 201);
}

const REQUEST_SELECT = `SELECT r.*, e.name AS equipment_name, e.image_url, e.category,
  u.name AS user_name, u.username,
  (r.status = 'approved' AND r.end_date < ?1) AS overdue
  FROM requests r JOIN equipment e ON e.id = r.equipment_id JOIN users u ON u.id = r.user_id`;

const REPORT_SELECT = `SELECT r.*, e.name AS equipment_name, e.quantity AS equipment_quantity,
  u.name AS user_name, u.username
  FROM reports r JOIN equipment e ON e.id = r.equipment_id JOIN users u ON u.id = r.user_id`;

async function mine(ctx: Ctx) {
  const user = signedIn(ctx);
  const [requests, reports] = await ctx.db.batch([
    ctx.db.prepare(`${REQUEST_SELECT} WHERE r.user_id = ?2 ORDER BY r.id DESC`).bind(today(), user.id),
    ctx.db.prepare(`${REPORT_SELECT} WHERE r.user_id = ? ORDER BY r.id DESC`).bind(user.id),
  ]);
  return json({ requests: requests.results, reports: reports.results });
}

async function cancelRequest(ctx: Ctx) {
  const user = signedIn(ctx);
  const result = await ctx.db
    .prepare(
      `UPDATE requests SET status = 'cancelled' WHERE id = ? AND user_id = ?
       AND (status = 'pending' OR (status = 'approved' AND start_date > ?))`,
    )
    .bind(ctx.id, user.id, today())
    .run();
  if (!result.meta.changes) throw new HttpError(409, "This request can no longer be cancelled.");
  return json({ ok: true });
}

async function createReport(ctx: Ctx) {
  const user = signedIn(ctx);
  const body = await readBody(ctx.req);
  const equipmentId = whole(body.equipment_id, "Equipment", 1, Number.MAX_SAFE_INTEGER);
  const description = text(body.description, "Description", 500);
  const result = await ctx.db
    .prepare(
      `INSERT INTO reports (user_id, equipment_id, description)
       SELECT ?, id, ? FROM equipment WHERE id = ? AND archived = 0`,
    )
    .bind(user.id, description, equipmentId)
    .run();
  if (!result.meta.changes) throw new HttpError(404, "This equipment does not exist.");
  return json({ id: result.meta.last_row_id }, 201);
}

// ---------- officer routes ----------

async function equipmentFields(ctx: Ctx) {
  const body = await readBody(ctx.req);
  const image = text(body.image_url, "Image link", 500, false);
  if (image && !/^https:\/\//.test(image))
    throw new HttpError(400, "The image link must start with https://");
  return [
    text(body.name, "Name", 80),
    text(body.category, "Category", 40),
    text(body.description, "Description", 500, false),
    text(body.location, "Location", 80, false),
    image,
    whole(body.quantity, "Quantity", 0, 999),
  ] as const;
}

async function addEquipment(ctx: Ctx) {
  officer(ctx);
  const result = await ctx.db
    .prepare(
      `INSERT INTO equipment (name, category, description, location, image_url, quantity)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(...(await equipmentFields(ctx)))
    .run();
  return json({ id: result.meta.last_row_id }, 201);
}

async function editEquipment(ctx: Ctx) {
  officer(ctx);
  const fields = await equipmentFields(ctx);
  const now = today();
  // The new quantity must still cover repairs and every approved loan from today on.
  const result = await ctx.db
    .prepare(
      `UPDATE equipment AS e SET name = ?5, category = ?6, description = ?7, location = ?8,
         image_url = ?9, quantity = ?10
       WHERE e.id = ?4 AND e.archived = 0 AND ?10 >= ${IN_REPAIR} + ${PEAK_LOAD}`,
    )
    .bind(now, now, "9999-12-31", ctx.id, ...fields)
    .run();
  if (!result.meta.changes)
    throw new HttpError(409, "Quantity is too low for the units already on loan or in repair.");
  return json({ ok: true });
}

async function removeEquipment(ctx: Ctx) {
  officer(ctx);
  // Hidden instead of deleted, so past loans keep their equipment name.
  const result = await ctx.db
    .prepare(
      `UPDATE equipment SET archived = 1 WHERE id = ?1 AND archived = 0 AND NOT EXISTS (
         SELECT 1 FROM requests WHERE equipment_id = ?1 AND status IN ('pending', 'approved'))`,
    )
    .bind(ctx.id)
    .run();
  if (!result.meta.changes)
    throw new HttpError(409, "Close its pending requests and active loans before removing it.");
  return json({ ok: true });
}

async function allRequests(ctx: Ctx) {
  officer(ctx);
  const { results } = await ctx.db.prepare(`${REQUEST_SELECT} ORDER BY r.id DESC`).bind(today()).all();
  return json({ requests: results });
}

async function decideRequest(ctx: Ctx) {
  officer(ctx);
  const body = await readBody(ctx.req);
  const now = today();

  if (body.action === "approve") {
    const row = await ctx.db
      .prepare("SELECT start_date, end_date FROM requests WHERE id = ? AND status = 'pending'")
      .bind(ctx.id)
      .first<{ start_date: string; end_date: string }>();
    if (!row) throw new HttpError(409, "This request was already handled.");
    if (row.end_date < now) throw new HttpError(409, "The dates of this request have passed.");
    // Checked and updated in one statement, so two officers cannot approve the same unit.
    const result = await ctx.db
      .prepare(
        `UPDATE requests AS r SET status = 'approved' WHERE r.id = ?4 AND r.status = 'pending'
         AND EXISTS (SELECT 1 FROM equipment e WHERE e.id = r.equipment_id AND ${AVAILABLE} >= r.quantity)`,
      )
      .bind(now, row.start_date, row.end_date, ctx.id)
      .run();
    if (!result.meta.changes)
      throw new HttpError(409, "Not enough units are free on those dates to approve this.");
    return json({ ok: true });
  }

  let result: D1Result;
  if (body.action === "reject") {
    result = await ctx.db
      .prepare("UPDATE requests SET status = 'rejected', decision_note = ? WHERE id = ? AND status = 'pending'")
      .bind(text(body.note, "Reason", 200, false), ctx.id)
      .run();
  } else if (body.action === "return") {
    result = await ctx.db
      .prepare(
        `UPDATE requests SET status = 'returned', returned_at = ?1
         WHERE id = ?2 AND status = 'approved' AND start_date <= ?1`,
      )
      .bind(now, ctx.id)
      .run();
  } else throw new HttpError(400, "Unknown action.");
  if (!result.meta.changes) throw new HttpError(409, "This request was already handled.");
  return json({ ok: true });
}

async function allReports(ctx: Ctx) {
  officer(ctx);
  const { results } = await ctx.db.prepare(`${REPORT_SELECT} ORDER BY r.id DESC`).all();
  return json({ reports: results });
}

async function handleReport(ctx: Ctx) {
  officer(ctx);
  const body = await readBody(ctx.req);
  if (body.action === "repair") {
    const units = whole(body.units, "Units", 1, 999);
    const result = await ctx.db
      .prepare(
        `UPDATE reports AS r SET status = 'in_repair', units_out = ?1 WHERE r.id = ?2 AND r.status = 'open'
         AND EXISTS (SELECT 1 FROM equipment e WHERE e.id = r.equipment_id AND e.quantity - ${IN_REPAIR} >= ?1)`,
      )
      .bind(units, ctx.id)
      .run();
    if (!result.meta.changes)
      throw new HttpError(409, "The report was already handled, or the club does not own that many units.");
    return json({ ok: true });
  }
  if (body.action === "resolve") {
    const result = await ctx.db
      .prepare(
        `UPDATE reports SET status = 'resolved', units_out = 0, resolution_note = ?
         WHERE id = ? AND status != 'resolved'`,
      )
      .bind(text(body.note, "Note", 200, false), ctx.id)
      .run();
    if (!result.meta.changes) throw new HttpError(409, "This report was already resolved.");
    return json({ ok: true });
  }
  throw new HttpError(400, "Unknown action.");
}

async function allUsers(ctx: Ctx) {
  officer(ctx);
  const { results } = await ctx.db
    .prepare(
      `SELECT u.id, u.username, u.name, u.role, u.active, u.is_demo, u.created_at,
         (SELECT COUNT(*) FROM requests r WHERE r.user_id = u.id AND r.status = 'approved') AS active_loans
       FROM users u ORDER BY u.id`,
    )
    .all();
  return json({ users: results });
}

async function editUser(ctx: Ctx) {
  const me = officer(ctx);
  const body = await readBody(ctx.req);
  if (ctx.id === me.id) throw new HttpError(409, "You cannot change your own account.");
  if ((body.role !== "member" && body.role !== "officer") || typeof body.active !== "boolean")
    throw new HttpError(400, "Invalid role or status.");
  const result = await ctx.db
    .prepare("UPDATE users SET role = ?, active = ? WHERE id = ? AND is_demo = 0")
    .bind(body.role, body.active ? 1 : 0, ctx.id)
    .run();
  if (!result.meta.changes) throw new HttpError(409, "The shared demo accounts cannot be changed.");
  return json({ ok: true });
}

async function resetDemo(ctx: Ctx) {
  officer(ctx);
  await readBody(ctx.req);
  const statements = demoData
    .replace(/^--.*$/gm, "")
    .split(/;\s*$/m)
    .map((s) => s.trim())
    .filter(Boolean);
  await ctx.db.batch(statements.map((s) => ctx.db.prepare(s)));
  return json({ ok: true });
}

// ---------- router ----------

const routes: Record<string, (ctx: Ctx) => Promise<Response>> = {
  "GET /api/me": async (ctx) => json({ user: ctx.user }),
  "POST /api/auth/register": register,
  "POST /api/auth/login": login,
  "POST /api/auth/demo": demoLogin,
  "POST /api/auth/logout": logout,
  "GET /api/equipment": listEquipment,
  "GET /api/equipment/:id": getEquipment,
  "GET /api/mine": mine,
  "POST /api/requests": createRequest,
  "POST /api/requests/:id/cancel": cancelRequest,
  "POST /api/reports": createReport,
  "POST /api/admin/equipment": addEquipment,
  "PUT /api/admin/equipment/:id": editEquipment,
  "DELETE /api/admin/equipment/:id": removeEquipment,
  "GET /api/admin/requests": allRequests,
  "POST /api/admin/requests/:id": decideRequest,
  "GET /api/admin/reports": allReports,
  "POST /api/admin/reports/:id": handleReport,
  "GET /api/admin/users": allUsers,
  "PUT /api/admin/users/:id": editUser,
  "POST /api/admin/reset": resetDemo,
};

export default {
  async fetch(req, env) {
    try {
      const url = new URL(req.url);
      let id = 0;
      const path = url.pathname.replace(/\/$/, "").replace(/\/(\d{1,15})(?=\/|$)/, (_, n) => {
        id = Number(n);
        return "/:id";
      });
      const route = routes[`${req.method} ${path}`];
      if (!route) throw new HttpError(404, "Not found.");
      return await route({ req, db: env.DB, url, id, user: await getUser(req, env.DB) });
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: "Something went wrong on the server. Please try again." }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
