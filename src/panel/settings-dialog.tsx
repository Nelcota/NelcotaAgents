import { useNavigate, useRouter } from "@tanstack/react-router";
import { useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { X } from "../icons/navigation";
import { KeyRound, MonitorSmartphone, User } from "../icons/people";
import { accountSearch, type AccountSection, accountSections, type PanelData } from "./model";
import { Sessions } from "./overview";
import { Profile, Security } from "./settings";

const tabs = {
  configuracoes: { icon: User, label: "Perfil", view: Profile },
  seguranca: { icon: KeyRound, label: "Segurança", view: Security },
  sessoes: { icon: MonitorSmartphone, label: "Sessões", view: Sessions },
};

type SettingsProps = { account: PanelData; active: AccountSection | undefined };

function SettingsTabs({ account, active }: SettingsProps) {
  return (
    <>
      <div className="settings-nav">
        <DialogTitle>Configurações</DialogTitle>
        <TabsList aria-label="Configurações da conta">
          {accountSections.map((key) => {
            const { icon: Icon, label } = tabs[key];

            return (
              <TabsTrigger key={key} value={key}>
                <Icon />
                {label}
                {key === "sessoes" && (
                  <Badge className="nav-count" aria-hidden="true">
                    {account.sessions.length}
                  </Badge>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>
      <DialogClose className="icon-action settings-close" aria-label="Fechar configurações">
        <X />
      </DialogClose>
      {accountSections.map((key) => {
        const View = tabs[key].view;

        return (
          <TabsContent
            key={key}
            value={key}
            className="settings-pane"
            forceMount={key === "sessoes" ? undefined : true}
            hidden={active !== key}
          >
            <View account={account} />
          </TabsContent>
        );
      })}
    </>
  );
}

function useSettingsNavigation() {
  const { history } = useRouter();
  const navigate = useNavigate({ from: "/painel" });

  return function change(conta?: AccountSection) {
    if (
      conta === undefined &&
      history.location.state.openedSettings === true &&
      history.canGoBack()
    ) {
      history.back();

      return;
    }

    navigate({
      search: (search) => accountSearch(search, conta),
      replace: true,
      resetScroll: false,
      state: true,
    }).catch(() => window.location.reload());
  };
}

function returnTarget() {
  const previous = document.activeElement;
  if (previous?.closest(".mobile") != null) {
    return document.querySelector<HTMLElement>(".open-nav");
  }

  if (previous?.closest(".finder") != null) {
    return document.querySelector<HTMLElement>(".find-button");
  }

  return previous instanceof HTMLElement ? previous : null;
}

export function SettingsDialog({ active, account }: SettingsProps) {
  const change = useSettingsNavigation();
  const trigger = useRef<HTMLElement | null>(null);

  return (
    <Dialog
      open={active !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          change();
        }
      }}
    >
      <DialogContent
        className="panel-dialog settings-dialog"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          trigger.current = returnTarget();
          event.preventDefault();
          document.querySelector<HTMLElement>('.settings-nav [aria-selected="true"]')?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = trigger.current;
          if (
            target?.isConnected === true &&
            target !== document.body &&
            target.getClientRects().length > 0
          ) {
            target.focus({ preventScroll: true });

            return;
          }

          document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
        }}
      >
        <Tabs
          className="settings-tabs"
          value={active ?? ""}
          orientation="horizontal"
          onValueChange={(value) => {
            const next = accountSections.find((key) => key === value);
            if (next !== undefined) {
              change(next);
            }
          }}
        >
          <SettingsTabs active={active} account={account} />
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
