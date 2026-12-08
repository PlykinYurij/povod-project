import { isTemplateCatalog } from "./catalog-validation";
import { isPublicCatalogPath } from "./catalog-path";
import { isServiceRequestReceipt } from "./service-request-validation";
import { isProjectPublicationRequest } from "./publication-request-validation";
import {
  isAdminRequestPath,
  isAdminRequestPublishPath,
  isAdminRequestStatusPath,
  isAdminProjectUnpublishPath,
  isAdminProjectPublishPath,
  isAdminProjectResumePath,
  assistedProjectMethod,
} from "./admin-request-path";
import { isPrivatePhotoImagePath, isPrivatePhotoPath } from "./photo-path";
import { validPhotoResponse } from "./photo-validation";
import { guestPublicationKind } from "./guest-publication-path";
import { trustedApiOrigin } from "./api-origin";
import { rsvpDashboardOperation } from "./rsvp-dashboard-path";
import { isRsvpDashboard } from "./rsvp-dashboard-validation";
import {
  isResumeReceipt,
  isUnpublishReceipt,
} from "./publication-lifecycle-validation";
import {
  isGuestPublication,
  isPublicationReceipt,
  isRsvpReceipt,
} from "./guest-publication-validation";

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly fields: readonly { path: string; code: string }[] = [],
    readonly retryAfter?: number,
  ) {
    super(code);
    this.name = "ApiRequestError";
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  return response.json().catch(() => undefined);
}

export function responseError(
  response: Response,
  body: unknown,
): ApiRequestError {
  const details = isObject(body) && isObject(body.error) ? body.error : {};
  const code =
    typeof details.code === "string" ? details.code : "SERVICE_UNAVAILABLE";
  const fields = Array.isArray(details.fields)
    ? details.fields.filter(
        (field): field is { path: string; code: string } =>
          isObject(field) &&
          typeof field.path === "string" &&
          typeof field.code === "string",
      )
    : [];
  const retry = Number(response.headers.get("Retry-After"));
  return new ApiRequestError(
    response.status,
    code,
    fields,
    Number.isFinite(retry) && retry > 0 ? retry : undefined,
  );
}

let browserBootstrap: Promise<string> | undefined;
async function browserCsrf(): Promise<string> {
  // Share only an in-flight browser bootstrap; never a server request's cookies/token.
  if (!browserBootstrap)
    browserBootstrap = (async () => {
      const response = await fetch(`${trustedApiOrigin()}/api/v1/auth/csrf`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = await readJson(response);
      if (!response.ok) throw responseError(response, body);
      if (!isObject(body) || typeof body.csrfToken !== "string")
        throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
      return body.csrfToken;
    })();
  try {
    return await browserBootstrap;
  } finally {
    browserBootstrap = undefined;
  }
}

function allowedProjectMethods(path: string): readonly string[] | undefined {
  if (path === "/api/v1/projects") return ["GET", "POST"];
  const resource =
    /^\/api\/v1\/projects\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}(\/draft|\/publication-request)?$/i.exec(
      path,
    );
  if (!resource) return undefined;
  return resource[1]?.toLowerCase() === "/draft" ? ["PATCH"] : ["GET"];
}

/** Orval fetch mutator. Only fixed API paths can receive credentials. */
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const publicCatalog = isPublicCatalogPath(path);
  const projectMethods = allowedProjectMethods(path);
  const adminAccess = path === "/api/v1/admin/access";
  const adminRequest = isAdminRequestPath(path);
  const adminRequestStatus = isAdminRequestStatusPath(path);
  const adminPublish = isAdminRequestPublishPath(path);
  const adminUnpublish = isAdminProjectUnpublishPath(path);
  const directPublish = isAdminProjectPublishPath(path);
  const adminResume = isAdminProjectResumePath(path);
  const assistedMethod = assistedProjectMethod(path);
  const photo = isPrivatePhotoPath(path);
  const photoImage = isPrivatePhotoImagePath(path);
  const guest = guestPublicationKind(path);
  const publicRequest = path === "/api/v1/service-requests";
  const privateRequest = path === "/api/v1/publication-requests";
  const rsvpDashboard = rsvpDashboardOperation(path);
  if (
    (!path.startsWith("/api/v1/auth/") &&
      path !== "/health" &&
      !publicCatalog &&
      !projectMethods &&
      !adminAccess &&
      !adminRequest &&
      !adminRequestStatus &&
      !adminPublish &&
      !adminUnpublish &&
      !directPublish &&
      !adminResume &&
      !assistedMethod &&
      !photo &&
      !photoImage &&
      !guest &&
      !rsvpDashboard &&
      !publicRequest &&
      !privateRequest) ||
    path.includes("..") ||
    path.includes("\\")
  )
    throw new Error("Untrusted API path");
  const method = (options.method ?? "GET").toUpperCase();
  if (privateRequest && method !== "POST")
    throw new Error("Publication request only supports POST");
  if (publicRequest && method !== "POST")
    throw new Error("Public service request only supports POST");
  if ((adminAccess || adminRequest) && method !== "GET")
    throw new Error("Admin access is read-only");
  if (
    rsvpDashboard &&
    method !== (rsvpDashboard === "delete" ? "DELETE" : "GET")
  )
    throw new Error("Unsupported RSVP dashboard method");
  if (adminRequestStatus && method !== "PATCH")
    throw new Error("Unsupported request status method");
  if ((adminPublish || directPublish) && method !== "POST")
    throw new Error("Publish only supports POST");
  if (adminUnpublish && method !== "POST")
    throw new Error("Unpublish only supports POST");
  if (adminResume && method !== "POST")
    throw new Error("Resume only supports POST");
  const guestSubmit =
    guest === "rsvp" && method === "POST" && typeof window !== "undefined";
  if (guest && method !== "GET" && !guestSubmit)
    throw new Error("Guest publication is read-only");
  if (assistedMethod && method !== assistedMethod)
    throw new Error("Unsupported assisted project method");
  if (photo && method !== "GET" && method !== "POST")
    throw new Error("Unsupported photo method");
  if (photoImage && method !== "GET")
    throw new Error("Unsupported image method");
  if (projectMethods && !projectMethods.includes(method))
    throw new Error("Unsupported project method");
  const headers = new Headers(options.headers);
  const publicEndpoint = publicCatalog || publicRequest || guest !== undefined;
  if (publicEndpoint) {
    if (
      publicCatalog &&
      options.method &&
      options.method.toUpperCase() !== "GET"
    )
      throw new Error("Public catalog is read-only");
    headers.delete("Cookie");
    headers.delete("Authorization");
    headers.delete("X-CSRF-Token");
  }
  const mutation =
    !!options.method && !["GET", "HEAD"].includes(options.method.toUpperCase());
  if (photo && method === "POST") {
    if (!(options.body instanceof FormData))
      throw new Error("Photos require FormData");
    // The browser supplies the boundary for the actual FormData body.
    headers.delete("Content-Type");
  } else if (mutation && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  if (
    options.method &&
    !["GET", "HEAD"].includes(options.method.toUpperCase()) &&
    !publicRequest &&
    !guestSubmit &&
    !headers.has("X-CSRF-Token")
  ) {
    if (typeof window === "undefined")
      throw new Error(
        "Server mutations require explicit request-scoped CSRF context",
      );
    headers.set("X-CSRF-Token", await browserCsrf());
  }
  const response = await fetch(
    guestSubmit
      ? "/rsvp"
      : trustedApiOrigin(!!guest && typeof window === "undefined") + path,
    {
      ...options,
      headers,
      body: mutation && options.body === undefined ? "{}" : options.body,
      credentials: publicEndpoint ? "omit" : "include",
      redirect: guest ? "error" : options.redirect,
      cache: "no-store",
    },
  );
  if ((photoImage || guest === "cover") && response.ok) {
    const image = await response.blob();
    if (
      image.type !== "image/webp" ||
      image.size === 0 ||
      image.size > 15 * 1024 * 1024
    )
      throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
    return image as T;
  }
  if (rsvpDashboard === "export" && response.ok) {
    const workbook = await response.blob();
    if (
      workbook.type !==
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      workbook.size === 0 ||
      workbook.size > 1024 * 1024
    )
      throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
    return workbook as T;
  }
  const body = await readJson(response);
  if (!response.ok) throw responseError(response, body);
  if (rsvpDashboard === "delete" && response.status !== 204)
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (rsvpDashboard === "list" && !isRsvpDashboard(body))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (guest === "page" && !isGuestPublication(body))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (guestSubmit && !isRsvpReceipt(body))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (adminPublish && !isPublicationReceipt(body))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (adminUnpublish && !isUnpublishReceipt(body))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (adminResume && !isResumeReceipt(body))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (photo && !validPhotoResponse(body, method === "GET"))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if ((publicRequest || privateRequest) && !isServiceRequestReceipt(body))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (
    path.toLowerCase().endsWith("/publication-request") &&
    !isProjectPublicationRequest(body)
  )
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (adminAccess && (!isObject(body) || body.role !== "ADMIN"))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (publicCatalog && !isTemplateCatalog(body))
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (response.status !== 204 && body === undefined)
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (
    [
      "/api/v1/auth/session",
      "/api/v1/auth/login",
      "/api/v1/auth/register/confirm",
    ].includes(path) &&
    (!isObject(body) ||
      !isObject(body.user) ||
      typeof body.user.id !== "string" ||
      typeof body.user.email !== "string" ||
      (body.user.userName !== null && typeof body.user.userName !== "string"))
  )
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  if (
    ["/api/v1/auth/register", "/api/v1/auth/register/resend"].includes(path) &&
    (!isObject(body) ||
      typeof body.registrationId !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
        body.registrationId,
      ) ||
      typeof body.expiresAt !== "string" ||
      !Number.isFinite(Date.parse(body.expiresAt)))
  )
    throw new ApiRequestError(503, "SERVICE_UNAVAILABLE");
  // Success shape is generated from the server-owned OpenAPI contract.
  return body as T;
}

export type ErrorType<_Error> = ApiRequestError;
