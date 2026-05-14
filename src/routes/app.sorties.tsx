import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { SortieDto } from "@/lib/redux/voliereApi";
import {
  useCreateSortieMutation,
  useGetPigeonsQuery,
  useGetSortiesQuery,
  useUpdatePigeonMutation,
} from "@/lib/redux/voliereApi";
import type { SortieType } from "@/lib/store";
import { pigeonStatusFromSortieType } from "@/lib/api-mappers";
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
import { DoorOpen, Plus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/app/sorties")({
  head: () => ({ meta: [{ title: "Sorties — Volière" }] }),
  component: SortiesPage,
});

const typeColor: Record<SortieType, string> = {
  vente: "bg-cage-couple/30 text-cage-couple-foreground",
  deces: "bg-muted text-muted-foreground",
  perte: "bg-destructive/10 text-destructive",
};

function SortiesPage() {
  const { data: sorties = [], isLoading } = useGetSortiesQuery();
  const { data: pigeons = [] } = useGetPigeonsQuery();
  const [open, setOpen] = useState(false);

  if (isLoading) {
    return <div className="text-muted-foreground">Chargement des sorties…</div>;
  }

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-4xl font-bold">Sorties</h1>
          <p className="text-muted-foreground mt-1">Historique des sorties d&apos;effectif</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4" /> Nouvelle sortie
            </Button>
          </DialogTrigger>
          <SortieForm onClose={() => setOpen(false)} />
        </Dialog>
      </header>

      <div className="bg-card border border-border rounded-2xl overflow-hidden" style={{ boxShadow: "var(--shadow-soft)" }}>
        <table className="w-full text-sm">
          <thead className="bg-muted/60">
            <tr className="text-left">
              <th className="px-4 py-3 font-medium">Pigeon</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Détails</th>
            </tr>
          </thead>
          <tbody>
            {sorties.map((s) => {
              const p = pigeons.find((x) => x.id === s.pigeon);
              return (
                <tr key={s.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{p?.bague ?? `#${s.pigeon}`}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${typeColor[s.type as SortieType]}`}>
                      {s.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">{new Date(s.date).toLocaleDateString("fr-FR")}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {s.type === "vente" && (s.buyer || "—") + (s.price ? ` · ${s.price} CFA` : "")}
                    {s.type === "deces" && (s.reason || "—")}
                    {s.type === "perte" && (s.reason || "—")}
                  </td>
                </tr>
              );
            })}
            {sorties.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center text-muted-foreground py-12">
                  <DoorOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  Aucune sortie enregistrée.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SortieForm({ onClose }: { onClose: () => void }) {
  const { data: pigeons = [] } = useGetPigeonsQuery();
  const [createSortie, { isLoading: loadingSortie }] = useCreateSortieMutation();
  const [updatePigeon, { isLoading: loadingPatch }] = useUpdatePigeonMutation();
  const actifs = pigeons.filter((p) => p.status === "actif");
  const [pigeonId, setPigeonId] = useState("");
  const [type, setType] = useState<SortieType>("vente");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [buyer, setBuyer] = useState("");
  const [price, setPrice] = useState("");
  const [reason, setReason] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pid = parseInt(pigeonId, 10);
    if (Number.isNaN(pid)) return;
    try {
      await createSortie({
        pigeon: pid,
        type: type as SortieDto["type"],
        date,
        buyer: type === "vente" ? buyer.trim() : "",
        price: price || null,
        reason: type === "vente" ? "" : reason.trim(),
      }).unwrap();
      await updatePigeon({
        id: pid,
        patch: { status: pigeonStatusFromSortieType(type) },
      }).unwrap();
      onClose();
    } catch {
      /* erreur API */
    }
  };

  const busy = loadingSortie || loadingPatch;

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">Enregistrer une sortie</DialogTitle>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label>Pigeon</Label>
          <Select value={pigeonId} onValueChange={setPigeonId}>
            <SelectTrigger>
              <SelectValue placeholder="Sélectionner…" />
            </SelectTrigger>
            <SelectContent>
              {actifs.length === 0 && (
                <div className="px-3 py-2 text-sm text-muted-foreground">Aucun pigeon actif</div>
              )}
              {actifs.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.bague} — {p.race}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as SortieType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vente">Vente</SelectItem>
                <SelectItem value="deces">Décès</SelectItem>
                <SelectItem value="perte">Perte</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
        </div>
        {type === "vente" && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Acheteur</Label>
              <Input value={buyer} onChange={(e) => setBuyer(e.target.value)} />
            </div>
            <div>
              <Label>Prix (CFA)</Label>
              <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
          </div>
        )}
        {type !== "vente" && (
          <div>
            <Label>Raison / circonstances</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" disabled={busy}>
            Enregistrer
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
