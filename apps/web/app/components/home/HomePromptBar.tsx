"use client";

import { useState } from "react";
import { MessagesSquare } from "lucide-react";
import { PromptInput } from "@/components/agents/prompt-input";
import { useLanguage } from "../providers/language-context";
import StudioPanel from "../studio/StudioPanel";
import SlashCommandMenu from "./SlashCommandMenu";
import StrategistChat from "./StrategistChat";
import { matchingCommands } from "./strategist-commands";
import { useProposalActions } from "./use-proposal-actions";
import { useStrategistChat } from "./use-strategist-chat";

// One row: the button sits beside the text; zero vertical padding because the textarea height is set to the bare line height.
// The send button keeps its full colour while empty; it still can't send.
const PROMPT_CLASSES =
  "flex items-center gap-1 [&>div:last-child]:mt-0 [&_textarea]:py-0 [&_button:disabled]:opacity-100 [&>div:last-child>button:last-child]:bg-[#FF00C8] [&>div:last-child>button:last-child]:text-white";

/** Home prompt bar: the team writes to its strategist, and the conversation opens in a panel on the right so the home stays clear. */
export default function HomePromptBar({
  brandId,
}: {
  brandId: string;
}): React.ReactNode {
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const chat = useStrategistChat(brandId);
  // Only a set-aside test stays in the conversation; starting one opens its creative.
  const actions = useProposalActions(brandId, (proposalId) =>
    chat.settle(proposalId, "dismissed"),
  );
  const hasWaitingTest = chat.messages.some(
    ({ proposal }) => proposal?.status === "open",
  );

  async function send(value: string): Promise<void> {
    setText("");
    setIsOpen(true);
    if (!(await chat.send(value))) setText(value);
  }

  const commands = matchingCommands(text);
  const pickCommand = (command: string): void => setText(`${command} `);

  const error = chat.error ?? actions.error;
  const prompt = (
    <div className="relative">
      <SlashCommandMenu commands={commands} onPick={pickCommand} />
      <PromptInput
        value={text}
        onValueChange={setText}
        onSubmit={send}
        loading={chat.isReplying}
        minRows={1}
        placeholder={t("Message your strategist, or type / for commands")}
        aria-label={t("Message to your strategist")}
        // While commands are listed, Enter or Tab completes the first one instead of sending.
        onKeyDown={(event) => {
          if (!commands[0] || (event.key !== "Enter" && event.key !== "Tab"))
            return;
          event.preventDefault();
          pickCommand(commands[0].command);
        }}
        className={PROMPT_CLASSES}
      />
    </div>
  );
  const errorLine = error && (
    <p role="alert" className="mt-2 text-sm text-destructive">
      {t(error)}
    </p>
  );

  return (
    <section aria-label={t("Talk to your strategist")} className="w-full">
      {/* Kept in place while the panel is open so the home does not jump; the panel has its own prompt. */}
      <div inert={isOpen} className={isOpen ? "invisible" : undefined}>
        {prompt}
        {!isOpen && errorLine}
        {chat.messages.length > 0 && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="mt-2 inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <MessagesSquare size={15} aria-hidden="true" />
            {t("Conversation")}
            {hasWaitingTest && (
              <span className="flex items-center gap-1.5 text-xs text-foreground">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-[#FF00C8]"
                />
                {t("A test is waiting")}
              </span>
            )}
          </button>
        )}
      </div>
      <StudioPanel
        isOpen={isOpen}
        width="side"
        eyebrow="Your strategist"
        title={t("Conversation")}
        closeLabel="Close the conversation"
        onClose={() => setIsOpen(false)}
        footer={
          <>
            {prompt}
            {errorLine}
          </>
        }
      >
        <StrategistChat
          messages={chat.messages}
          isReplying={chat.isReplying}
          busyProposalId={actions.busyId}
          onStart={(proposalId) => void actions.start(proposalId)}
          onDismiss={(proposalId) => void actions.dismiss(proposalId)}
          onChoose={(choice) => void send(choice)}
        />
      </StudioPanel>
    </section>
  );
}
