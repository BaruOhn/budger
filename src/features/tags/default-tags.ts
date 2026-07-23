import rawDefaultTags from "@/config/default-tags.json";

import {
  getDefaultColor,
} from "@/lib/defaultColors";

interface RawDefaultTag {
  key: string;
  name: string;
  colorId: string;
}

export interface DefaultTag {
  key: string;
  name: string;
  color: string;
}

const definitions =
  rawDefaultTags as RawDefaultTag[];

const keys = new Set(
  definitions.map(
    (definition) =>
      definition.key,
  ),
);

const names = new Set(
  definitions.map(
    (definition) =>
      definition.name,
  ),
);

if (
  keys.size !==
    definitions.length ||
  names.size !==
    definitions.length
) {
  throw new Error(
    "Výchozí štítky obsahují duplicitní klíč nebo název.",
  );
}

export const DEFAULT_TAGS =
  Object.freeze(
    definitions.map(
      (
        definition,
      ): DefaultTag => ({
        key:
          definition.key,

        name:
          definition.name,

        color:
          getDefaultColor(
            definition.colorId,
          ),
      }),
    ),
  );