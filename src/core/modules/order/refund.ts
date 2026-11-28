import type { KeyStatus, OrderItemStatus, OrderStatus } from "@/generated/prisma/enums";

/** Política de reembolso (/help/refund): até 7 dias corridos após a compra, com a chave ainda oculta. */
export const REFUND_WINDOW_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export type RefundBlockReason =
    | "ALREADY_REFUNDED"
    | "ORDER_NOT_PAID"
    | "NOT_DELIVERED"
    | "KEY_REVEALED"
    | "WINDOW_EXPIRED";

export function refundDeadline(paidAt: Date): Date {
    return new Date(paidAt.getTime() + REFUND_WINDOW_DAYS * DAY_MS);
}

/** Por que o item não pode ser reembolsado agora, ou `null` se pode. */
export function refundBlockReason({
    orderStatus,
    itemStatus,
    keyStatus,
    paidAt,
    now,
}: {
    orderStatus: OrderStatus;
    itemStatus: OrderItemStatus;
    keyStatus: KeyStatus | null;
    paidAt: Date | null;
    now: Date;
}): RefundBlockReason | null {
    if (itemStatus === "REFUNDED") return "ALREADY_REFUNDED";
    if (orderStatus !== "PAID" || !paidAt) return "ORDER_NOT_PAID";
    if (itemStatus !== "DELIVERED" || !keyStatus) return "NOT_DELIVERED";
    if (keyStatus === "REVEALED") return "KEY_REVEALED";
    if (now > refundDeadline(paidAt)) return "WINDOW_EXPIRED";
    return null;
}

/**
 * Valor a devolver por um item. O `paidPrice` é o preço antes do cupom, e o desconto do cupom
 * fica no pedido: cada item devolve a sua parte do total pago (`paidPrice × total / subtotal`).
 */
export function proportionalRefundCents(
    paidPriceCents: number,
    subtotalCents: number,
    totalCents: number,
): number {
    if (subtotalCents <= 0) return 0;
    return Math.round((paidPriceCents * totalCents) / subtotalCents);
}

/**
 * Valor devolvido ao reembolsar um item agora. Se ele é o último jogo ainda entregue, leva o
 * resto do total pago, para a soma dos reembolsos bater com o total sem erro de arredondamento.
 */
export function refundAmountCents({
    paidPriceCents,
    subtotalCents,
    totalCents,
    isLastDelivered,
    alreadyRefundedCents,
}: {
    paidPriceCents: number;
    subtotalCents: number;
    totalCents: number;
    isLastDelivered: boolean;
    alreadyRefundedCents: number;
}): number {
    return isLastDelivered
        ? totalCents - alreadyRefundedCents
        : proportionalRefundCents(paidPriceCents, subtotalCents, totalCents);
}
