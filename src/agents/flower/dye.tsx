import { Button } from "@/components/ui/button";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerHueSlider,
  ColorPickerTrigger,
} from "@/components/ui/color-picker";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { dye } from "./design";

function HexField({ value, choose }: { value: string; choose: (hex: string) => void }) {
  return (
    <Input
      key={value}
      aria-label="Cor hexadecimal"
      defaultValue={value}
      maxLength={7}
      spellCheck={false}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      onBlur={({ currentTarget }) => {
        const hex = currentTarget.value.trim().toLowerCase();
        if (dye.safeParse(hex).success) {
          choose(hex);

          return;
        }

        currentTarget.value = value;
      }}
    />
  );
}

export function Dye({
  title,
  value,
  choose,
  colors,
}: {
  title: string;
  value: string;
  choose: (color: string) => void;
  colors: readonly (readonly [string, string])[];
}) {
  return (
    <FieldSet className="toy-dye">
      <FieldLegend>{title}</FieldLegend>
      <ColorPicker value={value} onValueChange={choose}>
        {colors.map(([name, hex]) => (
          <Button
            key={hex}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={hex === value}
            onClick={() => choose(hex)}
          >
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="13" fill={hex} />
            </svg>
          </Button>
        ))}
        <ColorPickerTrigger
          type="button"
          aria-label={"Personalizar " + title.toLocaleLowerCase("pt-BR")}
          title="Cor personalizada"
          data-custom={!colors.some(([, hex]) => hex === value)}
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="13" fill={value} />
            <g strokeLinecap="round">
              <path d="M10 16H22M16 10V22" stroke="#fff" strokeWidth="4.5" />
              <path d="M10 16H22M16 10V22" stroke="#191919" strokeWidth="2.25" />
            </g>
          </svg>
        </ColorPickerTrigger>
        <ColorPickerContent
          aria-label={title}
          className="panel-dialog dye-popover"
          collisionPadding={12}
        >
          <ColorPickerArea />
          <ColorPickerHueSlider />
          <HexField value={value} choose={choose} />
        </ColorPickerContent>
      </ColorPicker>
    </FieldSet>
  );
}
