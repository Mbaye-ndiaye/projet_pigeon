import type { PigeonDto } from "@/lib/redux/voliereApi";

/** Libellé UI : Django stocke `mort` pour un décès ; `decede` peut encore apparaître côté client. */
export function pigeonStatusLabel(status: PigeonDto["status"]): string {
  if (status === "decede" || status === "mort") return "mort";
  return status;
}

export function pigeonStatusFromSortieType(t: "vente" | "deces" | "perte"): PigeonDto["status"] {
  const m = { vente: "vendu", deces: "mort", perte: "perdu" } as const;
  return m[t];
}

/** Identifiant grille affiché (ex. A01) à partir du modèle Django `row` + `col`. */
export function cageDisplayId(code: string): string {
  return code;
}
