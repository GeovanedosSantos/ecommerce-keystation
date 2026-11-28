import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/infra/prisma";
import { resetDatabase } from "@/test/db";
import { ValidationError } from "@/core/errors";
import { createGenre, GenreAlreadyExistsError } from "./service";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe("createGenre", () => {
    it("cria o gênero com o nome sem espaços nas pontas", async () => {
        const genre = await createGenre({ name: "  Roguelike " });

        expect(genre.name).toBe("Roguelike");
        expect(await prisma.genre.findUnique({ where: { id: genre.id } })).not.toBeNull();
    });

    it.each([
        ["Roguelike", "ROGUELIKE"],
        ["Ação", "acao"],
        ["Metroidvania", "Metroid Vania"],
        ["Metroid Vania", "metroid-vania"],
    ])(
        "com %j cadastrado, recusa %j e devolve o gênero existente",
        async (existingName, name) => {
            const existing = await createGenre({ name: existingName });

            const error = await createGenre({ name }).catch((e: unknown) => e);

            expect(error).toBeInstanceOf(GenreAlreadyExistsError);
            expect((error as GenreAlreadyExistsError).existing).toEqual(existing);
            expect(await prisma.genre.count()).toBe(1);
        },
    );

    it("recusa nome sem nenhuma letra ou número", async () => {
        const error = await createGenre({ name: "!!! --" }).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(ValidationError);
        expect((error as ValidationError).zodError.issues[0]?.path).toEqual(["name"]);
        expect(await prisma.genre.count()).toBe(0);
    });
});
