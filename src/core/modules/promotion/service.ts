import { z } from "zod";
import { NotFoundError } from "@/core/errors";
import { prisma } from "@/infra/prisma";

const promotionNotFound = (id: string) => new NotFoundError(`Promoção "${id}" não encontrada`);

export type PromotionStatus = "ACTIVE" | "SCHEDULED" | "ENDED" | "DISABLED";

type PromotionSummary = {
    id: string;
    name: string;
    description: string | null;
    startsAt: string;
    endsAt: string;
    status: PromotionStatus;
};

export type AdminPromotionListItem = PromotionSummary & { itemCount: number };

export type AdminPromotionDetail = PromotionSummary & {
    items: {
        variantId: string;
        productTitle: string;
        productSlug: string;
        platformName: string;
        discountPercent: number;
        price: number;
    }[];
};

export function promotionStatus(
    promotion: { isActive: boolean; startsAt: Date; endsAt: Date },
    now: Date,
): PromotionStatus {
    if (!promotion.isActive) return "DISABLED";
    if (promotion.startsAt > now) return "SCHEDULED";
    if (promotion.endsAt < now) return "ENDED";
    return "ACTIVE";
}

function toSummary(
    promotion: {
        id: string;
        name: string;
        description: string | null;
        startsAt: Date;
        endsAt: Date;
        isActive: boolean;
    },
    now: Date,
): PromotionSummary {
    return {
        id: promotion.id,
        name: promotion.name,
        description: promotion.description,
        startsAt: promotion.startsAt.toISOString(),
        endsAt: promotion.endsAt.toISOString(),
        status: promotionStatus(promotion, now),
    };
}

/** Lista as promoções só com a quantidade de jogos: a lista completa fica no detalhe. */
export async function listPromotions(now = new Date()): Promise<AdminPromotionListItem[]> {
    const promotions = await prisma.promotion.findMany({
        orderBy: { startsAt: "desc" },
        include: { _count: { select: { products: true } } },
    });

    return promotions.map((promotion) => ({
        ...toSummary(promotion, now),
        itemCount: promotion._count.products,
    }));
}

/** Detalhe de uma promoção com os jogos (variants) e o desconto de cada um. */
export async function getPromotion(id: string, now = new Date()): Promise<AdminPromotionDetail> {
    if (!z.uuid().safeParse(id).success) {
        throw promotionNotFound(id);
    }

    const promotion = await prisma.promotion.findUnique({
        where: { id },
        include: {
            products: {
                orderBy: [{ variant: { product: { title: "asc" } } }, { variant: { platform: { name: "asc" } } }],
                include: {
                    variant: {
                        select: {
                            price: true,
                            product: { select: { title: true, slug: true } },
                            platform: { select: { name: true } },
                        },
                    },
                },
            },
        },
    });

    if (!promotion) {
        throw promotionNotFound(id);
    }

    return {
        ...toSummary(promotion, now),
        items: promotion.products.map((item) => ({
            variantId: item.variantId,
            productTitle: item.variant.product.title,
            productSlug: item.variant.product.slug,
            platformName: item.variant.platform.name,
            discountPercent: item.discountPercent,
            price: Number(item.variant.price),
        })),
    };
}
