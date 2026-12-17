export function returnPath(input: string | null) {
  if (!input) return "/reader";
  let decoded = input;
  try {
    for (let n = 0; n < 5; n++) {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
  } catch {
    return "/reader";
  }
  if (
    !decoded.startsWith("/") ||
    decoded.startsWith("//") ||
    /[\\\u0000-\u0020]/.test(decoded) ||
    decoded.includes("://")
  )
    return "/reader";
  return input;
}
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly fields?: Record<string, string>,
    public readonly current?: unknown,
  ) {
    super(message);
  }
}
let csrfToken: string | undefined;
export async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (
    method !== "GET" &&
    ![
      "auth/register",
      "auth/login",
      "auth/staff-login",
      "auth/verification/resend",
      "auth/verify-email",
      "auth/password-reset/request",
      "auth/password-reset/confirm",
    ].includes(path)
  ) {
    if (!csrfToken) {
      const me = await fetch("/api/me", { cache: "no-store" });
      if (me.ok) csrfToken = (await me.json()).csrfToken;
    }
    if (csrfToken) headers["X-CSRF-Token"] = csrfToken;
  }
  const multipart = typeof FormData !== "undefined" && body instanceof FormData;
  if (method !== "GET" && !multipart)
    headers["Content-Type"] = "application/json";
  const res = await fetch("/api/" + path, {
    method,
    headers,
    body:
      body === undefined
        ? undefined
        : multipart
          ? (body as FormData)
          : JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const details = await res.json().catch(() => ({}));
    throw new ApiError(
      path.startsWith("client/releases") || path.startsWith("admin/") || path.startsWith("staff/")
        ? (details.code === 'step_up_required' ? 'Verify MFA again before continuing.' : details.code === 'category_in_use' ? details.message : res.status === 409 ? 'This record has changed or the action is unavailable. Reload and check its current status.' : details.message ?? "Request failed. Please retry.")
        : res.status === 401
          ? "Please sign in again."
          : res.status === 403
            ? "This action is unavailable. Accounts with staff access or company membership should contact support."
            : res.status === 429
              ? "Too many requests. Please wait and retry."
              : "The request failed. Check your details and try again.",
      res.status,
      details.code,
      details.fields,
      details.current,
    );
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  const data = JSON.parse(text);
  if (data?.csrfToken) csrfToken = data.csrfToken;
  return data;
}
