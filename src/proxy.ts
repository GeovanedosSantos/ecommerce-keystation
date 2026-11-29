import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/core/modules/auth/session";

/** Páginas só para visitantes: quem está logado é levado para a loja (ou para o admin). */
const GUEST_ONLY_PATHS = ["/login", "/register", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminApi = pathname.startsWith("/api/admin");
  const isAdminRoute = pathname.startsWith("/admin") || isAdminApi;

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  // Quem já está logado não tem o que fazer no login nem no cadastro.
  if (GUEST_ONLY_PATHS.includes(pathname)) {
    if (!session) return NextResponse.next();
    return NextResponse.redirect(new URL(session.role === "ADMIN" ? "/admin" : "/", request.url));
  }

  if (!session) {
    if (isAdminApi) {
      return NextResponse.json(
        { error: "Autenticação necessária" },
        { status: 401 },
      );
    }

    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isAdminRoute && session.role !== "ADMIN") {
    if (isAdminApi) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/forgot-password",
    "/account/:path*",
    "/checkout/:path*",
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
