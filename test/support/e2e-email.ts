// Browser tests cannot read the emailed code, because only its hash is stored.
// These helpers reach the test database directly instead: they either mark the address as
// verified, or plant a code they know, so the real verify screen can be driven.
import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { Pool } from "pg";
import { hashCode } from "../../utils/otp";
import { assertTestDatabaseUrl } from "./database-guard";

async function withPool<T>(run: (pool: Pool, env: Record<string, string>) => Promise<T>) {
  const env = parse(readFileSync(".env.test"));
  assertTestDatabaseUrl(env.DATABASE_URL);
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  try {
    return await run(pool, env);
  } finally {
    await pool.end();
  }
}

// For tests that are about something after the email step.
export function markEmailVerified(email: string) {
  return withPool(async (pool) => {
    const { rowCount } = await pool.query(
      'UPDATE "User" SET "emailVerifiedAt" = now() WHERE email = $1',
      [email],
    );
    if (rowCount !== 1) throw new Error("No user to verify: did the sign-up finish?");
  });
}

// Replaces the user's code with one the test knows.
export function plantCode(email: string, code: string, expiresInMs = 10 * 60 * 1000) {
  return withPool(async (pool, env) => {
    const { rows } = await pool.query('SELECT id FROM "User" WHERE email = $1', [email]);
    if (rows.length !== 1) throw new Error("No user to plant a code for.");
    const userId: number = rows[0].id;
    await pool.query(
      `INSERT INTO "EmailOtp" ("userId", "codeHash", "expiresAt", attempts, "sentAt")
       VALUES ($1, $2, $3, 0, now() - interval '1 minute')
       ON CONFLICT ("userId") DO UPDATE
       SET "codeHash" = $2, "expiresAt" = $3, attempts = 0, "sentAt" = now() - interval '1 minute'`,
      [userId, hashCode(code, userId, env.AUTH_SECRET), new Date(Date.now() + expiresInMs)],
    );
  });
}
