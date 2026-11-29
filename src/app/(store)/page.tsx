import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import { GameCard } from "@/components/GameCard";
import {
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Zap,
  ArrowRight,
  Trophy,
  Swords,
  Compass,
  Gamepad2,
  Flame,
  Percent,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { PageContainer } from "@/components/ui/PageContainer/PageContainer";
import { SectionHeader } from "@/components/ui/SectionHeader/SectionHeader";
import { getCatalogShowcase } from "@/core/modules/catalog/service";
import type { CatalogItem } from "@/core/modules/catalog/types";
import { getCartVariantIds } from "@/core/modules/cart/cart.service";
import { getSession } from "@/infra/session-cookie";
import { getCatalogFacetsCached } from "./catalog/data";
import { toGameCard } from "./catalog/mapper";
import styles from "./page.module.css";

/** Cards por vitrine: uma linha no desktop. */
const SHOWCASE_SIZE = 4;
/** Categorias da home, nesta ordem. Só aparecem as que têm jogo publicado. */
const HOME_GENRES: { slug: string; icon: LucideIcon }[] = [
  { slug: "acao", icon: Flame },
  { slug: "rpg", icon: Swords },
  { slug: "indie", icon: Gamepad2 },
  { slug: "mundo-aberto", icon: Compass },
];

async function Categories() {
  const { genres: published } = await getCatalogFacetsCached();
  const genres = HOME_GENRES.flatMap(({ slug, icon }) => {
    const genre = published.find((g) => g.slug === slug);
    return genre ? [{ ...genre, icon }] : [];
  });
  if (genres.length === 0) return null;

  return (
    <section className={styles.section}>
      <SectionHeader
        title="Navegue por Categorias"
        icon={<Compass size={24} />}
        iconColor="primary"
        linkHref="/catalog"
        linkLabel="Ver todas"
      />
      <div className={styles.categoriesGrid}>
        {genres.map(({ icon: Icon, ...genre }) => {
          return (
            <Link key={genre.id} href={`/catalog?genre=${genre.slug}`} className={styles.categoryCard}>
              <Icon className={styles.categoryIcon} size={28} />
              <span>{genre.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Showcase({
  title,
  icon,
  href,
  items,
  cartVariantIds,
}: {
  title: string;
  icon: ReactNode;
  href: string;
  items: CatalogItem[];
  cartVariantIds: Set<string>;
}) {
  if (items.length === 0) return null;

  return (
    <section className={styles.section}>
      <SectionHeader
        title={title}
        icon={icon}
        iconColor="primary"
        linkHref={href}
        linkLabel="Ver todos"
        linkIcon={<ArrowRight size={16} />}
      />
      <div className={styles.gamesGrid}>
        {items.map((item) => (
          <GameCard key={item.variantId} {...toGameCard(item, cartVariantIds.has(item.variantId))} />
        ))}
      </div>
    </section>
  );
}

/** Preço, promoção, estoque e carrinho mudam a cada acesso: como no catálogo, sem cache. */
async function Showcases() {
  await connection();
  const session = await getSession();
  const [showcase, cartIds] = await Promise.all([
    getCatalogShowcase(SHOWCASE_SIZE),
    session ? getCartVariantIds(session.userId) : Promise.resolve([]),
  ]);
  const cartVariantIds = new Set(cartIds);

  return (
    <>
      <Showcase
        title="Ofertas"
        icon={<Percent size={24} />}
        href="/catalog?sale=1"
        items={showcase.onSale}
        cartVariantIds={cartVariantIds}
      />
      <Showcase
        title="Lançamentos"
        icon={<Sparkles size={24} />}
        href="/catalog?sort=newest"
        items={showcase.newest}
        cartVariantIds={cartVariantIds}
      />
      <Showcase
        title="Mais vendidos"
        icon={<TrendingUp size={24} />}
        href="/catalog"
        items={showcase.bestSellers}
        cartVariantIds={cartVariantIds}
      />
    </>
  );
}

export default function Home() {
  return (
    <PageContainer paddingY="md" gap="lg">
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.heroBadge}>
            <Sparkles size={16} /> Chaves Digitais Instantâneas
          </span>
          <h1 className={styles.heroTitle}>
            Sua próxima aventura épica começa <span>aqui</span>.
          </h1>
          <p className={styles.heroSubtitle}>
            Adquira chaves originais para Steam, PlayStation e Xbox com entrega imediata, os melhores preços do mercado e garantia total.
          </p>
          <div className={styles.heroActions}>
            <Button href="/catalog" size="md">
              Explorar Catálogo
            </Button>
          </div>
        </div>
        <div className={styles.heroImageWrapper}>
          <div className={styles.heroOverlay} />
          <Image
            src="https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=1000&auto=format&fit=crop"
            alt="Keystation Gaming"
            fill
            priority
            className={styles.heroImage}
          />
        </div>
      </section>

      {/* Features / Benefits */}
      <section className={styles.features}>
        <div className={styles.featureItem}>
          <Zap className={styles.featureIcon} />
          <div>
            <h3>Entrega Instantânea</h3>
            <p>Receba sua chave direto no cofre em segundos após a confirmação.</p>
          </div>
        </div>
        <div className={styles.featureItem}>
          <ShieldCheck className={styles.featureIcon} />
          <div>
            <h3>100% Garantido</h3>
            <p>Chaves oficiais obtidas diretamente de distribuidores autorizados.</p>
          </div>
        </div>
        <div className={styles.featureItem}>
          <Trophy className={styles.featureIcon} />
          <div>
            <h3>Melhores Preços</h3>
            <p>Descontos imperdíveis e cashback em todas as suas compras.</p>
          </div>
        </div>
      </section>

      <Categories />

      <Suspense>
        <Showcases />
      </Suspense>
    </PageContainer>
  );
}
