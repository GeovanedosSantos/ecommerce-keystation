"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { addToCartAction, removeFromCartAction } from "@/app/(store)/cart/actions";
import styles from "./product.module.css";

type CartButtonProps = {
  variantId: string;
  title: string;
  /** A variant já está no carrinho do usuário logado. */
  inCart: boolean;
};

/**
 * Fora do carrinho: "Adicionar ao Carrinho". Dentro: "Adicionado" (leva ao carrinho) e "Remover".
 * Muda na hora do clique; a action revalida a página e o `inCart` do servidor confirma.
 */
export function CartButton({ variantId, title, inCart }: CartButtonProps) {
  const [optimisticInCart, setOptimisticInCart] = useOptimistic(inCart);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleAdd() {
    setError(null);
    startTransition(async () => {
      setOptimisticInCart(true);
      const result = await addToCartAction(variantId);
      if (!result.ok) setError(result.message);
    });
  }

  function handleRemove() {
    setError(null);
    startTransition(async () => {
      setOptimisticInCart(false);
      await removeFromCartAction(variantId);
    });
  }

  return (
    <div className={styles.cartActions}>
      {optimisticInCart ? (
        <>
          <Button href="/cart" variant="success" aria-label={`${title} adicionado ao carrinho. Ver carrinho`}>
            <Check size={20} aria-hidden="true" />
            Adicionado ao carrinho
          </Button>
          <Button variant="secondary" onClick={handleRemove} disabled={pending}>
            <Trash2 size={18} aria-hidden="true" />
            Remover do carrinho
          </Button>
        </>
      ) : (
        <Button onClick={handleAdd} disabled={pending}>
          <ShoppingCart size={20} aria-hidden="true" />
          Adicionar ao Carrinho
        </Button>
      )}
      {error && (
        <p className={styles.cartError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
