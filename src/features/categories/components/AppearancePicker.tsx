"use client";

import { ColorPicker } from "@/components/ui/ColorPicker";
import { Field } from "@/components/ui/Field";
import PickerTile from "@/components/ui/form/PickerTile";
import { getColorName } from "@/lib/color-names";
import { displayColor } from "@/lib/display-color";
import { cn } from "@/lib/utils";

import {
  getCategoryIconDefinition,
  type CategoryIconId,
} from "../category-icon-preset";

import CategoryIcon from "./CategoryIcon";
import CategoryIconPickerView from "./CategoryIconPickerView";

/*
 * Vzhled položky (rozhodnutí 25, MOD1c): řádek dlaždic Ikona | Barva
 * (štítek a peněženka jen Barva) a jejich dílčí pohledy. Sdílí ho okna
 * kategorie, cíle spoření, štítku a peněženky.
 */
export type AppearanceView = "icon" | "color";

export const APPEARANCE_VIEW_TITLES: Record<AppearanceView, string> = {
  icon: "Vybrat ikonu",
  color: "Vybrat barvu",
};

/** Řádek dlaždic; bez `icon` jen Barva přes celou šířku. */
export function AppearanceTiles({
  icon,
  color,
  disabled = false,
  onOpen,
  idPrefix,
}: {
  icon?: CategoryIconId;
  color: string;
  disabled?: boolean;
  onOpen: (view: AppearanceView) => void;
  // Předpona id dlaždic (jedinečná v okně).
  idPrefix: string;
}) {
  return (
    <div className={cn("grid gap-4", icon && "sm:grid-cols-2")}>
      {icon && (
        <Field label="Ikona" htmlFor={`${idPrefix}-icon`}>
          <PickerTile
            disabled={disabled}
            onOpen={() => onOpen("icon")}
            leading={<CategoryIcon icon={icon} color={color} size={32} />}
          >
            {getCategoryIconDefinition(icon).label}
          </PickerTile>
        </Field>
      )}

      <Field label="Barva" htmlFor={`${idPrefix}-color`}>
        <PickerTile
          disabled={disabled}
          onOpen={() => onOpen("color")}
          leading={
            <span
              aria-hidden="true"
              className="size-8 rounded-full"
              style={{ backgroundColor: displayColor(color) }}
            />
          }
        >
          {getColorName(color)}
        </PickerTile>
      </Field>
    </div>
  );
}

/** Obsah dílčího pohledu: mřížka ikon, nebo barev. */
export function AppearanceSubView({
  view,
  icon,
  color,
  onIconChange,
  onColorChange,
}: {
  view: AppearanceView;
  icon?: CategoryIconId;
  color: string;
  onIconChange?: (icon: CategoryIconId) => void;
  onColorChange: (color: string) => void;
}) {
  if (view === "icon" && icon && onIconChange) {
    return (
      <CategoryIconPickerView
        value={icon}
        color={color}
        onChange={onIconChange}
      />
    );
  }

  return <ColorPicker value={color} onChange={onColorChange} legendHidden />;
}
