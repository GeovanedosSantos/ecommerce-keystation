import { GameCard } from "@/components/GameCard";
import { slugify } from "@/utils/formatter/slugify";
import type { FamilyProductView } from "../types";
import styles from "./RelatedProducts.module.css";

interface OtherEditionsProps {
  /** Título da seção (ex: "Outras Edições", "DLCs e Expansões"). */
  title: string;
  /** Id do título, para o `aria-labelledby`. Precisa ser único na página. */
  headingId: string;
  products: FamilyProductView[];
  /** Cada edição mostra o preço nesta plataforma, ou na primeira que tiver. */
  platformId: string;
  /** Variants no carrinho do usuário logado. */
  cartVariantIds: Set<string>;
}

/** Cards de produtos da mesma família: edições especiais, DLCs ou o jogo base. */
export function RelatedProducts({ title, headingId, products, platformId, cartVariantIds }: OtherEditionsProps) {
  if (products.length === 0) return null;

  return (
    <section className={styles.products} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>

      <ul className={styles.list}>
        {products.map((item) => {
          // `withAvailability` só mantém produtos com pelo menos uma variant publicada.
          const variant =
            item.variants.find(({ platform }) => platform.id === platformId)

        if (!variant) return null;
          return (
            <li key={item.id} className={styles.item}>
              <GameCard
                id={item.id}
                variantId={variant.id}
                title={item.title}
                slug={item.slug}
                coverImage={item.coverPath ?? ""}
                price={variant.price}
                promotionalPrice={variant.promotionalPrice}
                discountPercent={variant.discountPercent}
                developer={item.developer ?? ""}
                platform={variant.platform.name}
                platformSlug={slugify(variant.platform.name)}
                isDlc={item.category === "DLC"}
                inCart={cartVariantIds.has(variant.id)}
                inStock={variant.inStock}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
