"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, Headphones, KeyRound, Undo2 } from "lucide-react";
import { PageContainer } from "@/components/ui/PageContainer/PageContainer";
import type { AccountProfile } from "@/core/modules/account/service";
import type { UserOrderDetail, UserOrderDetailItem } from "@/core/modules/order/history.service";
import { REFUND_WINDOW_DAYS, type RefundBlockReason } from "@/core/modules/order/refund";
import { formatCents } from "@/utils/formatter/price";
import { AccountSidebar } from "../../AccountSidebar";
import {
  PAYMENT_LABEL,
  STATUS_CLASS,
  STATUS_GROUP,
  STATUS_LABEL,
  formatDate,
  formatDateTime,
  pluralGames,
} from "../order-labels";
import { refundItemAction } from "./actions";
import styles from "../orders.module.css";

/** Por que o botão de reembolso não aparece, em linguagem do cliente. */
const BLOCK_HINT: Partial<Record<RefundBlockReason, string>> = {
  KEY_REVEALED: "Chave revelada: reembolso indisponível. Problema na ativação? Fale com o suporte.",
  WINDOW_EXPIRED: `O prazo de ${REFUND_WINDOW_DAYS} dias para reembolso terminou.`,
};

function ItemRefund({ orderId, item }: { orderId: string; item: UserOrderDetailItem }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (item.status === "REFUNDED") {
    return (
      <span className={styles.itemRefunded}>
        <CheckCircle2 size={14} />
        Reembolsado {item.refundedCents !== null && formatCents(item.refundedCents)}
        {item.refundedAt && ` em ${formatDate(item.refundedAt)}`}
      </span>
    );
  }

  if (item.refundBlock) {
    const hint = BLOCK_HINT[item.refundBlock];
    return hint ? <span className={styles.itemHint}>{hint}</span> : null;
  }

  function handleRefund() {
    setError(null);
    startTransition(async () => {
      const result = await refundItemAction(orderId, item.id);
      if (!result.ok) {
        setError(result.message);
        setConfirming(false);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className={styles.refundBox}>
      {confirming ? (
        <>
          <span className={styles.refundQuestion}>
            Reembolsar {item.title}? Você recebe{" "}
            <strong>{formatCents(item.refundEstimateCents ?? 0)}</strong> e a chave sai do seu cofre.
          </span>
          <div className={styles.refundActions}>
            <button type="button" className={styles.refundCancelBtn} onClick={() => setConfirming(false)} disabled={isPending}>
              Voltar
            </button>
            <button type="button" className={styles.refundConfirmBtn} onClick={handleRefund} disabled={isPending}>
              {isPending ? "Reembolsando..." : "Confirmar reembolso"}
            </button>
          </div>
        </>
      ) : (
        <button type="button" className={styles.refundBtn} onClick={() => setConfirming(true)}>
          <Undo2 size={14} />
          Pedir reembolso
        </button>
      )}
      {error && (
        <span className={styles.refundError} role="alert">
          <AlertCircle size={14} /> {error}
        </span>
      )}
    </div>
  );
}

export function OrderDetailContent({ profile, order }: { profile: AccountProfile; order: UserOrderDetail }) {
  const group = STATUS_GROUP[order.status];
  const hasRefundableItem = order.items.some((item) => item.refundBlock === null);

  return (
    <PageContainer>
      <div className={styles.ordersPage}>
        <nav aria-label="Navegação estrutural" className={styles.breadcrumb}>
          <Link href="/">Início</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <Link href="/account/orders">Meus Pedidos</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>{order.number}</span>
        </nav>

        <div className={styles.headerBlock}>
          <h1 className={styles.title}>Pedido {order.number}</h1>
          <p className={styles.subtitle}>
            Feito em {formatDateTime(order.createdAt)} · {pluralGames(order.items.length)}
          </p>
        </div>

        <div className={styles.grid}>
          <AccountSidebar profile={profile} active="orders" />

          <main className={styles.mainPanel}>
            <Link href="/account/orders" className={styles.backLink}>
              <ArrowLeft size={16} />
              Voltar para Meus Pedidos
            </Link>

            <div className={styles.detailsCard}>
              <div className={styles.detailsHeader}>
                <h2 className={styles.detailsTitle}>Jogos do pedido</h2>
                <span className={`${styles.statusBadge} ${STATUS_CLASS[group]}`}>{STATUS_LABEL[group]}</span>
              </div>

              <ul className={styles.detailsItemsList}>
                {order.items.map((item) => (
                  <li key={item.id} className={styles.detailItemRow}>
                    <div className={styles.detailItemLeft}>
                      <div className={styles.detailItemThumb}>
                        <Image
                          src={item.coverPath ?? "/globe.svg"}
                          alt=""
                          fill
                          sizes="72px"
                          className={styles.detailItemThumbImg}
                        />
                      </div>
                      <div className={styles.detailItemInfo}>
                        <Link href={`/products/${item.slug}`} className={styles.detailItemTitle}>
                          {item.title}
                        </Link>
                        <span className={styles.detailItemSub}>
                          {item.platform} · {item.keyRevealed ? "Chave revelada" : "Chave digital"}
                        </span>
                        <ItemRefund orderId={order.id} item={item} />
                      </div>
                    </div>

                    <span className={styles.detailItemPrice}>{formatCents(item.paidPriceCents)}</span>
                  </li>
                ))}
              </ul>

              <dl className={styles.summaryList}>
                <div>
                  <dt>Subtotal</dt>
                  <dd>{formatCents(order.subtotalCents)}</dd>
                </div>
                {order.discountCents > 0 && (
                  <div>
                    <dt>Desconto{order.couponCode ? ` (cupom ${order.couponCode})` : ""}</dt>
                    <dd>- {formatCents(order.discountCents)}</dd>
                  </div>
                )}
                <div className={styles.summaryTotal}>
                  <dt>{group === "pending" ? "Total a pagar" : "Total pago"}</dt>
                  <dd>{formatCents(order.totalCents)}</dd>
                </div>
                {order.refundedCents > 0 && (
                  <div>
                    <dt>Reembolsado</dt>
                    <dd className={styles.summaryRefunded}>{formatCents(order.refundedCents)}</dd>
                  </div>
                )}
                {order.paymentMethod && (
                  <div>
                    <dt>Pagamento</dt>
                    <dd>
                      {PAYMENT_LABEL[order.paymentMethod]}
                      {order.paidAt && ` · ${formatDateTime(order.paidAt)}`}
                    </dd>
                  </div>
                )}
              </dl>

              {hasRefundableItem && order.refundDeadline && (
                <p className={styles.refundNote}>
                  Você pode pedir reembolso dos jogos com a chave ainda oculta até{" "}
                  {formatDateTime(order.refundDeadline)}.{" "}
                  <Link href="/help/refund">Política de reembolso</Link>
                </p>
              )}

              <div className={styles.detailsFooter}>
                {group === "approved" && (
                  <Link href="/account/vault" className={styles.accessVaultBtn}>
                    <KeyRound size={16} />
                    <span>Acessar Minhas Chaves</span>
                  </Link>
                )}
                {group === "pending" && (
                  <Link href={`/checkout/payment/${order.id}`} className={styles.accessVaultBtn}>
                    <CreditCard size={16} />
                    <span>Concluir pagamento</span>
                  </Link>
                )}
                <Link href="/support" className={styles.secondaryBtn}>
                  <Headphones size={16} />
                  <span>Falar com o suporte</span>
                </Link>
              </div>
            </div>
          </main>
        </div>
      </div>
    </PageContainer>
  );
}
