import type { MouseEventHandler } from "react";

import { Button } from "@/components/ui/button";

import { RESET_MINUTES } from "../credentials";

const notices = {
  invalid: {
    title: "Link inválido",
    detail: "Este link expirou ou já foi usado. Solicite outro para redefinir sua senha.",
  },
  recover: {
    title: "Confira seu e-mail",
    detail: `Se houver uma conta com esse e-mail, você receberá um link válido por ${RESET_MINUTES} minutos. Confira também a pasta de spam.`,
  },
  reset: { title: "Senha alterada", detail: "Entre na sua conta com a nova senha." },
};

export function Notice({
  kind,
  request,
}: {
  kind: keyof typeof notices;
  request: MouseEventHandler<HTMLButtonElement>;
}) {
  const { title, detail } = notices[kind];

  return (
    <section className="notice" aria-labelledby="title">
      <title>{`${title} · Nelcota Agents`}</title>
      <h1 id="title" tabIndex={-1}>
        {title}
      </h1>
      <p className="detail" aria-live="polite">
        {detail}
      </p>
      {kind === "invalid" && (
        <Button type="button" variant="access" onClick={request}>
          Solicitar novo link
        </Button>
      )}
      {kind !== "invalid" && (
        <Button variant="access" asChild>
          <a href="/">Voltar ao login</a>
        </Button>
      )}
      {kind === "recover" && (
        <p className="switch">
          <Button type="button" onClick={request}>
            Tentar outro e-mail
          </Button>
        </p>
      )}
    </section>
  );
}
