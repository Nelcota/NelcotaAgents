import { useHydrated, useRouter } from "@tanstack/react-router";
import { type SubmitEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { client } from "../auth/client";
import { passwordChange, profileRequest } from "../auth/credentials";

type Change = "profile" | "password" | "sessions";
type FieldName = "name" | "current" | "next" | "confirm";
type Failure = { field?: FieldName; message: string };
const success = {
  profile: "Perfil atualizado.",
  password: "Senha alterada. As outras sessões foram encerradas.",
  sessions: "Outras sessões encerradas.",
};

async function save(change: Change, values: FormData) {
  const fetchOptions = { signal: AbortSignal.timeout(15000) };
  if (change === "profile") {
    const parsed = profileRequest.safeParse({ name: values.get("name") });
    if (!parsed.success) {
      return { field: "name", message: "Informe um nome válido." } as const;
    }

    const { error } = await client.updateUser({ ...parsed.data, fetchOptions });

    return error;
  }

  if (change === "sessions") {
    const { error } = await client.revokeOtherSessions({ fetchOptions });

    return error;
  }

  const parsed = passwordChange.safeParse({
    currentPassword: values.get("current"),
    newPassword: values.get("next"),
    revokeOtherSessions: true,
  });
  if (!parsed.success) {
    return {
      field: "next",
      message: "Informe uma nova senha válida e diferente da atual.",
    } as const;
  }

  if (parsed.data.newPassword !== values.get("confirm")) {
    return { field: "confirm", message: "As senhas não coincidem." } as const;
  }

  const { error } = await client.changePassword({ ...parsed.data, fetchOptions });

  return error;
}

function message(error: NonNullable<Awaited<ReturnType<typeof save>>>): Failure {
  if ("field" in error) {
    return error;
  }

  if (error.status === 429) {
    return { message: "Muitas tentativas. Aguarde um minuto." };
  }

  if (error.code === "INVALID_PASSWORD") {
    return { field: "current", message: "A senha atual está incorreta." };
  }

  return { message: "Não foi possível salvar. Tente novamente." };
}

function useFeedback(change: Change) {
  const [feedback, setFeedback] = useState<Failure | "success" | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const failure = feedback === "success" ? null : feedback;

  useEffect(() => {
    if (failure?.field !== undefined) {
      const input = formRef.current?.elements.namedItem(failure.field);
      if (input instanceof HTMLInputElement) {
        input.focus();
      }
    }
  }, [failure]);

  const status = (
    <>
      {feedback === "success" && <output>{success[change]}</output>}
      {failure !== null && failure.field === undefined && <p role="alert">{failure.message}</p>}
    </>
  );

  return { formRef, setFeedback, failure, status, clear: () => setFeedback(null) };
}

export function useChange(change: Change) {
  const hydrated = useHydrated();
  const [saving, setSaving] = useState(false);
  const pending = saving || !hydrated;
  const { setFeedback, ...feedback } = useFeedback(change);
  const router = useRouter();

  async function submit(form: HTMLFormElement, values: FormData) {
    try {
      const error = await save(change, values);
      if (error !== null) {
        if ("status" in error && error.status === 401 && error.code !== "INVALID_PASSWORD") {
          window.location.replace("/");

          return;
        }

        setFeedback(message(error));

        return;
      }

      if (change === "password") {
        form.reset();
      }

      setFeedback("success");
      if (!form.isConnected || form.closest("[hidden]") !== null) {
        toast.success(success[change]);
      }

      await router.invalidate({ sync: true });
      if (change === "profile") {
        form.reset();
      }
    } catch {
      setFeedback({ message: "Confira sua conexão e recarregue a página." });
    } finally {
      setSaving(false);
    }
  }

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }

    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    feedback.clear();
    submit(form, values).catch(() =>
      setFeedback({ message: "Recarregue a página e tente de novo." }),
    );
  }

  return { onSubmit, pending, saving, ...feedback };
}
