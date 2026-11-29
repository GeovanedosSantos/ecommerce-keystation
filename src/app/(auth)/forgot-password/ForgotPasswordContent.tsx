"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Lock, Mail, Send, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import styles from "./forgot-password.module.css";

export function ForgotPasswordContent() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email) return;

    setIsLoading(true);
    // Simulação da solicitação de recuperação de senha
    setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
    }, 600);
  }

  function handleReset() {
    setIsSubmitted(false);
    setEmail("");
  }

  return (
    <div className={styles.page}>
      {/* Card Principal */}
      <div className={styles.card}>
        {/* Ícone de Cadeado em Caixa Roxo Translúcido */}
        <div className={styles.iconWrapper} aria-hidden="true">
          <Lock size={22} />
        </div>

        {/* Cabeçalho */}
        <div className={styles.header}>
          <h1 className={styles.title}>Esqueceu sua senha?</h1>
          <p className={styles.description}>
            Insira seu e-mail para receber um link de redefinição.
          </p>
        </div>

        {/* Formulário ou Feedback de Sucesso */}
        {isSubmitted ? (
          <div className={styles.successState} role="status">
            <div className={styles.successTitle}>
              <CheckCircle2 size={20} />
              <span>Link enviado com sucesso!</span>
            </div>
            <p className={styles.successText}>
              Enviamos as instruções para <strong>{email}</strong>. Caso não
              encontre na caixa de entrada, certifique-se de conferir sua pasta de spam.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className={styles.resendBtn}
            >
              Tentar outro e-mail
            </button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.field}>
              <label htmlFor="email-input" className={styles.label}>
                E-mail
              </label>
              <div className={styles.inputWrapper}>
                <input
                  id="email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rafael.costa@example.com"
                  className={styles.input}
                  autoComplete="email"
                />
                <Mail
                  size={18}
                  className={styles.inputIcon}
                  aria-hidden="true"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className={styles.submitBtn}
            >
              <Send size={18} aria-hidden="true" />
              <span>{isLoading ? "Enviando..." : "Enviar Link"}</span>
            </Button>
          </form>
        )}

        {/* Nota Auxiliar */}
        <p className={styles.note}>
          Se houver uma conta para este e-mail, enviaremos as instruções. Confira
          também a caixa de spam.
        </p>

        {/* Divisor */}
        <div className={styles.divider} />

        {/* Voltar ao Login */}
        <Link href="/login" className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Voltar ao login</span>
        </Link>
      </div>

      {/* Rodapé Externo de Segurança */}
      <div className={styles.footerNote}>
        <Lock size={14} className={styles.footerIcon} aria-hidden="true" />
        <span>Sua biblioteca começa aqui · KeyStation</span>
      </div>
    </div>
  );
}
