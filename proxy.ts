import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const ANY_AUTH_PREFIXES = ["/report", "/volunteer", "/heat"];
const LOADER_OR_ABOVE_PREFIXES = ["/driver", "/daily-collection"];
const MANAGER_OR_ADMIN_PREFIXES = ["/fleet", "/hub", "/marketplace", "/team"];
const SUPER_ADMIN_ONLY_PREFIXES = ["/admin"];

function matchesPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function getHomeForRole(role: string): string {
  if (role === "SUPER_ADMIN" || role === "ADMIN") {
    return "/admin";
  }
  if (role === "MANAGER") {
    return "/fleet";
  }
  if (role === "LOADER" || role === "DRIVER") {
    return "/driver";
  }
  return "/report";
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isLoginPage = pathname === "/login";
  const isAnyAuthPage = matchesPrefix(pathname, ANY_AUTH_PREFIXES);
  const isLoaderPage = matchesPrefix(pathname, LOADER_OR_ABOVE_PREFIXES);
  const isManagerPage = matchesPrefix(pathname, MANAGER_OR_ADMIN_PREFIXES);
  const isSuperAdminPage = matchesPrefix(pathname, SUPER_ADMIN_ONLY_PREFIXES);
  const isProtectedApi =
    (pathname.startsWith("/api/piles") && request.method !== "GET") ||
    (pathname.startsWith("/api/heat-points") && request.method !== "GET") ||
    pathname.startsWith("/api/upload") ||
    pathname.startsWith("/api/gemini") ||
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/daily-collections");

  if (
    !isLoginPage &&
    !isAnyAuthPage &&
    !isLoaderPage &&
    !isManagerPage &&
    !isSuperAdminPage &&
    !isProtectedApi
  ) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (isLoginPage) {
    if (token) {
      const userRole = String(token.role || "CITIZEN");
      return NextResponse.redirect(
        new URL(getHomeForRole(userRole), request.url)
      );
    }
    return NextResponse.next();
  }

  if (!token) {
    if (isProtectedApi) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in first." },
        { status: 401 }
      );
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const role = String(token.role || "CITIZEN");
  const isSuperAdmin = role === "SUPER_ADMIN" || role === "ADMIN";
  const isManager = role === "MANAGER";
  const isLoader = role === "LOADER" || role === "DRIVER";

  if (pathname.startsWith("/api/admin") && !isSuperAdmin && !isManager) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isSuperAdminPage && !isSuperAdmin) {
    const dest = new URL(getHomeForRole(role), request.url);
    dest.searchParams.set("access", "restricted");
    return NextResponse.redirect(dest);
  }

  if (isManagerPage && !isSuperAdmin && !isManager) {
    const dest = new URL(getHomeForRole(role), request.url);
    dest.searchParams.set("access", "restricted");
    return NextResponse.redirect(dest);
  }

  if (isLoaderPage && !isSuperAdmin && !isManager && !isLoader) {
    const dest = new URL(getHomeForRole(role), request.url);
    dest.searchParams.set("access", "restricted");
    return NextResponse.redirect(dest);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/admin/:path*",
    "/report/:path*",
    "/volunteer/:path*",
    "/heat/:path*",
    "/fleet/:path*",
    "/driver/:path*",
    "/daily-collection/:path*",
    "/hub/:path*",
    "/marketplace/:path*",
    "/team/:path*",
    "/api/admin/:path*",
    "/api/daily-collections/:path*",
    "/api/piles/:path*",
    "/api/heat-points/:path*",
    "/api/upload/:path*",
    "/api/gemini/:path*",
  ],
};
