import { prisma } from "@/infra/prisma";
import { toCents } from "@/core/modules/cart/pricing";
import { refundAmountCents, refundBlockReason, type RefundBlockReason } from "./refund";

export type RefundItemResult =
    | { ok: true; refundedCents: number; orderRefunded: boolean }
    | { ok: false; error: "NOT_FOUND" | RefundBlockReason };

/**
 * Reembolsa um jogo de um pedido pago, se a política permitir (ver `refundBlockReason`).
 * A chave volta ao estoque, o item fica REFUNDED com o valor devolvido e, quando todos os
 * jogos do pedido estiverem reembolsados, o pedido também fica REFUNDED.
 */
export async function refundOrderItem(
    userId: string,
    orderItemId: string,
    now: Date = new Date(),
): Promise<RefundItemResult> {
    return prisma.$transaction(async (tx): Promise<RefundItemResult> => {
        const owner = await tx.orderItem.findFirst({
            where: { id: orderItemId, order: { userId } },
            select: { orderId: true },
        });
        if (!owner) return { ok: false, error: "NOT_FOUND" };

        // Trava o pedido: dois reembolsos do mesmo pedido ao mesmo tempo calculariam o
        // "último item" (que leva o resto do total) com dados desatualizados.
        await tx.$queryRaw`SELECT id FROM "order" WHERE id = ${owner.orderId}::uuid FOR UPDATE`;

        const item = await tx.orderItem.findUniqueOrThrow({
            where: { id: orderItemId },
            select: {
                status: true,
                paidPrice: true,
                key: { select: { id: true, status: true } },
                order: {
                    select: {
                        status: true,
                        paidAt: true,
                        subtotal: true,
                        total: true,
                        items: {
                            where: { id: { not: orderItemId } },
                            select: { status: true, refundedAmount: true },
                        },
                    },
                },
            },
        });
        const { order } = item;

        const blocked = refundBlockReason({
            orderStatus: order.status,
            itemStatus: item.status,
            keyStatus: item.key?.status ?? null,
            paidAt: order.paidAt,
            now,
        });
        if (blocked || !item.key) return { ok: false, error: blocked ?? "NOT_DELIVERED" };

        // Só devolve a chave se ela continuar oculta: a revelação não trava o pedido, então
        // pode ter acontecido depois da leitura acima.
        const released = await tx.key.updateMany({
            where: { id: item.key.id, status: "SOLD" },
            data: { status: "AVAILABLE", orderItemId: null, soldAt: null },
        });
        if (released.count === 0) return { ok: false, error: "KEY_REVEALED" };

        const othersStillDelivered = order.items.some(({ status }) => status === "DELIVERED");
        const refundedCents = refundAmountCents({
            paidPriceCents: toCents(item.paidPrice),
            subtotalCents: toCents(order.subtotal),
            totalCents: toCents(order.total),
            isLastDelivered: !othersStillDelivered,
            alreadyRefundedCents: order.items.reduce(
                (sum, other) => sum + (other.refundedAmount ? toCents(other.refundedAmount) : 0),
                0,
            ),
        });

        await tx.orderItem.update({
            where: { id: orderItemId },
            data: { status: "REFUNDED", refundedAmount: refundedCents / 100, refundedAt: now },
        });

        if (!othersStillDelivered) {
            await tx.order.update({ where: { id: owner.orderId }, data: { status: "REFUNDED" } });
        }

        return { ok: true, refundedCents, orderRefunded: !othersStillDelivered };
    });
}
