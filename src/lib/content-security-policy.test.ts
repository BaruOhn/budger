import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";

import {
  createContentSecurityPolicy,
  createNonce,
} from "./content-security-policy";

// Sestaví hlavičku v daném prostředí a rozdělí ji na pravidla podle názvu.
function readPolicy(
  t: TestContext,
  environment: "development" | "production",
): Record<string, string> {
  const originalEnv = { ...process.env };

  t.after(() => {
    process.env = originalEnv;
  });

  // `NODE_ENV` je v typech Next.js jen ke čtení, přímé přiřazení by neprošlo.
  Object.assign(process.env, { NODE_ENV: environment });

  return Object.fromEntries(
    createContentSecurityPolicy("abc123")
      .split("; ")
      .map((directive) => {
        const [name, ...sources] = directive.split(" ");

        return [name, sources.join(" ")];
      }),
  );
}

test("nonce je pro každý požadavek jiný a v hlavičce platný", () => {
  const first = createNonce();

  assert.notEqual(first, createNonce());
  assert.match(first, /^[A-Za-z0-9+/]{22,}={0,2}$/);
});

test("v produkci povolí jen vlastní zdroje a skripty s nonce", (t) => {
  assert.deepEqual(readPolicy(t, "production"), {
    "default-src": "'self'",
    "script-src": "'self' 'nonce-abc123' 'strict-dynamic'",
    "style-src": "'self' 'unsafe-inline'",
    "img-src": "'self' data: blob:",
    "font-src": "'self'",
    "connect-src": "'self'",
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": "'self'",
    "frame-ancestors": "'none'",
  });
});

test("vývojový režim povolí navíc jen eval a WebSocket", (t) => {
  const production = readPolicy(t, "production");

  assert.deepEqual(readPolicy(t, "development"), {
    ...production,
    "script-src": `${production["script-src"]} 'unsafe-eval'`,
    "connect-src": `${production["connect-src"]} ws:`,
  });
});
