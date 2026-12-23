import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export const number = (value: number) => new Intl.NumberFormat("fr-SN").format(value);
export const money = (value: number) => `${number(value)} FCFA`;
