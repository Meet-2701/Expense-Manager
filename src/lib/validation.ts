export const DEFAULT_MAX_MEMBERS = 15;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_EMAIL_LENGTH = 254;
export const MIN_NAME_LENGTH = 2;
export const MAX_NAME_LENGTH = 80;

const EMAIL_PATTERN =
  /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/;
const CONTROL_CHARS_PATTERN = /[\x00-\x1f\x7f]/;
const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

/** Reads MAX_MEMBERS (default 15) as a strict positive integer. */
export function getMaxMembers(): number {
  const raw = process.env.MAX_MEMBERS?.trim();
  if (!raw || !/^\d+$/.test(raw)) return DEFAULT_MAX_MEMBERS;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0
    ? parsed
    : DEFAULT_MAX_MEMBERS;
}

/** Strict allowlist for entity/session/user IDs (CUID/UUID/slug). */
export function isSafeId(value: unknown): value is string {
  return typeof value === "string" && SAFE_ID_PATTERN.test(value);
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateEmail(raw: string): ValidationResult<string> {
  const email = normalizeEmail(raw);
  if (!email) {
    return { ok: false, error: "Enter your email address." };
  }
  if (
    email.length > MAX_EMAIL_LENGTH ||
    CONTROL_CHARS_PATTERN.test(email) ||
    !EMAIL_PATTERN.test(email)
  ) {
    return { ok: false, error: "Enter a valid email address." };
  }
  return { ok: true, value: email };
}

export function validateName(raw: string): ValidationResult<string> {
  if (CONTROL_CHARS_PATTERN.test(raw)) {
    return { ok: false, error: "Name contains unsupported characters." };
  }
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < MIN_NAME_LENGTH) {
    return {
      ok: false,
      error: `Name must be at least ${MIN_NAME_LENGTH} characters.`,
    };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, value: name };
}

export function validateNewPassword(
  password: string,
  confirmPassword: string,
): ValidationResult<string> {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`,
    };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      ok: false,
      error: "Password must include at least one letter and one number.",
    };
  }
  if (password !== confirmPassword) {
    return { ok: false, error: "Passwords do not match." };
  }
  return { ok: true, value: password };
}

function readString(formData: FormData, field: string): string {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

export function parseLoginForm(
  formData: FormData,
): ValidationResult<{ email: string; password: string }> {
  const email = validateEmail(readString(formData, "email"));
  if (!email.ok) return email;

  const password = readString(formData, "password");
  if (!password) {
    return { ok: false, error: "Enter your password." };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: "Invalid email or password." };
  }

  return { ok: true, value: { email: email.value, password } };
}

export function parseSignupForm(
  formData: FormData,
): ValidationResult<{ name: string; email: string; password: string }> {
  const name = validateName(readString(formData, "name"));
  if (!name.ok) return name;

  const email = validateEmail(readString(formData, "email"));
  if (!email.ok) return email;

  const password = validateNewPassword(
    readString(formData, "password"),
    readString(formData, "confirmPassword"),
  );
  if (!password.ok) return password;

  return {
    ok: true,
    value: {
      name: name.value,
      email: email.value,
      password: password.value,
    },
  };
}

export function parseClaimForm(formData: FormData): ValidationResult<{
  passcode: string;
  name: string;
  email: string;
  password: string;
}> {
  const passcode = readString(formData, "passcode");
  if (!passcode || passcode.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: "Enter your current passcode." };
  }

  const name = validateName(readString(formData, "name"));
  if (!name.ok) return name;

  const email = validateEmail(readString(formData, "email"));
  if (!email.ok) return email;

  const password = validateNewPassword(
    readString(formData, "password"),
    readString(formData, "confirmPassword"),
  );
  if (!password.ok) return password;

  return {
    ok: true,
    value: {
      passcode,
      name: name.value,
      email: email.value,
      password: password.value,
    },
  };
}

export function parseChangePasswordForm(formData: FormData): ValidationResult<{
  currentPassword: string;
  newPassword: string;
}> {
  const currentPassword = readString(formData, "currentPassword");
  if (!currentPassword) {
    return { ok: false, error: "Enter your current password." };
  }
  if (currentPassword.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: "Current password is incorrect." };
  }

  const newPassword = validateNewPassword(
    readString(formData, "newPassword"),
    readString(formData, "confirmPassword"),
  );
  if (!newPassword.ok) return newPassword;

  if (
    currentPassword.normalize("NFKC") === newPassword.value.normalize("NFKC")
  ) {
    return {
      ok: false,
      error: "New password must be different from your current password.",
    };
  }

  return {
    ok: true,
    value: {
      currentPassword,
      newPassword: newPassword.value,
    },
  };
}
