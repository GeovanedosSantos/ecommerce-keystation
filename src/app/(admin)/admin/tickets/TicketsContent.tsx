"use client";

import { useState } from "react";
import { CircleDot, Clock, Hourglass, CheckCircle2, LifeBuoy } from "lucide-react";
import { MOCK_TICKETS, type MockTicketStatus } from "@/utils/mock/tickets";
import { formatDateTime } from "../format";
import styles from "../admin.module.css";

const STATUS: Record<MockTicketStatus, { label: string; className: string; icon: typeof Clock }> = {
  OPEN: { label: "Aberto", className: styles.statusPending, icon: CircleDot },
  IN_PROGRESS: { label: "Em andamento", className: styles.statusAdmin, icon: Clock },
  WAITING_CUSTOMER: { label: "Aguardando cliente", className: styles.statusCanceled, icon: Hourglass },
  CLOSED: { label: "Fechado", className: styles.statusApproved, icon: CheckCircle2 },
};

const STATUS_KEYS = Object.keys(STATUS) as MockTicketStatus[];

export function TicketsContent() {
  const [filter, setFilter] = useState<MockTicketStatus | "ALL">("ALL");
  const tickets = filter === "ALL" ? MOCK_TICKETS : MOCK_TICKETS.filter((t) => t.status === filter);

  return (
    <div className={styles.contentArea}>
      <div className={styles.sectionHeader}>
        <div className={styles.headerTextGroup}>
          <span className={styles.sectionBadge}>ADMINISTRAÇÃO / SUPORTE</span>
          <h1 className={styles.sectionTitle}>Tickets de suporte</h1>
          <p className={styles.sectionSubtitle}>Acompanhe os chamados abertos pelos clientes.</p>
        </div>
      </div>

      <div className={styles.filterBar}>
        <select
          className={styles.dateSelect}
          aria-label="Filtrar por status"
          value={filter}
          onChange={(e) => setFilter(e.target.value as MockTicketStatus | "ALL")}
        >
          <option value="ALL">Todos os status</option>
          {STATUS_KEYS.map((key) => (
            <option key={key} value={key}>
              {STATUS[key].label}
            </option>
          ))}
        </select>
        <span className={styles.filterNote}>Base demonstrativa: {MOCK_TICKETS.length} tickets</span>
      </div>

      <div className={styles.metricsRow}>
        {STATUS_KEYS.map((key) => {
          const { label, icon: Icon } = STATUS[key];
          const count = MOCK_TICKETS.filter((t) => t.status === key).length;
          return (
            <div key={key} className={styles.metricCard}>
              <div className={styles.metricTop}>
                <span>{label}</span>
                <Icon size={18} className={styles.metricIcon} />
              </div>
              <div className={styles.metricValue}>{count}</div>
              <div className={styles.metricSub}>ticket(s)</div>
            </div>
          );
        })}
      </div>

      <div className={styles.recentOrdersCard}>
        {tickets.length === 0 ? (
          <div className={styles.emptyState}>
            <LifeBuoy size={36} />
            <p>Nenhum ticket com este status.</p>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.adminTable}>
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Assunto</th>
                  <th>Cliente</th>
                  <th>Categoria</th>
                  <th>Aberto em</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.number}>
                    <td className={styles.orderId}>#{ticket.number}</td>
                    <td>{ticket.subject}</td>
                    <td>{ticket.customer}</td>
                    <td>{ticket.category}</td>
                    <td>{formatDateTime(ticket.createdAt)}</td>
                    <td>
                      <span className={`${styles.statusBadge} ${STATUS[ticket.status].className}`}>
                        {STATUS[ticket.status].label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
