import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { NotFoundError, ValidationError } from "@/core/errors";
import { hashPassword, verifyPassword } from "@/core/modules/auth/password";
import { prisma } from "@/infra/prisma";
import { resetDatabase } from "@/test/db";
import { InvalidCurrentPasswordError, updateAccountProfile } from "./service";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

const CURRENT_PASSWORD = "senhaAntiga1";

async function createUser() {
    return prisma.user.create({
        data: {
            email: `${randomUUID()}@teste.com`,
            passwordHash: await hashPassword(CURRENT_PASSWORD),
            firstName: "Maria",
            lastName: "Silva",
        },
    });
}

const noPasswordChange = { currentPassword: "", newPassword: "", confirmPassword: "" };

describe("updateAccountProfile", () => {
    it("atualiza o nome, dividindo em nome e sobrenome, sem mexer na senha", async () => {
        const user = await createUser();

        const profile = await updateAccountProfile(user.id, {
            ...noPasswordChange,
            fullName: "  Maria   da Silva Souza ",
        });

        const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        expect(profile.fullName).toBe("Maria da Silva Souza");
        expect(saved).toMatchObject({ firstName: "Maria", lastName: "da Silva Souza" });
        expect(saved.passwordHash).toBe(user.passwordHash);
    });

    it("troca a senha quando a senha atual confere", async () => {
        const user = await createUser();

        await updateAccountProfile(user.id, {
            fullName: "Maria Silva",
            currentPassword: CURRENT_PASSWORD,
            newPassword: "senhaNova2",
            confirmPassword: "senhaNova2",
        });

        const { passwordHash } = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        expect(await verifyPassword("senhaNova2", passwordHash)).toBe(true);
    });

    it("com a senha atual errada, não grava nem a senha nem o nome", async () => {
        const user = await createUser();

        const error = await updateAccountProfile(user.id, {
            fullName: "Outro Nome",
            currentPassword: "senhaErrada9",
            newPassword: "senhaNova2",
            confirmPassword: "senhaNova2",
        }).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(InvalidCurrentPasswordError);
        const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        expect(saved).toMatchObject({ firstName: "Maria", lastName: "Silva", passwordHash: user.passwordHash });
    });

    it("recusa payload inválido antes de consultar o banco", async () => {
        const user = await createUser();

        const error = await updateAccountProfile(user.id, { ...noPasswordChange, fullName: "Maria" }).catch(
            (e: unknown) => e,
        );

        expect(error).toBeInstanceOf(ValidationError);
        expect((error as ValidationError).zodError.issues[0]?.path).toEqual(["fullName"]);
        expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).firstName).toBe("Maria");
    });

    it("recusa usuário inexistente", async () => {
        await expect(
            updateAccountProfile(randomUUID(), { ...noPasswordChange, fullName: "Maria Silva" }),
        ).rejects.toBeInstanceOf(NotFoundError);
    });
});
