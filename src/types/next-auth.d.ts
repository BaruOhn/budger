import "next-auth";
import "next-auth/jwt";

/*
 * Rozšíření typů Auth.js o vlastní údaje, které aplikace ukládá
 * do přihlášeného uživatele a do JWT tokenu v cookie.
 */

declare module "next-auth" {
  interface User {
    sessionVersion?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    sessionVersion?: number;
  }
}
