import type { PromotionStatus } from "@/core/modules/promotion/service";
import styles from "../admin.module.css";

export const PROMOTION_STATUS: Record<PromotionStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Ativa", className: styles.statusApproved },
  SCHEDULED: { label: "Agendada", className: styles.statusPending },
  ENDED: { label: "Encerrada", className: styles.statusCanceled },
  DISABLED: { label: "Desativada", className: styles.statusDanger },
};
