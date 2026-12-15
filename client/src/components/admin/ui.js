// thumb-sized (44px) on phones; inputs use 16px text there so iOS does not zoom in on focus
export const button =
  "flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-ink transition disabled:opacity-40 md:min-h-10";
export const primary = `${button} bg-primary hover:brightness-95`;
export const secondary = `${button} bg-paper hover:bg-primaryTint`;
export const danger = `${button} bg-[#FDECEE] hover:brightness-95`;
export const input =
  "min-h-11 w-full rounded-2xl border border-transparent bg-paper px-4 py-2.5 text-base text-ink outline-none focus:border-ink md:text-sm";
export const iconButton = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-paper text-ink md:h-10 md:w-10";
