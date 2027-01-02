import { useEffect, useState } from "react";

import { requestFailure } from "../failure";
import type { LinkAnswer } from "./actions";

type Check = (token: string, signal: AbortSignal) => Promise<LinkAnswer>;

// The token lives in the address fragment, which only exists after the page loads in the browser.
export function useLink(token: string | null, check: Check) {
  const [answer, setAnswer] = useState<LinkAnswer | "checking">("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (token === null) {
      return;
    }

    const leaving = new AbortController();

    function settle(next: LinkAnswer) {
      if (!leaving.signal.aborted) {
        setAnswer(next);
      }
    }

    check(token, leaving.signal)
      .then(settle)
      .catch((reason: unknown) => settle({ message: requestFailure(reason) }));

    return () => leaving.abort();
  }, [token, check, attempt]);

  function retry() {
    setAnswer("checking");
    setAttempt(attempt + 1);
  }

  return { answer, retry };
}
