"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  KeyRound,
  LayoutDashboard,
  Gamepad2,
  ReceiptText,
  ArrowLeft,
  Users,
  Percent,
  TicketPercent,
  MonitorSmartphone,
  LifeBuoy,
  LogOut,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { logoutAction } from "@/app/logout/actions";
import styles from "./admin.module.css";

type AdminSection = { href: string; label: string; icon: LucideIcon };

/** Seções do menu lateral; também definem o rótulo do breadcrumb. */
const SECTIONS: AdminSection[] = [
  { href: "/admin", label: "Visão geral", icon: LayoutDashboard },
  { href: "/admin/games", label: "Jogos", icon: Gamepad2 },
  { href: "/admin/orders", label: "Pedidos", icon: ReceiptText },
  { href: "/admin/users", label: "Usuários", icon: Users },
  { href: "/admin/promotions", label: "Promoções", icon: Percent },
  { href: "/admin/coupons", label: "Cupons", icon: TicketPercent },
  { href: "/admin/platforms", label: "Plataformas", icon: MonitorSmartphone },
  { href: "/admin/tickets", label: "Tickets", icon: LifeBuoy },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === href : pathname.startsWith(href);
}

export function AdminShell({
  children,
  adminLabel = "Administrador",
}: {
  children: ReactNode;
  adminLabel?: string;
}) {
  const pathname = usePathname();
  const current = SECTIONS.find((section) => isActive(pathname, section.href));
  const navRef = useRef<HTMLElement>(null);

  // No celular o menu vira uma faixa com rolagem: mantém a seção atual visível.
  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <div className={styles.adminLayout}>
      {/* ========================================================
          SIDEBAR DEDICADA DA ADMINISTRAÇÃO
          ======================================================== */}
      <aside className={styles.adminSidebar} aria-label="Menu da Administração">
        <div className={styles.sidebarTop}>
          <Link href="/" className={styles.sidebarBrand}>
            <div className={styles.sidebarBrandBadge}>
              <KeyRound size={18} className={styles.sidebarBrandKey} />
            </div>
            <span className={styles.sidebarBrandText}>
              Key<span className={styles.sidebarBrandHighlight}>Station</span>
            </span>
          </Link>

          <span className={styles.sidebarBadgeText}>ADMINISTRAÇÃO</span>

          <nav ref={navRef} className={styles.sidebarNav} aria-label="Seções da administração">
            {SECTIONS.map(({ href, label, icon: Icon }) => {
              const active = current?.href === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className={styles.sidebarBottom}>
          <p className={styles.sidebarBottomText}>
            Área exclusiva dos donos da loja.
            <br />
            Não é um marketplace.
          </p>

          <Link href="/" className={styles.backToStoreLink} aria-label="Voltar para a loja">
            <ArrowLeft size={16} />
            <span className={styles.backToStoreText}>Voltar para a loja</span>
          </Link>
        </div>
      </aside>

      {/* ========================================================
          ÁREA DE CONTEÚDO PRINCIPAL
          ======================================================== */}
      <div className={styles.adminMain}>
        <header className={styles.topBar}>
          <nav aria-label="Navegação estrutural" className={styles.breadcrumb}>
            <Link href="/admin" className={styles.breadcrumbLink}>
              Administração
            </Link>
            <span aria-hidden="true">/</span>
            <span className={styles.breadcrumbCurrent} aria-current="page">
              {current?.label ?? "Visão geral"}
            </span>
          </nav>

          <div className={styles.topBarActions}>
            <span className={styles.adminBadge} title={adminLabel}>
              <UserRound size={16} aria-hidden="true" />
              <span className={styles.topBarLabel}>{adminLabel}</span>
            </span>

            <form action={logoutAction}>
              <button type="submit" className={styles.logoutBtn} aria-label="Sair da conta">
                <LogOut size={16} aria-hidden="true" />
                <span className={styles.topBarLabel}>Sair</span>
              </button>
            </form>
          </div>
        </header>

        {children}
      </div>
    </div>
  );
}
