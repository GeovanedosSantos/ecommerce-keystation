"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Save, ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";
import { PageContainer } from "@/components/ui/PageContainer/PageContainer";
import type { AccountProfile } from "@/core/modules/account/service";
import { updateAccountAction, type UpdateAccountState } from "./actions";
import { AccountSidebar } from "./AccountSidebar";
import styles from "./account.module.css";

const createdAtFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "America/Sao_Paulo",
});

const initialState: UpdateAccountState = { status: "idle", fieldErrors: {} };

type PasswordFieldProps = {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  error?: string;
};

function PasswordField({ id, name, label, placeholder, autoComplete, error }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div className={styles.fieldGroup}>
      <label htmlFor={id} className={styles.fieldLabel}>
        {label}
      </label>
      <div className={styles.inputWrapper}>
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`${styles.inputField} ${styles.inputFieldWithIcon}`}
        />
        <button
          type="button"
          className={styles.iconToggleBtn}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar senha" : "Exibir senha"}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && (
        <span id={errorId} className={styles.fieldError}>
          {error}
        </span>
      )}
    </div>
  );
}

export function AccountContent({ profile }: { profile: AccountProfile }) {
  const [state, formAction, pending] = useActionState(updateAccountAction, initialState);
  const { fieldErrors } = state;

  return (
    <PageContainer>
      <div className={styles.accountPage}>
        <nav aria-label="Navegação estrutural" className={styles.breadcrumb}>
          <Link href="/">Início</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <Link href="/account">Minha conta</Link>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Meus Dados</span>
        </nav>

        <div className={styles.header}>
          <h1 className={styles.title}>Minha conta</h1>
          <p className={styles.subtitle}>Seu perfil, seus pedidos e suas próximas aventuras.</p>
        </div>

        <div className={styles.grid}>
          <AccountSidebar profile={profile} active="profile" />

          <main className={styles.mainContent}>
            {state.status === "success" && (
              <div key={state.savedAt} className={styles.successToast} role="status">
                <CheckCircle2 size={18} />
                <span>Alterações salvas com sucesso!</span>
              </div>
            )}
            {state.status === "error" && state.message && (
              <div className={styles.errorToast} role="alert">
                <AlertCircle size={18} />
                <span>{state.message}</span>
              </div>
            )}

            <div className={styles.mainCard}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Meus Dados</h2>
              </div>

              <form action={formAction} className={styles.accountPage}>
                <div className={styles.formGrid2}>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="name-input" className={styles.fieldLabel}>
                      Nome completo
                    </label>
                    <input
                      id="name-input"
                      name="fullName"
                      type="text"
                      // O React limpa o formulário depois da action: o valor volta a ser este.
                      defaultValue={state.fullName ?? profile.fullName}
                      autoComplete="name"
                      maxLength={200}
                      required
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      aria-describedby={fieldErrors.fullName ? "name-error" : undefined}
                      className={styles.inputField}
                    />
                    {fieldErrors.fullName && (
                      <span id="name-error" className={styles.fieldError}>
                        {fieldErrors.fullName}
                      </span>
                    )}
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="email-input" className={styles.fieldLabel}>
                      E-mail
                    </label>
                    <input
                      id="email-input"
                      type="email"
                      value={profile.email}
                      readOnly
                      aria-describedby="email-help"
                      className={styles.inputField}
                    />
                  </div>
                </div>

                <span id="email-help" className={styles.helperText}>
                  O e-mail é usado para entrar e não pode ser alterado · Conta criada em{" "}
                  {createdAtFormatter.format(new Date(profile.createdAt))}
                </span>

                <div className={styles.passwordSection}>
                  <h3 className={styles.passwordTitle}>Alterar senha</h3>

                  <PasswordField
                    id="current-pass"
                    name="currentPassword"
                    label="Senha atual"
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    error={fieldErrors.currentPassword}
                  />

                  <div className={styles.formGrid2}>
                    <PasswordField
                      id="new-pass"
                      name="newPassword"
                      label="Nova senha"
                      placeholder="Digite uma nova senha"
                      autoComplete="new-password"
                      error={fieldErrors.newPassword}
                    />
                    <PasswordField
                      id="confirm-pass"
                      name="confirmPassword"
                      label="Confirmar nova senha"
                      placeholder="Digite novamente"
                      autoComplete="new-password"
                      error={fieldErrors.confirmPassword}
                    />
                  </div>

                  <span className={styles.helperText}>
                    Deixe os campos de nova senha vazios para manter sua senha atual. A nova senha
                    precisa de ao menos 8 caracteres, com letras e números.
                  </span>
                </div>

                <div className={styles.actionsBar}>
                  <div className={styles.actionsRight}>
                    <button type="reset" className={styles.cancelBtn} disabled={pending}>
                      Desfazer alterações
                    </button>
                    <button type="submit" className={styles.saveBtn} disabled={pending}>
                      <Save size={16} />
                      <span>{pending ? "Salvando..." : "Salvar Alterações"}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>

            <div className={styles.securityCard}>
              <ShieldCheck size={22} className={styles.securityIcon} />
              <div className={styles.securityBody}>
                <h4 className={styles.securityTitle}>Cuide do acesso à sua conta</h4>
                <p className={styles.securityText}>
                  Use uma senha exclusiva e não compartilhe seus códigos de ativação. A KeyStation
                  não solicita sua senha pelo suporte.
                </p>
              </div>
            </div>
          </main>
        </div>
      </div>
    </PageContainer>
  );
}
