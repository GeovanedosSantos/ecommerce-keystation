import { ConflictError, parseOrThrow } from "@/core/errors";
import { prisma } from "@/infra/prisma";
import { stripAccents } from "@/utils/formatter/strip-accents";
import { createGenreSchema } from "./schema";

export type GenreItem = { id: string; name: string };

/** Erro de gênero repetido: carrega o gênero existente para quem chamou poder reaproveitá-lo. */
export class GenreAlreadyExistsError extends ConflictError {
    constructor(readonly existing: GenreItem) {
        super(`O gênero "${existing.name}" já existe`);
    }
}

/**
 * Chave de comparação: só letras e números, sem acento e em minúsculas. Assim "Ação" e "acao",
 * ou "Metroid Vania", "Metroid-Vania" e "Metroidvania", são o mesmo gênero.
 */
const genreKey = (name: string) => stripAccents(name).toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Cria um gênero. O nome é único ignorando maiúsculas, acentos, espaços e pontuação.
 */
export async function createGenre(payload: unknown): Promise<GenreItem> {
    const { name } = parseOrThrow(createGenreSchema, payload);

    // O Postgres não tem `unaccent` habilitado; a lista de gêneros é pequena, então compara aqui.
    const genres = await prisma.genre.findMany({ select: { id: true, name: true } });
    const key = genreKey(name);
    const existing = genres.find((genre) => genreKey(genre.name) === key);

    if (existing) {
        throw new GenreAlreadyExistsError(existing);
    }

    return prisma.genre.create({ data: { name }, select: { id: true, name: true } });
}
