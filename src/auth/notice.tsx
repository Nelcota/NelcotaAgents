import { type ReactNode, useEffect, useRef } from "react";

// The browser may break a line after the hyphen and split the word.
export const emailWord = <span className="whole-word">e-mail</span>;

type NoticeProps = {
  title: string;
  detail: ReactNode;
  code?: string;
  takesFocus?: boolean;
  children?: ReactNode;
};

export function Notice({ title, detail, code, takesFocus = true, children }: NoticeProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (takesFocus) {
      heading.current?.focus();
    }
  }, [takesFocus]);

  return (
    <section className="notice" aria-labelledby="title">
      <title>{`${title} · Nelcota Agents`}</title>
      {code !== undefined && <p className="error-code">{code}</p>}
      <h1 id="title" ref={heading} tabIndex={-1}>
        {title}
      </h1>
      <p className="detail" aria-live="polite">
        {detail}
      </p>
      {children}
    </section>
  );
}
