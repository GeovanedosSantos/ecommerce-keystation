import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { NotFoundError } from "@/core/errors";
import { applyPercentDiscount, toCents } from "@/core/modules/cart/pricing";
import { getPromotion } from "@/core/modules/promotion/service";
import { formatDateTime } from "../../format";
import { formatReais } from "@/utils/formatter/price";
import { PROMOTION_STATUS } from "../status";
import styles from "../../admin.module.css";

export const metadata: Metadata = {
  title: "Promoção | Administração | KeyStation",
  description: "Jogos e descontos de uma promoção da KeyStation.",
};

async function PromotionLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connection();

  const promotion = await getPromotion(id).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const status = PROMOTION_STATUS[promotion.status];

  return (
    <>
      <div className={styles.sectionHeader}>
        <div className={styles.headerTextGroup}>
          <span className={styles.sectionBadge}>ADMINISTRAÇÃO / PROMOÇÕES</span>
          <h1 className={styles.sectionTitle}>{promotion.name}</h1>
          <p className={styles.sectionSubtitle}>
            {promotion.description ? `${promotion.description} · ` : ""}
            {formatDateTime(promotion.startsAt)} até {formatDateTime(promotion.endsAt)}
          </p>
        </div>
        <span className={`${styles.statusBadge} ${status.className}`}>{status.label}</span>
      </div>

      <div className={styles.toolbarRow}>
        <Link href="/admin/promotions" className={styles.cancelActionBtn}>
          <ArrowLeft size={14} /> Voltar às promoções
        </Link>
        <span className={styles.filterNote}>{promotion.items.length} jogo(s) nesta promoção</span>
      </div>

      <div className={styles.recentOrdersCard}>
        {promotion.items.length === 0 ? (
          <div className={styles.emptyState}>
            <p>Nenhum jogo nesta promoção.</p>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.adminTable}>
              <thead>
                <tr>
                  <th>Jogo</th>
                  <th>Plataforma</th>
                  <th>Desconto</th>
                  <th>Preço original</th>
                  <th>Preço na promoção</th>
                </tr>
              </thead>
              <tbody>
                {promotion.items.map((item) => (
                  <tr key={item.variantId}>
                    <td>
                      <Link href={`/admin/games/${item.productSlug}/edit`} className={styles.gameTitleLink}>
                        {item.productTitle}
                      </Link>
                    </td>
                    <td>{item.platformName}</td>
                    <td>
                      <strong className={styles.discountText}>-{item.discountPercent}%</strong>
                    </td>
                    <td>{formatReais(item.price)}</td>
                    <td>
                      {formatReais(
                        applyPercentDiscount(toCents(item.price), item.discountPercent) / 100,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default function AdminPromotionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className={styles.contentArea}>
      <Suspense fallback={null}>
        <PromotionLoader params={params} />
      </Suspense>
    </div>
  );
}
