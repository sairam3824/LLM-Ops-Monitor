import { pgQuery } from '@/server/db/postgres';

export type AuthUser = {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  password_algo: string;
  org_id: string;
  role: string;
};

export async function getUserForSignIn(email: string) {
  const result = await pgQuery<AuthUser>(
    `
      SELECT
        u.id,
        u.email,
        u.full_name,
        u.password_hash,
        u.password_algo,
        m.org_id,
        m.role
      FROM users u
      INNER JOIN memberships m ON m.user_id = u.id
      WHERE lower(u.email) = lower($1)
      LIMIT 1
    `,
    [email],
  );

  return result.rows[0] ?? null;
}

