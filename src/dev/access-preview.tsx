import { useLocation } from "@tanstack/react-router";

import { Access } from "../auth/access";

import styles from "./preview.css?inline";

const samples = import.meta.env.DEV
  ? [
      { key: "demo", label: "Demo data", email: "ana@example.com" },
      {
        key: "worst",
        label: "Worst case",
        email: `${"finance.operations.".repeat(3)}reports@${"northwind-industries-holdings.".repeat(6)}mail.test`,
      },
      { key: "short", label: "Short", email: "a@b.test" },
      { key: "empty", label: "Empty", email: null },
    ]
  : [];

export function AccessPreview({ email }: { email: string | null }) {
  const query = useLocation({ select: (location) => location.searchStr });
  const params = new URLSearchParams(query);
  const sample = samples.find((item) => item.key === params.get("data"));

  if (sample === undefined) {
    return <Access email={email} />;
  }

  const large = params.get("zoom") === "2";

  return (
    <>
      <style>{styles}</style>
      <div
        className="preview"
        inert={sample.email !== null}
        onSubmitCapture={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <Access email={sample.email} />
      </div>
      <nav aria-label="Test data" className="preview-controls" data-large={large}>
        {samples.map((item) => (
          <a
            key={item.key}
            href={`/?data=${item.key}${large ? "&zoom=2" : ""}`}
            aria-current={sample === item ? "page" : undefined}
          >
            {item.label}
          </a>
        ))}
        <a href={`/?data=${sample.key}${large ? "" : "&zoom=2"}`}>{large ? "100%" : "200%"}</a>
      </nav>
    </>
  );
}
