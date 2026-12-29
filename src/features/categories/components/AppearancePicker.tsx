"use client";

import type { FormSubView } from "@/components/modals/FormModal";
import ColorPicker from "@/components/ui/ColorPicker";
import Field from "@/components/ui/Field";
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
 * Sdílí ho okna kategorie, cíle spoření, štítku a peněženky, aby se
 * vzhled vybíral všude stejně. Štítek a peněženka mají jen barvu.
 */
export type AppearanceView = "icon" | "color";

/**
 * Vykreslí dlaždice Ikona a Barva, bez `icon` jen Barvu přes celou šířku.
 */
export function AppearanceTiles({
  icon,
  color,
  onOpen,
  idPrefix,
}: {
  color: string;
  // Musí být v okně jedinečná, tvoří `id` dlaždic.
  idPrefix: string;
} & (
  | { icon: CategoryIconId; onOpen: (view: AppearanceView) => void }
  | { icon?: undefined; onOpen: (view: "color") => void }
)) {
  return (
    <div className={cn("grid gap-4", icon && "sm:grid-cols-2")}>
      {icon && (
        <Field label="Ikona" htmlFor={`${idPrefix}-icon`}>
          <PickerTile
            onOpen={() => onOpen("icon")}
            leading={<CategoryIcon icon={icon} color={color} size={32} />}
          >
            {getCategoryIconDefinition(icon).label}
          </PickerTile>
        </Field>
      )}

      <Field label="Barva" htmlFor={`${idPrefix}-color`}>
        <PickerTile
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

/** Vrátí dílčí pohled okna s mřížkou ikon v barvě položky. */
export function getIconSubView({
  icon,
  color,
  onChange,
}: {
  icon: CategoryIconId;
  color: string;
  onChange: (icon: CategoryIconId) => void;
}): FormSubView {
  return {
    title: "Vybrat ikonu",
    content: (
      <CategoryIconPickerView value={icon} color={color} onChange={onChange} />
    ),
  };
}

/** Vrátí dílčí pohled okna s mřížkou barev. */
export function getColorSubView(
  color: string,
  onChange: (color: string) => void,
): FormSubView {
  return {
    title: "Vybrat barvu",
    content: <ColorPicker value={color} onChange={onChange} legendHidden />,
  };
}
