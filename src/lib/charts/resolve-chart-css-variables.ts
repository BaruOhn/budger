// src/lib/charts/resolve-chart-css-variables.ts

const CSS_VARIABLE_PATTERN =
  /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/;

function resolveCssVariable(
  value: string,
  styles: CSSStyleDeclaration,
): string {
  const match = value
    .trim()
    .match(CSS_VARIABLE_PATTERN);

  if (!match) {
    return value;
  }

  const [
    ,
    variableName,
    fallback,
  ] = match;

  const resolvedValue =
    styles
      .getPropertyValue(variableName)
      .trim();

  if (resolvedValue) {
    return resolvedValue;
  }

  return fallback?.trim() || value;
}

function isPlainObject(
  value: unknown,
): value is Record<
  string,
  unknown
> {
  if (
    value === null ||
    typeof value !== "object"
  ) {
    return false;
  }

  const prototype =
    Object.getPrototypeOf(value);

  return (
    prototype ===
      Object.prototype ||
    prototype === null
  );
}

function resolveValue(
  value: unknown,
  styles: CSSStyleDeclaration,
  visited: WeakMap<
    object,
    unknown
  >,
): unknown {
  if (typeof value === "string") {
    return resolveCssVariable(
      value,
      styles,
    );
  }

  if (
    value === null ||
    typeof value !== "object"
  ) {
    return value;
  }

  const existing =
    visited.get(value);

  if (existing) {
    return existing;
  }

  if (Array.isArray(value)) {
    const resolvedArray: unknown[] =
      [];

    visited.set(
      value,
      resolvedArray,
    );

    value.forEach((item) => {
      resolvedArray.push(
        resolveValue(
          item,
          styles,
          visited,
        ),
      );
    });

    return resolvedArray;
  }

  /*
   * Necháváme beze změny například:
   * Date, CanvasGradient, CanvasPattern
   * a ostatní nestandardní objekty.
   */
  if (!isPlainObject(value)) {
    return value;
  }

  const resolvedObject: Record<
    string,
    unknown
  > = {};

  visited.set(
    value,
    resolvedObject,
  );

  Object.entries(value).forEach(
    ([key, item]) => {
      resolvedObject[key] =
        resolveValue(
          item,
          styles,
          visited,
        );
    },
  );

  return resolvedObject;
}

export function resolveChartCssVariables<
  T,
>(value: T): T {
  if (
    typeof window ===
      "undefined" ||
    typeof document ===
      "undefined"
  ) {
    return value;
  }

  const styles =
    window.getComputedStyle(
      document.documentElement,
    );

  return resolveValue(
    value,
    styles,
    new WeakMap(),
  ) as T;
}