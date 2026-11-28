import type { UserOrder } from "@/core/modules/order/history.service";
import styles from "./orders.module.css";

export type StatusGroup = "approved" | "pending" | "canceled" | "refunded";

export const STATUS_GROUP: Record<UserOrder["status"], StatusGroup> = {
  PAID: "approved",
  PENDING: "pending",
  PROCESSING: "pending",
  CANCELED: "canceled",
  FAILED: "canceled",
  REFUNDED: "refunded",
};

export const STATUS_LABEL: Record<StatusGroup, string> = {
  approved: "Aprovado",
  pending: "Pendente",
  canceled: "Cancelado",
  refunded: "Reembolsado",
};

export const STATUS_CLASS: Record<StatusGroup, string> = {
  approved: styles.statusApproved,
  pending: styles.statusPending,
  canceled: styles.statusCanceled,
  refunded: styles.statusRefunded,
};

export const PAYMENT_LABEL = { card: "Cartão de crédito", pix: "Pix", boleto: "Boleto" } as const;

// Fuso fixo: o mesmo texto no servidor e no navegador.
const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });
const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFormatter.format(new Date(iso));

export const pluralGames = (count: number) => `${count} ${count === 1 ? "jogo" : "jogos"}`;
