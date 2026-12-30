import { FieldLegend, FieldSet } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { Ban } from "../../glyphs";
import {
  audio,
  colorOf,
  extras,
  eyewear,
  type Flower,
  hats,
  petals,
  recolor,
  threads,
} from "./design";
import { Dye } from "./dye";
import { imageUrl } from "./render";

const names = {
  none: "Sem",
  newsboy: "Gavroche",
  beret: "Boina",
  cap: "Boné",
  bow: "Laço",
  star: "Estrela",
  heart: "Coração",
  bucket: "Pescador",
  tophat: "Cartola",
  beanie: "Gorro",
  crown: "Coroa",
  round: "Redondos",
  shades: "De sol",
  hearts: "Coração",
  headphones: "Fones",
  earmuffs: "Protetores",
};

type Choices<T extends keyof typeof names> = {
  title: string;
  pieces: readonly T[];
  value: T;
  choose: (piece: T) => void;
};

function Pieces<T extends keyof typeof names>({ title, pieces, value, choose }: Choices<T>) {
  return (
    <FieldSet className="toy-choices flower-pieces">
      <FieldLegend className="visually-hidden">{title}</FieldLegend>
      <ToggleGroup type="single" value={value} aria-label={title}>
        {pieces.map((piece) => (
          <ToggleGroupItem type="button" key={piece} value={piece} onClick={() => choose(piece)}>
            {piece === "none" ? <Ban /> : <img alt="" src={imageUrl(piece)} />}
            {names[piece]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  );
}

const sections = [
  ["hat", "Chapéus", hats, "Cor do chapéu"],
  ["eyewear", "Óculos", eyewear, "Cor da armação"],
  ["audio", "Fones", audio, "Cor dos fones"],
  ["extra", "Detalhes", extras, "Cor do detalhe"],
] as const;

type Props = { look: Flower; change: (value: Flower) => void };

export function FlowerOptions({ look, change }: Props) {
  return (
    <Tabs defaultValue="hat" className="toy-options flower-options">
      <Dye
        title="Cor da pelúcia"
        colors={petals}
        value={look.fur}
        choose={(fur) => change({ ...look, fur })}
      />
      <TabsList className="flower-tabs" aria-label="Acessórios">
        {sections.map(([slot, title]) => (
          <TabsTrigger key={slot} value={slot}>
            {title}
          </TabsTrigger>
        ))}
      </TabsList>
      {sections.map(([slot, title, pieces, label]) => {
        const selected = look[slot] ?? "none";

        return (
          <TabsContent key={slot} value={slot}>
            <Pieces
              title={title}
              pieces={pieces}
              value={selected}
              choose={(piece) => change({ ...look, [slot]: piece })}
            />
            {selected !== "none" && (
              <Dye
                key={selected}
                title={selected === "earmuffs" ? "Cor dos protetores" : label}
                colors={threads}
                value={colorOf(look, selected)}
                choose={(hex) => change(recolor(look, selected, hex))}
              />
            )}
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
