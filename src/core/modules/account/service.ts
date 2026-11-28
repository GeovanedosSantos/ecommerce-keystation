import { NotFoundError, parseOrThrow, UnprocessableEntityError } from "@/core/errors";
import { splitFullName } from "@/core/modules/auth/full-name";
import { hashPassword, verifyPassword } from "@/core/modules/auth/password";
import { prisma } from "@/infra/prisma";
import { updateAccountSchema } from "./schema";

export type AccountProfile = {
    fullName: string;
    email: string;
    /** ISO 8601: o perfil é passado para Client Components. */
    createdAt: string;
};

/** A senha atual informada para trocar a senha não confere. */
export class InvalidCurrentPasswordError extends UnprocessableEntityError {
    constructor() {
        super("Senha atual incorreta.");
    }
}

const accountNotFound = () => new NotFoundError("Conta não encontrada");

const profileSelect = { firstName: true, lastName: true, email: true, createdAt: true } as const;

function toProfile(user: { firstName: string; lastName: string; email: string; createdAt: Date }): AccountProfile {
    return {
        fullName: `${user.firstName} ${user.lastName}`.trim(),
        email: user.email,
        createdAt: user.createdAt.toISOString(),
    };
}

export async function getAccountProfile(userId: string): Promise<AccountProfile> {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
    if (!user) throw accountNotFound();
    return toProfile(user);
}

/**
 * Atualiza o nome e, se pedido, a senha. A senha só muda com a senha atual correta;
 * se ela estiver errada, nada é gravado (nem o nome).
 */
export async function updateAccountProfile(userId: string, payload: unknown): Promise<AccountProfile> {
    const { fullName, passwordChange } = parseOrThrow(updateAccountSchema, payload);

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
    if (!user) throw accountNotFound();

    let passwordHash: string | undefined;
    if (passwordChange) {
        const matches = await verifyPassword(passwordChange.currentPassword, user.passwordHash);
        if (!matches) throw new InvalidCurrentPasswordError();
        passwordHash = await hashPassword(passwordChange.newPassword);
    }

    const updated = await prisma.user.update({
        where: { id: userId },
        data: { ...splitFullName(fullName), passwordHash },
        select: profileSelect,
    });

    return toProfile(updated);
}
