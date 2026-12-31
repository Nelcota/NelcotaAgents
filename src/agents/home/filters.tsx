import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";

import { Filter } from "../../icons/actions";
import { Search, X } from "../../icons/navigation";
import { Check } from "../../icons/status";
import type { Profile } from "../model";
import { type Routine, routineNames, routineOf, routines } from "./order";

const MAX_TERM = 80;
const URL_DELAY_MS = 250;

// The list answers at once. The address follows after a pause, so Back and a reload keep the search.
export function useFilters() {
  const { busca = "", rotina } = useSearch({ from: "/painel" });
  const navigate = useNavigate({ from: "/painel" });
  const [term, setTerm] = useState(busca);
  const saved = useRef(busca);
  const timer = useRef<number | undefined>(undefined);

  // Back and Forward change the address without passing through the field.
  useEffect(() => {
    if (busca !== saved.current) {
      window.clearTimeout(timer.current);
      saved.current = busca;
      setTerm(busca);
    }
  }, [busca]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function save(value: string, next: Routine | undefined) {
    const wanted = value.trim();
    window.clearTimeout(timer.current);
    saved.current = wanted;
    navigate({
      search: (current) => ({
        ...current,
        busca: wanted === "" ? undefined : wanted,
        rotina: next,
      }),
      replace: true,
      resetScroll: false,
    }).catch(() => window.location.reload());
  }

  function look(value: string) {
    setTerm(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => save(value, rotina), URL_DELAY_MS);
  }

  function choose(next: Routine | undefined) {
    save(term, next);
  }

  function clear() {
    setTerm("");
    save("", undefined);
  }

  return { term, routine: rotina, look, choose, clear };
}

export type Filters = ReturnType<typeof useFilters>;

export function SearchField({ filters: { term, look } }: { filters: Filters }) {
  const field = useRef<HTMLInputElement>(null);

  function erase() {
    look("");
    field.current?.focus();
  }

  return (
    <search>
      <InputGroup className="agent-search">
        <Search />
        <InputGroupInput
          ref={field}
          type="search"
          value={term}
          aria-label="Buscar agente"
          placeholder="Buscar agente"
          maxLength={MAX_TERM}
          autoComplete="off"
          onChange={(event) => look(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && term !== "") {
              event.preventDefault();
              erase();
            }
          }}
        />
        {term !== "" && (
          <Button
            type="button"
            size="icon"
            aria-label="Limpar busca"
            title="Limpar busca"
            onClick={erase}
          >
            <X />
          </Button>
        )}
      </InputGroup>
    </search>
  );
}

const everyone = "todos";

export function RoutineFilter({ agents, filters }: { agents: Profile[]; filters: Filters }) {
  const { routine, choose } = filters;
  const present = new Set(agents.map(routineOf));
  const options = routines.filter((key) => present.has(key) || key === routine);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="ag-btn agent-filter">
        <Filter />
        {routine === undefined ? "Filtrar" : routineNames[routine]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="panel-dialog agent-filter-menu">
        <DropdownMenuRadioGroup
          value={routine ?? everyone}
          onValueChange={(value) => choose(routines.find((key) => key === value))}
        >
          <DropdownMenuRadioItem value={everyone}>
            Todos
            <DropdownMenuItemIndicator>
              <Check />
            </DropdownMenuItemIndicator>
          </DropdownMenuRadioItem>
          {options.map((key) => (
            <DropdownMenuRadioItem key={key} value={key}>
              {routineNames[key]}
              <DropdownMenuItemIndicator>
                <Check />
              </DropdownMenuItemIndicator>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
