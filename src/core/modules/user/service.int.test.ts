import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/infra/prisma";
import { resetDatabase } from "@/test/db";
import { listAdminUsers } from "./service";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

const createUser = (data: { lockedUntil?: Date } = {}) =>
    prisma.user.create({
        data: {
            email: `${randomUUID()}@teste.com`,
            passwordHash: "hash-secreto",
            firstName: "Cliente",
            lastName: "Teste",
            ...data,
        },
    });

describe("listAdminUsers", () => {
    it("conta os pedidos, marca o bloqueio vigente e não expõe o hash da senha", async () => {
        const now = new Date("2026-11-28T12:00:00Z");
        const buyer = await createUser({ lockedUntil: new Date("2026-11-28T12:10:00Z") });
        const unlocked = await createUser({ lockedUntil: new Date("2026-11-28T11:00:00Z") });
        await prisma.order.createMany({
            data: ["KS-1", "KS-2"].map((number) => ({
                number,
                userId: buyer.id,
                subtotal: "10.00",
                total: "10.00",
            })),
        });

        const users = await listAdminUsers(now);

        expect(users.find((u) => u.id === buyer.id)).toMatchObject({ orderCount: 2, isLocked: true });
        expect(users.find((u) => u.id === unlocked.id)).toMatchObject({ orderCount: 0, isLocked: false });
        expect(JSON.stringify(users)).not.toContain("hash-secreto");
    });
});
