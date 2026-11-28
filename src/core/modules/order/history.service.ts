import { z } from "zod";
import type { OrderItemStatus, OrderStatus } from "@/generated/prisma/enums";
import { prisma } from "@/infra/prisma";
import { toCents } from "@/core/modules/cart/pricing";
import { expireStaleOrders } from "./expiration";
import {
    refundAmountCents,
    refundBlockReason,
    refundDeadline,
    type RefundBlockReason,
} from "./refund";
import type { PaymentMethod } from "./schema";

export type UserOrderItem = {
    id: string;
    title: string;
    slug: string;
    platform: string;
    coverPath: string | null;
    paidPriceCents: number;
};

export type UserOrder = {
    id: string;
    number: string;
    status: OrderStatus;
    /** ISO 8601: a lista é passada para Client Components. */
    createdAt: string;
    subtotalCents: number;
    discountCents: number;
    totalCents: number;
    couponCode: string | null;
    /** Forma do pagamento aprovado; `null` enquanto o pedido não foi pago. */
    paymentMethod: PaymentMethod | null;
    items: UserOrderItem[];
};

export type UserOrderDetailItem = UserOrderItem & {
    status: OrderItemStatus;
    keyRevealed: boolean;
    refundedCents: number | null;
    refundedAt: string | null;
    /** `null` quando o jogo pode ser reembolsado agora. */
    refundBlock: RefundBlockReason | null;
    /** Quanto volta se o reembolso for pedido agora (mesma conta do `refundOrderItem`). */
    refundEstimateCents: number | null;
};

export type UserOrderDetail = Omit<UserOrder, "items"> & {
    paidAt: string | null;
    /** Último instante para pedir reembolso (só em pedidos pagos). */
    refundDeadline: string | null;
    refundedCents: number;
    items: UserOrderDetailItem[];
};

export type UserKey = {
    id: string;
    title: string;
    slug: string;
    platform: string;
    coverPath: string | null;
    orderNumber: string;
    purchasedAt: string;
    revealed: boolean;
    /** Só vem preenchido depois de revelada: a chave oculta nunca sai do servidor. */
    keyCode: string | null;
};

const PAYMENT_METHODS: readonly string[] = ["card", "pix", "boleto"] satisfies PaymentMethod[];

const isPaymentMethod = (method: string | null | undefined): method is PaymentMethod =>
    method != null && PAYMENT_METHODS.includes(method);

const variantSummarySelect = {
    product: { select: { title: true, slug: true, coverPath: true } },
    platform: { select: { name: true } },
} as const;

const orderInclude = {
    items: { orderBy: { id: "asc" }, include: { variant: { select: variantSummarySelect } } },
    payments: {
        where: { status: "SUCCEEDED" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { method: true },
    },
} as const;

type OrderWithItems = Awaited<
    ReturnType<typeof prisma.order.findMany<{ include: typeof orderInclude }>>
>[number];

function toUserOrder(order: OrderWithItems): UserOrder {
    const method = order.payments[0]?.method;
    return {
        id: order.id,
        number: order.number,
        status: order.status,
        createdAt: order.createdAt.toISOString(),
        subtotalCents: toCents(order.subtotal),
        discountCents: toCents(order.discountAmount),
        totalCents: toCents(order.total),
        couponCode: order.couponCode,
        paymentMethod: isPaymentMethod(method) ? method : null,
        items: order.items.map((item) => ({
            id: item.id,
            title: item.variant.product.title,
            slug: item.variant.product.slug,
            platform: item.variant.platform.name,
            coverPath: item.variant.product.coverPath,
            paidPriceCents: toCents(item.paidPrice),
        })),
    };
}

/**
 * Pedidos do usuário, do mais recente ao mais antigo. Antes cancela os PENDING vencidos,
 * para a lista não mostrar como "Pendente" um pedido que já não pode ser pago.
 */
export async function listUserOrders(userId: string, now: Date = new Date()): Promise<UserOrder[]> {
    await expireStaleOrders(now);

    const orders = await prisma.order.findMany({
        where: { userId },
        // Desempate pelo id (UUIDv7, cresce com o tempo) para pedidos no mesmo milissegundo.
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: orderInclude,
    });

    return orders.map(toUserOrder);
}

/**
 * Um pedido do usuário com o estado de cada jogo e se ele pode ser reembolsado agora.
 * `null` se o id for inválido ou o pedido não for dele.
 */
export async function getUserOrderDetail(
    userId: string,
    orderId: string,
    now: Date = new Date(),
): Promise<UserOrderDetail | null> {
    if (!z.uuid().safeParse(orderId).success) return null;
    await expireStaleOrders(now);

    const order = await prisma.order.findFirst({
        where: { id: orderId, userId },
        include: {
            ...orderInclude,
            items: { ...orderInclude.items, include: { ...orderInclude.items.include, key: { select: { status: true } } } },
        },
    });
    if (!order) return null;

    const base = toUserOrder(order);
    const deliveredCount = order.items.filter((item) => item.status === "DELIVERED").length;
    const alreadyRefundedCents = order.items.reduce(
        (sum, item) => sum + (item.refundedAmount ? toCents(item.refundedAmount) : 0),
        0,
    );

    const items = order.items.map((item, index) => ({
        ...base.items[index]!,
        status: item.status,
        keyRevealed: item.key?.status === "REVEALED",
        refundedCents: item.refundedAmount ? toCents(item.refundedAmount) : null,
        refundedAt: item.refundedAt?.toISOString() ?? null,
        refundBlock: refundBlockReason({
            orderStatus: order.status,
            itemStatus: item.status,
            keyStatus: item.key?.status ?? null,
            paidAt: order.paidAt,
            now,
        }),
        refundEstimateCents:
            item.status === "DELIVERED"
                ? refundAmountCents({
                      paidPriceCents: base.items[index]!.paidPriceCents,
                      subtotalCents: base.subtotalCents,
                      totalCents: base.totalCents,
                      isLastDelivered: deliveredCount === 1,
                      alreadyRefundedCents,
                  })
                : null,
    }));

    return {
        ...base,
        paidAt: order.paidAt?.toISOString() ?? null,
        refundDeadline: order.paidAt ? refundDeadline(order.paidAt).toISOString() : null,
        refundedCents: items.reduce((sum, item) => sum + (item.refundedCents ?? 0), 0),
        items,
    };
}

/** Chaves já compradas (vendidas ou reveladas), da compra mais recente à mais antiga. */
export async function listUserKeys(userId: string): Promise<UserKey[]> {
    const keys = await prisma.key.findMany({
        where: { status: { in: ["SOLD", "REVEALED"] }, orderItem: { order: { userId } } },
        orderBy: [{ soldAt: "desc" }, { id: "asc" }],
        select: {
            id: true,
            status: true,
            keyCode: true,
            soldAt: true,
            variant: { select: variantSummarySelect },
            orderItem: { select: { order: { select: { number: true, paidAt: true, createdAt: true } } } },
        },
    });

    return keys.map((key) => {
        const order = key.orderItem?.order;
        const revealed = key.status === "REVEALED";
        return {
            id: key.id,
            title: key.variant.product.title,
            slug: key.variant.product.slug,
            platform: key.variant.platform.name,
            coverPath: key.variant.product.coverPath,
            orderNumber: order?.number ?? "",
            purchasedAt: (key.soldAt ?? order?.paidAt ?? order?.createdAt ?? new Date(0)).toISOString(),
            revealed,
            keyCode: revealed ? key.keyCode : null,
        };
    });
}
