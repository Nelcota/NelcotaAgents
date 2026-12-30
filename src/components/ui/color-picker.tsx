import { clamp } from "@base-ui/utils/clamp";
import { NOOP } from "@base-ui/utils/empty";
import { useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  Direction as DirectionPrimitive,
  Slider as SliderPrimitive,
  Slot as SlotPrimitive,
} from "radix-ui";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// Dice UI Color Picker, limited to the hex colors stored by the mascot editor.
import { hexToRgb, type HSVColorValue, hsvToRgb, rgbToHsv } from "./color-picker-colors";
import { type ColorPickerStore, createColorPickerStore, selectors } from "./color-picker-store";

const ROOT_NAME = "ColorPicker";
const ROOT_IMPL_NAME = "ColorPickerImpl";
const TRIGGER_NAME = "ColorPickerTrigger";
const CONTENT_NAME = "ColorPickerContent";
const AREA_NAME = "ColorPickerArea";
const HUE_SLIDER_NAME = "ColorPickerHueSlider";

interface DivProps extends React.ComponentProps<"div"> {
  asChild?: boolean | undefined;
}

type AreaElement = HTMLDivElement;
type Direction = "ltr" | "rtl";
const StoreContext = React.createContext<ColorPickerStore | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (context === null) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }

  return context;
}

interface ColorPickerContextValue {
  dir: Direction;
  disabled?: boolean | undefined;
  inline?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
}

const ColorPickerContext = React.createContext<ColorPickerContextValue | null>(null);

function useColorPickerContext(consumerName: string) {
  const context = React.useContext(ColorPickerContext);
  if (context === null) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }

  return context;
}

interface ColorPickerProps
  extends
    Omit<DivProps, "onValueChange">,
    Pick<React.ComponentProps<typeof Popover>, "defaultOpen" | "open" | "onOpenChange" | "modal"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  dir?: Direction;
  name?: string | undefined;
  asChild?: boolean | undefined;
  disabled?: boolean | undefined;
  inline?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
}

function ColorPicker({
  value: valueProp,
  defaultValue = "#000000",
  onValueChange,
  defaultOpen,
  open: openProp,
  onOpenChange,
  name,
  disabled,
  inline,
  readOnly,
  required,
  ...props
}: ColorPickerProps) {
  const [store] = React.useState(() => {
    const color = hexToRgb(valueProp ?? defaultValue, 1);

    return createColorPickerStore({
      color,
      hsv: rgbToHsv(color),
      open: openProp ?? defaultOpen ?? false,
    });
  });

  const isValueControlled = valueProp !== undefined;
  const isOpenControlled = openProp !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isValueControlled,
      isOpenControlled,
      onValueChange: onValueChange ?? NOOP,
      onOpenChange: onOpenChange ?? NOOP,
      readOnly: readOnly === true,
    });
  });

  useIsoLayoutEffect(() => {
    if (valueProp === undefined) {
      return;
    }

    store.syncValue(valueProp);
  }, [store, valueProp]);

  useIsoLayoutEffect(() => {
    if (openProp === undefined) {
      return;
    }

    store.set("open", openProp);
  }, [store, openProp]);

  return (
    <StoreContext.Provider value={store}>
      <ColorPickerImpl
        {...props}
        defaultOpen={defaultOpen}
        name={name}
        disabled={disabled}
        inline={inline}
        readOnly={readOnly}
        required={required}
      />
    </StoreContext.Provider>
  );
}

type ColorPickerImplProps = Omit<
  ColorPickerProps,
  "value" | "defaultValue" | "onValueChange" | "open" | "onOpenChange"
>;

function ColorPickerImpl({
  dir: dirProp,
  defaultOpen,
  name,
  ref,
  asChild,
  disabled,
  inline,
  modal,
  readOnly,
  required,
  ...props
}: ColorPickerImplProps) {
  const store = useStoreContext(ROOT_IMPL_NAME);

  const dir = DirectionPrimitive.useDirection(dirProp);

  const contextValue = React.useMemo<ColorPickerContextValue>(
    () => ({
      dir,
      disabled,
      inline,
      readOnly,
      required,
    }),
    [dir, disabled, inline, readOnly, required],
  );

  const open = useStore(store, selectors.open);

  const RootPrimitive = asChild === true ? SlotPrimitive.Slot : "div";

  if (inline === true) {
    return (
      <ColorPickerContext.Provider value={contextValue}>
        <RootPrimitive {...props} ref={ref} />
      </ColorPickerContext.Provider>
    );
  }

  return (
    <ColorPickerContext.Provider value={contextValue}>
      <Popover
        defaultOpen={defaultOpen}
        open={open}
        onOpenChange={(open) => store.setOpen(open)}
        modal={modal}
      >
        <RootPrimitive {...props} ref={ref} />
      </Popover>
    </ColorPickerContext.Provider>
  );
}

function ColorPickerTrigger({
  asChild,
  disabled,
  ...props
}: React.ComponentProps<typeof PopoverTrigger>) {
  const context = useColorPickerContext(TRIGGER_NAME);

  const isDisabled = disabled === true || context.disabled === true;

  const TriggerPrimitive = asChild === true ? SlotPrimitive.Slot : Button;

  return (
    <PopoverTrigger asChild disabled={isDisabled}>
      <TriggerPrimitive data-slot="color-picker-trigger" {...props} />
    </PopoverTrigger>
  );
}

function ColorPickerContent({
  asChild,
  className,
  children,
  ...props
}: React.ComponentProps<typeof PopoverContent>) {
  const context = useColorPickerContext(CONTENT_NAME);

  if (context.inline === true) {
    const ContentPrimitive = asChild === true ? SlotPrimitive.Slot : "div";

    return (
      <ContentPrimitive
        data-slot="color-picker-content"
        {...props}
        className={cn("flex w-85 flex-col gap-4 p-4", className)}
      >
        {children}
      </ContentPrimitive>
    );
  }

  return (
    <PopoverContent
      data-slot="color-picker-content"
      asChild={asChild}
      {...props}
      className={cn("flex w-85 flex-col gap-4 p-4", className)}
    >
      {children}
    </PopoverContent>
  );
}

function useColorPosition(areaRef: React.RefObject<HTMLDivElement | null>) {
  const store = useStoreContext(AREA_NAME);
  const hsv = useStore(store, selectors.hsv);

  return React.useCallback(
    (clientX: number, clientY: number) => {
      if (areaRef.current === null) {
        return;
      }

      const rect = areaRef.current.getBoundingClientRect();
      const x = clamp((clientX - rect.left) / rect.width, 0, 1);
      const y = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);

      const newHsv: HSVColorValue = {
        h: hsv?.h ?? 0,
        s: Math.round(x * 100),
        v: Math.round(y * 100),
        a: hsv?.a ?? 1,
      };

      store.setColor(hsvToRgb(newHsv), newHsv);
    },
    [areaRef, hsv, store],
  );
}

function useColorArea({
  ref,
  onPointerDown: onPointerDownProp,
  onPointerMove: onPointerMoveProp,
  onPointerUp: onPointerUpProp,
}: DivProps) {
  const context = useColorPickerContext(AREA_NAME);
  const store = useStoreContext(AREA_NAME);

  const hsv = useStore(store, selectors.hsv);

  const isDraggingRef = React.useRef(false);
  const areaRef = React.useRef<HTMLDivElement>(null);
  const composedRef = useMergedRefs(ref, areaRef);

  const updateColorFromPosition = useColorPosition(areaRef);

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<AreaElement>) => {
      if (context.disabled === true) {
        return;
      }

      onPointerDownProp?.(event);
      if (event.defaultPrevented) {
        return;
      }

      isDraggingRef.current = true;
      areaRef.current?.setPointerCapture(event.pointerId);
      updateColorFromPosition(event.clientX, event.clientY);
    },
    [context.disabled, updateColorFromPosition, onPointerDownProp],
  );

  const onPointerMove = React.useCallback(
    (event: React.PointerEvent<AreaElement>) => {
      onPointerMoveProp?.(event);
      if (event.defaultPrevented) {
        return;
      }

      if (isDraggingRef.current) {
        updateColorFromPosition(event.clientX, event.clientY);
      }
    },
    [updateColorFromPosition, onPointerMoveProp],
  );

  const onPointerUp = React.useCallback(
    (event: React.PointerEvent<AreaElement>) => {
      onPointerUpProp?.(event);
      if (event.defaultPrevented) {
        return;
      }

      isDraggingRef.current = false;
      areaRef.current?.releasePointerCapture(event.pointerId);
    },
    [onPointerUpProp],
  );

  return { composedRef, context, hsv, onPointerDown, onPointerMove, onPointerUp };
}

function ColorPickerArea({ asChild, className, ref, ...props }: DivProps) {
  const { composedRef, context, hsv, onPointerDown, onPointerMove, onPointerUp } = useColorArea({
    ...props,
    ref,
  });
  const hue = hsv?.h ?? 0;
  const backgroundHue = hsvToRgb({ h: hue, s: 100, v: 100, a: 1 });

  const AreaPrimitive = asChild === true ? SlotPrimitive.Slot : "div";

  return (
    <AreaPrimitive
      data-slot="color-picker-area"
      {...props}
      className={cn(
        "relative h-40 w-full cursor-crosshair touch-none rounded-md border",
        context.disabled === true && "pointer-events-none opacity-50",
        className,
      )}
      ref={composedRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="absolute inset-0 overflow-hidden rounded-md">
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: `rgb(${backgroundHue.r}, ${backgroundHue.g}, ${backgroundHue.b})`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(to right, #fff, transparent)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(to bottom, transparent, #000)",
          }}
        />
      </div>
      <div
        className="absolute size-3 -translate-1/2 rounded-full border-2 border-white shadow-sm"
        style={{
          left: `${hsv?.s ?? 0}%`,
          top: `${100 - (hsv?.v ?? 0)}%`,
        }}
      />
    </AreaPrimitive>
  );
}

function ColorPickerHueSlider({
  className,
  onValueChange: onValueChangeProp,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const context = useColorPickerContext(HUE_SLIDER_NAME);
  const store = useStoreContext(HUE_SLIDER_NAME);

  const hsv = useStore(store, selectors.hsv);

  const onValueChange = React.useCallback(
    (values: number[]) => {
      const newHsv: HSVColorValue = {
        h: values[0] ?? 0,
        s: hsv?.s ?? 0,
        v: hsv?.v ?? 0,
        a: hsv?.a ?? 1,
      };
      store.setColor(hsvToRgb(newHsv), newHsv);
      onValueChangeProp?.(values);
    },
    [hsv, store, onValueChangeProp],
  );

  return (
    <SliderPrimitive.Root
      data-slot="color-picker-hue-slider"
      {...props}
      max={360}
      step={1}
      className={cn("relative flex w-full touch-none items-center select-none", className)}
      value={[hsv?.h ?? 0]}
      onValueChange={onValueChange}
      disabled={context.disabled}
    >
      <SliderPrimitive.Track className="relative h-3 w-full grow overflow-hidden rounded-full bg-[linear-gradient(to_right,#ff0000_0%,#ffff00_16.66%,#00ff00_33.33%,#00ffff_50%,#0000ff_66.66%,#ff00ff_83.33%,#ff0000_100%)]">
        <SliderPrimitive.Range className="absolute h-full" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label="Matiz"
        className="block size-3 rounded-full border border-primary/50 bg-background shadow transition-colors focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
      />
    </SliderPrimitive.Root>
  );
}

export {
  ColorPicker,
  ColorPickerTrigger,
  ColorPickerContent,
  ColorPickerArea,
  ColorPickerHueSlider,
};
