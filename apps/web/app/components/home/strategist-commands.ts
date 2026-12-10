/** A slash command the team can type to the strategist. */
export interface StrategistCommand {
  readonly command: string;
  readonly label: string;
  readonly description: string;
}

/** The commands the strategist understands; the backend prompt reads the same words. */
export const STRATEGIST_COMMANDS: readonly StrategistCommand[] = [
  {
    command: "/campaign",
    label: "Set up a campaign",
    description:
      "Your strategist asks for the product, name, objective, platform, markets, dates and offer, one step at a time.",
  },
];

/** The commands matching what is typed so far; none once the command is complete and followed by a space. */
export function matchingCommands(text: string): readonly StrategistCommand[] {
  if (!text.startsWith("/") || /\s/.test(text)) return [];
  const typed = text.toLowerCase();
  return STRATEGIST_COMMANDS.filter(({ command }) => command.startsWith(typed));
}

/** Splits a message into the command it starts with, if any, and the rest of its words. */
export function splitCommand(text: string): {
  readonly command: string | null;
  readonly rest: string;
} {
  const match = STRATEGIST_COMMANDS.find(
    ({ command }) => text === command || text.startsWith(`${command} `),
  );
  return match
    ? { command: match.command, rest: text.slice(match.command.length) }
    : { command: null, rest: text };
}
