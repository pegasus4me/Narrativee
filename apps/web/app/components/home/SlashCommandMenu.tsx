"use client";

import { useLanguage } from "../providers/language-context";
import type { StrategistCommand } from "./strategist-commands";

/** The commands matching what the team typed after "/", shown above the prompt. */
export default function SlashCommandMenu({
  commands,
  onPick,
}: {
  commands: readonly StrategistCommand[];
  onPick: (command: string) => void;
}): React.ReactNode {
  const { t } = useLanguage();
  if (!commands.length) return null;
  return (
    <ul
      role="listbox"
      aria-label={t("Commands")}
      className="absolute inset-x-0 bottom-full z-10 m-0 mb-2 list-none rounded-xl border border-border bg-background p-1 shadow-lg"
    >
      {commands.map(({ command, label, description }, index) => (
        <li key={command} role="option" aria-selected={index === 0}>
          <button
            type="button"
            // Keeps the cursor in the prompt, so Enter sends right after.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onPick(command)}
            className="flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left hover:bg-muted aria-selected:bg-muted"
          >
            <span className="text-sm text-foreground">
              <span className="font-semibold text-[#FF00C8]">{command}</span>{" "}
              {t(label)}
            </span>
            <span className="text-xs text-muted-foreground">
              {t(description)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
