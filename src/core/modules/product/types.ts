import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { Category, ProductStatus } from "@/generated/prisma/enums";
import type { systemRequirementsSchema, updateProductSchema } from "./schema";

export type AdminProductVariantItem = {
    id: string;
    platformId: string;
    platformName: string;
    price: number;
    status: ProductStatus;
    releaseDate: string;
    availableKeys: number;
    totalKeys: number;
};

export type AdminProductListItem = {
    id: string;
    title: string;
    slug: string;
    category: Category;
    developer: string | null;
    coverPath: string | null;
    genres: { id: string; name: string }[];
    variants: AdminProductVariantItem[];
};

export type AdminProductDetail = {
    id: string;
    title: string;
    slug: string;
    category: Category;
    description: string;
    developer: string | null;
    publisher: string | null;
    coverPath: string | null;
    trailerYoutubeId: string | null;
    systemRequirements: SystemRequirements | null;
    baseProductId: string | null;
    genres: { id: string; name: string }[];
    gallery: { path: string; position: number }[];
    variants: (AdminProductVariantItem & {
        keyStats: { available: number; reserved: number; sold: number };
    })[];
};

export type CatalogOptions = {
    genres: { id: string; name: string }[];
    platforms: { id: string; name: string; hasSystemRequirements: boolean }[];
    baseGames: { id: string; title: string; slug: string }[];
};

export type SystemRequirements = z.infer<typeof systemRequirementsSchema>;

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const variantWithPlatformInclude = {
    platform: { select: { id: true, name: true, hasSystemRequirements: true } },
} satisfies Prisma.ProductVariantInclude;

export const productWithVariantsInclude = {
    variants: { include: variantWithPlatformInclude },
    genres: true,
    gallery: { orderBy: { position: "asc" } },
} satisfies Prisma.ProductInclude;

/** Vitrine: só variants publicadas. Preço, promoção e estoque vêm de `getVariantsAvailability`. */
export const publishedProductInclude = {
    ...productWithVariantsInclude,
    variants: {
        where: { status: ProductStatus.PUBLISHED },
        orderBy: { platform: { name: "asc" } },
        include: variantWithPlatformInclude,
    },
} satisfies Prisma.ProductInclude;

export type VariantWithPlatform = Prisma.ProductVariantGetPayload<{
    include: typeof variantWithPlatformInclude;
}>;

export type ProductWithVariants = Prisma.ProductGetPayload<{
    include: typeof productWithVariantsInclude;
}>;

export type PublishedProduct = Prisma.ProductGetPayload<{
    include: typeof publishedProductInclude;
}>;

/**
 * Dados de uma variant que mudam a cada acesso. `discountPercent` é o maior desconto entre
 * as promoções ativas agora (ou `null`); `inStock` é `false` sem chaves disponíveis (esgotada).
 */
export type VariantAvailability = {
    variantId: string;
    price: Prisma.Decimal;
    discountPercent: number | null;
    inStock: boolean;
};

/** Card de produto da mesma família (edição, DLC ou jogo base). O preço das variants vem de `getVariantsAvailability`. */
export const familySelect = {
    id: true,
    slug: true,
    title: true,
    category: true,
    coverPath: true,
    developer: true,
    variants: {
        where: { status: ProductStatus.PUBLISHED },
        orderBy: { platform: { name: "asc" } },
        select: { id: true, platform: { select: { id: true, name: true } } },
    },
} satisfies Prisma.ProductSelect;

export type FamilyProduct = Prisma.ProductGetPayload<{ select: typeof familySelect }>;
