import type { Metadata } from "next";
import { TicketsContent } from "./TicketsContent";

export const metadata: Metadata = {
  title: "Tickets | Administração | KeyStation",
  description: "Atendimento e tickets de suporte da KeyStation.",
};

export default function AdminTicketsPage() {
  return <TicketsContent />;
}
