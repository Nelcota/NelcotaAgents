import type { MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { FieldSet } from "@/components/ui/field";

import { ArrowRight, LogOut } from "../../icons/navigation";
import { AccountName, CredentialsFields } from "./credentials-fields";
import { Result } from "./result";
import type { Mode } from "./submission";
import { useAccess } from "./use-access";

const copy = {
  login: {
    title: "Boas-vindas",
    detail: "Entre na sua conta para continuar.",
    action: "Entrar",
    busy: "Entrando…",
  },
  register: {
    title: "Criar conta",
    detail: "Use seu e-mail e crie uma senha.",
    action: "Criar conta",
    busy: "Criando conta…",
  },
  recover: {
    title: "Redefinir senha",
    detail: "Receba o link no e-mail da sua conta.",
    action: "Enviar link",
    busy: "Enviando…",
  },
  reset: {
    title: "Nova senha",
    detail: "Escolha uma senha para entrar.",
    action: "Salvar nova senha",
    busy: "Salvando…",
  },
  confirm: {
    title: "Libere sua conta",
    detail: "Digite sua senha para confirmar o e-mail.",
    action: "Confirmar e entrar",
    busy: "Confirmando…",
  },
  account: { title: "Minha conta", detail: "", action: "Sair da conta", busy: "Saindo…" },
};

function ModeSwitch({
  mode,
  disabled,
  change,
}: {
  mode: Mode;
  disabled: boolean;
  change: (mode: Mode, event: MouseEvent<HTMLButtonElement>) => void;
}) {
  if (mode === "account") {
    return null;
  }

  if (mode === "reset" || mode === "confirm") {
    return (
      <p className="switch">
        <a href="/">Voltar ao login</a>
      </p>
    );
  }

  if (mode === "recover") {
    return (
      <p className="switch">
        <Button type="button" onClick={(event) => change("login", event)} disabled={disabled}>
          Voltar ao login
        </Button>
      </p>
    );
  }

  const register = mode === "register";

  return (
    <p className="switch">
      {register ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}
      <Button
        type="button"
        onClick={(event) => change(register ? "login" : "register", event)}
        disabled={disabled}
      >
        {register ? "Entrar" : "Criar conta"}
      </Button>
    </p>
  );
}

function describe(mode: Mode, email: string | null) {
  if (email === null) {
    return null;
  }

  return mode === "confirm" ? `Digite sua senha para confirmar ${email}.` : email;
}

type AccessFormProps = { initial: Mode; email: string | null; token: string };

export function AccessForm({ email, token, initial }: AccessFormProps) {
  const { mode, change, onSubmit, pending, disabled, form, problem, clear, result, address } =
    useAccess(initial, token);
  const { title, detail, action, busy } = copy[mode];

  function recover(event: MouseEvent<HTMLButtonElement>) {
    change("recover", event);
  }

  function restart(event: MouseEvent<HTMLButtonElement>) {
    change("register", event);
  }

  if (result !== null) {
    return <Result kind={result} email={address} recover={recover} restart={restart} />;
  }

  return (
    <section aria-labelledby="title" data-mode={mode}>
      <title>{`${title} · Nelcota Agents`}</title>
      <h1 id="title" tabIndex={-1}>
        {title}
      </h1>
      <p className="detail">{describe(mode, email) ?? detail}</p>
      <form
        method="post"
        ref={form}
        noValidate
        onSubmit={onSubmit}
        onInput={clear}
        aria-busy={pending}
      >
        <noscript>Ative o JavaScript para acessar sua conta.</noscript>
        {mode === "confirm" && email !== null && <AccountName email={email} />}
        {mode !== "account" && (
          <FieldSet disabled={disabled}>
            <CredentialsFields mode={mode} problem={problem} onRecover={recover} />
          </FieldSet>
        )}
        {problem?.field === "general" && (
          <p role="alert" tabIndex={-1}>
            {problem.message}
          </p>
        )}
        <Button variant="access" type="submit" disabled={disabled}>
          {pending ? busy : action}
          {mode === "account" ? <LogOut aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
        </Button>
      </form>
      <ModeSwitch mode={mode} disabled={disabled} change={change} />
    </section>
  );
}
