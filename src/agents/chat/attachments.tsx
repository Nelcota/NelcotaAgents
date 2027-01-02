import { type Dispatch, type SetStateAction, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Plus, X } from "../../icons/navigation";
import { Document, Picture, Spark } from "../../icons/work";
import { type Attachment, type Enclosure, MAX_FILES } from "../attachment";
import type { AgentFunction } from "./functions";
import { documentTypes, prepare } from "./prepare";

const full = `Cabem até ${MAX_FILES} arquivos em cada mensagem.`;

type Kept = {
  files: readonly Attachment[];
  change: Dispatch<SetStateAction<Attachment[]>>;
};

export function useAttaching({ files, change }: Kept) {
  const [readings, setReadings] = useState(0);
  const [note, setNote] = useState("");

  async function add(chosen: readonly File[]) {
    const room = MAX_FILES - files.length;
    setReadings((count) => count + 1);
    const prepared = await Promise.all(chosen.slice(0, room).map(prepare));
    setReadings((count) => count - 1);
    const added = prepared.flatMap((one) => (one.ok ? [one.file] : []));
    const notes = prepared.map((one) => (one.ok ? one.note : one.error));
    // The person may have removed or added something while these were being read.
    change((current) => [...current, ...added].slice(0, MAX_FILES));
    setNote([...notes, chosen.length > room ? full : ""].filter((text) => text !== "").join(" "));
  }

  function remove(file: Attachment) {
    change((current) => current.filter((one) => one !== file));
    setNote("");
  }

  return { reading: readings > 0, note, add, remove, clear: () => setNote("") };
}

export type Attaching = ReturnType<typeof useAttaching>;

type AddProps = {
  attaching: Attaching;
  functions: readonly AgentFunction[];
  choose: (text: string) => void;
};

export function AddTool({ attaching, functions, choose }: AddProps) {
  const photos = useRef<HTMLInputElement>(null);
  const documents = useRef<HTMLInputElement>(null);

  function pick(input: HTMLInputElement) {
    attaching.add([...(input.files ?? [])]).catch(reportError);
    // The same file can be chosen again after it is removed.
    input.value = "";
  }

  return (
    <>
      <input
        ref={photos}
        type="file"
        aria-label="Fotos"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => pick(event.target)}
      />
      <input
        ref={documents}
        type="file"
        aria-label="Arquivos"
        accept={documentTypes}
        multiple
        hidden
        onChange={(event) => pick(event.target)}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={attaching.reading}
          aria-label="Adicionar foto, arquivo ou função"
          title="Adicionar"
        >
          <Plus />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="panel-dialog stage-menu talk-menu"
          side="top"
          align="start"
          sideOffset={14}
          aria-label="Adicionar"
        >
          <DropdownMenuItem onSelect={() => photos.current?.click()}>
            <Picture /> Foto
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => documents.current?.click()}>
            <Document /> Arquivo PDF ou texto
          </DropdownMenuItem>
          <hr />
          {functions.map(({ label, text }) => (
            <DropdownMenuItem key={label} onSelect={() => choose(text)}>
              <Spark /> {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function Face({ kind, name, preview }: Enclosure) {
  return (
    <>
      {preview === null ? <Document /> : <img src={`data:image/jpeg;base64,${preview}`} alt="" />}
      <span>
        <span className="visually-hidden">{kind === "photo" ? "Foto: " : "Arquivo: "}</span>
        {name}
      </span>
    </>
  );
}

export function enclosureOf(file: Attachment): Enclosure {
  const { kind, name } = file;

  return { kind, name, preview: file.kind === "photo" ? file.preview : null };
}

export function Tray({ files, attaching }: { files: readonly Attachment[]; attaching: Attaching }) {
  if (files.length === 0 && !attaching.reading) {
    return null;
  }

  return (
    <ul className="talk-files" aria-label="Arquivos da mensagem">
      {files.map((file, index) => (
        <li key={index}>
          <Face {...enclosureOf(file)} />
          <Button
            type="button"
            aria-label={`Remover ${file.name}`}
            title="Remover"
            onClick={() => attaching.remove(file)}
          >
            <X />
          </Button>
        </li>
      ))}
      {attaching.reading && (
        <li className="talk-reading">
          <output>Lendo o arquivo…</output>
        </li>
      )}
    </ul>
  );
}

export function Enclosures({ files }: { files: readonly Enclosure[] }) {
  return (
    <ul className="talk-files" aria-label="Arquivos enviados">
      {files.map((file, index) => (
        <li key={index}>
          <Face {...file} />
        </li>
      ))}
    </ul>
  );
}
