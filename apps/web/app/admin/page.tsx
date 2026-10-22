"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { getAdminOverview, type AdminOverview } from "@/lib/api/admin";

const number = new Intl.NumberFormat("fr-FR");
const money = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});
const date = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short",
});

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white">
        {value}
      </p>
    </article>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace("/auth/signin?next=%2Fadmin");
      return;
    }

    const controller = new AbortController();
    getAdminOverview(controller.signal)
      .then(setOverview)
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        const status = (cause as { status?: number }).status;
        if (status === 401) {
          router.replace("/auth/signin?next=%2Fadmin");
          return;
        }
        setError(
          status === 403
            ? "Cette adresse n’a pas accès à l’espace admin. Connecte-toi avec le compte Google vérifié de touilsafoan@gmail.com."
            : cause instanceof Error
              ? cause.message
              : "Impossible de charger le tableau de bord.",
        );
      });

    return () => controller.abort();
  }, [isPending, router, session?.user?.id]);

  if (!error && (!session?.user || !overview)) {
    return (
      <main className="grid min-h-screen place-items-center bg-zinc-50 px-6 dark:bg-black">
        <p className="text-sm text-zinc-500">Chargement de l’espace admin…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center bg-zinc-50 px-6 dark:bg-black">
        <section className="max-w-lg rounded-2xl border border-zinc-200 bg-white p-7 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <h1 className="text-xl font-semibold">Accès admin</h1>
          <p
            role="alert"
            className="mt-3 text-sm text-zinc-600 dark:text-zinc-300"
          >
            {error}
          </p>
          <Link
            className="mt-5 inline-block text-sm underline"
            href="/workspace"
          >
            Retour à Narrativee
          </Link>
        </section>
      </main>
    );
  }

  const { summary, recentUsers } = overview!;

  return (
    <main className="min-h-screen bg-zinc-50 px-5 py-8 text-zinc-950 dark:bg-black dark:text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-zinc-500">Narrativee</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">
              Admin
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              Vue d’ensemble des comptes, de l’activité et de l’usage.
            </p>
          </div>
          <div className="text-sm text-zinc-500">
            Données relevées le {date.format(new Date(overview!.capturedAt))}
          </div>
        </header>

        <section
          aria-label="Indicateurs clés"
          className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <Metric
            label="Utilisateurs"
            value={number.format(summary.total_users)}
          />
          <Metric
            label="Nouveaux · 7 jours"
            value={number.format(summary.new_users_7d)}
          />
          <Metric
            label="Actifs · 7 jours"
            value={number.format(summary.active_users_7d)}
          />
          <Metric
            label="Abonnés payants"
            value={number.format(summary.paying_users)}
          />
          <Metric label="Marques" value={number.format(summary.brands)} />
          <Metric label="Campagnes" value={number.format(summary.campaigns)} />
          <Metric
            label="Projets Studio"
            value={number.format(summary.projects)}
          />
          <Metric
            label="Liste d’attente"
            value={number.format(summary.waitlist_signups)}
          />
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <Metric
            label="Opérations IA · 30 jours"
            value={number.format(summary.operations_30d)}
          />
          <Metric
            label="Coût fournisseurs IA · 30 jours"
            value={money.format(summary.ai_cost_usd_30d)}
          />
        </section>

        <section className="mt-10">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Utilisateurs récents</h2>
              <p className="mt-1 text-sm text-zinc-500">
                25 derniers comptes, avec statut d’abonnement et activité.
              </p>
            </div>
            <Link
              href="/workspace"
              className="text-sm underline underline-offset-4"
            >
              Ouvrir l’app
            </Link>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Utilisateur</th>
                  <th className="px-4 py-3 font-medium">Inscription</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Marques</th>
                  <th className="px-4 py-3 font-medium">Campagnes</th>
                  <th className="px-4 py-3 font-medium">Dernière activité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                {recentUsers.map((user) => (
                  <tr key={user.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium">{user.name}</div>
                      <div className="text-zinc-500">{user.email}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                      {date.format(new Date(user.created_at))}
                    </td>
                    <td className="px-4 py-3 capitalize text-zinc-600 dark:text-zinc-300">
                      {user.plan} · {user.status}
                    </td>
                    <td className="px-4 py-3">{number.format(user.brands)}</td>
                    <td className="px-4 py-3">
                      {number.format(user.campaigns)}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                      {user.last_seen_at
                        ? date.format(new Date(user.last_seen_at))
                        : "Jamais"}
                    </td>
                  </tr>
                ))}
                {recentUsers.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-zinc-500"
                    >
                      Aucun utilisateur pour le moment.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
