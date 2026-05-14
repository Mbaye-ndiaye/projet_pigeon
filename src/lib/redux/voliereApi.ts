import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/** Base API : évite HTTP→HTTPS (preflight bloqué sur Render) et double `/api`. */
function resolveApiBaseUrl(): string {
  let raw = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (!raw) raw = "https://backend-pigeons.onrender.com";
  raw = raw.replace(/\/+$/, "");
  if (raw.startsWith("http://") && raw.includes("onrender.com")) {
    raw = `https://${raw.slice("http://".length)}`;
  }
  if (raw.endsWith("/api")) raw = raw.slice(0, -4).replace(/\/+$/, "");
  return `${raw}/api`;
}

const baseUrl = resolveApiBaseUrl();

export type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export interface PigeonDto {
  id: number;
  bague: string;
  sex: "M" | "F";
  race: string;
  birth_date: string;
  /** Django : `mort` ; anciennes données / UI peuvent encore envoyer `decede`. */
  status: "actif" | "vendu" | "mort" | "decede" | "perdu";
  parent_male: number | null;
  parent_female: number | null;
}

export interface CoupleDto {
  id: number;
  male: number;
  female: number;
  formed_at: string;
  active: boolean;
  dissolved_at?: string | null;
  male_bague?: string;
  female_bague?: string;
}

export interface ReproductionDto {
  id: number;
  couple: number;
  pond_date: string;
  hatch_date: string | null;
  count: number;
  baby_ids: number[];
}

export interface SortieDto {
  id: number;
  pigeon: number;
  type: "vente" | "deces" | "perte";
  date: string;
  buyer: string | null;
  price: string | null;
  reason: string | null;
}

export interface CageDto {
  id: number;
  code: string;
  pigeon: number | null;
  couple: number | null;
}

export interface CageHistoryEventDto {
  id: number;
  kind: string;
  text: string;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface StatsDto {
  pigeons: number;
  couples: number;
  reproductions: number;
  sorties: number;
  cages: number;
}

/** Réponse brute de `GET /api/dashboard/stats/` ou `/api/stats/` (Django `dashboard_stats`). */
export interface DashboardStatsRaw {
  total_pigeons: number;
  active_couples: number;
  total_reproductions: number;
  total_sorties?: number;
  cages_total: number;
}

export interface LoginResponse {
  refresh: string;
  access: string;
  user: { username: string };
}

function unwrapPaginated<T>(response: Paginated<T> | T[]): T[] {
  if (Array.isArray(response)) return response;
  return response.results ?? [];
}

/** Évite d’importer `store.ts` (dépendance circulaire). */
type AuthSliceState = { auth?: { accessToken?: string | null } };

export const voliereApi = createApi({
  reducerPath: "voliereApi",
  baseQuery: fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers, { getState }) => {
      let token: string | null = null;
      try {
        const st = getState() as AuthSliceState;
        token = st.auth?.accessToken ?? null;
      } catch {
        /* getState indisponible */
      }
      if (!token && typeof window !== "undefined") {
        try {
          token = localStorage.getItem("access_token");
        } catch {
          token = null;
        }
      }
      if (token) headers.set("Authorization", `Bearer ${token}`);
      headers.set("Accept", "application/json");
      return headers;
    },
  }),
  tagTypes: ["Pigeon", "Couple", "Reproduction", "Sortie", "Cage", "CageHistory", "Stats"],
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, { username: string; password: string }>({
      query: (body) => ({
        url: "/auth/login/",
        method: "POST",
        body,
      }),
    }),

    getStats: builder.query<StatsDto, void>({
      query: () => "/dashboard/stats/",
      transformResponse: (r: DashboardStatsRaw): StatsDto => ({
        pigeons: r.total_pigeons,
        couples: r.active_couples,
        reproductions: r.total_reproductions,
        sorties: r.total_sorties ?? 0,
        cages: r.cages_total,
      }),
      providesTags: [{ type: "Stats", id: "STATS" }],
    }),

    getPigeons: builder.query<PigeonDto[], void>({
      query: () => "/pigeons/",
      transformResponse: (r: Paginated<PigeonDto>) => unwrapPaginated(r),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Pigeon" as const, id })),
              { type: "Pigeon" as const, id: "LIST" },
            ]
          : [{ type: "Pigeon", id: "LIST" }],
    }),

    createPigeon: builder.mutation<
      PigeonDto,
      {
        bague: string;
        sex: "M" | "F";
        race: string;
        birth_date: string;
        status?: PigeonDto["status"];
        parent_male?: number | null;
        parent_female?: number | null;
      }
    >({
      query: (body) => ({
        url: "/pigeons/",
        method: "POST",
        body: {
          ...body,
          status: body.status ?? "actif",
          parent_male: body.parent_male ?? null,
          parent_female: body.parent_female ?? null,
        },
      }),
      invalidatesTags: [{ type: "Pigeon", id: "LIST" }, { type: "Stats", id: "STATS" }],
    }),

    updatePigeon: builder.mutation<
      PigeonDto,
      {
        id: number;
        patch: Partial<
          Pick<
            PigeonDto,
            "status" | "parent_male" | "parent_female" | "bague" | "race" | "birth_date" | "sex"
          >
        >;
      }
    >({
      query: ({ id, patch }) => ({
        url: `/pigeons/${id}/`,
        method: "PATCH",
        body: patch,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Pigeon", id },
        { type: "Pigeon", id: "LIST" },
        { type: "Stats", id: "STATS" },
      ],
    }),

    getCouples: builder.query<CoupleDto[], void>({
      query: () => "/couples/",
      transformResponse: (r: Paginated<CoupleDto>) => unwrapPaginated(r),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Couple" as const, id })),
              { type: "Couple" as const, id: "LIST" },
            ]
          : [{ type: "Couple", id: "LIST" }],
    }),

    createCouple: builder.mutation<
      CoupleDto,
      { male: number; female: number; formed_at: string; active?: boolean }
    >({
      query: (body) => ({
        url: "/couples/",
        method: "POST",
        body: { ...body, active: body.active ?? true },
      }),
      invalidatesTags: [{ type: "Couple", id: "LIST" }, { type: "Stats", id: "STATS" }],
    }),

    updateCouple: builder.mutation<CoupleDto, { id: number; patch: Partial<Pick<CoupleDto, "active">> }>({
      query: ({ id, patch }) => ({
        url: `/couples/${id}/`,
        method: "PATCH",
        body: patch,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Couple", id },
        { type: "Couple", id: "LIST" },
        { type: "Stats", id: "STATS" },
      ],
    }),

    getReproductions: builder.query<ReproductionDto[], void>({
      query: () => "/reproductions/",
      transformResponse: (r: Paginated<ReproductionDto & { babies?: number[] }>) => {
        const list = unwrapPaginated(r);
        return list.map((row) => ({
          ...row,
          baby_ids:
            Array.isArray(row.baby_ids) && row.baby_ids.length > 0
              ? row.baby_ids
              : Array.isArray(row.babies)
                ? row.babies
                : [],
        }));
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Reproduction" as const, id })),
              { type: "Reproduction" as const, id: "LIST" },
            ]
          : [{ type: "Reproduction", id: "LIST" }],
    }),

    createReproduction: builder.mutation<
      ReproductionDto,
      {
        couple: number;
        pond_date: string;
        hatch_date?: string | null;
        count: number;
        baby_ids?: number[];
      }
    >({
      query: (body) => ({
        url: "/reproductions/",
        method: "POST",
        body: {
          couple: body.couple,
          pond_date: body.pond_date,
          hatch_date: body.hatch_date ?? null,
          count: body.count,
          baby_ids: body.baby_ids ?? [],
        },
      }),
      invalidatesTags: [{ type: "Reproduction", id: "LIST" }, { type: "Stats", id: "STATS" }],
    }),

    getSorties: builder.query<SortieDto[], void>({
      query: () => "/sorties/",
      transformResponse: (r: Paginated<SortieDto>) => unwrapPaginated(r),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Sortie" as const, id })),
              { type: "Sortie" as const, id: "LIST" },
            ]
          : [{ type: "Sortie", id: "LIST" }],
    }),

    createSortie: builder.mutation<
      SortieDto,
      {
        pigeon: number;
        type: SortieDto["type"];
        date: string;
        buyer?: string | null;
        price?: string | number | null;
        reason?: string | null;
      }
    >({
      query: (body) => ({
        url: "/sorties/",
        method: "POST",
        body: {
          pigeon: body.pigeon,
          type: body.type,
          date: body.date,
          /* Django : CharField sans null=True — chaîne vide, pas null. */
          buyer:
            body.buyer === undefined || body.buyer === null || String(body.buyer).trim() === ""
              ? ""
              : String(body.buyer),
          price:
            body.price === undefined || body.price === null || body.price === ""
              ? null
              : String(body.price),
          reason:
            body.reason === undefined || body.reason === null || String(body.reason).trim() === ""
              ? ""
              : String(body.reason),
        },
      }),
      invalidatesTags: [
        { type: "Sortie", id: "LIST" },
        { type: "Pigeon", id: "LIST" },
        { type: "Cage", id: "LIST" },
        { type: "Stats", id: "STATS" },
      ],
    }),

    getCages: builder.query<CageDto[], void>({
      query: () => "/cages/",
      transformResponse: (r: Paginated<CageDto>) => unwrapPaginated(r),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Cage" as const, id })),
              { type: "Cage" as const, id: "LIST" },
            ]
          : [{ type: "Cage", id: "LIST" }],
    }),

    getCageHistory: builder.query<CageHistoryEventDto[], number>({
      query: (cageId) => `/cages/${cageId}/history/`,
      transformResponse: (r: Paginated<CageHistoryEventDto> | CageHistoryEventDto[]) =>
        Array.isArray(r) ? r : unwrapPaginated(r),
      providesTags: (_result, _err, cageId) => [{ type: "CageHistory" as const, id: cageId }],
    }),

    createCageHistoryEvent: builder.mutation<
      CageHistoryEventDto,
      { cageId: number; kind: "cage_cleaned" | "health_check" }
    >({
      query: ({ cageId, kind }) => ({
        url: `/cages/${cageId}/history/`,
        method: "POST",
        body: { kind },
      }),
      invalidatesTags: (_r, _e, { cageId }) => [{ type: "CageHistory", id: cageId }],
    }),

    updateCage: builder.mutation<
      CageDto,
      { id: number; patch: Partial<{ pigeon: number | null; couple: number | null }> }
    >({
      query: ({ id, patch }) => ({
        url: `/cages/${id}/`,
        method: "PATCH",
        body: patch,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Cage", id },
        { type: "Cage", id: "LIST" },
        { type: "CageHistory", id },
        { type: "Stats", id: "STATS" },
      ],
    }),
  }),
});

export const {
  useLoginMutation,
  useGetStatsQuery,
  useGetPigeonsQuery,
  useCreatePigeonMutation,
  useUpdatePigeonMutation,
  useGetCouplesQuery,
  useCreateCoupleMutation,
  useUpdateCoupleMutation,
  useGetReproductionsQuery,
  useCreateReproductionMutation,
  useGetSortiesQuery,
  useCreateSortieMutation,
  useGetCagesQuery,
  useGetCageHistoryQuery,
  useCreateCageHistoryEventMutation,
  useUpdateCageMutation,
} = voliereApi;
