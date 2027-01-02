import { Button } from "@/components/ui/button";

import { Frame } from "../frame";
import { Notice } from "../notice";
import { confirmEmail } from "./actions";
import { PendingLink } from "./pending-link";
import { useLink } from "./use-link";

const results = {
  accepted: {
    title: "E-mail confirmado",
    detail: "Agora você já pode entrar na sua conta.",
    action: "Entrar",
  },
  refused: {
    title: "Link inválido",
    detail: "Este link expirou ou foi alterado. Entre na sua conta para receber outro.",
    action: "Voltar ao login",
  },
};

export function ConfirmationLink({ token }: { token: string | null }) {
  const { answer, retry } = useLink(token, confirmEmail);

  if (answer === "checking" || typeof answer === "object") {
    return (
      <Frame>
        <PendingLink problem={answer === "checking" ? null : answer.message} retry={retry} />
      </Frame>
    );
  }

  const { title, detail, action } = results[answer];

  return (
    <Frame>
      <Notice title={title} detail={detail}>
        <Button variant="access" asChild>
          <a href="/">{action}</a>
        </Button>
      </Notice>
    </Frame>
  );
}
