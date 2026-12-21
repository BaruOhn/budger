import "next-auth";
import "next-auth/jwt";

// Verze session v tokenu umožní zneplatnit starší přihlášení po změně hesla.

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
