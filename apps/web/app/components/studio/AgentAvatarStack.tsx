import { useLanguage } from "../providers/language-context";

const AVATAR_SIZE = 48;

/** Atlas and Milo as overlapping avatars; Milo wakes up while the agents are working. */
export default function AgentAvatarStack({
  isWorking,
}: {
  isWorking: boolean;
}) {
  const { t } = useLanguage();
  const miloAvatar = isWorking
    ? "/agents/pixel-creative.svg"
    : "/agents/pixel-sleeping.svg";
  return (
    <div
      role="img"
      aria-label={t("Your creative team")}
      title="Atlas & Milo"
      className="flex shrink-0 items-center"
    >
      <img
        src="/agents/sage-strategist.svg"
        alt=""
        width={AVATAR_SIZE}
        height={AVATAR_SIZE}
        className="relative z-10 size-12"
      />
      <img
        src={miloAvatar}
        alt=""
        width={AVATAR_SIZE}
        height={AVATAR_SIZE}
        className="-ml-3 size-12"
      />
    </div>
  );
}
