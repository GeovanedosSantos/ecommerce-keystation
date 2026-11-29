import type { ReactNode } from "react";
import styles from "./FormField.module.css";

interface FormFieldProps {
  label: string;
  /** O controle: `<input>`, `<select>`, `<textarea>` ou um componente como o `PasswordInput`. */
  children: ReactNode;
  /**
   * Id do controle. Use quando o controle tem um botão junto (ex: `PasswordInput`): um `<label>`
   * não pode envolver um botão, então o rótulo passa a apontar para o campo pelo id.
   */
  htmlFor?: string;
  className?: string;
}

/** Rótulo + controle. Sem `htmlFor`, o `<label>` envolve o controle e os dois ficam associados. */
export function FormField({ label, children, htmlFor, className }: FormFieldProps) {
  const classes = [styles.field, className].filter(Boolean).join(" ");

  if (htmlFor) {
    return (
      <div className={classes}>
        <label htmlFor={htmlFor} className={styles.label}>
          {label}
        </label>
        {children}
      </div>
    );
  }

  return (
    <label className={classes}>
      <span className={styles.label}>{label}</span>
      {children}
    </label>
  );
}
