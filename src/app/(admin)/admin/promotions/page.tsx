import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronRight, Percent } from "lucide-react";
import { listPromotions } from "@/core/modules/promotion/service";
import { formatDateTime } from "../format";
import { PROMOTION_STATUS } from "./status";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Promoções | Administração | KeyStation",
  description: "Promoções cadastradas na KeyStation.",
};

async function PromotionsLoader() {
  await connection();
  const promotions = await listPromotions();

  if (promotions.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Percent size={36} />
        <p>Nenhuma promoção cadastrada.</p>
      </div>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.adminTable}>
        <thead>
          <tr>
            <th>Promoção</th>
            <th>Período</th>
            <th>Jogos</th>
            <th>Status</th>
            <th aria-label="Ações" />
          </tr>
        </thead>
        <tbody>
          {promotions.map((promotion) => {
            const status = PROMOTION_STATUS[promotion.status];
            const href = `/admin/promotions/${promotion.id}`;
            return (
              <tr key={promotion.id}>
                <td>
                  <div className={styles.gameCellInfo}>
                    <Link href={href} className={styles.gameTitleLink}>
                      {promotion.name}
                    </Link>
                    {promotion.description && (
                      <span className={styles.gameMetaSub}>{promotion.description}</span>
                    )}
                  </div>
                </td>
                <td>
                  {formatDateTime(promotion.startsAt)}
                  <br />
                  <span className={styles.gameMetaSub}>até {formatDateTime(promotion.endsAt)}</span>
                </td>
                <td>{promotion.itemCount}</td>
                <td>
                  <span className={`${styles.statusBadge} ${status.className}`}>{status.label}</span>
                </td>
                <td>
                  <Link href={href} className={styles.viewAllLink}>
                    Ver jogos <ChevronRight size={14} />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminPromotionsPage() {
  return (
    <div className={styles.contentArea}>
      <div className={styles.sectionHeader}>
        <div className={styles.headerTextGroup}>
          <span className={styles.sectionBadge}>ADMINISTRAÇÃO / MARKETING</span>
          <h1 className={styles.sectionTitle}>Promoções</h1>
          <p className={styles.sectionSubtitle}>
            Clique numa promoção para ver os jogos e os descontos. Na loja vale o maior desconto
            ativo de cada variante.
          </p>
        </div>
      </div>

      <div className={styles.recentOrdersCard}>
        <Suspense fallback={null}>
          <PromotionsLoader />
        </Suspense>
      </div>
    </div>
  );
}
