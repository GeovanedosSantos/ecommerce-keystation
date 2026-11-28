import type { Role } from "@/generated/prisma/enums";
import { prisma } from "@/infra/prisma";

export type AdminUserListItem = {
    id: string;
    fullName: string;
    email: string;
    role: Role;
    createdAt: string;
    lastLogin: string | null;
    isLocked: boolean;
    orderCount: number;
};

/** Lista os usuários para o painel. Seleciona só campos públicos: nunca o hash da senha. */
export async function listAdminUsers(now = new Date()): Promise<AdminUserListItem[]> {
    const users = await prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            createdAt: true,
            lastLogin: true,
            lockedUntil: true,
            _count: { select: { orders: true } },
        },
    });

    return users.map((user) => ({
        id: user.id,
        fullName: `${user.firstName} ${user.lastName}`.trim(),
        email: user.email,
        role: user.role,
        createdAt: user.createdAt.toISOString(),
        lastLogin: user.lastLogin?.toISOString() ?? null,
        isLocked: user.lockedUntil !== null && user.lockedUntil > now,
        orderCount: user._count.orders,
    }));
}
