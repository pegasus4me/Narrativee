/** Message for the `?meta=` result the Meta OAuth callback redirects back with. */
export default function MetaConnectResult({
  result,
}: {
  result: string | null;
}) {
  if (result === "connected")
    return (
      <p role="status" className="text-sm">
        Meta connected. Choose an ad account below.
      </p>
    );
  if (result === "cancelled")
    return (
      <p role="status" className="text-sm">
        Meta connection cancelled. You can try again whenever you are ready.
      </p>
    );
  if (result === "failed")
    return (
      <p role="alert" className="text-sm text-destructive">
        Meta could not be connected. Try again and allow read access to your ad
        accounts.
      </p>
    );
  return null;
}
