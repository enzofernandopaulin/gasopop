import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { StationCard } from "@/components/StationCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useGeolocation } from "@/hooks/useGeolocation";
import {
  latestByStationFuel,
  useFavorites,
  useNearbyStations,
  useProfile,
  useReports,
  toggleLocalFavorite,
} from "@/hooks/useGasoPop";

export const Route = createFileRoute("/favoritos")({
  head: () => ({
    meta: [
      { title: "Meus postos favoritos | GasoPop" },
      {
        name: "description",
        content: "Acompanhe os preços dos postos que você salvou no GasoPop.",
      },
      { property: "og:title", content: "Meus postos favoritos | GasoPop" },
      {
        property: "og:description",
        content: "Seus postos de confiança e os preços mais recentes deles.",
      },
    ],
  }),
  component: Favoritos,
});

function Favoritos() {
  const queryClient = useQueryClient();
  const geo = useGeolocation();
  const { data: profile } = useProfile(undefined);
  const { data: favorites, isLoading } = useFavorites(undefined);
  const { data: stations } = useNearbyStations(
    geo.coords?.lat ?? 0,
    geo.coords?.lng ?? 0,
    3000,
    Boolean(geo.coords),
  );

  const fuel = profile?.default_fuel_type ?? "gasolina_comum";
  const favStations = useMemo(
    () => (stations ?? []).filter((s) => (favorites ?? []).includes(s.id)),
    [stations, favorites],
  );
  const { data: reports } = useReports(favStations.map((s) => s.id));
  const latest = useMemo(() => latestByStationFuel(reports ?? []), [reports]);

  const remove = useMutation({
    mutationFn: async (stationId: string) => {
      toggleLocalFavorite(stationId);
    },
    onSuccess: () => {
      toast.success("Removido dos favoritos");
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <AppShell title="Favoritos">
      <h1 className="font-display text-3xl font-extrabold leading-tight">Seus postos</h1>
      <p className="mt-1 text-sm font-semibold text-muted-foreground">
        Os lugares onde você costuma abastecer.
      </p>

      {isLoading ? (
        <Skeleton className="mt-5 h-32 rounded-3xl" />
      ) : favStations.length === 0 ? (
        <div className="pop-card mt-5 p-6 text-center">
          <p className="font-display text-lg font-bold">Nenhum favorito ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Toque no coração de um posto para salvá-lo aqui.
          </p>
          <Link to="/" className="mt-4 inline-block text-sm font-extrabold text-primary underline">
            Ver postos perto de mim
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-3 pb-4">
          {favStations.map((station) => (
            <StationCard
              key={station.id}
              station={station}
              report={latest.get(`${station.id}:${fuel}`)}
              otherReports={(reports ?? []).filter(
                (r) => r.station_id === station.id && r.fuel_type !== fuel,
              )}
              isFavorite
              onToggleFavorite={() => remove.mutate(station.id)}
            />
          ))}
        </div>
      )}
    </AppShell>
  );
}
