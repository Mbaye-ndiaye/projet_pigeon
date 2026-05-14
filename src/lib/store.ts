/**
 * Les données passent par l’API Django + Redux Toolkit / RTK Query (`@/lib/redux/voliereApi`).
 * Ancien store local (localStorage) conservé ci-dessous en commentaire.
 */

/*
// Local data store using localStorage. Frontend-only persistence.
import { useSyncExternalStore } from "react";

export type Sex = "M" | "F";
export type PigeonStatus = "actif" | "vendu" | "mort" | "perdu";

export interface Pigeon {
  id: string;
  bague: string;
  sex: Sex;
  race: string;
  birthDate: string;
  parentMaleId?: string;
  parentFemaleId?: string;
  status: PigeonStatus;
  notes?: string;
}

export interface Couple {
  id: string;
  maleId: string;
  femaleId: string;
  formedAt: string;
  active: boolean;
}

export interface Reproduction {
  id: string;
  coupleId: string;
  pondDate: string;
  hatchDate?: string;
  count: number;
  babyIds: string[];
}

export type SortieType = "vente" | "deces" | "perte";
export interface Sortie {
  id: string;
  pigeonId: string;
  type: SortieType;
  date: string;
  buyer?: string;
  price?: number;
  reason?: string;
}

export interface Cage {
  id: string;
  pigeonId?: string;
  coupleId?: string;
}

export interface DB {
  pigeons: Pigeon[];
  couples: Couple[];
  reproductions: Reproduction[];
  sorties: Sortie[];
  cages: Cage[];
  user: { username: string } | null;
}

const KEY = "voliere_db_v1";

function seed(): DB {
  const cages: Cage[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 1; c <= 5; c++) {
      cages.push({ id: `${String.fromCharCode(65 + r)}${String(c).padStart(2, "0")}` });
    }
  }
  const pigeons: Pigeon[] = [
    { id: "P001", bague: "P001", sex: "M", race: "Boulant de Liège", birthDate: "2024-03-10", status: "actif" },
    { id: "P002", bague: "P002", sex: "F", race: "Boulant de Liège", birthDate: "2024-03-15", status: "actif" },
    { id: "P003", bague: "P003", sex: "M", race: "Voyageur", birthDate: "2023-11-02", status: "actif" },
    { id: "P004", bague: "P004", sex: "F", race: "Voyageur", birthDate: "2023-12-20", status: "actif" },
    { id: "P005", bague: "P005", sex: "M", race: "Cauchois", birthDate: "2024-01-08", status: "actif" },
  ];
  const couples: Couple[] = [
    { id: "C001", maleId: "P001", femaleId: "P002", formedAt: "2024-05-01", active: true },
  ];
  cages[0].pigeonId = "P003";
  cages[2].coupleId = "C001";
  cages[7].pigeonId = "P005";
  return {
    pigeons,
    couples,
    reproductions: [],
    sorties: [],
    cages,
    user: null,
  };
}

function load(): DB {
  if (typeof window === "undefined") return seed();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const s = seed();
      localStorage.setItem(KEY, JSON.stringify(s));
      return s;
    }
    return JSON.parse(raw) as DB;
  } catch {
    return seed();
  }
}

let state: DB = typeof window !== "undefined" ? load() : seed();
const listeners = new Set<() => void>();

function persist() {
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  listeners.forEach((l) => l());
}

export const store = {
  get: () => state,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  set: (updater: (db: DB) => DB) => {
    state = updater(state);
    persist();
  },
  reset: () => {
    state = seed();
    persist();
  },
};

export function useDB(): DB {
  return useSyncExternalStore(
    store.subscribe,
    store.get,
    store.get,
  );
}

function nextId(prefix: string, items: { id: string }[]) {
  const nums = items
    .map((x) => parseInt(x.id.replace(prefix, ""), 10))
    .filter((n) => !isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${prefix}${String(next).padStart(3, "0")}`;
}

export const actions = {
  login(username: string, password: string): boolean {
    if (username === "admin" && password === "admin") {
      store.set((db) => ({ ...db, user: { username } }));
      return true;
    }
    return false;
  },
  logout() {
    store.set((db) => ({ ...db, user: null }));
  },
  addPigeon(p: Omit<Pigeon, "id" | "bague" | "status"> & { status?: PigeonStatus; bague?: string }) {
    store.set((db) => {
      const id = nextId("P", db.pigeons);
      const newP: Pigeon = { ...p, id, bague: p.bague || id, status: p.status ?? "actif" };
      return { ...db, pigeons: [...db.pigeons, newP] };
    });
  },
  updatePigeon(id: string, patch: Partial<Pigeon>) {
    store.set((db) => ({
      ...db,
      pigeons: db.pigeons.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  },
  addCouple(maleId: string, femaleId: string, formedAt: string) {
    store.set((db) => {
      const id = nextId("C", db.couples);
      return {
        ...db,
        couples: [...db.couples, { id, maleId, femaleId, formedAt, active: true }],
      };
    });
  },
  dissolveCouple(id: string) {
    store.set((db) => ({
      ...db,
      couples: db.couples.filter((c) => c.id !== id),
      cages: db.cages.map((cg) => (cg.coupleId === id ? { ...cg, coupleId: undefined } : cg)),
    }));
  },
  addReproduction(r: Omit<Reproduction, "id">) {
    store.set((db) => {
      const id = nextId("R", db.reproductions);
      return { ...db, reproductions: [...db.reproductions, { ...r, id }] };
    });
  },
  addSortie(s: Omit<Sortie, "id">) {
    store.set((db) => {
      const id = nextId("S", db.sorties);
      const newStatus: PigeonStatus =
        s.type === "vente" ? "vendu" : s.type === "deces" ? "mort" : "perdu";
      return {
        ...db,
        sorties: [...db.sorties, { ...s, id }],
        pigeons: db.pigeons.map((p) => (p.id === s.pigeonId ? { ...p, status: newStatus } : p)),
        cages: db.cages.map((c) => (c.pigeonId === s.pigeonId ? { ...c, pigeonId: undefined } : c)),
      };
    });
  },
  assignCage(cageId: string, kind: "pigeon" | "couple", refId: string) {
    store.set((db) => ({
      ...db,
      cages: db.cages.map((c) => {
        if (c.pigeonId === refId || c.coupleId === refId) {
          return { ...c, pigeonId: undefined, coupleId: undefined };
        }
        return c;
      }).map((c) =>
        c.id === cageId
          ? {
              ...c,
              pigeonId: kind === "pigeon" ? refId : undefined,
              coupleId: kind === "couple" ? refId : undefined,
            }
          : c
      ),
    }));
  },
  freeCage(cageId: string) {
    store.set((db) => ({
      ...db,
      cages: db.cages.map((c) =>
        c.id === cageId ? { ...c, pigeonId: undefined, coupleId: undefined } : c
      ),
    }));
  },
};
*/

/** Types encore utilisés par les formulaires / filtres */
export type Sex = "M" | "F";
export type SortieType = "vente" | "deces" | "perte";
