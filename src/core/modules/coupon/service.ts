import type { CouponDiscountType } from "@/generated/prisma/enums";
import { prisma } from "@/infra/prisma";

export type AdminCouponListItem = {
    id: string;
    code: string;
    discountType: CouponDiscountType;
    discountValue: number;
    minOrderAmount: number | null;
    maxUses: number | null;
    maxUsesPerUser: number | null;
    usedCount: number;
    startsAt: string | null;
    endsAt: string | null;
    isActive: boolean;
};

/** Lista os cupons com quantos pedidos já os usaram. */
export async function listCoupons(): Promise<AdminCouponListItem[]> {
    const coupons = await prisma.coupon.findMany({
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { orders: true } } },
    });

    return coupons.map((coupon) => ({
        id: coupon.id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        minOrderAmount: coupon.minOrderAmount === null ? null : Number(coupon.minOrderAmount),
        maxUses: coupon.maxUses,
        maxUsesPerUser: coupon.maxUsesPerUser,
        usedCount: coupon._count.orders,
        startsAt: coupon.startsAt?.toISOString() ?? null,
        endsAt: coupon.endsAt?.toISOString() ?? null,
        isActive: coupon.isActive,
    }));
}
