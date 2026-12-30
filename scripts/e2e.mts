/**
 * End-to-end probe against the real Neon database.
 *
 *   npx tsx scripts/e2e.mts
 *
 * Exercises validation, signup & 15-member concurrency cap, cross-tenant
 * isolation, rotating access/refresh tokens, 7-day inactivity expiry,
 * token-reuse revocation, rate limiting, and owner data preservation.
 * Leaves the database exactly as it found it.
 */
import dotenv from "dotenv";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
  process.env.AUTH_SECRET = "e2e-test-secret-must-be-at-least-32-characters-long";
}

const { db } = await import("../src/lib/db.ts");
const {
  parseEntryForm,
  insertEntry,
  updateEntryById,
  softDeleteEntryById,
  restoreEntryById,
  insertGroup,
  softDeleteGroupById,
} = await import("../src/lib/entries.ts");
const {
  entriesForMonth,
  entriesForGroup,
  entryById,
  groupById,
  groups,
  months,
  totalsFor,
  totalsForGroup,
  categoryTotals,
} = await import("../src/lib/ledger.ts");
const { hashPasscode, verifyPasscodeHash, passcodeConfigured } = await import(
  "../src/lib/passcode.ts"
);
const {
  isSafeId,
  parseLoginForm,
  parseSignupForm,
  parseClaimForm,
} = await import("../src/lib/validation.ts");
const {
  registerMember,
  authenticateUser,
  claimOwnerAccount,
  OWNER_USER_ID,
} = await import("../src/lib/auth.ts");
const {
  createAuthSession,
  verifyAccessToken,
  refreshAuthSession,
  revokeSessionById,
  hashRefreshToken,
} = await import("../src/lib/session.ts");
const {
  hashRateLimitKey,
  isRateLimited,
  recordRateLimitFailure,
  clearRateLimit,
} = await import("../src/lib/rate-limit.ts");
const { todayIST, currentMonthKey } = await import("../src/lib/clock.ts");

let failed = 0;

function check(label: string, passed: boolean, detail = "") {
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!passed) failed += 1;
}

function form(overrides: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(overrides)) data.set(key, value);
  return data;
}

const runTag = randomUUID().slice(0, 8);
const createdUserIds: string[] = [];
const createdRateLimitKeys: string[] = [];

const today = todayIST();
const monthKey = currentMonthKey();
console.log(`IST today: ${today} · month ${monthKey} · run ${runTag}\n`);

// Capture baseline owner counts so we guarantee zero mutation to real owner data.
const [
  baselineOwnerEntriesTotal,
  baselineOwnerEntriesLive,
  baselineOwnerGroupsTotal,
  baselineOwnerGroupsLive,
  baselineMembers,
] = await Promise.all([
  db.entry.count({ where: { userId: OWNER_USER_ID } }),
  db.entry.count({ where: { userId: OWNER_USER_ID, deletedAt: null } }),
  db.group.count({ where: { userId: OWNER_USER_ID } }),
  db.group.count({ where: { userId: OWNER_USER_ID, deletedAt: null } }),
  db.user.count({ where: { role: "member" } }),
]);

try {
  // 1. Owner data safety check
  const ownerMonths = await months(OWNER_USER_ID);
  check(
    "owner account exists and retains existing entries",
    baselineOwnerEntriesTotal >= 0 && (baselineOwnerEntriesLive === 0 || ownerMonths.length > 0),
    `entries=${baselineOwnerEntriesLive}/${baselineOwnerEntriesTotal}, groups=${baselineOwnerGroupsLive}/${baselineOwnerGroupsTotal}`,
  );

  // 2. Entry & auth input validation (including SQL injection & oversized payloads)
  check(
    "rejects empty amount",
    parseEntryForm(form({ direction: "give", amount: "", date: today, categoryId: "x" })).ok === false,
  );
  check(
    "rejects zero amount",
    parseEntryForm(form({ direction: "give", amount: "0", date: today, categoryId: "x" })).ok === false,
  );
  check(
    "rejects give without category",
    parseEntryForm(form({ direction: "give", amount: "10", date: today })).ok === false,
  );
  check(
    "rejects impossible date",
    parseEntryForm(form({ direction: "get", amount: "10", date: "2026-02-31", categoryId: "" })).ok === false,
  );
  check(
    "rejects SQLi in categoryId",
    parseEntryForm(
      form({ direction: "give", amount: "10", date: today, categoryId: "x' OR 1=1--" }),
    ).ok === false,
  );
  check(
    "rejects SQLi in groupId",
    parseEntryForm(
      form({ direction: "get", amount: "10", date: today, categoryId: "", groupId: "g'; DROP TABLE entries;--" }),
    ).ok === false,
  );
  check(
    "accepts ₹1,234.56 as 123456 paise",
    (() => {
      const parsed = parseEntryForm(
        form({ direction: "get", amount: "1,234.56", date: today, categoryId: "" }),
      );
      return parsed.ok && parsed.value.amountPaise === 123456;
    })(),
  );
  check("isSafeId rejects path traversal & SQLi", !isSafeId("../etc") && !isSafeId("id' OR 1=1--"));
  check(
    "parseLoginForm rejects SQLi email",
    parseLoginForm(form({ email: "admin'--@example.com", password: "Password1" })).ok === false,
  );
  check(
    "parseSignupForm rejects weak password without digit",
    parseSignupForm(
      form({
        name: "Test User",
        email: "weak@example.com",
        password: "PasswordOnly",
        confirmPassword: "PasswordOnly",
      }),
    ).ok === false,
  );
  check(
    "parseSignupForm rejects mismatched passwords",
    parseSignupForm(
      form({
        name: "Test User",
        email: "mismatch@example.com",
        password: "Password1",
        confirmPassword: "Password2",
      }),
    ).ok === false,
  );
  check(
    "parseClaimForm rejects empty passcode",
    parseClaimForm(
      form({
        passcode: "",
        name: "Owner",
        email: "owner@example.com",
        password: "Password1",
        confirmPassword: "Password1",
      }),
    ).ok === false,
  );

  // 3. Signup, duplicate check & concurrency-safe member limit
  const emailA = `e2e-a-${runTag}@example.com`;
  const emailB = `e2e-b-${runTag}@example.com`;
  const emailC = `e2e-c-${runTag}@example.com`;
  const tightCap = baselineMembers + 2;

  const regA = await registerMember({
    name: "Alice Test",
    email: `  ${emailA.toUpperCase()}  `,
    password: "Password1!",
    maxMembers: tightCap,
  });
  check("registerMember creates User A", regA.ok === true);
  if (regA.ok) createdUserIds.push(regA.userId);

  const regDup = await registerMember({
    name: "Alice Duplicate",
    email: emailA,
    password: "Password1!",
    maxMembers: tightCap + 5,
  });
  check(
    "registerMember rejects duplicate email",
    !regDup.ok && regDup.code === "EMAIL_EXISTS",
  );

  const regB = await registerMember({
    name: "Bob Test",
    email: emailB,
    password: "Password2!",
    maxMembers: tightCap,
  });
  check("registerMember creates User B within cap", regB.ok === true);
  if (regB.ok) createdUserIds.push(regB.userId);

  const regCBlocked = await registerMember({
    name: "Charlie Blocked",
    email: emailC,
    password: "Password3!",
    maxMembers: tightCap,
  });
  check(
    "registerMember blocks signup at member cap",
    !regCBlocked.ok && regCBlocked.code === "LIMIT_REACHED",
  );

  // Concurrency race test: 1 slot left, 3 parallel signups -> exactly 1 wins.
  const raceCap = baselineMembers + 3;
  const raceResults = await Promise.all([
    registerMember({
      name: "Race 1",
      email: `e2e-r1-${runTag}@example.com`,
      password: "Password1!",
      maxMembers: raceCap,
    }),
    registerMember({
      name: "Race 2",
      email: `e2e-r2-${runTag}@example.com`,
      password: "Password1!",
      maxMembers: raceCap,
    }),
    registerMember({
      name: "Race 3",
      email: `e2e-r3-${runTag}@example.com`,
      password: "Password1!",
      maxMembers: raceCap,
    }),
  ]);
  for (const r of raceResults) {
    if (r.ok) createdUserIds.push(r.userId);
  }
  const raceSuccesses = raceResults.filter((r) => r.ok).length;
  const raceCapRejects = raceResults.filter(
    (r) => !r.ok && r.code === "LIMIT_REACHED",
  ).length;
  check(
    "concurrent signups respect member cap under advisory lock",
    raceSuccesses === 1 && raceCapRejects === 2,
    `ok=${raceSuccesses}, capped=${raceCapRejects}`,
  );

  if (!regA.ok || !regB.ok) {
    throw new Error("Test users failed to register");
  }
  const userA = regA.userId;
  const userB = regB.userId;

  // 4. Login authentication
  const authOk = await authenticateUser({
    email: `  ${emailA.toUpperCase()} `,
    password: "Password1!",
  });
  check("authenticateUser accepts valid credentials", authOk.ok && authOk.user.id === userA);
  check(
    "authenticateUser rejects wrong password",
    !(await authenticateUser({ email: emailA, password: "WrongPassword1!" })).ok,
  );
  check(
    "authenticateUser rejects unknown email",
    !(await authenticateUser({ email: `missing-${runTag}@example.com`, password: "Password1!" })).ok,
  );

  // 5. Cross-tenant isolation across reads, inserts, updates, deletes, restores, groups
  const category = await db.category.findFirst({
    where: { name: "Food" },
    select: { id: true },
  });
  if (!category) throw new Error("Food category is missing — run `npm run db:seed`");

  const groupRes = await insertGroup(userA, `Trip ${runTag}`);
  check("User A creates a group", groupRes.ok === true);
  if (!groupRes.ok) throw new Error("Group insert failed");
  const groupA = groupRes.id;

  const monthlyRes = await insertEntry(userA, {
    direction: "give",
    amountPaise: 12_345,
    date: today,
    note: `e2e monthly ${runTag}`,
    categoryId: category.id,
    groupId: null,
  });
  const groupedRes = await insertEntry(userA, {
    direction: "give",
    amountPaise: 54_321,
    date: today,
    note: `e2e group ${runTag}`,
    categoryId: category.id,
    groupId: groupA,
  });
  check("User A inserts monthly and group entries", monthlyRes.ok && groupedRes.ok);
  if (!monthlyRes.ok || !groupedRes.ok) throw new Error("Entry insert failed");
  const entryA = monthlyRes.id;

  const [aMonths, aTotals, aCats, aMonthEntries, aGroups, aGroupTotals, aGroupEntries, aSingle] =
    await Promise.all([
      months(userA),
      totalsFor(userA, monthKey),
      categoryTotals(userA, monthKey),
      entriesForMonth(userA, monthKey),
      groups(userA),
      totalsForGroup(userA, groupA),
      entriesForGroup(userA, groupA),
      entryById(userA, entryA),
    ]);

  check(
    "User A reads own month totals & entries without owner data",
    aMonths.length === 1 &&
      aTotals.give === 12_345 &&
      aCats.some((c) => c.name === "Food" && c.amount === 12_345) &&
      aMonthEntries.length === 1 &&
      aSingle?.id === entryA,
  );
  check(
    "User A reads own group totals & entries",
    aGroups.length === 1 &&
      aGroups[0].id === groupA &&
      aGroupTotals.give === 54_321 &&
      aGroupEntries.length === 1,
  );

  // User B isolation assertions
  const [bMonths, bGroupRead, bGroupTotals, bGroupEntries, bEntryRead] =
    await Promise.all([
      months(userB),
      groupById(userB, groupA),
      totalsForGroup(userB, groupA),
      entriesForGroup(userB, groupA),
      entryById(userB, entryA),
    ]);
  check(
    "User B cannot see User A's months, group, or entry",
    bMonths.length === 0 &&
      bGroupRead === null &&
      bGroupTotals.count === 0 &&
      bGroupEntries.length === 0 &&
      bEntryRead === null,
  );

  const crossGroupInsert = await insertEntry(userB, {
    direction: "give",
    amountPaise: 1000,
    date: today,
    note: "hijack",
    categoryId: category.id,
    groupId: groupA,
  });
  const crossUpdate = await updateEntryById(userB, entryA, {
    direction: "give",
    amountPaise: 999,
    date: today,
    note: "tampered",
    categoryId: category.id,
    groupId: null,
  });
  const crossDelete = await softDeleteEntryById(userB, entryA);
  const crossGroupDelete = await softDeleteGroupById(userB, groupA);
  check(
    "User B cannot insert into, update, or delete User A's data",
    !crossGroupInsert.ok &&
      !crossUpdate.ok &&
      crossDelete === null &&
      crossGroupDelete === false,
  );

  // User A update, soft-delete & restore
  const ownUpdate = await updateEntryById(userA, entryA, {
    direction: "give",
    amountPaise: 20_000,
    date: today,
    note: `updated ${runTag}`,
    categoryId: category.id,
    groupId: null,
  });
  check(
    "User A updates own entry",
    ownUpdate.ok && (await totalsFor(userA, monthKey)).give === 20_000,
  );

  const ownDel = await softDeleteEntryById(userA, entryA);
  check(
    "User A soft delete zeros totals",
    ownDel !== null && (await totalsFor(userA, monthKey)).give === 0,
  );
  const crossRestore = await restoreEntryById(userB, entryA);
  check("User B cannot restore User A's deleted entry", crossRestore === null);

  const ownRestore = await restoreEntryById(userA, entryA);
  check(
    "User A restores own entry",
    ownRestore !== null && (await totalsFor(userA, monthKey)).give === 20_000,
  );

  check(
    "User A soft-deletes own group & its entry",
    (await softDeleteGroupById(userA, groupA)) === true &&
      (await groupById(userA, groupA)) === null &&
      (await totalsForGroup(userA, groupA)).count === 0,
  );

  // 6. Access + Refresh token lifecycle & 7-day inactivity
  const session1 = await createAuthSession(userA, "member", "e2e-agent");
  const dbSession1 = await db.refreshSession.findUnique({
    where: { id: session1.sessionId },
    select: { currentTokenHash: true, expiresAt: true },
  });
  const expectedDaysMs = 7 * 24 * 60 * 60 * 1000;
  const ttlDelta = dbSession1
    ? Math.abs(dbSession1.expiresAt.getTime() - Date.now() - expectedDaysMs)
    : Number.MAX_SAFE_INTEGER;
  check(
    "createAuthSession stores hashed refresh token with 7-day expiry",
    Boolean(
      dbSession1 &&
        dbSession1.currentTokenHash === hashRefreshToken(session1.refreshToken) &&
        dbSession1.currentTokenHash !== session1.refreshToken &&
        ttlDelta < 60_000,
    ),
  );

  const verifiedAccess = await verifyAccessToken(session1.accessToken);
  check(
    "verifyAccessToken accepts valid access JWT",
    Boolean(
      verifiedAccess &&
        verifiedAccess.userId === userA &&
        verifiedAccess.sessionId === session1.sessionId &&
        verifiedAccess.role === "member",
    ),
  );

  const tamperedAccess = `${session1.accessToken.slice(0, -4)}AAAA`;
  check("verifyAccessToken rejects tampered JWT", (await verifyAccessToken(tamperedAccess)) === null);

  // Legacy-secret JWT signed directly with raw AUTH_SECRET must fail due to HMAC domain separation
  const legacySecretJwt = await new SignJWT({ typ: "access", sid: session1.sessionId, role: "member" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userA)
    .setIssuer("khata")
    .setAudience("khata-app")
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(new TextEncoder().encode(process.env.AUTH_SECRET));
  check(
    "verifyAccessToken rejects JWT signed without domain-separated key",
    (await verifyAccessToken(legacySecretJwt)) === null,
  );

  // Rotate refresh token
  const rotated1 = await refreshAuthSession(session1.refreshToken);
  check(
    "refreshAuthSession rotates refresh token and mints new access token",
    rotated1.ok &&
      rotated1.refreshToken !== null &&
      rotated1.refreshToken !== session1.refreshToken &&
      (await verifyAccessToken(rotated1.accessToken))?.userId === userA,
  );

  // Replay previous token within 10s grace -> allowed without rotating again
  const graceReplay = await refreshAuthSession(session1.refreshToken);
  check(
    "refreshAuthSession permits concurrent replay inside 10s grace window",
    graceReplay.ok && graceReplay.refreshToken === null,
  );

  // Replay previous token outside 10s grace -> reuse detection revokes session
  await db.refreshSession.update({
    where: { id: session1.sessionId },
    data: { rotatedAt: new Date(Date.now() - 20_000) },
  });
  const stolenReplay = await refreshAuthSession(session1.refreshToken);
  check(
    "refreshAuthSession detects reuse outside grace window and revokes",
    !stolenReplay.ok && stolenReplay.reason === "reused",
  );
  if (rotated1.ok && rotated1.refreshToken) {
    const afterRevoke = await refreshAuthSession(rotated1.refreshToken);
    check(
      "revoked session rejects even the newest refresh token",
      !afterRevoke.ok && afterRevoke.reason === "revoked",
    );
  }

  // 7-day inactivity expiry check
  const session2 = await createAuthSession(userA, "member");
  await db.refreshSession.update({
    where: { id: session2.sessionId },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });
  const expiredRefresh = await refreshAuthSession(session2.refreshToken);
  check(
    "refreshAuthSession rejects session after 7 days of inactivity",
    !expiredRefresh.ok && expiredRefresh.reason === "expired",
  );

  // Explicit revocation
  const session3 = await createAuthSession(userA, "member");
  await revokeSessionById(session3.sessionId, userA);
  const revokedRefresh = await refreshAuthSession(session3.refreshToken);
  check(
    "revokeSessionById blocks subsequent refresh",
    !revokedRefresh.ok && revokedRefresh.reason === "revoked",
  );

  // 7. Scrypt + owner claim safety
  const stored = await hashPasscode("correct horse battery");
  check("hash verifies the right passcode", await verifyPasscodeHash("correct horse battery", stored));
  check("hash rejects the wrong passcode", (await verifyPasscodeHash("wrong", stored)) === false);
  check("hash is salted (scrypt format)", stored.startsWith("scrypt:16384:8:1:"));

  if (passcodeConfigured()) {
    const badClaim = await claimOwnerAccount({
      passcode: "definitely-wrong-passcode",
      name: "Attacker",
      email: `attacker-${runTag}@example.com`,
      password: "Password1!",
    });
    check("claimOwnerAccount rejects wrong passcode", !badClaim.ok);
  } else {
    console.log("SKIP  claimOwnerAccount wrong-passcode check (PASSCODE_HASH not set)");
  }

  // 8. Postgres rate limiting
  const rlKey = hashRateLimitKey("e2e:test", runTag);
  createdRateLimitKeys.push(rlKey);
  await recordRateLimitFailure(rlKey, 60_000);
  await recordRateLimitFailure(rlKey, 60_000);
  check(
    "rate limit triggers at threshold and clears",
    (await isRateLimited(rlKey, 2, 60_000)) === true &&
      (await clearRateLimit(rlKey), (await isRateLimited(rlKey, 2, 60_000)) === false),
  );
} finally {
  // Clean up synthetic test records (users cascade refresh_sessions).
  if (createdUserIds.length > 0) {
    await db.entry.deleteMany({ where: { userId: { in: createdUserIds } } });
    await db.group.deleteMany({ where: { userId: { in: createdUserIds } } });
    await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  if (createdRateLimitKeys.length > 0) {
    await db.authRateLimit.deleteMany({
      where: { key: { in: createdRateLimitKeys } },
    });
  }

  const [
    afterOwnerEntriesTotal,
    afterOwnerEntriesLive,
    afterOwnerGroupsTotal,
    afterOwnerGroupsLive,
    afterMembers,
  ] = await Promise.all([
    db.entry.count({ where: { userId: OWNER_USER_ID } }),
    db.entry.count({ where: { userId: OWNER_USER_ID, deletedAt: null } }),
    db.group.count({ where: { userId: OWNER_USER_ID } }),
    db.group.count({ where: { userId: OWNER_USER_ID, deletedAt: null } }),
    db.user.count({ where: { role: "member" } }),
  ]);

  check(
    "owner entries & groups are untouched and test users cleaned up",
    afterOwnerEntriesTotal === baselineOwnerEntriesTotal &&
      afterOwnerEntriesLive === baselineOwnerEntriesLive &&
      afterOwnerGroupsTotal === baselineOwnerGroupsTotal &&
      afterOwnerGroupsLive === baselineOwnerGroupsLive &&
      afterMembers === baselineMembers,
    `entries=${afterOwnerEntriesLive}/${afterOwnerEntriesTotal}, groups=${afterOwnerGroupsLive}/${afterOwnerGroupsTotal}, members=${afterMembers}`,
  );

  await db.$disconnect();
}

console.log(`\n${failed ? `${failed} CHECK(S) FAILED` : "ALL CHECKS PASSED"}`);
if (failed) process.exit(1);
