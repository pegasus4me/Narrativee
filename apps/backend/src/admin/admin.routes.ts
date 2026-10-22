import { Router } from "express";
import { pool } from "../auth/auth";
import { verifyAuth, type AuthRequest } from "../middleware/auth";

const adminEmails = new Set([
  "touilsafoan@gmail.com",
  ...(process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
]);

export const adminRouter = Router();

adminRouter.get(
  "/overview",
  verifyAuth,
  async (request: AuthRequest, response) => {
    const email = request.user?.email.trim().toLowerCase();
    if (!email || !request.user?.emailVerified || !adminEmails.has(email)) {
      response.status(403).json({ error: "Admin access required" });
      return;
    }

    try {
      const [summary, users] = await Promise.all([
        pool.query(
          `SELECT
          (SELECT COUNT(*) FROM "user")::int AS total_users,
          (SELECT COUNT(*) FROM "user" WHERE "createdAt" >= now() - interval '7 days')::int AS new_users_7d,
          (SELECT COUNT(DISTINCT "userId") FROM session WHERE "updatedAt" >= now() - interval '7 days')::int AS active_users_7d,
          (SELECT COUNT(*) FROM waitlist_entry)::int AS waitlist_signups,
          (SELECT COUNT(*) FROM brand WHERE user_id IS NOT NULL)::int AS brands,
          (SELECT COUNT(*) FROM studio_campaign)::int AS campaigns,
          (SELECT COUNT(*) FROM studio_project)::int AS projects,
          (SELECT COUNT(*) FROM billing_account WHERE status = 'active' AND plan <> 'trial')::int AS paying_users,
          (SELECT COUNT(*) FROM billable_operation WHERE started_at >= now() - interval '30 days')::int AS operations_30d,
          (SELECT COALESCE(SUM(cost), 0) / 1000000.0 FROM provider_call WHERE created_at >= now() - interval '30 days')::float8 AS ai_cost_usd_30d`,
        ),
        pool.query(
          `SELECT
          u.id,
          u.name,
          u.email,
          u."emailVerified" AS email_verified,
          u."createdAt" AS created_at,
          COALESCE(ba.plan, 'trial') AS plan,
          COALESCE(ba.status, 'trial') AS status,
          (SELECT COUNT(*) FROM brand b WHERE b.user_id = u.id)::int AS brands,
          (SELECT COUNT(*) FROM studio_campaign c WHERE c.user_id = u.id)::int AS campaigns,
          (SELECT MAX(s."updatedAt") FROM session s WHERE s."userId" = u.id) AS last_seen_at
        FROM "user" u
        LEFT JOIN billing_account ba ON ba.user_id = u.id
        ORDER BY u."createdAt" DESC
        LIMIT 25`,
        ),
      ]);

      response.setHeader("Cache-Control", "no-store");
      response.json({
        capturedAt: new Date().toISOString(),
        summary: summary.rows[0],
        recentUsers: users.rows,
      });
    } catch (error) {
      console.error("Admin overview unavailable", error);
      response.status(503).json({ error: "Unable to load admin overview" });
    }
  },
);
