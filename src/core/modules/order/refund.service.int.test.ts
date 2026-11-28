import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/infra/prisma";
import { resetDatabase } from "@/test/db";
import {
    createPendingOrder,
    createStockedGame,
    createUser,
    pixPayment,
} from "@/test/fixtures/order";
import { payOrder, revealKey } from "./order.service";
import { refundOrderItem } from "./refund.service";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

const DAY = 24 * 60 * 60 * 1000;

/** Pedido pago com um jogo de R$ 50 e outro de R$ 30; devolve os itens na ordem dos preços. */
async function paidOrderWithTwoGames() {
    const user = await createUser();
    const hades = await createStockedGame("Hades", 50, 1);
    const celeste = await createStockedGame("Celeste", 30, 1);
    const orderId = await createPendingOrder(user.id, [hades, celeste]);
    await payOrder(user.id, orderId, randomUUID(), pixPayment());

    const items = await prisma.orderItem.findMany({
        where: { orderId },
        orderBy: { paidPrice: "desc" },
        select: { id: true, key: { select: { id: true } } },
    });
    return { user, orderId, items };
}

const itemOf = (id: string) =>
    prisma.orderItem.findUniqueOrThrow({ where: { id }, select: { status: true, refundedAmount: true } });

describe("refundOrderItem", () => {
    it("reembolsa jogo por jogo, devolve a chave ao estoque e fecha o pedido quando todos voltam", async () => {
        const { user, orderId, items } = await paidOrderWithTwoGames();
        const [hades, celeste] = items;
        // Simula um cupom de R$ 20,01: o total pago foi R$ 59,99 de um subtotal de R$ 80.
        await prisma.order.update({ where: { id: orderId }, data: { discountAmount: 20.01, total: 59.99 } });

        const first = await refundOrderItem(user.id, hades!.id);

        expect(first).toEqual({ ok: true, refundedCents: 3749, orderRefunded: false });
        expect(await prisma.key.findUniqueOrThrow({ where: { id: hades!.key!.id } })).toMatchObject({
            status: "AVAILABLE",
            orderItemId: null,
            soldAt: null,
        });
        // A chave devolvida não pertence mais ao cliente: não dá para revelá-la depois.
        expect(await revealKey(user.id, hades!.key!.id)).toEqual({ ok: false, error: "NOT_FOUND" });
        expect((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).status).toBe("PAID");
        // O mesmo jogo não é reembolsado duas vezes.
        expect(await refundOrderItem(user.id, hades!.id)).toEqual({ ok: false, error: "ALREADY_REFUNDED" });

        const last = await refundOrderItem(user.id, celeste!.id);

        // O último item leva o resto: a soma devolvida é exatamente o total pago.
        expect(last).toEqual({ ok: true, refundedCents: 2250, orderRefunded: true });
        expect((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).status).toBe("REFUNDED");
        expect(Number((await itemOf(hades!.id)).refundedAmount) + Number((await itemOf(celeste!.id)).refundedAmount)).toBeCloseTo(59.99);
    });

    it("recusa jogo com a chave revelada sem gravar nada", async () => {
        const { user, items } = await paidOrderWithTwoGames();
        const [hades] = items;
        await revealKey(user.id, hades!.key!.id);

        expect(await refundOrderItem(user.id, hades!.id)).toEqual({ ok: false, error: "KEY_REVEALED" });

        expect(await itemOf(hades!.id)).toEqual({ status: "DELIVERED", refundedAmount: null });
        expect((await prisma.key.findUniqueOrThrow({ where: { id: hades!.key!.id } })).status).toBe("REVEALED");
    });

    it("recusa depois do prazo de 7 dias sem devolver a chave", async () => {
        const { user, items } = await paidOrderWithTwoGames();
        const [hades] = items;

        const result = await refundOrderItem(user.id, hades!.id, new Date(Date.now() + 8 * DAY));

        expect(result).toEqual({ ok: false, error: "WINDOW_EXPIRED" });
        expect((await prisma.key.findUniqueOrThrow({ where: { id: hades!.key!.id } })).status).toBe("SOLD");
    });

    it("não reembolsa item de pedido de outro usuário", async () => {
        const { items } = await paidOrderWithTwoGames();
        const stranger = await createUser();

        expect(await refundOrderItem(stranger.id, items[0]!.id)).toEqual({ ok: false, error: "NOT_FOUND" });
        expect((await itemOf(items[0]!.id)).status).toBe("DELIVERED");
    });
});
