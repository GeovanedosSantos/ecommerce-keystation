"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, ShoppingBag } from "lucide-react";
import { PageContainer } from "@/components/ui/PageContainer/PageContainer";
import type { AccountProfile } from "@/core/modules/account/service";
import type { UserOrder } from "@/core/modules/order/history.service";
import { formatBRL } from "@/app/(store)/checkout/format";
import { AccountSidebar } from "../AccountSidebar";
import {
  STATUS_CLASS,
  STATUS_GROUP,
  STATUS_LABEL,
  formatDate,
  pluralGames,
  type StatusGroup,
} from "./order-labels";
import styles from "./orders.module.css";

function itemSummary(order: UserOrder): string {
  const [first, ...rest] = order.items;
  if (!first) return "Sem itens";
  return rest.length === 0 ? first.title : `${first.title} + ${rest.length}`;
}

export function OrdersContent({ profile, orders }: { profile: AccountProfile; orders: UserOrder[] }) {
  const [statusFilter, setStatusFilter] = useState<StatusGroup | "all">("all");

  const filteredOrders =
    statusFilter === "all" ? orders : orders.filter((o) => STATUS_GROUP[o.status] === statusFilter);

  return (
    <PageContainer>
      <div className={styles.ordersPage}>
        <nav aria-label="Navegação estrutural" className={styles.breadcrumb}>
          <Link href="/">Início</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <Link href="/account">Minha conta</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Meus Pedidos</span>
        </nav>

        <div className={styles.headerBlock}>
          <h1 className={styles.title}>Meus Pedidos</h1>
          <p className={styles.subtitle}>Acompanhe suas compras e acesse os detalhes de cada pedido.</p>
        </div>

        <div className={styles.grid}>
          <AccountSidebar profile={profile} active="orders" />

          <main className={styles.mainPanel}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Histórico de compras</h2>

                {orders.length > 0 && (
                  <select
                    aria-label="Filtrar por status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as StatusGroup | "all")}
                    className={styles.filterSelect}
                  >
                    <option value="all">Todos os status</option>
                    {(Object.keys(STATUS_LABEL) as StatusGroup[]).map((group) => (
                      <option key={group} value={group}>
                        {STATUS_LABEL[group]}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {orders.length === 0 ? (
                <div className={styles.emptyState}>
                  <ShoppingBag size={36} />
                  <p>Você ainda não fez nenhum pedido.</p>
                  <Link href="/catalog" className={styles.accessVaultBtn}>
                    Explorar o catálogo
                  </Link>
                </div>
              ) : filteredOrders.length === 0 ? (
                <p className={styles.emptyFilter}>Nenhum pedido com este status.</p>
              ) : (
                // No celular cada linha vira um card (ver .ordersTable no CSS); `data-label` dá o rótulo.
                <table className={styles.ordersTable}>
                  <thead>
                    <tr>
                      <th>Número do Pedido</th>
                      <th>Data da Compra</th>
                      <th>Itens</th>
                      <th>Valor Total</th>
                      <th>Status</th>
                      <th>
                        <span className={styles.visuallyHidden}>Ações</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const group = STATUS_GROUP[order.status];
                      const href = `/account/orders/${order.id}`;
                      return (
                        <tr key={order.id} className={styles.orderRow}>
                          <td data-label="Pedido" className={styles.orderNumber}>
                            <Link href={href} className={styles.orderLink}>
                              {order.number}
                            </Link>
                          </td>
                          <td data-label="Data" className={styles.orderDate}>
                            {formatDate(order.createdAt)}
                          </td>
                          <td data-label="Itens">
                            <div className={styles.orderItemsCell}>
                              <span className={styles.orderItemSummary}>{itemSummary(order)}</span>
                              <span className={styles.orderItemCount}>{pluralGames(order.items.length)}</span>
                            </div>
                          </td>
                          <td data-label="Total" className={styles.orderTotal}>
                            {formatBRL(order.totalCents)}
                          </td>
                          <td data-label="Status">
                            <span className={`${styles.statusBadge} ${STATUS_CLASS[group]}`}>
                              {STATUS_LABEL[group]}
                            </span>
                          </td>
                          <td className={styles.orderActionCell}>
                            <Link
                              href={href}
                              className={styles.detailsBtn}
                              aria-label={`Ver detalhes do pedido ${order.number}`}
                            >
                              Ver detalhes <ChevronRight size={14} />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {orders.length > 0 && (
                <span className={styles.cardFooterNote}>
                  {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
                </span>
              )}
            </div>
          </main>
        </div>
      </div>
    </PageContainer>
  );
}
