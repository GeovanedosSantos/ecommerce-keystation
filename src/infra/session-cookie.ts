import { cookies } from "next/headers";
import { connection } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  createSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/core/modules/auth/session";

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await createSessionToken(payload);
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Sessão da requisição atual. O `connection()` vem antes porque a verificação do JWT
 * (`jwtVerify`) lê a hora atual para checar a expiração: sem ele, o Next acusa
 * "unstable value `new Date()`" ao pré-renderizar (ex: o Header na página de produto).
 */
export async function getSession(): Promise<SessionPayload | null> {
  await connection();
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}