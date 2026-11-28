"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { UnauthorizedError, ValidationError } from "@/core/errors";
import { InvalidCurrentPasswordError, updateAccountProfile } from "@/core/modules/account/service";
import { requireSession } from "@/core/modules/auth/rbac";

export type UpdateAccountState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors: Partial<Record<"fullName" | "currentPassword" | "newPassword" | "confirmPassword", string>>;
  /** Nome a exibir no campo depois do envio (o React limpa o formulário após a action). */
  fullName?: string;
  /** Muda a cada salvamento, para o aviso de sucesso aparecer de novo. */
  savedAt?: number;
};

export async function updateAccountAction(
  _prev: UpdateAccountState,
  formData: FormData,
): Promise<UpdateAccountState> {
  const fullName = String(formData.get("fullName") ?? "");

  let userId: string;
  try {
    ({ userId } = await requireSession());
  } catch (error) {
    if (error instanceof UnauthorizedError) redirect("/login");
    throw error;
  }

  try {
    const profile = await updateAccountProfile(userId, {
      fullName,
      currentPassword: String(formData.get("currentPassword") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    });

    // O nome aparece na barra lateral de todas as páginas da conta.
    revalidatePath("/account", "layout");
    return { status: "success", fieldErrors: {}, fullName: profile.fullName, savedAt: Date.now() };
  } catch (error) {
    if (error instanceof ValidationError) {
      const fieldErrors: UpdateAccountState["fieldErrors"] = {};
      for (const issue of error.zodError.issues) {
        const field = issue.path[0] as keyof UpdateAccountState["fieldErrors"];
        fieldErrors[field] ??= issue.message;
      }
      return { status: "error", message: "Revise os campos destacados.", fieldErrors, fullName };
    }

    if (error instanceof InvalidCurrentPasswordError) {
      return { status: "error", fieldErrors: { currentPassword: error.message }, fullName };
    }

    throw error;
  }
}
