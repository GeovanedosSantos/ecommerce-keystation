import { prisma } from "@/infra/prisma";

export type AdminPlatformListItem = {
    id: string;
    name: string;
    hasSystemRequirements: boolean;
    variantCount: number;
};

/** Lista as plataformas com quantas variants (jogos) usam cada uma. */
export async function listPlatformsWithUsage(): Promise<AdminPlatformListItem[]> {
    const platforms = await prisma.platform.findMany({
        orderBy: { name: "asc" },
        include: { _count: { select: { variants: true } } },
    });

    return platforms.map(({ _count, ...platform }) => ({
        ...platform,
        variantCount: _count.variants,
    }));
}
