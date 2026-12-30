import { useNavigate } from "@tanstack/react-router";
import { type Dispatch, type SetStateAction, useEffect, useLayoutEffect, useRef } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { CornerDownLeft, Search, X } from "../icons/navigation";
import {
  accountSections,
  adminOnly,
  type MenuSection,
  menuSections,
  pages,
  panelTarget,
} from "./model";

const settingsKeywords = accountSections.flatMap((key) => [
  pages[key].label,
  ...pages[key].keywords.split(" "),
]);

type FinderProps = { isAdmin: boolean; open: boolean; setOpen: Dispatch<SetStateAction<boolean>> };

function useFinder({ open, setOpen }: Omit<FinderProps, "isAdmin">) {
  const opener = useRef<HTMLElement>(null);
  const navigate = useNavigate({ from: "/painel" });
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (document.querySelector(".settings-dialog") !== null) {
          return;
        }

        setOpen((value) => !value);
      }
    }

    window.addEventListener("keydown", shortcut);

    return () => window.removeEventListener("keydown", shortcut);
  }, [setOpen]);

  function select(section: MenuSection) {
    setOpen(false);
    navigate(panelTarget(section)).catch(() => window.location.assign("/painel"));
  }

  // The search opens from the menu, the top bar or the keyboard, and returns to where it was.
  useLayoutEffect(() => {
    if (open && document.activeElement instanceof HTMLElement) {
      opener.current = document.activeElement;
    }
  }, [open]);

  function restore(event: Event) {
    event.preventDefault();
    opener.current?.focus({ preventScroll: true });
  }

  return { select, restore };
}

export function Finder({ isAdmin, open, setOpen }: FinderProps) {
  const { select, restore } = useFinder({ open, setOpen });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className="icon-action find-button"
        title="Buscar no painel (Ctrl K)"
        aria-label="Buscar no painel"
        aria-keyshortcuts="Control+k Meta+k"
      >
        <Search aria-hidden="true" />
      </DialogTrigger>

      <DialogContent
        className="panel-dialog finder"
        aria-describedby={undefined}
        onCloseAutoFocus={restore}
      >
        <DialogTitle className="visually-hidden">Buscar no painel</DialogTitle>
        <Command label="Buscar no painel">
          <div className="find-input">
            <Search />
            <CommandInput placeholder="Buscar no painel…" />
            <DialogClose className="icon-action" aria-label="Fechar busca">
              <X />
            </DialogClose>
          </div>
          <CommandList label="Páginas">
            <CommandEmpty>Nenhuma página encontrada.</CommandEmpty>
            <CommandGroup>
              {menuSections.map((key) => {
                if (adminOnly(key) && !isAdmin) {
                  return null;
                }

                const { icon: Icon, label, keywords } = pages[key];

                return (
                  <CommandItem
                    key={key}
                    value={label}
                    keywords={key === "configuracoes" ? settingsKeywords : keywords.split(" ")}
                    onSelect={() => select(key)}
                  >
                    <Icon />
                    {label}
                    <CornerDownLeft aria-hidden="true" />
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
