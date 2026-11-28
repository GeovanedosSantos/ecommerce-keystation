import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { listAdminUsers } from "@/core/modules/user/service";
import { UsersContent } from "./UsersContent";

export const metadata: Metadata = {
  title: "Usuários | Administração | KeyStation",
  description: "Usuários cadastrados na KeyStation.",
};

async function UsersLoader() {
  await connection();
  const users = await listAdminUsers();
  return <UsersContent users={users} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={null}>
      <UsersLoader />
    </Suspense>
  );
}
