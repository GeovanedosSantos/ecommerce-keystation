import { describe, expect, it } from "vitest";
import { updateAccountSchema } from "./schema";

const base = {
    fullName: "Maria Silva",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
};

const pathsOf = (input: unknown) => {
    const result = updateAccountSchema.safeParse(input);
    return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
};

describe("updateAccountSchema", () => {
    it("com os campos de nova senha vazios, só atualiza o nome", () => {
        expect(updateAccountSchema.parse({ ...base, currentPassword: "qualquer" })).toEqual({
            fullName: "Maria Silva",
            passwordChange: null,
        });
    });

    it("com nova senha válida, devolve a troca de senha", () => {
        const parsed = updateAccountSchema.parse({
            ...base,
            currentPassword: "senhaAntiga1",
            newPassword: "senhaNova2",
            confirmPassword: "senhaNova2",
        });
        expect(parsed.passwordChange).toEqual({ currentPassword: "senhaAntiga1", newPassword: "senhaNova2" });
    });

    it.each([
        ["sem a senha atual", ["currentPassword"], { newPassword: "senhaNova2", confirmPassword: "senhaNova2" }],
        ["com nova senha fraca", ["newPassword"], { currentPassword: "senhaAntiga1", newPassword: "curta1", confirmPassword: "curta1" }],
        ["com nova senha igual à atual", ["newPassword"], { currentPassword: "senhaNova2", newPassword: "senhaNova2", confirmPassword: "senhaNova2" }],
        ["com confirmação diferente", ["confirmPassword"], { currentPassword: "senhaAntiga1", newPassword: "senhaNova2", confirmPassword: "outra" }],
        ["só com a confirmação preenchida", ["newPassword", "confirmPassword"], { currentPassword: "senhaAntiga1", confirmPassword: "senhaNova2" }],
    ])("recusa a troca de senha %s", (_case, paths, override) => {
        expect(pathsOf({ ...base, ...override })).toEqual(paths);
    });
});
