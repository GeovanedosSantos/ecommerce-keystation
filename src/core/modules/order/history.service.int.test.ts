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
import { listUserKeys, listUserOrders } from "./history.service";
import { payOrder, revealKey, RESERVATION_MINUTES } from "./order.service";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

/** Compra paga de um jogo para o usuário; devolve o id do pedido. */
async function paidOrder(userId: string, title: string, price = 50) {
    const variantId = await createStockedGame(title, price, 1);
    const orderId = await createPendingOrder(userId, [variantId]);
    await payOrder(userId, orderId, randomUUID(), pixPayment());
    return orderId;
}

describe("listUserOrders", () => {
    it("lista só os pedidos do usuário, do mais recente ao mais antigo, com itens e forma de pagamento", async () => {
        const user = await createUser();
        const first = await paidOrder(user.id, "Hades");
        const second = await createPendingOrder(user.id, [await createStockedGame("Celeste", 30, 1)]);
        const stranger = await createUser();
        await paidOrder(stranger.id, "Outro jogo");

        const orders = await listUserOrders(user.id);

        expect(orders.map(({ id }) => id)).toEqual([second, first]);
        expect(orders[0]).toMatchObject({ status: "PENDING", paymentMethod: null, totalCents: 3000 });
        expect(orders[1]).toMatchObject({ status: "PAID", paymentMethod: "pix", totalCents: 5000 });
        expect(orders[1]?.items).toEqual([
            expect.objectContaining({ title: "Hades", paidPriceCents: 5000 }),
        ]);
    });

    it("mostra como cancelado o pedido pendente que passou do prazo de pagamento", async () => {
        const user = await createUser();
        await createPendingOrder(user.id, [await createStockedGame("Hades", 50, 1)]);
        const later = new Date(Date.now() + (RESERVATION_MINUTES + 1) * 60 * 1000);

        const [order] = await listUserOrders(user.id, later);

        expect(order?.status).toBe("CANCELED");
    });
});

describe("listUserKeys", () => {
    it("lista só as chaves compradas pelo usuário e não expõe o código das ocultas", async () => {
        const user = await createUser();
        await paidOrder(user.id, "Hades");
        await paidOrder(user.id, "Celeste");
        await createPendingOrder(user.id, [await createStockedGame("Reservado", 20, 1)]);
        await paidOrder((await createUser()).id, "De outro usuário");

        const celesteKey = (await listUserKeys(user.id)).find((key) => key.title === "Celeste");
        const revealed = await revealKey(user.id, celesteKey!.id);

        const keys = await listUserKeys(user.id);

        expect(keys.map(({ title }) => title).sort()).toEqual(["Celeste", "Hades"]);
        expect(keys.find((key) => key.title === "Hades")).toMatchObject({ revealed: false, keyCode: null });
        expect(keys.find((key) => key.title === "Celeste")).toMatchObject({
            revealed: true,
            keyCode: revealed.ok ? revealed.keyCode : "",
        });
    });
});
