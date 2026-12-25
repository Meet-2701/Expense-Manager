import { db } from "./db";
import type { UserRole } from "./generated/prisma/enums";
import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  passcodeConfigured,
  verifyPasscodeHash,
  verifyPasswordHash,
} from "./passcode";
import { getMaxMembers, isSafeId, normalizeEmail } from "./validation";

export const OWNER_USER_ID = "owner";

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === "P2002"
  );
}

export async function isOwnerUnclaimed(): Promise<boolean> {
  if (!passcodeConfigured()) return false;
  const owner = await db.user.findUnique({
    where: { id: OWNER_USER_ID },
    select: { role: true, passwordHash: true },
  });
  return Boolean(owner && owner.role === "owner" && owner.passwordHash === null);
}

export async function getMemberCapacity(
  maxMembers = getMaxMembers(),
): Promise<{ count: number; max: number; full: boolean }> {
  const count = await db.user.count({ where: { role: "member" } });
  return {
    count,
    max: maxMembers,
    full: count >= maxMembers,
  };
}

export async function registerMember({
  name,
  email,
  password,
  maxMembers = getMaxMembers(),
}: {
  name: string;
  email: string;
  password: string;
  maxMembers?: number;
}): Promise<
  | { ok: true; userId: string }
  | {
      ok: false;
      code: "LIMIT_REACHED" | "EMAIL_EXISTS";
      error: string;
    }
> {
  const normalizedEmail = normalizeEmail(email);
  // Hash outside the transaction so we never hold the signup advisory lock during scrypt CPU work.
  const passwordHash = await hashPassword(password);

  try {
    return await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('khata_member_signup'))`;

      const memberCount = await tx.user.count({ where: { role: "member" } });
      if (memberCount >= maxMembers) {
        return {
          ok: false as const,
          code: "LIMIT_REACHED" as const,
          error: `Member limit reached (${maxMembers}/${maxMembers}). New signups are currently closed.`,
        };
      }

      const existing = await tx.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (existing) {
        return {
          ok: false as const,
          code: "EMAIL_EXISTS" as const,
          error: "An account with this email already exists.",
        };
      }

      const user = await tx.user.create({
        data: {
          name,
          email: normalizedEmail,
          passwordHash,
          role: "member",
        },
        select: { id: true },
      });

      return { ok: true as const, userId: user.id };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        ok: false,
        code: "EMAIL_EXISTS",
        error: "An account with this email already exists.",
      };
    }
    throw error;
  }
}

export async function authenticateUser({
  email,
  password,
}: {
  email: string;
  password: string;
}): Promise<
  | { ok: true; user: { id: string; role: UserRole } }
  | { ok: false }
> {
  const normalizedEmail = normalizeEmail(email);
  const user = await db.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, role: true, passwordHash: true },
  });

  const valid = await verifyPasswordHash(
    password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !user.passwordHash || !valid) {
    return { ok: false };
  }

  return { ok: true, user: { id: user.id, role: user.role } };
}

export async function claimOwnerAccount({
  passcode,
  name,
  email,
  password,
}: {
  passcode: string;
  name: string;
  email: string;
  password: string;
}): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  if (!passcodeConfigured()) {
    return { ok: false, error: "Legacy passcode is not configured on this server." };
  }

  const passcodeValid = await verifyPasscodeHash(
    passcode,
    process.env.PASSCODE_HASH,
  );
  if (!passcodeValid) {
    return { ok: false, error: "That passcode is not right." };
  }

  const normalizedEmail = normalizeEmail(email);
  const passwordHash = await hashPassword(password);

  try {
    return await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('khata_owner_claim'))`;

      const taken = await tx.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (taken && taken.id !== OWNER_USER_ID) {
        return {
          ok: false as const,
          error: "An account with this email already exists.",
        };
      }

      const claimed = await tx.user.updateMany({
        where: {
          id: OWNER_USER_ID,
          role: "owner",
          passwordHash: null,
        },
        data: {
          name,
          email: normalizedEmail,
          passwordHash,
        },
      });

      if (claimed.count !== 1) {
        return {
          ok: false as const,
          error: "Owner account has already been claimed.",
        };
      }

      return { ok: true as const, userId: OWNER_USER_ID };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        ok: false,
        error: "An account with this email already exists.",
      };
    }
    throw error;
  }
}

export async function changeUserPassword({
  userId,
  currentPassword,
  newPassword,
}: {
  userId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<
  | { ok: true }
  | { ok: false; code: "INVALID_CURRENT" | "UNAVAILABLE"; error: string }
> {
  if (!isSafeId(userId)) {
    return { ok: false, code: "UNAVAILABLE", error: "Account not found." };
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });

  const valid = await verifyPasswordHash(
    currentPassword,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !user.passwordHash) {
    return {
      ok: false,
      code: "UNAVAILABLE",
      error: "Password cannot be changed for this account.",
    };
  }

  if (!valid) {
    return {
      ok: false,
      code: "INVALID_CURRENT",
      error: "Current password is incorrect.",
    };
  }

  // Hash outside the transaction so we never hold a DB transaction during scrypt CPU work.
  const nextHash = await hashPassword(newPassword);

  const updated = await db.$transaction(async (tx) => {
    const res = await tx.user.updateMany({
      where: { id: user.id, passwordHash: user.passwordHash },
      data: { passwordHash: nextHash },
    });
    if (res.count !== 1) return false;

    await tx.refreshSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return true;
  });

  if (!updated) {
    return {
      ok: false,
      code: "INVALID_CURRENT",
      error: "Password was recently changed. Please try again.",
    };
  }

  return { ok: true };
}
