const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Valor em reais (ex: 129.9) no padrão brasileiro: "R$ 129,90". */
export function formatReais(reais: number): string {
  return brl.format(reais);
}

/** Valor em centavos (ex: 12990), como no carrinho e nos pedidos: "R$ 129,90". */
export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}
