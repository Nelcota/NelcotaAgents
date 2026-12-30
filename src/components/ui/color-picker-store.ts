// Dice UI Color Picker, limited to the hex colors stored by the mascot editor.
import { NOOP } from "@base-ui/utils/empty";
import { ReactStore } from "@base-ui/utils/store";

import {
  type ColorValue,
  hexToRgb,
  type HSVColorValue,
  hsvToRgb,
  isSameColor,
  rgbToHex,
  rgbToHsv,
} from "./color-picker-colors";

interface ColorPickerState {
  color: ColorValue;
  hsv: HSVColorValue;
  open: boolean;
}

interface ColorPickerStoreContext {
  isValueControlled: boolean;
  isOpenControlled: boolean;
  onValueChange: (value: string) => void;
  onOpenChange: (open: boolean) => void;
  readOnly: boolean;
}

const selectors = {
  color: (state: ColorPickerState) => state.color,
  hex: (state: ColorPickerState) => rgbToHex(state.color),
  hsv: (state: ColorPickerState) => state.hsv,
  open: (state: ColorPickerState) => state.open,
};

type ColorPickerStore = ReturnType<typeof createColorPickerStore>;

function initializeStore(state: ColorPickerState) {
  return new ReactStore<ColorPickerState, ColorPickerStoreContext, typeof selectors>(
    state,
    {
      isValueControlled: false,
      isOpenControlled: false,
      onValueChange: NOOP,
      onOpenChange: NOOP,
      readOnly: false,
    },
    selectors,
  );
}

function createColorPickerStore(state: ColorPickerState) {
  const store = initializeStore(state);
  let controlledValue: string | undefined;
  let pendingHsv: HSVColorValue | null = null;

  function setContext(context: Partial<ColorPickerStoreContext>) {
    Object.assign(store.context, context);
  }

  function syncValue(value: string) {
    controlledValue = value;
    const color = hexToRgb(value, store.state.color.a);
    if (isSameColor(color, store.state.color)) {
      return;
    }

    const hsv =
      pendingHsv !== null && isSameColor(hsvToRgb(pendingHsv), color)
        ? pendingHsv
        : rgbToHsv(color);
    pendingHsv = null;
    store.update({ color, hsv });
  }

  function setColor(color: ColorValue, hsv: HSVColorValue) {
    const { state, context } = store;
    if (context.readOnly) {
      return;
    }

    if (!isSameColor(state.color, color)) {
      context.onValueChange(rgbToHex(color));
    }

    // Changes a controlled value can't express, like hex alpha, stay local.
    if (
      context.isValueControlled &&
      controlledValue !== undefined &&
      !isSameColor(hexToRgb(controlledValue, color.a), color)
    ) {
      pendingHsv = hsv;

      return;
    }

    store.update({ color, hsv });
  }

  function setOpen(open: boolean) {
    if (store.state.open === open) {
      return;
    }

    store.context.onOpenChange(open);
    if (!store.context.isOpenControlled) {
      store.set("open", open);
    }
  }

  return Object.assign(store, {
    setContext,
    syncValue,
    setColor,
    setOpen,
  });
}

export { selectors, createColorPickerStore, type ColorPickerStore };
