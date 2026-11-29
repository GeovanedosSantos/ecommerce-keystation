import { formatReais } from "@/utils/formatter/price";
import styles from "./Price.module.css";

interface PriceProps {
  /** Preço a pagar. */
  value: number;
  /** Preço cheio; só é exibido (riscado) quando maior que `value`. */
  originalValue?: number | null;
  size?: "sm" | "md" | "lg" | "xl";
}

export function Price({ value, originalValue, size = "sm" }: PriceProps) {
  const showOriginal = originalValue != null && originalValue > value;

  return (
    <div className={`${styles.price} ${styles[size]}`}>
      {showOriginal && <span className={styles.original}>{formatReais(originalValue)}</span>}
      <span className={styles.current}>{formatReais(value)}</span>
    </div>
  );
}
