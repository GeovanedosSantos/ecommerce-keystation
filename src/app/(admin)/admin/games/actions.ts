"use server";

import { revalidatePath, updateTag } from "next/cache";
import { CATALOG_FACETS_TAG } from "@/app/(store)/catalog/data";
import { productCacheTag } from "@/app/(store)/products/[slug]/data";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  UnprocessableEntityError,
  ValidationError,
} from "@/core/errors";
import { requireAdmin } from "@/core/modules/auth/rbac";
import { parseKeyBatch } from "@/core/modules/key/schema";
import { allocateKeysBatch, type AllocateKeysBatchResult } from "@/core/modules/key/service";
import { createGenre, GenreAlreadyExistsError, type GenreItem } from "@/core/modules/genre/service";
import {
  createProduct,
  createVariant,
  deleteProduct,
  getAdminProductBySlug,
  listFamilySlugs,
  updateProduct,
  updateVariant,
} from "@/core/modules/product/service";
import type { ProductWithVariants, SystemRequirements } from "@/core/modules/product/types";
import type { Category, ProductStatus } from "@/generated/prisma/enums";

export type ActionFailure = {
  ok: false;
  message: string;
  fieldErrors?: Record<string, string>;
};

export type SaveGameVariantInput = {
  id?: string;
  platformId: string;
  price: number;
  status: ProductStatus;
  releaseDate: string;
  /** Chaves enviadas junto com uma variant nova (as já salvas usam `allocateKeysBatchAction`). */
  rawKeys?: string;
};

export type SaveGameInput = {
  category: Category;
  title: string;
  slug?: string;
  description: string;
  developer?: string | null;
  publisher?: string | null;
  coverPath?: string | null;
  trailerYoutubeId?: string | null;
  systemRequirements?: SystemRequirements | null;
  baseProductId?: string | null;
  genreIds: string[];
  gallery: { path: string; position: number }[];
  variants: SaveGameVariantInput[];
};

export type CreateGameActionResult = { ok: true; slug: string } | ActionFailure;

export type UpdateGameActionResult =
  | {
      ok: true;
      slug: string;
      /** Variants criadas nesta edição, para o formulário passar a tratá-las como salvas. */
      createdVariants: { id: string; platformId: string; availableKeys: number }[];
    }
  | ActionFailure;

export type DeleteGameActionResult = { ok: true } | ActionFailure;

export type CreateGenreActionResult =
  | { ok: true; genre: GenreItem; existed: boolean }
  | ActionFailure;

export type AllocateKeysActionResult =
  | ({ ok: true } & AllocateKeysBatchResult)
  | ActionFailure;

function mapActionError(error: unknown): ActionFailure {
  if (error instanceof ValidationError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.zodError.issues) {
      const key = issue.path.join(".") || "form";
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    const firstMessage = error.zodError.issues[0]?.message ?? error.message;
    return { ok: false, message: firstMessage, fieldErrors };
  }

  if (
    error instanceof ConflictError ||
    error instanceof NotFoundError ||
    error instanceof UnprocessableEntityError ||
    error instanceof UnauthorizedError ||
    error instanceof ForbiddenError
  ) {
    return { ok: false, message: error.message };
  }

  return { ok: false, message: "Erro inesperado ao processar a operação." };
}

function revalidateCatalogAndAdmin(slug?: string, previousSlug?: string) {
  updateTag(CATALOG_FACETS_TAG);
  revalidatePath("/admin/games");
  if (slug) {
    updateTag(productCacheTag(slug));
    revalidatePath(`/admin/games/${slug}/edit`);
  }
  if (previousSlug && previousSlug !== slug) {
    updateTag(productCacheTag(previousSlug));
    revalidatePath(`/admin/games/${previousSlug}/edit`);
  }
  revalidatePath("/catalog");
  revalidatePath("/");
}

/** As páginas da mesma família (jogo base, edições e DLCs) mostram este produto nos cards. */
async function revalidateFamily(
  product: Pick<ProductWithVariants, "id" | "category" | "baseProductId">,
) {
  for (const slug of await listFamilySlugs(product)) {
    updateTag(productCacheTag(slug));
  }
}

/** Campos do produto em comum entre criação e edição, já normalizados. */
function toProductPayload(input: SaveGameInput) {
  return {
    category: input.category,
    title: input.title,
    description: input.description,
    developer: input.developer?.trim() || null,
    publisher: input.publisher?.trim() || null,
    coverPath: input.coverPath?.trim() || null,
    trailerYoutubeId: input.trailerYoutubeId?.trim() || null,
    systemRequirements: input.systemRequirements ?? null,
    baseProductId: input.category === "GAME" ? null : input.baseProductId || null,
    genreIds: input.genreIds,
    gallery: input.gallery,
  };
}

const toVariantPayload = ({ platformId, price, status, releaseDate }: SaveGameVariantInput) => ({
  platformId,
  price,
  status,
  releaseDate,
});

/** Aloca as chaves de uma variant recém-criada e devolve quantas ficaram disponíveis. */
async function allocateRawKeys(variantId: string, rawKeys: string | undefined): Promise<number> {
  const uniqueKeys = rawKeys ? parseKeyBatch(rawKeys).uniqueKeys : [];
  if (uniqueKeys.length === 0) return 0;
  const { totalAvailable } = await allocateKeysBatch({ variantId, keys: uniqueKeys });
  return totalAvailable;
}

export async function createAdminGameAction(
  input: SaveGameInput,
): Promise<CreateGameActionResult> {
  try {
    await requireAdmin();

    const product = await createProduct({
      ...toProductPayload(input),
      slug: input.slug?.trim() ? input.slug.trim() : undefined,
      variants: input.variants.map(toVariantPayload),
    });

    for (const variant of input.variants) {
      const created = product.variants.find((v) => v.platformId === variant.platformId);
      if (created) {
        await allocateRawKeys(created.id, variant.rawKeys);
      }
    }

    revalidateCatalogAndAdmin(product.slug);
    await revalidateFamily(product);

    return { ok: true, slug: product.slug };
  } catch (error) {
    return mapActionError(error);
  }
}

export async function updateAdminGameAction(
  currentSlug: string,
  input: SaveGameInput,
): Promise<UpdateGameActionResult> {
  try {
    await requireAdmin();

    const updated = await updateProduct(currentSlug, {
      ...toProductPayload(input),
      slug: input.slug?.trim() ? input.slug.trim() : currentSlug,
    });

    const createdVariants: { id: string; platformId: string; availableKeys: number }[] = [];
    for (const variant of input.variants) {
      if (variant.id) {
        const { price, status, releaseDate } = variant;
        await updateVariant(updated.slug, variant.id, { price, status, releaseDate });
      } else {
        const created = await createVariant(updated.slug, toVariantPayload(variant));
        const availableKeys = await allocateRawKeys(created.id, variant.rawKeys);
        createdVariants.push({ id: created.id, platformId: created.platformId, availableKeys });
      }
    }

    revalidateCatalogAndAdmin(updated.slug, currentSlug);
    await revalidateFamily(updated);

    return { ok: true, slug: updated.slug, createdVariants };
  } catch (error) {
    return mapActionError(error);
  }
}

export async function createGenreAction(name: string): Promise<CreateGenreActionResult> {
  try {
    await requireAdmin();
    const genre = await createGenre({ name });
    updateTag(CATALOG_FACETS_TAG);
    return { ok: true, genre, existed: false };
  } catch (error) {
    if (error instanceof GenreAlreadyExistsError) {
      return { ok: true, genre: error.existing, existed: true };
    }
    return mapActionError(error);
  }
}

export async function deleteAdminGameAction(
  slug: string,
): Promise<DeleteGameActionResult> {
  try {
    await requireAdmin();
    await deleteProduct(slug);
    revalidateCatalogAndAdmin(slug);
    return { ok: true };
  } catch (error) {
    return mapActionError(error);
  }
}

/** Publica ou oculta o jogo em todas as plataformas. O status de cada uma fica no formulário de edição. */
export async function toggleProductStatusAction(
  slug: string,
  nextStatus: ProductStatus,
): Promise<{ ok: true } | ActionFailure> {
  try {
    await requireAdmin();
    const product = await getAdminProductBySlug(slug);
    for (const variant of product.variants) {
      await updateVariant(slug, variant.id, { status: nextStatus });
    }
    revalidateCatalogAndAdmin(slug);
    await revalidateFamily(product);
    return { ok: true };
  } catch (error) {
    return mapActionError(error);
  }
}

export async function allocateKeysBatchAction(
  variantId: string,
  rawKeys: string,
): Promise<AllocateKeysActionResult> {
  try {
    await requireAdmin();
    const { uniqueKeys, internalDuplicates } = parseKeyBatch(rawKeys);
    const result = await allocateKeysBatch({
      variantId,
      keys: uniqueKeys,
    });

    revalidateCatalogAndAdmin();

    return {
      ok: true,
      insertedCount: result.insertedCount,
      duplicateKeys: [...internalDuplicates, ...result.duplicateKeys],
      totalAvailable: result.totalAvailable,
    };
  } catch (error) {
    return mapActionError(error);
  }
}
