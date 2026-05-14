import { createFileRoute, Link } from "@tanstack/react-router";
import { Bird, Heart, Grid3x3, Baby, DoorOpen, TrendingUp } from "lucide-react";
import { useGetSortiesQuery, useGetStatsQuery } from "@/lib/redux/voliereApi";
import { useAppSelector } from "@/lib/redux/hooks";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ title: "Tableau de bord — Volière" }] }),
  component: Dashboard,
});

function describeRtkError(err: unknown): string {
  if (err && typeof err === "object" && "status" in err) {
    const e = err as { status: unknown; data?: unknown };
    const body = e.data !== undefined ? JSON.stringify(e.data) : "";
    return `HTTPS ${String(e.status)}${body ? ` — ${body}` : ""}`;
  }
  if (err instanceof Error) return err.message;
  return String(err);
}

function Dashboard() {
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  const skip = !accessToken;

  const {
    data: stats,
    isLoading: loadingStats,
    isFetching,
    error: errStats,
    refetch,
  } = useGetStatsQuery(undefined, { skip });

  const { data: sorties = [] } = useGetSortiesQuery(undefined, { skip });

  const ventes = sorties.filter((s) => s.type === "vente");
  const revenu = ventes.reduce((acc, v) => acc + Number(v.price ?? 0), 0);

  if (skip) {
    return (
      <div className="p-6 text-muted-foreground">
        Session en cours de chargement… Si cela reste bloqué, reconnectez-vous.
      </div>
    );
  }

  if (loadingStats && !stats) {
    return <div className="p-6 text-muted-foreground">Chargement du tableau de bord…</div>;
  }

  if (errStats || !stats) {
    const apiBase =
      typeof import.meta.env.VITE_API_URL === "string" && import.meta.env.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace(/\/$/, "")
        : "https://backend-pigeons.onrender.com/api/";
    return (
      <div className="p-6 space-y-3 rounded-xl border border-destructive/30 bg-destructive/5">
        <p className="text-destructive font-medium">Impossible de charger les statistiques.</p>
        <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
          <li>
            Vérifiez que Django tourne et que <code className="bg-muted px-1 rounded">VITE_API_URL</code> pointe vers
            la même origine que dans le navigateur (ex. <code className="bg-muted px-1 rounded">{apiBase}</code>).
          </li>
          <li>
            Les stats sont servies sur{" "}
            <code className="bg-muted px-1 rounded">GET /api/dashboard/stats/</code> ou{" "}
            <code className="bg-muted px-1 rounded">GET /api/stats/</code>. En 401, déconnectez-vous puis
            reconnectez-vous.
          </li>
        </ul>
        {errStats != null && (
          <p className="text-xs font-mono text-muted-foreground break-all">
            Détail : {describeRtkError(errStats)}
          </p>
        )}
        <Button type="button" variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? "Nouvel essai…" : "Réessayer"}
        </Button>
      </div>
    );
  }

  const dashboardStats = [
    {
      label: "Pigeons (total)",
      value: stats.pigeons,
      sub: "effectif en base",
      icon: Bird,
      tint: "bg-primary/10 text-primary",
    },
    {
      label: "Couples actifs",
      value: stats.couples,
      sub: "en reproduction",
      icon: Heart,
      tint: "bg-cage-couple/20 text-cage-couple-foreground",
    },
    {
      label: "Cages",
      value: stats.cages,
      sub: "emplacements",
      icon: Grid3x3,
      tint: "bg-cage-free/30 text-cage-free-foreground",
    },
    {
      label: "Reproductions",
      value: stats.reproductions,
      sub: "portées enregistrées",
      icon: Baby,
      tint: "bg-accent text-accent-foreground",
    },
    {
      label: "Sorties",
      value: stats.sorties,
      sub: `${ventes.length} ventes`,
      icon: DoorOpen,
      tint: "bg-secondary text-secondary-foreground",
    },
    {
      label: "Revenu",
      value: `${revenu} CFA`,
      sub: "ventes cumulées (sorties)",
      icon: TrendingUp,
      tint: "bg-primary/10 text-primary",
    },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-4xl font-bold mt-1">Votre volière en un coup d&apos;œil</h1>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {dashboardStats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="bg-card rounded-2xl p-5 border border-border"
              style={{ boxShadow: "var(--shadow-soft)" }}
            >
              <div className={`inline-flex w-10 h-10 items-center justify-center rounded-xl ${s.tint}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="mt-4">
                <div className="text-3xl font-bold font-display">{s.value}</div>
                <div className="text-sm font-medium mt-1">{s.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{s.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Link
          to="/app/cages"
          className="group rounded-2xl p-6 text-primary-foreground relative overflow-hidden"
          style={{ background: "var(--gradient-warm)", boxShadow: "var(--shadow-warm)" }}
        >
          <Grid3x3 className="w-8 h-8 mb-3 opacity-90" />
          <h3 className="font-display text-2xl font-bold">Voir la volière</h3>
          <p className="opacity-90 text-sm mt-1">Visualisez et gérez les cages en un clic</p>
          <div className="mt-4 text-sm font-medium opacity-90 group-hover:opacity-100">
            Ouvrir la grille →
          </div>
        </Link>
        <Link
          to="/app/pigeons"
          className="rounded-2xl p-6 bg-card border border-border"
          style={{ boxShadow: "var(--shadow-soft)" }}
        >
          <Bird className="w-8 h-8 mb-3 text-primary" />
          <h3 className="font-display text-2xl font-bold">Gérer les pigeons</h3>
          <p className="text-muted-foreground text-sm mt-1">Ajoutez, identifiez et suivez vos pigeons</p>
          <div className="mt-4 text-sm font-medium text-primary">Voir la liste →</div>
        </Link>
      </div>
    </div>
  );
}
