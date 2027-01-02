import type { MouseEventHandler } from "react";

import { Button } from "@/components/ui/button";

import { RESET_MINUTES } from "../credentials";
import { emailWord, Notice } from "../notice";
import { Resend } from "./resend";

export type ResultKind = "invalid" | "recover" | "reset" | "register" | "unconfirmed" | "expired";

type ResultProps = {
  kind: ResultKind;
  email: string;
  recover: MouseEventHandler<HTMLButtonElement>;
  restart: MouseEventHandler<HTMLButtonElement>;
};

function BackToLogin() {
  return (
    <Button variant="access" asChild>
      <a href="/">Voltar ao login</a>
    </Button>
  );
}

function RecoverySent({ recover }: Pick<ResultProps, "recover">) {
  return (
    <Notice
      title="Confira seu e-mail"
      detail={
        <>
          Se houver uma conta com esse {emailWord}, você receberá um link válido por {RESET_MINUTES}{" "}
          minutos. Confira também a pasta de spam.
        </>
      }
    >
      <BackToLogin />
      <p className="switch">
        <Button type="button" className="whole-word" onClick={recover}>
          Tentar outro e-mail
        </Button>
      </p>
    </Notice>
  );
}

export function Result({ kind, email, recover, restart }: ResultProps) {
  switch (kind) {
    case "recover":
      return <RecoverySent recover={recover} />;
    case "invalid":
      return (
        <Notice
          title="Link inválido"
          detail="Este link expirou ou já foi usado. Solicite outro para redefinir sua senha."
        >
          <Button type="button" variant="access" onClick={recover}>
            Solicitar novo link
          </Button>
        </Notice>
      );
    case "expired":
      return (
        <Notice
          title="Link inválido"
          detail="Este link expirou ou foi alterado. Entre na sua conta para receber outro."
        >
          <BackToLogin />
        </Notice>
      );
    case "reset":
      return (
        <Notice title="Senha alterada" detail="Entre na sua conta com a nova senha.">
          <BackToLogin />
        </Notice>
      );
    case "register":
      return (
        <Notice
          title="Confira seu e-mail"
          detail={`Enviamos uma mensagem para ${email} com o próximo passo. Confira também a pasta de spam.`}
        >
          <BackToLogin />
          <Resend email={email}>
            <Button type="button" className="whole-word" onClick={restart}>
              Usar outro e-mail
            </Button>
          </Resend>
        </Notice>
      );
    case "unconfirmed":
      return (
        <Notice
          title="Confirme seu e-mail"
          detail={
            <>
              Falta confirmar seu {emailWord} para entrar. Enviamos um novo link para {email}.
            </>
          }
        >
          <BackToLogin />
          <Resend email={email} />
        </Notice>
      );
  }
}
