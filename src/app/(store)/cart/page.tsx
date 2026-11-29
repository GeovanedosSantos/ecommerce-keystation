import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { Price } from "@/components/ui/Price/Price";
import { PageContainer } from "@/components/ui/PageContainer/PageContainer";
import { SectionHeader } from "@/components/ui/SectionHeader/SectionHeader";
import { CoverImage } from "@/components/ui/CoverImage/CoverImage";
import { getCart } from "@/core/modules/cart/cart.service";
import { getSession } from "@/infra/session-cookie";
import { removeFromCartAction } from "./actions";
import CouponForm from "./CouponForm";
import { formatCents } from "@/utils/formatter/price";
import styles from "./cart.module.css";

async function CartContent() {
    const session = await getSession();
    if (!session) redirect("/login");

    const cart = await getCart(session.userId);
    const { totals } = cart;

    if (cart.items.length === 0) {
        return (
            <>
                <SectionHeader
                    level="page"
                    icon={<ShoppingBag size={28} />}
                    title="Meu Carrinho (0)"
                />
                <p>Seu carrinho está vazio.</p>
                <Button href="/catalog" inline>
                    Explorar o catálogo
                </Button>
            </>
        );
    }

    return (
        <>
            <SectionHeader
                level="page"
                icon={<ShoppingBag size={28} />}
                title={`Meu Carrinho (${cart.items.length})`}
            />

            <div className={styles.layout}>
                <div className={styles.itemsList}>
                    {cart.items.map((item) => {
                        const href = `/products/${item.slug}?platform=${item.platform.slug}`;
                        return (
                            <div key={item.variantId} className={styles.cartItem}>
                                <div className={styles.itemThumb}>
                                    <CoverImage src={item.coverPath} alt={item.title} size="thumb" href={href} />
                                </div>
                                <div className={styles.itemDetails}>
                                    <Link href={href} className={styles.itemTitle}>
                                        {item.title}
                                    </Link>
                                    <span className={styles.platform}>Ativação {item.platform.name}</span>
                                </div>
                                <div className={styles.itemPrice}>
                                    <Price
                                        value={item.priceCents / 100}
                                        originalValue={item.originalPriceCents / 100}
                                        size="md"
                                    />
                                </div>
                                <form action={removeFromCartAction.bind(null, item.variantId)} className={styles.itemRemove}>
                                    <Button
                                        type="submit"
                                        variant="danger"
                                        size="icon"
                                        aria-label={`Remover ${item.title}`}
                                    >
                                        <Trash2 size={18} />
                                    </Button>
                                </form>
                            </div>
                        );
                    })}
                </div>

                <div className={styles.summaryBox}>
                    <h2>Resumo do Pedido</h2>

                    <CouponForm appliedCode={cart.coupon?.code ?? null} />

                    <div className={styles.summaryRow}>
                        <span>Subtotal</span>
                        <span>{formatCents(totals.subtotalCents)}</span>
                    </div>
                    <div className={styles.summaryRow}>
                        <span>Desconto</span>
                        <span className={styles.discount}>
                            {totals.discountCents > 0
                                ? `- ${formatCents(totals.discountCents)}`
                                : formatCents(0)}
                        </span>
                    </div>
                    <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                        <span>Total</span>
                        <span>{formatCents(totals.totalCents)}</span>
                    </div>

                    <Button href="/checkout">
                        Ir para o Checkout <ArrowRight size={18} />
                    </Button>
                </div>
            </div>
        </>
    );
}

export default function CartPage() {
    return (
        <PageContainer>
            <Suspense fallback={<p>Carregando carrinho...</p>}>
                <CartContent />
            </Suspense>
        </PageContainer>
    );
}
