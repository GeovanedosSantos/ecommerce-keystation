"use client";

import { useActionState } from "react";
import { LogIn } from "lucide-react";
import { AuthForm } from "@/components/ui/AuthCard/AuthCard";
import { Button } from "@/components/ui/Button/Button";
import { FieldError } from "@/components/ui/FieldError/FieldError";
import { FormField } from "@/components/ui/FormField/FormField";
import { PasswordInput } from "@/components/ui/PasswordInput/PasswordInput";
import { loginAction, type LoginFormState } from "./actions";
import Link from "next/link";
import styles from "./login.module.css";

const initialState: LoginFormState = {
  fieldErrors: {},
  values: { email: "" },
};

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialState,
  );

  return (
    <AuthForm action={formAction}>
      <FieldError messages={state.formError} />

      <div>
        <FormField label="E-mail">
          <input
            name="email"
            type="email"
            placeholder="seu.email@exemplo.com"
            defaultValue={state.values.email}
            autoComplete="email"
          />
        </FormField>
        <FieldError messages={state.fieldErrors.email} />
      </div>

      <div>
        <FormField label="Senha" htmlFor="password">
          <PasswordInput
            id="password"
            name="password"
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </FormField>
        <FieldError messages={state.fieldErrors.password} />
      </div>

      <div className={styles.forgotPasswordRow}>
        <Link href="/forgot-password" className={styles.forgotPasswordLink}>
          Esqueceu sua senha?
        </Link>
      </div>

      <Button type="submit" disabled={pending}>
        <LogIn size={18} /> {pending ? "Entrando..." : "Entrar na Conta"}
      </Button>
    </AuthForm>
  );
}
