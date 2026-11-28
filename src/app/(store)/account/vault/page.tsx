import { Suspense } from "react";
import type { Metadata } from "next";
import { listUserKeys } from "@/core/modules/order/history.service";
import { getCurrentAccountProfile } from "../data";
import { VaultMyKeys } from "./VaultMyKeys";

export const metadata: Metadata = {
  title: "Minhas Chaves (Cofre) | KeyStation",
  description: "Seus jogos, chaves protegidas e prontas para a próxima aventura no KeyStation.",
};

async function VaultLoader() {
  const profile = await getCurrentAccountProfile();
  const keys = await listUserKeys(profile.userId);
  return <VaultMyKeys profile={profile} keys={keys} />;
}

export default function VaultPage() {
  return (
    <Suspense fallback={null}>
      <VaultLoader />
    </Suspense>
  );
}
