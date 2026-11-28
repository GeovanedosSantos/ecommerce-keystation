"use server";

import { redirect } from "next/navigation";
import { UnauthorizedError } from "@/core/errors";
import { requireSession } from "@/core/modules/auth/rbac";
import { revealKey } from "@/core/modules/order/order.service";

export type RevealKeyActionResult = { ok: true; keyCode: string } | { ok: false; message: string };

export async function revealKeyAction(keyId: string): Promise<RevealKeyActionResult> {
  let userId: string;
  try {
    ({ userId } = await requireSession());
  } catch (error) {
    if (error instanceof UnauthorizedError) redirect("/login");
    throw error;
  }

  const result = await revealKey(userId, keyId);
  if (result.ok) return result;

  return {
    ok: false,
    message:
      result.error === "NOT_FOUND"
        ? "Chave não encontrada na sua conta."
        : "Esta chave ainda não está disponível para revelar.",
  };
}
