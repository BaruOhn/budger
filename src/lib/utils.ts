import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Sjednocuje Tailwind třídy a inteligentně řeší konflikty.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
