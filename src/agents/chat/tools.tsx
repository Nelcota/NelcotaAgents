import type { ReactNode } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { ChevronDown } from "../../icons/navigation";
import { Spark } from "../../icons/work";
import { AgentPortrait } from "../portrait";
import { type Preset, presets } from "../presets";
import type { AgentFunction } from "./functions";

function Tool({
  label,
  title,
  children,
}: {
  label: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="talk-tool" title={title}>
        {label}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="panel-dialog stage-menu talk-menu"
        side="top"
        align="end"
        sideOffset={14}
        aria-label={title}
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type FunctionsProps = { functions: readonly AgentFunction[]; choose: (text: string) => void };

export function FunctionsTool({ functions, choose }: FunctionsProps) {
  const label = (
    <>
      <Spark />
      <span>Funções</span>
    </>
  );

  return (
    <Tool title="Funções" label={label}>
      {functions.map(({ label: name, text }) => (
        <DropdownMenuItem key={name} onSelect={() => choose(text)}>
          <Spark /> {name}
        </DropdownMenuItem>
      ))}
    </Tool>
  );
}

type HelperProps = { helper: Preset; choose: (preset: Preset) => void };

export function HelperTool({ helper, choose }: HelperProps) {
  const label = (
    <>
      <span>{helper.role}</span>
      <ChevronDown />
    </>
  );

  return (
    <Tool title="Escolher quem ajuda" label={label}>
      {presets.map((preset) => (
        <DropdownMenuItem key={preset.name} onSelect={() => choose(preset)}>
          <AgentPortrait look={preset.appearance} /> {preset.role}
        </DropdownMenuItem>
      ))}
    </Tool>
  );
}
