import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { MonitorSmartphone } from "lucide-react";
import { listPlatformsWithUsage } from "@/core/modules/platform/service";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Plataformas | Administração | KeyStation",
  description: "Plataformas de ativação cadastradas na KeyStation.",
};

async function PlatformsLoader() {
  await connection();
  const platforms = await listPlatformsWithUsage();

  if (platforms.length === 0) {
    return (
      <div className={styles.emptyState}>
        <MonitorSmartphone size={36} />
        <p>Nenhuma plataforma cadastrada. Execute o seed (`npx prisma db seed`).</p>
      </div>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.adminTable}>
        <thead>
          <tr>
            <th>Plataforma</th>
            <th>Requisitos de sistema</th>
            <th>Jogos vinculados</th>
          </tr>
        </thead>
        <tbody>
          {platforms.map((platform) => (
            <tr key={platform.id}>
              <td>
                <strong>{platform.name}</strong>
              </td>
              <td>
                <span
                  className={`${styles.statusBadge} ${
                    platform.hasSystemRequirements ? styles.statusPending : styles.statusCanceled
                  }`}
                >
                  {platform.hasSystemRequirements ? "Exibe requisitos" : "Não exibe"}
                </span>
              </td>
              <td>{platform.variantCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminPlatformsPage() {
  return (
    <div className={styles.contentArea}>
      <div className={styles.sectionHeader}>
        <div className={styles.headerTextGroup}>
          <span className={styles.sectionBadge}>ADMINISTRAÇÃO / CATÁLOGO</span>
          <h1 className={styles.sectionTitle}>Plataformas</h1>
          <p className={styles.sectionSubtitle}>
            Lojas onde as chaves são ativadas. Plataformas de PC exibem requisitos de sistema.
          </p>
        </div>
      </div>

      <div className={styles.recentOrdersCard}>
        <Suspense fallback={null}>
          <PlatformsLoader />
        </Suspense>
      </div>
    </div>
  );
}
