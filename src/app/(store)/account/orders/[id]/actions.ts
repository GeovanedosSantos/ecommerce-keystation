"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { UnauthorizedError } from "@/core/errors";
import { requireSession } from "@/core/modules/auth/rbac";
import type { RefundBlockReason } from "@/core/modules/order/refund";
import { refundOrderItem } from "@/core/modules/order/refund.service";

export type RefundItemActionResult = { ok: true; refundedCents: number } | { ok: false; message: string };

const BLOCK_MESSAGE: Record<RefundBlockReason | "NOT_FOUND", string> = {
  NOT_FOUND: "Item não encontrado nos seus pedidos.",
  ALREADY_REFUNDED: "Este jogo já foi reembolsado.",
  ORDER_NOT_PAID: "Só é possível reembolsar pedidos pagos.",
  NOT_DELIVERED: "Este jogo ainda não foi entregue.",
  KEY_REVEALED: "A chave já foi revelada, então o reembolso não está disponível.",
  WINDOW_EXPIRED: "O prazo de 7 dias para reembolso terminou.",
};

export async function refundItemAction(orderId: string, orderItemId: string): Promise<RefundItemActionResult> {
  let userId: string;
  try {
    ({ userId } = await requireSession());
  } catch (error) {
    if (error instanceof UnauthorizedError) redirect("/login");
    throw error;
  }

  const result = await refundOrderItem(userId, orderItemId);
  if (!result.ok) return { ok: false, message: BLOCK_MESSAGE[result.error] };

  // O status do pedido aparece na lista, e a chave devolvida sai do cofre.
  revalidatePath(`/account/orders/${orderId}`);
  revalidatePath("/account/orders");
  revalidatePath("/account/vault");
  return { ok: true, refundedCents: result.refundedCents };
}
