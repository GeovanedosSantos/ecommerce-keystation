import { redirect } from "next/navigation";
import { NotFoundError } from "@/core/errors";
import { getAccountProfile, type AccountProfile } from "@/core/modules/account/service";
import { getSession } from "@/infra/session-cookie";

export type CurrentAccount = AccountProfile & { userId: string };

/** Perfil de quem está logado. Sem sessão (ou com a conta apagada), vai para o login. */
export async function getCurrentAccountProfile(): Promise<CurrentAccount> {
  const session = await getSession();
  if (!session) redirect("/login");

  try {
    return { userId: session.userId, ...(await getAccountProfile(session.userId)) };
  } catch (error) {
    if (error instanceof NotFoundError) redirect("/login");
    throw error;
  }
}
