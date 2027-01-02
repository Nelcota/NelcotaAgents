const offline = "Não conseguimos conectar. Verifique sua internet.";
const slow = "A resposta demorou demais. Tente novamente.";
const server = "O problema é do nosso lado. Tente novamente em instantes.";

export function answerFailure(status: number) {
  return status === 429 ? "Muitas tentativas. Aguarde um minuto." : server;
}

// Each browser words a lost connection its own way, always in a TypeError.
export function lostConnection(reason: unknown) {
  return reason instanceof TypeError && /fetch|network|load failed/i.test(reason.message);
}

// A request that got no answer rejects with the reason of its signal or with a network error.
export function requestFailure(reason: unknown) {
  return reason instanceof DOMException && reason.name === "TimeoutError" ? slow : offline;
}
