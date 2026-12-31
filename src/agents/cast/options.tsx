import { FieldLegend, FieldSet } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { Ban } from "../../icons/people";
import { petals } from "../flower/design";
import { Dye } from "../flower/dye";
import { accents, bodies, type CastLook, details, hats, tools } from "./design";
import { castUrl } from "./paint";

const names = {
  flora: "Flora",
  bento: "Bento",
  nino: "Nino",
  tico: "Tico",
  caco: "Caco",
  amora: "Amora",
  none: "Sem",
  beret: "Boina",
  beanie: "Gorro",
  newsboy: "Gavroche",
  cap: "Boné",
  headphones: "Fones",
  glasses: "Óculos",
  star: "Estrela",
  bow: "Laço",
  calendar: "Agenda",
  book: "Livro",
  clapper: "Claquete",
  pencil: "Lápis",
  magnifier: "Lupa",
  calculator: "Conta",
  megaphone: "Megafone",
  laptop: "Notebook",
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
            {piece === "none" ? (
              <Ban />
            ) : (
              <img alt="" src={castUrl(piece === "star" ? "badge" : piece)} />
            )}
            {names[piece]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  );
}

type Props = { look: CastLook; change: (value: CastLook) => void };

function AccentDye({ look, change }: Props) {
  return (
    <Dye
      title="Cor dos acessórios"
      colors={accents}
      value={look.accent}
      choose={(accent) => change({ ...look, accent })}
    />
  );
}

export function CastOptions({ look, change }: Props) {
  return (
    <Tabs defaultValue="body" className="toy-options flower-options">
      <TabsList className="flower-tabs" aria-label="Partes do mascote">
        <TabsTrigger value="body">Mascote</TabsTrigger>
        <TabsTrigger value="hat">Cabeça</TabsTrigger>
        <TabsTrigger value="detail">Detalhe</TabsTrigger>
        <TabsTrigger value="tool">Na mão</TabsTrigger>
      </TabsList>
      <TabsContent value="body">
        <Pieces
          title="Mascote"
          pieces={bodies}
          value={look.body}
          choose={(body) => change({ ...look, body })}
        />
        <Dye
          title="Cor da pelúcia"
          colors={petals}
          value={look.fur}
          choose={(fur) => change({ ...look, fur })}
        />
      </TabsContent>
      <TabsContent value="tool">
        <Pieces
          title="Na mão"
          pieces={tools}
          value={look.tool}
          choose={(tool) => change({ ...look, tool })}
        />
        <AccentDye look={look} change={change} />
      </TabsContent>
      <TabsContent value="hat">
        <Pieces
          title="Cabeça"
          pieces={hats}
          value={look.hat}
          choose={(hat) => change({ ...look, hat })}
        />
        <AccentDye look={look} change={change} />
      </TabsContent>
      <TabsContent value="detail">
        <Pieces
          title="Detalhe"
          pieces={details}
          value={look.detail}
          choose={(detail) => change({ ...look, detail })}
        />
        <AccentDye look={look} change={change} />
      </TabsContent>
    </Tabs>
  );
}
