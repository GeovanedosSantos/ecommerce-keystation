import { Suspense } from "react";
import type { Metadata } from "next";
import { AccountContent } from "./AccountContent";
import { getCurrentAccountProfile } from "./data";

export const metadata: Metadata = {
  title: "Minha Conta | KeyStation",
  description: "Gerencie seus dados de perfil, pedidos e segurança no KeyStation.",
};

async function AccountLoader() {
  const profile = await getCurrentAccountProfile();
  return <AccountContent profile={profile} />;
}

export default function AccountPage() {
  return (
    <Suspense fallback={null}>
      <AccountLoader />
    </Suspense>
  );
}
