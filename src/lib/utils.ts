import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// Stagger index for `.reveal` items; capped so long lists don't wait seconds
export function stagger(i: number): React.CSSProperties {
    return { "--i": Math.min(i, 8) } as React.CSSProperties;
}
