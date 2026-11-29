import styles from "./FieldError.module.css";

interface FieldErrorProps {
  /** Mensagens de erro do campo (ex: `fieldErrors.email` do Zod). Só a primeira aparece. */
  messages?: string[] | string | null;
}

/** Mensagem de erro em vermelho abaixo de um campo de formulário. Sem mensagem, não mostra nada. */
export function FieldError({ messages }: FieldErrorProps) {
  const message = Array.isArray(messages) ? messages[0] : messages;
  if (!message) return null;

  return (
    <p role="alert" className={styles.error}>
      {message}
    </p>
  );
}
