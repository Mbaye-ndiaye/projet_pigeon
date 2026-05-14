import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useEffect } from "react";
import type { CageDto, PigeonDto } from "@/lib/redux/voliereApi";
import {
  useCreateCageHistoryEventMutation,
  useGetCageHistoryQuery,
  useGetCagesQuery,
  useGetCouplesQuery,
  useGetPigeonsQuery,
  useUpdateCageMutation,
} from "@/lib/redux/voliereApi";
import { cageDisplayId } from "@/lib/api-mappers";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Bird,
  Filter,
  Home,
  LayoutGrid,
  List,
  User,
  Users,
  Trash2,
  Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/app/cages")({
  head: () => ({ meta: [{ title: "Volière — Visualisation" }] }),
  component: CagesPage,
});

type CageFilter = "all" | "libre" | "pigeon" | "couple";
type ViewMode = "grid" | "list";

function pigeonAgeLabel(birthDate: string | undefined): string {
  if (!birthDate) return "—";
  const d = new Date(birthDate);
  if (Number.isNaN(d.getTime())) return "—";
  const now = new Date();
  let y = now.getFullYear() - d.getFullYear();
  const md = now.getMonth() - d.getMonth();
  if (md < 0 || (md === 0 && now.getDate() < d.getDate())) y--;
  return y <= 0 ? "< 1 an" : `${y} an${y > 1 ? "s" : ""}`;
}

function cageState(c: CageDto): "libre" | "pigeon" | "couple" {
  if (c.couple) return "couple";
  if (c.pigeon) return "pigeon";
  return "libre";
}

function formatCageHistoryDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

export function CagesPage() {
  const { data: cages = [], isLoading } = useGetCagesQuery();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [voliereName, setVoliereName] = useState("Volière A");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [filter, setFilter] = useState<CageFilter>("all");

  const sortedCages = useMemo(
    () => [...cages].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })),
    [cages],
  );

  const filteredCages = useMemo(() => {
    if (filter === "all") return sortedCages;
    return sortedCages.filter((c) => cageState(c) === filter);
  }, [sortedCages, filter]);

  const selected = selectedId != null ? cages.find((c) => c.id === selectedId) : null;

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        Chargement des cages…
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-4 md:flex-row md:gap-0">
      <div className="min-w-0 flex-1 space-y-4 pr-0 md:pr-4">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                <Home className="h-5 w-5 text-muted-foreground" />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{voliereName}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Libre
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                Occupée (1 pigeon)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                Couple (2 pigeons)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={voliereName} onValueChange={setVoliereName}>
              <SelectTrigger className="h-9 w-[160px] bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Volière A">Volière A</SelectItem>
              </SelectContent>
            </Select>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 gap-1.5">
                  <Filter className="h-4 w-4" />
                  Filtrer
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-52 p-2" align="end">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Affichage</p>
                <div className="flex flex-col gap-1">
                  {(
                    [
                      ["all", "Toutes les cages"],
                      ["libre", "Libres uniquement"],
                      ["pigeon", "1 pigeon"],
                      ["couple", "Couples"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      className={cn(
                        "rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                        filter === key ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <div className="flex rounded-md border border-border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "rounded px-2 py-1.5 text-muted-foreground transition-colors",
                  viewMode === "grid" && "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-100",
                )}
                aria-label="Vue grille"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={cn(
                  "rounded px-2 py-1.5 text-muted-foreground transition-colors",
                  viewMode === "list" && "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-100",
                )}
                aria-label="Vue liste"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {cages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center text-muted-foreground">
            Aucune cage en base. Créez des cages (champ <code className="rounded bg-muted px-1 text-xs">code</code>{" "}
            ex. A01…A20) via l&apos;API ou l&apos;admin Django.
          </div>
        ) : viewMode === "grid" ? (
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-5">
              {filteredCages.map((c) => (
                <CageTile
                  key={c.id}
                  cage={c}
                  selected={c.id === selectedId}
                  onClick={() => setSelectedId(c.id === selectedId ? null : c.id)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr className="text-left">
                  <th className="px-4 py-3 font-medium">Cage</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 font-medium">Détail</th>
                </tr>
              </thead>
              <tbody>
                {filteredCages.map((c) => {
                  const st = cageState(c);
                  return (
                    <tr
                      key={c.id}
                      className={cn(
                        "cursor-pointer border-b border-border last:border-0 hover:bg-muted/40",
                        c.id === selectedId && "bg-sky-50 dark:bg-sky-950/30",
                      )}
                      onClick={() => setSelectedId(c.id)}
                    >
                      <td className="px-4 py-3 font-mono font-semibold">{cageDisplayId(c.code)}</td>
                      <td className="px-4 py-3">
                        {st === "libre" && <Badge className="bg-emerald-100 text-emerald-900 hover:bg-emerald-100">Libre</Badge>}
                        {st === "pigeon" && <Badge className="bg-red-100 text-red-900 hover:bg-red-100">1 pigeon</Badge>}
                        {st === "couple" && (
                          <Badge className="bg-orange-100 text-orange-900 hover:bg-orange-100">Couple</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        <CageListDetail cage={c} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Sheet open={selectedId != null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto border-l p-0 sm:max-w-md">
          {selected && <CageDetailPanel cage={selected} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function CageListDetail({ cage }: { cage: CageDto }) {
  const { data: pigeons = [] } = useGetPigeonsQuery();
  const { data: couples = [] } = useGetCouplesQuery();
  const pigeon = cage.pigeon ? pigeons.find((p) => p.id === cage.pigeon) : undefined;
  const couple = cage.couple ? couples.find((c) => c.id === cage.couple) : undefined;
  const m = couple ? pigeons.find((p) => p.id === couple.male) : null;
  const f = couple ? pigeons.find((p) => p.id === couple.female) : null;
  if (pigeon) return <span>{pigeon.bague}</span>;
  if (couple) return <span>{m?.bague} × {f?.bague}</span>;
  return <span>—</span>;
}

function CageTile({
  cage,
  selected,
  onClick,
}: {
  cage: CageDto;
  selected: boolean;
  onClick: () => void;
}) {
  const { data: pigeons = [] } = useGetPigeonsQuery();
  const { data: couples = [] } = useGetCouplesQuery();
  const pigeon = cage.pigeon ? pigeons.find((p) => p.id === cage.pigeon) : undefined;
  const couple = cage.couple ? couples.find((c) => c.id === cage.couple) : undefined;
  const m = couple ? pigeons.find((p) => p.id === couple.male) : null;
  const f = couple ? pigeons.find((p) => p.id === couple.female) : null;

  const code = cageDisplayId(cage.code);
  const st = cageState(cage);

  const base =
    "flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 p-2 text-center transition-all";

  const styles =
    st === "libre"
      ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:border-emerald-400 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
      : st === "pigeon"
        ? "border-red-300 bg-red-50 text-red-900 hover:border-red-400 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
        : "border-orange-300 bg-orange-50 text-orange-900 hover:border-orange-400 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-100";

  const icon =
    st === "libre" ? (
      <Bird className="h-7 w-7 stroke-[1.75] text-emerald-700 opacity-90 dark:text-emerald-300" />
    ) : st === "pigeon" ? (
      <Bird className="h-8 w-8 fill-current text-red-700 dark:text-red-400" />
    ) : (
      <div className="flex items-center justify-center gap-0.5">
        <Bird className="h-6 w-6 fill-current text-orange-700 dark:text-orange-400" />
        <Bird className="h-6 w-6 fill-current text-orange-700 dark:text-orange-400" />
      </div>
    );

  const bottomLabel =
    st === "libre" ? "Libre" : st === "pigeon" ? "1 pigeon" : "2 pigeons";

  return (
    <button
      type="button"
      onClick={onClick}
      title={`${code} — ${bottomLabel}`}
      className={cn(
        base,
        styles,
        selected && "ring-2 ring-sky-500 ring-offset-2 ring-offset-background",
      )}
    >
      <span className="text-[11px] font-bold uppercase tracking-wide opacity-90">{code}</span>
      {icon}
      <span className="line-clamp-1 w-full text-[10px] font-medium leading-tight">
        {st === "libre" ? bottomLabel : st === "pigeon" ? pigeon?.bague ?? bottomLabel : `${m?.bague ?? "?"} + ${f?.bague ?? "?"}`}
      </span>
    </button>
  );
}

function PigeonMiniCard({ pigeon }: { pigeon: PigeonDto }) {
  return (
    <div className="flex gap-3 rounded-xl border border-border bg-muted/30 p-3">
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
          <Bird className="h-8 w-8 opacity-60" />
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <Badge
          variant="outline"
          className={cn(
            "text-xs font-normal",
            pigeon.sex === "M"
              ? "border-sky-200 text-sky-700 dark:text-sky-300"
              : "border-pink-200 text-pink-700 dark:text-pink-300",
          )}
        >
          {pigeon.sex === "M" ? "Mâle" : "Femelle"}
        </Badge>
        <div>
          <span className="text-muted-foreground">Matricule </span>
          <span className="font-mono font-medium">{pigeon.bague}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Race </span>
          <span>{pigeon.race}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Âge </span>
          <span>{pigeonAgeLabel(pigeon.birth_date)}</span>
        </div>
      </div>
    </div>
  );
}
function CageDetailPanel({ cage }: { cage: CageDto }) {
  const { data: pigeons = [] } = useGetPigeonsQuery();
  const { data: couples = [] } = useGetCouplesQuery();
  const { data: cages = [] } = useGetCagesQuery();
  const { data: historyItems = [], isLoading: historyLoading } = useGetCageHistoryQuery(cage.id);
  const [updateCage, { isLoading }] = useUpdateCageMutation();
  const [logHistoryEvent, { isLoading: logEventLoading }] = useCreateCageHistoryEventMutation();
  const [assignPanel, setAssignPanel] = useState<"none" | "pigeon" | "couple">("none");
  const [refId, setRefId] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    setHistoryOpen(false);
    setAssignPanel("none");
    setRefId("");
  }, [cage.id]);

  const pigeon = cage.pigeon ? pigeons.find((p) => p.id === cage.pigeon) : undefined;
  const couple = cage.couple ? couples.find((c) => c.id === cage.couple) : undefined;
  const m = couple ? pigeons.find((p) => p.id === couple.male) : null;
  const f = couple ? pigeons.find((p) => p.id === couple.female) : null;

  const isFree = !cage.pigeon && !cage.couple;
  const st = cageState(cage);
  const labelId = cageDisplayId(cage.code);

  const occupiedPigeon = new Set<number>();
  const occupiedCouple = new Set<number>();
  cages.forEach((c) => {
    if (c.id === cage.id) return;
    if (c.pigeon) occupiedPigeon.add(c.pigeon);
    if (c.couple) occupiedCouple.add(c.couple);
  });

  const availablePigeons = pigeons.filter(
    (p) =>
      p.status === "actif" &&
      !occupiedPigeon.has(p.id) &&
      !couples.some((co) => co.active && (co.male === p.id || co.female === p.id)),
  );
  const availableCouples = couples.filter((c) => c.active && !occupiedCouple.has(c.id));

  const assign = async () => {
    if (!refId) return;
    const idNum = parseInt(refId, 10);
    if (assignPanel === "pigeon") {
      await updateCage({ id: cage.id, patch: { pigeon: idNum, couple: null } }).unwrap();
    } else {
      await updateCage({ id: cage.id, patch: { couple: idNum, pigeon: null } }).unwrap();
    }
    setAssignPanel("none");
    setRefId("");
  };

  const free = async () => {
    await updateCage({ id: cage.id, patch: { pigeon: null, couple: null } }).unwrap();
  };

  const rompreCouple = async () => {
    await updateCage({ id: cage.id, patch: { couple: null } }).unwrap();
    setAssignPanel("none");
    setRefId("");
  };

  const retirerPigeon = async () => {
    await updateCage({ id: cage.id, patch: { pigeon: null } }).unwrap();
    setAssignPanel("none");
    setRefId("");
  };

  return (
    <div className="flex h-full flex-col">
      <SheetHeader className="border-b px-6 pb-4 pt-2">
        <div className="flex items-start justify-between gap-2 pr-8">
          <SheetTitle className="font-display text-xl">Cage {labelId}</SheetTitle>
        </div>
        {st === "couple" && (
          <Badge className="mt-2 w-fit gap-1 border-orange-200 bg-orange-100 font-normal text-orange-900 hover:bg-orange-100">
            <Users className="h-3.5 w-3.5" />
            Occupée par un couple
          </Badge>
        )}
        {st === "pigeon" && (
          <Badge className="mt-2 w-fit gap-1 border-red-200 bg-red-100 font-normal text-red-900 hover:bg-red-100">
            <User className="h-3.5 w-3.5" />
            Occupée par un pigeon
          </Badge>
        )}
        {st === "libre" && (
          <Badge className="mt-2 w-fit gap-1 border-emerald-200 bg-emerald-100 font-normal text-emerald-900 hover:bg-emerald-100">
            Libre
          </Badge>
        )}
      </SheetHeader>

      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-4">
        {(pigeon || couple) && (
          <section>
            <h3 className="mb-3 text-sm font-semibold tracking-tight">Pigeons</h3>
            <div className="space-y-3">
              {pigeon && <PigeonMiniCard pigeon={pigeon} />}
              {couple && m && <PigeonMiniCard pigeon={m} />}
              {couple && f && <PigeonMiniCard pigeon={f} />}
            </div>
          </section>
        )}

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold tracking-tight">Historique</h3>
            <div className="flex flex-wrap gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                type="button"
                disabled={logEventLoading}
                onClick={() => logHistoryEvent({ cageId: cage.id, kind: "cage_cleaned" })}
              >
                <Sparkles className="mr-1 h-3 w-3" />
                Nettoyage
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                type="button"
                disabled={logEventLoading}
                onClick={() => logHistoryEvent({ cageId: cage.id, kind: "health_check" })}
              >
                Contrôle
              </Button>
            </div>
          </div>
          {historyLoading ? (
            <p className="text-sm text-muted-foreground">Chargement de l’historique…</p>
          ) : historyItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Aucun événement pour l’instant. Les affectations et retraits sont enregistrés automatiquement ; utilisez
              les boutons ci-dessus pour noter un nettoyage ou un contrôle.
            </p>
          ) : (
            <>
              <ul className="relative space-y-3 border-l-2 border-muted pl-4">
                {(historyOpen ? historyItems : historyItems.slice(0, 4)).map((h) => (
                  <li key={h.id} className="text-sm">
                    <span className="font-medium text-foreground">{formatCageHistoryDate(h.created_at)}</span>
                    <span className="text-muted-foreground"> : {h.text}</span>
                  </li>
                ))}
              </ul>
              {historyItems.length > 4 && (
                <button
                  type="button"
                  className="mt-2 text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
                  onClick={() => setHistoryOpen(!historyOpen)}
                >
                  {historyOpen ? "Réduire l’historique" : "Voir tout l’historique"}
                </button>
              )}
            </>
          )}
        </section>

        {assignPanel !== "none" && (
          <div className="rounded-xl border border-border bg-muted/20 p-4">
            <p className="mb-3 text-sm font-medium">
              {assignPanel === "pigeon" ? "Affecter un pigeon" : "Affecter un couple"}
            </p>
            {assignPanel === "couple" && (
              <Select value={refId} onValueChange={setRefId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un couple…" />
                </SelectTrigger>
                <SelectContent>
                  {availableCouples.length === 0 ? (
                    <div className="p-2 text-sm text-muted-foreground">Aucun couple disponible</div>
                  ) : (
                    availableCouples.map((c) => {
                      const cm = pigeons.find((p) => p.id === c.male);
                      const cf = pigeons.find((p) => p.id === c.female);
                      return (
                        <SelectItem key={c.id} value={String(c.id)}>
                          #{c.id} ({cm?.bague} × {cf?.bague})
                        </SelectItem>
                      );
                    })
                  )}
                </SelectContent>
              </Select>
            )}
            {assignPanel === "pigeon" && (
              <Select value={refId} onValueChange={setRefId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un pigeon…" />
                </SelectTrigger>
                <SelectContent>
                  {availablePigeons.length === 0 ? (
                    <div className="p-2 text-sm text-muted-foreground">Aucun pigeon disponible</div>
                  ) : (
                    availablePigeons.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.bague} — {p.race}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            )}
            <div className="mt-3 flex gap-2">
              <Button variant="ghost" size="sm" type="button" onClick={() => { setAssignPanel("none"); setRefId(""); }}>
                Annuler
              </Button>
              <Button size="sm" type="button" disabled={!refId || isLoading} onClick={assign}>
                Valider
              </Button>
            </div>
          </div>
        )}

        <section>
          <h3 className="mb-3 text-sm font-semibold tracking-tight">Actions</h3>
          <div className="flex flex-col gap-2">
            {st !== "couple" && (
              <Button
                variant="outline"
                className="h-11 w-full justify-start gap-2 border-sky-300 text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:text-sky-300"
                type="button"
                onClick={() => {
                  setAssignPanel("pigeon");
                  setRefId("");
                }}
              >
                <User className="h-4 w-4" />
                {st === "pigeon" ? "Changer de pigeon" : "Affecter un pigeon"}
              </Button>
            )}
            {st === "pigeon" && (
              <Button
                variant="outline"
                className="h-11 w-full justify-start gap-2 border-sky-300 text-sky-800 hover:bg-sky-50 dark:border-sky-800 dark:text-sky-200"
                type="button"
                onClick={retirerPigeon}
                disabled={isLoading}
              >
                <User className="h-4 w-4" />
                Retirer le pigeon
              </Button>
            )}
            {st === "couple" ? (
              <Button
                variant="outline"
                className="h-11 w-full justify-start gap-2 border-orange-300 text-orange-900 hover:bg-orange-50 dark:border-orange-800 dark:text-orange-100"
                type="button"
                onClick={rompreCouple}
                disabled={isLoading}
              >
                <Users className="h-4 w-4" />
                Rompre le couple (retirer de la cage)
              </Button>
            ) : (
              <Button
                variant="outline"
                className="h-11 w-full justify-start gap-2 border-orange-300 text-orange-800 hover:bg-orange-50 dark:border-orange-800 dark:text-orange-200"
                type="button"
                onClick={() => {
                  setAssignPanel("couple");
                  setRefId("");
                }}
              >
                <Users className="h-4 w-4" />
                Affecter un couple
              </Button>
            )}
            <Button
              variant="outline"
              className="h-11 w-full justify-start gap-2 border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300"
              type="button"
              onClick={free}
              disabled={isFree || isLoading}
            >
              <Trash2 className="h-4 w-4" />
              Libérer la cage
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
