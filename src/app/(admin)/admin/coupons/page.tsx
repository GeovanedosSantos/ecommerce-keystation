import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { TicketPercent } from "lucide-react";
import { listCoupons, type AdminCouponListItem } from "@/core/modules/coupon/service";
import { formatDate } from "../format";
import { formatReais } from "@/utils/formatter/price";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Cupons | Administração | KeyStation",
  description: "Cupons de desconto cadastrados na KeyStation.",
};

function formatDiscount(coupon: AdminCouponListItem): string {
  return coupon.discountType === "PERCENTAGE"
    ? `${coupon.discountValue}%`
    : formatReais(coupon.discountValue);
}

function formatPeriod({ startsAt, endsAt }: AdminCouponListItem): string {
  if (!startsAt && !endsAt) return "Sem prazo";
  if (!endsAt) return `A partir de ${formatDate(startsAt!)}`;
  if (!startsAt) return `Até ${formatDate(endsAt)}`;
  return `${formatDate(startsAt)} a ${formatDate(endsAt)}`;
}

async function CouponsLoader() {
  await connection();
  const coupons = await listCoupons();

  if (coupons.length === 0) {
    return (
      <div className={styles.emptyState}>
        <TicketPercent size={36} />
        <p>Nenhum cupom cadastrado.</p>
      </div>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.adminTable}>
        <thead>
          <tr>
            <th>Código</th>
            <th>Desconto</th>
            <th>Pedido mínimo</th>
            <th>Usos</th>
            <th>Limite por cliente</th>
            <th>Validade</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {coupons.map((coupon) => (
            <tr key={coupon.id}>
              <td className={styles.orderId}>{coupon.code}</td>
              <td>{formatDiscount(coupon)}</td>
              <td>{coupon.minOrderAmount === null ? "—" : formatReais(coupon.minOrderAmount)}</td>
              <td>
                {coupon.usedCount}
                {coupon.maxUses !== null && ` / ${coupon.maxUses}`}
              </td>
              <td>{coupon.maxUsesPerUser ?? "Ilimitado"}</td>
              <td>{formatPeriod(coupon)}</td>
              <td>
                <span
                  className={`${styles.statusBadge} ${
                    coupon.isActive ? styles.statusApproved : styles.statusCanceled
                  }`}
                >
                  {coupon.isActive ? "Ativo" : "Inativo"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminCouponsPage() {
  return (
    <div className={styles.contentArea}>
      <div className={styles.sectionHeader}>
        <div className={styles.headerTextGroup}>
          <span className={styles.sectionBadge}>ADMINISTRAÇÃO / MARKETING</span>
          <h1 className={styles.sectionTitle}>Cupons</h1>
          <p className={styles.sectionSubtitle}>Códigos de desconto aplicados no carrinho.</p>
        </div>
      </div>

      <div className={styles.recentOrdersCard}>
        <Suspense fallback={null}>
          <CouponsLoader />
        </Suspense>
      </div>
    </div>
  );
}
