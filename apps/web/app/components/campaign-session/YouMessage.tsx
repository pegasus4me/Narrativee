"use client";

/** A brief or direction the brand gave, on the brand's side of the feed. */
export default function YouMessage({
  text,
}: {
  text: string;
}): React.ReactNode {
  return (
    <li className="flex justify-end">
      <p className="m-0 max-w-[80%] whitespace-pre-wrap text-sm text-muted-foreground">
        {text}
      </p>
    </li>
  );
}
