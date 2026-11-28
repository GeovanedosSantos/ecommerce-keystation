"use client";

import { useState } from "react";
import { Search, Users } from "lucide-react";
import type { AdminUserListItem } from "@/core/modules/user/service";
import { formatDate, formatDateTime } from "../format";
import styles from "../admin.module.css";

export function UsersContent({ users }: { users: AdminUserListItem[] }) {
  const [search, setSearch] = useState("");

  const q = search.trim().toLowerCase();
  const filtered = q
    ? users.filter((u) => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    : users;

  return (
    <div className={styles.contentArea}>
      <div className={styles.sectionHeader}>
        <div className={styles.headerTextGroup}>
          <span className={styles.sectionBadge}>ADMINISTRAÇÃO / CLIENTES</span>
          <h1 className={styles.sectionTitle}>Usuários</h1>
          <p className={styles.sectionSubtitle}>Contas cadastradas na loja.</p>
        </div>
      </div>

      <div className={styles.toolbarRow}>
        <div className={styles.searchInputWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome ou e-mail..."
            className={styles.searchInput}
            aria-label="Buscar usuários"
          />
        </div>
        <span className={styles.filterNote}>
          {filtered.length} de {users.length} usuários
        </span>
      </div>

      <div className={styles.recentOrdersCard}>
        {filtered.length === 0 ? (
          <div className={styles.emptyState}>
            <Users size={36} />
            <p>{users.length === 0 ? "Nenhum usuário cadastrado." : "Nenhum usuário encontrado."}</p>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.adminTable}>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Cadastro</th>
                  <th>Último login</th>
                  <th>Pedidos</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => (
                  <tr key={user.id}>
                    <td>{user.fullName}</td>
                    <td>{user.email}</td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          user.role === "ADMIN" ? styles.statusAdmin : styles.statusCanceled
                        }`}
                      >
                        {user.role === "ADMIN" ? "Admin" : "Cliente"}
                      </span>
                    </td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td>{user.lastLogin ? formatDateTime(user.lastLogin) : "Nunca"}</td>
                    <td>{user.orderCount}</td>
                    <td>
                      <span
                        className={`${styles.statusBadge} ${
                          user.isLocked ? styles.statusDanger : styles.statusApproved
                        }`}
                      >
                        {user.isLocked ? "Bloqueado" : "Ativo"}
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
