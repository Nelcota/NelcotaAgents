import { type MouseEventHandler, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";

import { Eye, EyeOff, LockKeyhole, Mail } from "../../icons/people";
import { MAX_EMAIL, MIN_PASSWORD } from "../credentials";
import type { AccessProblem, Mode } from "./submission";

function EmailField({ problem }: { problem: AccessProblem }) {
  const emailError = problem?.field === "email";

  return (
    <Field className="field">
      <FieldLabel htmlFor="email">E-mail</FieldLabel>
      <InputGroup className="control">
        <Mail aria-hidden="true" />
        <InputGroupInput
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder="voce@exemplo.com"
          maxLength={MAX_EMAIL}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={emailError}
          aria-describedby={emailError ? "email-error" : undefined}
        />
      </InputGroup>
      {emailError && (
        <p role="alert" id="email-error">
          {problem.message}
        </p>
      )}
    </Field>
  );
}

// Password managers need the account name to offer the right password.
export function AccountName({ email }: { email: string }) {
  return (
    <input
      id="account-name"
      className="visually-hidden"
      type="email"
      autoComplete="username"
      value={email}
      readOnly
      tabIndex={-1}
      aria-hidden="true"
    />
  );
}

type FieldProps = {
  mode: Mode;
  problem: AccessProblem;
  onRecover: MouseEventHandler<HTMLButtonElement>;
};

// These modes ask for the password the person already has.
function asksCurrent(mode: Mode) {
  return mode === "login" || mode === "confirm";
}

function passwordLabels(mode: Mode, confirm: boolean) {
  if (confirm) {
    return {
      id: "confirm",
      label: "Confirmar senha",
      hint: "Repita a nova senha",
      target: "confirmação da senha",
    };
  }

  return {
    id: "password",
    label: mode === "reset" ? "Nova senha" : "Senha",
    hint: asksCurrent(mode) ? "Digite sua senha" : `Mínimo de ${MIN_PASSWORD} caracteres`,
    target: "senha",
  };
}

function PasswordField({
  mode,
  problem,
  onRecover,
  confirm = false,
}: FieldProps & { confirm?: boolean }) {
  const [visible, setVisible] = useState(false);
  const { id, label, hint, target } = passwordLabels(mode, confirm);
  const passwordError = problem?.field === id;
  const current = asksCurrent(mode);
  const visibility = visible ? "Ocultar" : "Mostrar";

  return (
    <Field className="field">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup className="control">
        <LockKeyhole aria-hidden="true" />
        <InputGroupInput
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          required
          autoComplete={current ? "current-password" : "new-password"}
          placeholder={hint}
          minLength={MIN_PASSWORD}
          aria-invalid={passwordError}
          aria-describedby={passwordError ? `${id}-error` : undefined}
          autoCapitalize="none"
          spellCheck={false}
        />
        <Button
          type="button"
          className="reveal"
          aria-controls={id}
          aria-label={`${visibility} ${target}`}
          onPointerDown={(event) => {
            if (event.button === 0 && document.activeElement?.id === id) {
              event.preventDefault();
            }
          }}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      </InputGroup>
      {passwordError && (
        <p role="alert" id={`${id}-error`}>
          {problem.message}
        </p>
      )}
      {current && (
        <Button className="forgot" type="button" onClick={onRecover}>
          Esqueci minha senha
        </Button>
      )}
    </Field>
  );
}

export function CredentialsFields(props: FieldProps) {
  return (
    <>
      {props.mode !== "reset" && props.mode !== "confirm" && <EmailField problem={props.problem} />}
      {props.mode !== "recover" && <PasswordField key={props.mode} {...props} />}
      {props.mode === "reset" && <PasswordField confirm {...props} />}
    </>
  );
}
