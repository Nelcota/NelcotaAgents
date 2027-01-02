import { AccessForm } from "../form/access-form";
import { Frame } from "../frame";
import { checkResetLink } from "./actions";
import { PendingLink } from "./pending-link";
import { useLink } from "./use-link";

export function ResetLink({ token }: { token: string | null }) {
  const { answer, retry } = useLink(token, checkResetLink);

  if (answer === "checking" || typeof answer === "object") {
    return (
      <Frame>
        <PendingLink problem={answer === "checking" ? null : answer.message} retry={retry} />
      </Frame>
    );
  }

  // The form answers a missing token with the invalid link notice and the way to ask for another.
  return (
    <Frame>
      <AccessForm email={null} token={answer === "accepted" ? (token ?? "") : ""} initial="reset" />
    </Frame>
  );
}
