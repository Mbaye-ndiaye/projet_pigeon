import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import type { CageDto, CoupleDto, PigeonDto, ReproductionDto, SortieDto } from "@/lib/redux/voliereApi";
import {
  useCreatePigeonMutation,
  useGetCagesQuery,
  useGetCouplesQuery,
  useGetPigeonsQuery,
  useGetReproductionsQuery,
  useGetSortiesQuery,
} from "@/lib/redux/voliereApi";
import type { Sex } from "@/lib/store";
import { cageDisplayId, pigeonStatusLabel } from "@/lib/api-mappers";
import { buildPigeonHistoryLines, formatHistoryDate } from "@/lib/voliere-history";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Plus, Bird } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/app/pigeons")({
  head: () => ({ meta: [{ title: "Pigeons — Volière" }] }),
  component: PigeonsPage,
});

const statusColor: Record<string, string> = {
  actif: "bg-cage-free/30 text-cage-free-foreground border-cage-free",
  vendu: "bg-accent text-accent-foreground border-accent",
  mort: "bg-muted text-muted-foreground border-border",
  decede: "bg-muted text-muted-foreground border-border",
  perdu: "bg-destructive/10 text-destructive border-destructive/30",
};

function filterMatches(p: PigeonDto, filter: string): boolean {
  if (filter === "tous") return true;
  if (filter === "mort") return p.status === "mort" || p.status === "decede";
  return p.status === filter;
}

function PigeonsPage() {
  const { data: pigeons = [], isLoading } = useGetPigeonsQuery();
  const { data: couples = [] } = useGetCouplesQuery();
  const { data: reproductions = [] } = useGetReproductionsQuery();
  const { data: sorties = [] } = useGetSortiesQuery();
  const { data: cages = [] } = useGetCagesQuery();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<string>("tous");
  const [detailId, setDetailId] = useState<number | null>(null);

  const filtered = pigeons.filter((p) => filterMatches(p, filter));
  const detailPigeon = detailId != null ? pigeons.find((p) => p.id === detailId) ?? null : null;

  if (isLoading) {
    return <div className="text-muted-foreground">Chargement des pigeons…</div>;
  }

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-4xl font-bold">Pigeons</h1>
          <p className="text-muted-foreground mt-1">{pigeons.length} pigeons enregistrés</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4" /> Nouveau pigeon
            </Button>
          </DialogTrigger>
          <PigeonForm onClose={() => setOpen(false)} />
        </Dialog>
      </header>

      <div className="flex gap-2 flex-wrap">
        {["tous", "actif", "vendu", "mort", "perdu"].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-sm capitalize border ${
              filter === s ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <PigeonCard key={p.id} pigeon={p} all={pigeons} onOpen={() => setDetailId(p.id)} />
        ))}
        {filtered.length === 0 && (
          <p className="text-muted-foreground col-span-full text-center py-12">Aucun pigeon.</p>
        )}
      </div>

      <PigeonDetailSheet
        open={detailId != null}
        onOpenChange={(o) => {
          if (!o) setDetailId(null);
        }}
        pigeon={detailPigeon}
        pigeons={pigeons}
        couples={couples}
        reproductions={reproductions}
        sorties={sorties}
        cages={cages}
      />
    </div>
  );
}

function PigeonCard({
  pigeon,
  all,
  onOpen,
}: {
  pigeon: PigeonDto;
  all: PigeonDto[];
  onOpen: () => void;
}) {
  const pere = pigeon.parent_male ? all.find((x) => x.id === pigeon.parent_male) : undefined;
  const mere = pigeon.parent_female ? all.find((x) => x.id === pigeon.parent_female) : undefined;
  const label = pigeonStatusLabel(pigeon.status);
  const colorKey = pigeon.status === "decede" || pigeon.status === "mort" ? "mort" : pigeon.status;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="bg-card border border-border rounded-2xl p-5 w-full text-left transition hover:border-primary/40 hover:ring-1 hover:ring-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      style={{ boxShadow: "var(--shadow-soft)" }}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Bird className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display text-lg font-bold">{pigeon.bague}</div>
            <div className="text-xs text-muted-foreground">{pigeon.race}</div>
          </div>
        </div>
        <Badge className={`${statusColor[colorKey] ?? statusColor.actif} border`} variant="outline">
          {label}
        </Badge>
      </div>
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Sexe</dt>
          <dd>{pigeon.sex === "M" ? "Mâle ♂" : "Femelle ♀"}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Né le</dt>
          <dd>{new Date(pigeon.birth_date).toLocaleDateString("fr-FR")}</dd>
        </div>
        {(pere || mere) && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Parents</dt>
            <dd>
              {pere?.bague ?? "?"} × {mere?.bague ?? "?"}
            </dd>
          </div>
        )}
      </dl>
    </button>
  );
}

function PigeonDetailSheet({
  open,
  onOpenChange,
  pigeon,
  pigeons,
  couples,
  reproductions,
  sorties,
  cages,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pigeon: PigeonDto | null;
  pigeons: PigeonDto[];
  couples: CoupleDto[];
  reproductions: ReproductionDto[];
  sorties: SortieDto[];
  cages: CageDto[];
}) {
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    setHistoryOpen(false);
  }, [pigeon?.id]);

  const historyItems = useMemo(() => {
    if (!pigeon) return [];
    return buildPigeonHistoryLines(pigeon, { pigeons, couples, reproductions, sorties });
  }, [pigeon, pigeons, couples, reproductions, sorties]);

  const cage = pigeon ? cages.find((c) => c.pigeon === pigeon.id) : undefined;
  const pere = pigeon?.parent_male ? pigeons.find((x) => x.id === pigeon.parent_male) : undefined;
  const mere = pigeon?.parent_female ? pigeons.find((x) => x.id === pigeon.parent_female) : undefined;
  const label = pigeon ? pigeonStatusLabel(pigeon.status) : "";
  const colorKey =
    pigeon?.status === "decede" || pigeon?.status === "mort" ? "mort" : pigeon?.status ?? "actif";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto border-l p-0 sm:max-w-md">
        {pigeon && (
          <div className="flex h-full flex-col">
            <SheetHeader className="border-b px-6 pb-4 pt-2">
              <div className="flex items-start justify-between gap-2 pr-8">
                <SheetTitle className="font-display text-xl">{pigeon.bague}</SheetTitle>
              </div>
              <Badge className={`mt-2 w-fit border ${statusColor[colorKey] ?? statusColor.actif}`} variant="outline">
                {label}
              </Badge>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-4">
              <section>
                <h3 className="mb-3 text-sm font-semibold tracking-tight">Fiche</h3>
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Race</dt>
                    <dd>{pigeon.race}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Sexe</dt>
                    <dd>{pigeon.sex === "M" ? "Mâle ♂" : "Femelle ♀"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Né le</dt>
                    <dd>{new Date(pigeon.birth_date).toLocaleDateString("fr-FR")}</dd>
                  </div>
                  {(pere || mere) && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Parents</dt>
                      <dd>
                        {pere?.bague ?? "?"} × {mere?.bague ?? "?"}
                      </dd>
                    </div>
                  )}
                  {cage && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Cage actuelle</dt>
                      <dd className="font-medium">{cageDisplayId(cage.code)}</dd>
                    </div>
                  )}
                </dl>
              </section>

              <section>
                <h3 className="mb-3 text-sm font-semibold tracking-tight">Historique</h3>
                {historyItems.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun événement enregistré pour l’instant.</p>
                ) : (
                  <>
                    <ul className="relative space-y-3 border-l-2 border-muted pl-4">
                      {(historyOpen ? historyItems : historyItems.slice(0, 4)).map((h, i) => (
                        <li key={`${h.iso}-${i}`} className="text-sm">
                          <span className="font-medium text-foreground">{formatHistoryDate(h.iso)}</span>
                          <span className="text-muted-foreground"> : {h.label}</span>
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
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function PigeonForm({ onClose }: { onClose: () => void }) {
  const { data: pigeons = [] } = useGetPigeonsQuery();
  const [createPigeon, { isLoading }] = useCreatePigeonMutation();
  const [bague, setBague] = useState("");
  const [sex, setSex] = useState<Sex>("M");
  const [race, setRace] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [parentMaleId, setParentMaleId] = useState("");
  const [parentFemaleId, setParentFemaleId] = useState("");

  const males = pigeons.filter((p) => p.sex === "M");
  const femelles = pigeons.filter((p) => p.sex === "F");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ring = bague.trim() || `P-${Date.now()}`;
    try {
      await createPigeon({
        bague: ring,
        sex,
        race,
        birth_date: birthDate,
        parent_male: parentMaleId ? parseInt(parentMaleId, 10) : null,
        parent_female: parentFemaleId ? parseInt(parentFemaleId, 10) : null,
      }).unwrap();
      onClose();
    } catch {
      /* toast possible */
    }
  };

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">Nouveau pigeon</DialogTitle>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Bague (auto si vide)</Label>
            <Input value={bague} onChange={(e) => setBague(e.target.value)} placeholder="P006" />
          </div>
          <div>
            <Label>Sexe</Label>
            <Select value={sex} onValueChange={(v) => setSex(v as Sex)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="M">Mâle</SelectItem>
                <SelectItem value="F">Femelle</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label>Race</Label>
          <Input value={race} onChange={(e) => setRace(e.target.value)} required />
        </div>
        <div>
          <Label>Date de naissance</Label>
          <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Père</Label>
            <Select value={parentMaleId || "none"} onValueChange={(v) => setParentMaleId(v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {males.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.bague}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Mère</Label>
            <Select
              value={parentFemaleId || "none"}
              onValueChange={(v) => setParentFemaleId(v === "none" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {femelles.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.bague}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" disabled={isLoading}>
            Enregistrer
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
