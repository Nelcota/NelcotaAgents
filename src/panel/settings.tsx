import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";

import { MAX_NAME, MAX_PASSWORD, MIN_PASSWORD } from "../auth/credentials";
import { Eye, EyeOff } from "../icons/people";
import { Avatar } from "./menu/account";
import { displayName, formatDate, type PanelData } from "./model";
import { useChange } from "./use-change";

function SaveButton({
  pending,
  saving,
  label,
}: {
  pending: boolean;
  saving: boolean;
  label: string;
}) {
  return (
    <Button
      type="submit"
      variant="primary"
      className="save-button"
      disabled={pending}
      aria-busy={saving}
    >
      <span aria-hidden={saving}>{label}</span>
      {saving && <span>Salvando…</span>}
    </Button>
  );
}

function ProfileSummary({ account }: { account: PanelData }) {
  return (
    <div className="profile-summary">
      <Avatar account={account} />
      <div>
        <strong>{displayName(account)}</strong>
        <p dir="ltr">{account.email}</p>
      </div>
    </div>
  );
}

function ProfileDetails({ account }: { account: PanelData }) {
  return (
    <dl className="profile-details">
      <div>
        <dt>Tipo de conta</dt>
        <dd>{account.isAdmin ? "Administrador" : "Usuário"}</dd>
      </div>
      <div>
        <dt>Conta criada em</dt>
        <dd>{formatDate(account.joined)}</dd>
      </div>
    </dl>
  );
}

export function Profile({ account }: { account: PanelData }) {
  const { onSubmit, pending, saving, status, clear, failure, formRef } = useChange("profile");
  const saved = displayName(account);
  const [draft, setDraft] = useState<string | null>(null);
  const changed = draft !== null && draft !== saved;
  const invalid = failure?.field === "name";

  return (
    <>
      <h3>Meu perfil</h3>
      <form
        ref={formRef}
        className="settings-form"
        method="post"
        onSubmit={onSubmit}
        onInput={clear}
        onReset={() => setDraft(null)}
      >
        <ProfileSummary account={account} />
        <Field className="settings-field">
          <FieldLabel htmlFor="profile-name">Nome de exibição</FieldLabel>
          <Input
            id="profile-name"
            name="name"
            required
            maxLength={MAX_NAME}
            value={draft ?? saved}
            onChange={(event) => setDraft(event.target.value)}
            aria-invalid={invalid}
            aria-describedby={invalid ? "name-error" : undefined}
            autoComplete="name"
            disabled={pending}
          />
          {invalid && (
            <p role="alert" id="name-error">
              {failure.message}
            </p>
          )}
        </Field>
        <ProfileDetails account={account} />
        <div className="panel-actions">
          {status}
          {changed && (
            <Button
              type="button"
              disabled={pending}
              variant="secondary"
              onClick={() => {
                setDraft(null);
                clear();
              }}
            >
              Cancelar
            </Button>
          )}
          <SaveButton pending={pending || !changed} saving={saving} label="Salvar alterações" />
        </div>
      </form>
    </>
  );
}

function keepInputFocus(event: React.PointerEvent<HTMLButtonElement>) {
  if (
    event.button === 0 &&
    document.activeElement?.id === event.currentTarget.getAttribute("aria-controls")
  ) {
    event.preventDefault();
  }
}

const passwords = {
  current: "Senha atual",
  next: "Nova senha",
  confirm: "Confirmar nova senha",
};

function visibilityLabel(name: keyof typeof passwords, visible: boolean) {
  const action = visible ? "Ocultar" : "Mostrar";
  const target = name === "confirm" ? "confirmação da nova senha" : passwords[name].toLowerCase();

  return `${action} ${target}`;
}

function PasswordField({
  name,
  pending,
  error,
}: {
  name: keyof typeof passwords;
  pending: boolean;
  error: string | undefined;
}) {
  const [visible, setVisible] = useState(false);
  const label = passwords[name];
  const id = "panel-" + name;
  const description = name === "next" ? "password-length" : undefined;

  return (
    <Field className="settings-field">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup className="password-input">
        <InputGroupInput
          id={id}
          type={visible ? "text" : "password"}
          name={name}
          required
          disabled={pending}
          autoComplete={name === "current" ? "current-password" : "new-password"}
          autoCapitalize="none"
          spellCheck={false}
          minLength={MIN_PASSWORD}
          maxLength={MAX_PASSWORD}
          aria-invalid={error !== undefined}
          aria-describedby={error !== undefined ? id + "-error" : description}
        />
        <Button
          type="button"
          size="icon"
          aria-controls={id}
          aria-label={visibilityLabel(name, visible)}
          onPointerDown={keepInputFocus}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      </InputGroup>
      {error !== undefined && (
        <p role="alert" id={id + "-error"}>
          {error}
        </p>
      )}
      {name === "next" && error === undefined && (
        <p id="password-length">
          Use de {MIN_PASSWORD} a {MAX_PASSWORD} caracteres.
        </p>
      )}
    </Field>
  );
}

export function Security({ account }: { account: PanelData }) {
  const { onSubmit, pending, saving, status, clear, failure, formRef } = useChange("password");
  const [revision, setRevision] = useState(0);

  return (
    <>
      <h3>Alterar senha</h3>
      <p className="panel-description">Ao alterar a senha, você sairá dos outros dispositivos.</p>
      <form
        ref={formRef}
        className="settings-form"
        method="post"
        onSubmit={onSubmit}
        onInput={clear}
        onReset={() => setRevision((value) => value + 1)}
      >
        <Input hidden readOnly autoComplete="username" value={account.email} aria-label="E-mail" />
        {(["current", "next", "confirm"] as const).map((name) => (
          <PasswordField
            key={name + revision}
            name={name}
            pending={pending}
            error={failure?.field === name ? failure.message : undefined}
          />
        ))}
        <div className="panel-actions">
          {status}
          <SaveButton pending={pending} saving={saving} label="Alterar senha" />
        </div>
      </form>
    </>
  );
}
