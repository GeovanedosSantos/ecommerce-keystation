import { z } from "zod";
import { fullNameSchema, passwordRules } from "@/core/modules/auth/auth.schemas";

/**
 * Edição de "Meus Dados". O nome é sempre enviado; a troca de senha é opcional:
 * com "Nova senha" e "Confirmar" vazios, a senha atual é mantida.
 */
export const updateAccountSchema = z
    .object({
        fullName: fullNameSchema,
        currentPassword: z.string(),
        newPassword: z.string(),
        confirmPassword: z.string(),
    })
    .superRefine((data, ctx) => {
        if (!data.newPassword && !data.confirmPassword) return;

        if (!data.currentPassword) {
            ctx.addIssue({
                code: "custom",
                path: ["currentPassword"],
                message: "Informe sua senha atual para trocá-la.",
            });
        }

        // Uma mensagem por vez no campo: a primeira regra de senha que falhar.
        const rules = passwordRules.safeParse(data.newPassword);
        if (!data.newPassword) {
            ctx.addIssue({ code: "custom", path: ["newPassword"], message: "Informe a nova senha." });
        } else if (!rules.success) {
            ctx.addIssue({
                code: "custom",
                path: ["newPassword"],
                message: rules.error.issues[0]?.message ?? "Senha inválida.",
            });
        }

        if (rules.success && data.newPassword === data.currentPassword) {
            ctx.addIssue({
                code: "custom",
                path: ["newPassword"],
                message: "A nova senha deve ser diferente da atual.",
            });
        }

        if (data.newPassword !== data.confirmPassword) {
            ctx.addIssue({
                code: "custom",
                path: ["confirmPassword"],
                message: "As senhas não conferem.",
            });
        }
    })
    .transform(({ fullName, currentPassword, newPassword }) => ({
        fullName,
        passwordChange: newPassword ? { currentPassword, newPassword } : null,
    }));

export type UpdateAccountInput = z.input<typeof updateAccountSchema>;
