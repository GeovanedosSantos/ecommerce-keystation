import { describe, expect, it } from "vitest";
import { proportionalRefundCents, refundAmountCents, refundBlockReason, refundDeadline } from "./refund";

const paidAt = new Date("2026-11-20T12:00:00Z");
const eligible = {
    orderStatus: "PAID",
    itemStatus: "DELIVERED",
    keyStatus: "SOLD",
    paidAt,
    now: new Date("2026-11-21T12:00:00Z"),
} as const;

describe("refundBlockReason", () => {
    it("libera item entregue, com a chave oculta, dentro do prazo (inclusive no último instante)", () => {
        expect(refundBlockReason(eligible)).toBeNull();
        expect(refundBlockReason({ ...eligible, now: refundDeadline(paidAt) })).toBeNull();
    });

    it.each([
        ["ALREADY_REFUNDED", { itemStatus: "REFUNDED" }],
        ["ORDER_NOT_PAID", { orderStatus: "PENDING", paidAt: null }],
        ["NOT_DELIVERED", { itemStatus: "PENDING" }],
        ["KEY_REVEALED", { keyStatus: "REVEALED" }],
        ["WINDOW_EXPIRED", { now: new Date(refundDeadline(paidAt).getTime() + 1) }],
    ] as const)("bloqueia com %s", (reason, override) => {
        expect(refundBlockReason({ ...eligible, ...override })).toBe(reason);
    });
});

describe("proportionalRefundCents", () => {
    it("devolve o preço cheio sem cupom e a parte proporcional com cupom", () => {
        expect(proportionalRefundCents(5000, 8000, 8000)).toBe(5000);
        // Cupom de R$ 20 num pedido de R$ 80: o item de R$ 50 devolve 50 × 60/80 = R$ 37,50.
        expect(proportionalRefundCents(5000, 8000, 6000)).toBe(3750);
    });

    it("não divide por zero num pedido de subtotal zero", () => {
        expect(proportionalRefundCents(0, 0, 0)).toBe(0);
    });
});

describe("refundAmountCents", () => {
    it("o último jogo entregue leva o resto do total, sem perder centavos no arredondamento", () => {
        const order = { subtotalCents: 8000, totalCents: 5999 };
        expect(refundAmountCents({ ...order, paidPriceCents: 5000, isLastDelivered: false, alreadyRefundedCents: 0 })).toBe(3749);
        expect(refundAmountCents({ ...order, paidPriceCents: 3000, isLastDelivered: true, alreadyRefundedCents: 3749 })).toBe(2250);
    });
});
