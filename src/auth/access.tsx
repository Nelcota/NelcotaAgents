import { AccessForm } from "./form/access-form";
import { Frame } from "./frame";

export function Access({ email }: { email: string | null }) {
  const initial = email === null ? "login" : "account";

  return (
    <Frame>
      <AccessForm key={initial} email={email} token="" initial={initial} />
    </Frame>
  );
}
