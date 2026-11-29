import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/infra/prisma";
import { resetDatabase } from "@/test/db";
import { createProduct, getPublishedFamily, listFamilySlugs } from "./service";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe("getPublishedFamily", () => {
    /** Cria um produto; com `published`, ganha uma variant Steam publicada. */
    async function product(
        title: string,
        category: "GAME" | "DLC" | "SPECIAL_EDITION",
        { baseProductId, published = true }: { baseProductId?: string; published?: boolean } = {},
    ) {
        const steam =
            (await prisma.platform.findUnique({ where: { name: "Steam" } })) ??
            (await prisma.platform.create({ data: { name: "Steam" } }));

        return createProduct({
            category,
            title,
            description: "x",
            baseProductId,
            variants: [
                {
                    platformId: steam.id,
                    price: 99.9,
                    releaseDate: "2026-01-01",
                    status: published ? "PUBLISHED" : "DISABLED",
                },
            ],
        });
    }

    const titles = (editions: { title: string }[]) => editions.map(({ title }) => title);

    it("no jogo base, retorna as edições especiais publicadas em ordem de título", async () => {
        const base = await product("Cyberpunk 2077", "GAME");
        await product("Cyberpunk 2077 Ultimate", "SPECIAL_EDITION", { baseProductId: base.id });
        await product("Cyberpunk 2077 Deluxe", "SPECIAL_EDITION", { baseProductId: base.id });

        expect(titles(await getPublishedFamily(base))).toEqual([
            "Cyberpunk 2077 Deluxe",
            "Cyberpunk 2077 Ultimate",
        ]);
    });

    it("numa edição especial, retorna o jogo base primeiro e as outras edições, sem ela mesma", async () => {
        const base = await product("Cyberpunk 2077", "GAME");
        const ultimate = await product("Cyberpunk 2077 Ultimate", "SPECIAL_EDITION", {
            baseProductId: base.id,
        });
        await product("Cyberpunk 2077 Deluxe", "SPECIAL_EDITION", { baseProductId: base.id });

        expect(titles(await getPublishedFamily(ultimate))).toEqual([
            "Cyberpunk 2077",
            "Cyberpunk 2077 Deluxe",
        ]);
    });

    it("mostra a DLC no jogo base e, na DLC, só o jogo base necessário para ativá-la", async () => {
        const base = await product("Cyberpunk 2077", "GAME");
        await product("Cyberpunk 2077 Ultimate", "SPECIAL_EDITION", { baseProductId: base.id });
        const dlc = await product("Phantom Liberty", "DLC", { baseProductId: base.id });
        await product("Outra DLC", "DLC", { baseProductId: base.id });

        expect(titles(await getPublishedFamily(base))).toEqual([
            "Outra DLC",
            "Phantom Liberty",
            "Cyberpunk 2077 Ultimate",
        ]);
        expect(titles(await getPublishedFamily(dlc))).toEqual(["Cyberpunk 2077"]);
    });

    it("ignora edições sem variant publicada", async () => {
        const base = await product("Cyberpunk 2077", "GAME");
        await product("Cyberpunk 2077 Ultimate", "SPECIAL_EDITION", {
            baseProductId: base.id,
            published: false,
        });

        expect(await getPublishedFamily(base)).toEqual([]);
    });

    it("não mistura edições de outro jogo", async () => {
        const cyberpunk = await product("Cyberpunk 2077", "GAME");
        const witcher = await product("The Witcher 3", "GAME");
        await product("The Witcher 3 GOTY", "SPECIAL_EDITION", { baseProductId: witcher.id });

        expect(await getPublishedFamily(cyberpunk)).toEqual([]);
    });

    it("retorna só os campos usados no card, com as variants publicadas", async () => {
        const base = await product("Cyberpunk 2077", "GAME");
        const ultimate = await product("Cyberpunk 2077 Ultimate", "SPECIAL_EDITION", {
            baseProductId: base.id,
        });

        expect(await getPublishedFamily(base)).toEqual([
            {
                id: ultimate.id,
                slug: ultimate.slug,
                title: "Cyberpunk 2077 Ultimate",
                category: "SPECIAL_EDITION",
                coverPath: null,
                developer: null,
                variants: [
                    {
                        id: ultimate.variants[0].id,
                        platform: { id: ultimate.variants[0].platformId, name: "Steam" },
                    },
                ],
            },
        ]);
    });
});

describe("listFamilySlugs", () => {
    async function product(title: string, category: "GAME" | "DLC" | "SPECIAL_EDITION", baseProductId?: string) {
        return createProduct({ category, title, description: "x", baseProductId });
    }

    it("lista as páginas que mostram o produto, mesmo sem variant publicada", async () => {
        const base = await product("Cyberpunk 2077", "GAME");
        const ultimate = await product("Cyberpunk 2077 Ultimate", "SPECIAL_EDITION", base.id);
        await product("Cyberpunk 2077 Deluxe", "SPECIAL_EDITION", base.id);
        const dlc = await product("Phantom Liberty", "DLC", base.id);

        expect((await listFamilySlugs(ultimate)).sort()).toEqual([
            "cyberpunk-2077",
            "cyberpunk-2077-deluxe",
        ]);
        expect((await listFamilySlugs(base)).sort()).toEqual([
            "cyberpunk-2077-deluxe",
            "cyberpunk-2077-ultimate",
            "phantom-liberty",
        ]);
        expect(await listFamilySlugs(dlc)).toEqual(["cyberpunk-2077"]);
    });
});
