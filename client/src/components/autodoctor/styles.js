// shared look for AutoDoctor controls; --tint is the active tool's color, set by the page
export const pill = (active) =>
  `border px-3.5 py-1.5 text-sm font-semibold text-ink transition disabled:opacity-40 ${
    active ? "border-ink bg-[var(--tint)]" : "border-transparent bg-white hover:border-ink md:bg-paper"
  }`;

export const primaryButton =
  "w-full rounded-full bg-primary px-4 py-2.5 text-base font-bold text-ink transition hover:brightness-95 disabled:opacity-40";

export const card = "rounded-[28px] bg-white";

// the left column: plain on phones (height is tight), a card from md up
export const formPanel = "md:min-h-0 md:self-start md:overflow-y-auto md:max-h-full md:rounded-[28px] md:bg-white md:p-5";
