import Link from "next/link";
import { KeyRound, LogOut, ScrollText, User } from "lucide-react";
import { logoutAction } from "@/app/logout/actions";
import type { AccountProfile } from "@/core/modules/account/service";
import styles from "./AccountSidebar.module.css";

type AccountSection = "profile" | "orders" | "vault";

const SECTIONS = [
  { key: "profile", href: "/account", label: "Meus Dados", icon: User },
  { key: "orders", href: "/account/orders", label: "Meus Pedidos", icon: ScrollText },
  { key: "vault", href: "/account/vault", label: "Minhas Chaves", icon: KeyRound },
] as const;

// Fuso fixo: o mesmo texto no servidor e no navegador.
const memberSinceFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

function initials(fullName: string): string {
  const parts = fullName.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function AccountSidebar({
  profile,
  active,
}: {
  profile: Pick<AccountProfile, "fullName" | "createdAt">;
  active: AccountSection;
}) {
  return (
    <aside className={styles.userSidebar} aria-label="Menu da Conta">
      <div className={styles.userProfileSnippet}>
        <div className={styles.avatarLarge} aria-hidden="true">
          {initials(profile.fullName)}
        </div>
        <div>
          <h2 className={styles.userName}>{profile.fullName}</h2>
          <span className={styles.userMemberSince}>
            Membro desde {memberSinceFormatter.format(new Date(profile.createdAt))}
          </span>
        </div>
      </div>

      <nav className={styles.navMenu}>
        {SECTIONS.map(({ key, href, label, icon: Icon }) => (
          <Link
            key={key}
            href={href}
            className={`${styles.navItem} ${active === key ? styles.navItemActive : ""}`}
            aria-current={active === key ? "page" : undefined}
          >
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}

        <div className={styles.navDivider} />

        <form action={logoutAction}>
          <button type="submit" className={`${styles.navItem} ${styles.navItemLogout}`}>
            <LogOut size={18} />
            <span>Sair</span>
          </button>
        </form>
      </nav>
    </aside>
  );
}
