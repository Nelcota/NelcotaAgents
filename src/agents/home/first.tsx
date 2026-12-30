import { Link } from "@tanstack/react-router";

import { AgentPortrait } from "../portrait";
import { presets } from "../presets";

export function FirstAgent() {
  return (
    <section className="first-agent">
      <h2>Quem vai te ajudar primeiro?</h2>
      <p>Escolha um agente quase pronto. Você ajusta o que quiser antes de criar.</p>
      <ul>
        {presets.map(({ name, appearance, wish, pitch }) => (
          <li key={name}>
            <AgentPortrait look={appearance} large />
            <h3>{wish}</h3>
            <p>{pitch}</p>
            <Link
              to="/painel"
              search={{ aba: "agentes", criar: name }}
              state={{ openedEditor: true }}
              className="ag-btn"
              aria-label={`Começar com ${name}: ${wish}`}
            >
              Começar com {name}
            </Link>
          </li>
        ))}
      </ul>
      <Link
        to="/painel"
        search={{ aba: "agentes", criar: "zero" }}
        state={{ openedEditor: true }}
        className="text-link"
      >
        Prefiro criar do zero
      </Link>
    </section>
  );
}
