"use client";

import { useSearchParams } from "next/navigation";
import { useBrands } from "@/app/components/workspace/BrandProvider";
import MetaConnection from "@/app/components/workspace/MetaConnection";
import MetaConnectResult from "@/app/components/workspace/MetaConnectResult";

export default function IntegrationsPage() {
  const { active, loading, error } = useBrands();
  const result = useSearchParams().get("meta");
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-8 md:px-10">
      <MetaConnectResult result={result} />
      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading connections…
        </p>
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : !active || active.provisional ? (
        <p className="text-sm text-muted-foreground">
          Select a saved brand to connect Meta.
        </p>
      ) : (
        <MetaConnection key={active.id} brandId={active.id} />
      )}
    </div>
  );
}
