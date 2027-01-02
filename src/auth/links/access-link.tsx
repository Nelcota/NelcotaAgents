import { AccessForm } from "../form/access-form";
import { Frame } from "../frame";
import { checkConfirmationLink, checkResetLink } from "./actions";
import { PendingLink } from "./pending-link";
import { useLink } from "./use-link";

const checks = { reset: checkResetLink, confirm: checkConfirmationLink };

type AccessLinkProps = { purpose: keyof typeof checks; token: string | null };

export function AccessLink({ purpose, token }: AccessLinkProps) {
  const { answer, retry } = useLink(token, checks[purpose]);

  if (answer === null || answer.kind === "problem") {
    return (
      <Frame>
        <PendingLink problem={answer?.message ?? null} retry={retry} />
      </Frame>
    );
  }

  const accepted = answer.kind === "accepted";

  // The form answers a missing token with the invalid link notice and the way to get another.
  return (
    <Frame>
      <AccessForm
        email={accepted ? answer.email : null}
        token={accepted ? (token ?? "") : ""}
        initial={purpose}
      />
    </Frame>
  );
}
