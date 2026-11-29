'use client'
import Link from "next/link";
import { Suspense, type CSSProperties, type Ref } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, LayoutGrid, Percent, Sparkles, Monitor, Gamepad2, Gamepad, LifeBuoy, type LucideIcon } from "lucide-react";
import { Logo } from "../Logo";
import styles from "./Sidebar.module.css";
import { SIDEBAR_ID, useSidebar } from "./SidebarContext";

type NavLink = { href: string, label: string, icon: LucideIcon }

const NAV_GROUPS: { title: string, links: NavLink[] }[] = [
  {
    title: "Loja",
    links: [
      { href: "/catalog", label: "Catálogo", icon: LayoutGrid },
      { href: "/catalog?sale=1", label: "Ofertas", icon: Percent },
      { href: "/catalog?sort=newest", label: "Lançamentos", icon: Sparkles },
    ],
  },
  {
    title: "Plataformas",
    links: [
      { href: "/catalog?platform=steam", label: "Steam", icon: Monitor },
      { href: "/catalog?platform=playstation", label: "PlayStation", icon: Gamepad2 },
      { href: "/catalog?platform=xbox", label: "Xbox", icon: Gamepad },
    ],
  },
  {
    title: "Ajuda",
    links: [{ href: "/support", label: "Suporte", icon: LifeBuoy }],
  },
]

const ALL_LINKS = NAV_GROUPS.flatMap((group) => group.links)

type Location = { pathname: string, searchParams: URLSearchParams }

/** Quantos parâmetros do link a URL atual tem, ou -1 quando o link não corresponde a ela. */
function matchScore(href: string, { pathname, searchParams }: Location): number {
  const url = new URL(href, "http://localhost")
  const params = [...url.searchParams]
  if (params.length === 0) {
    return pathname === url.pathname || pathname.startsWith(`${url.pathname}/`) ? 0 : -1
  }
  if (pathname !== url.pathname) return -1
  return params.every(([key, value]) => searchParams.getAll(key).includes(value)) ? params.length : -1
}

/** O link mais específico que corresponde à URL: em /catalog?sale=1 fica Ofertas, não Catálogo. */
function activeHref(location: Location | null): string | null {
  if (!location) return null
  let best: { href: string, score: number } | null = null
  for (const { href } of ALL_LINKS) {
    const score = matchScore(href, location)
    if (score >= 0 && (!best || score > best.score)) best = { href, score }
  }
  return best?.href ?? null
}

// Botão que abre e fecha o sidebar. Exportado para a Header (HeaderContent.tsx) e usado também no topo
// do overlay mobile, que cobre a Header. Os dois controlam o mesmo sidebar, então mostram o mesmo rótulo e estado.
export function SidebarButton({ ref }: { ref?: Ref<HTMLButtonElement> }) {
  const { isOpen, toggle } = useSidebar()

  return (
    <button ref={ref} type="button" className={styles.sidebarButton}
      aria-label={isOpen ? "Fechar Barra Lateral" : "Abrir Barra Lateral"}
      aria-expanded={isOpen} aria-controls={SIDEBAR_ID} onClick={toggle}>
      <Menu size={20} />
    </button>
  )
}

// location null = ainda não resolvida: a lista aparece sem nenhum link ativo.
function NavList({ location, onNavigate }: { location: Location | null, onNavigate: () => void }) {
  const active = activeHref(location)
  let index = 0

  return (
    <>
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className={styles.group}>
          <span className={styles.groupTitle} style={{ '--i': index } as CSSProperties}>{group.title}</span>
          <ul className={styles.list}>
            {group.links.map(({ href, label, icon: Icon }) => {
              const isActive = href === active
              return (
                <li key={href} style={{ '--i': index++ } as CSSProperties}>
                  <Link
                    href={href}
                    className={`${styles.link} ${isActive ? styles.linkActive : ''}`}
                    aria-current={isActive ? "page" : undefined}
                    onClick={onNavigate}
                  >
                    <Icon size={20} className={styles.linkIcon} />
                    <span>{label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </>
  )
}

// Fica isolado aqui, dentro de um <Suspense>, para só o destaque do link ativo esperar.
function ActiveNavList({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const location = pathname === null ? null : { pathname, searchParams: new URLSearchParams(searchParams.toString()) }
  return <NavList location={location} onNavigate={onNavigate} />
}

// Desktop: coluna abaixo da Header que empurra o conteúdo. O botão e o logo são os da Header.
// Mobile: overlay que cobre a Header. O topo dele (.top) repete o SidebarButton e o Logo, os mesmos
// componentes da Header, no mesmo lugar e com as mesmas medidas.
export function Sidebar() {
  const { isOpen, isMobile, close, closeButtonRef } = useSidebar()

  // No mobile o overlay fecha ao clicar em um link. Mudar de rota já fecha (SidebarProvider),
  // mas clicar no link da página atual não muda a rota.
  function handleNavigate() {
    if (isMobile) close()
  }

  return (
    <>
      <div
        className={`${styles.backdrop} ${isOpen ? styles.backdropOpen : ''}`}
        onClick={close}
        aria-hidden="true"
      />
      <aside
        id={SIDEBAR_ID}
        className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`}
        aria-label="Barra lateral"
        inert={!isOpen}
      >
        <div className={styles.panel}>
          <div className={styles.top}>
            <SidebarButton ref={closeButtonRef} />
            <Logo onClick={handleNavigate} />
          </div>

          <nav aria-label="Navegação principal">
            <Suspense fallback={<NavList location={null} onNavigate={handleNavigate} />}>
              <ActiveNavList onNavigate={handleNavigate} />
            </Suspense>
          </nav>
        </div>
      </aside>
    </>
  )
}
