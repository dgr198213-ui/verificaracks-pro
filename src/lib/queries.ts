import { queryOptions } from "@tanstack/react-query";
import { getCatalogSnapshot } from "./catalog.functions";
import { getCalculationRun } from "./calculations.functions";

export const catalogQueryOptions = () =>
  queryOptions({
    queryKey: ["catalog"],
    queryFn: () => getCatalogSnapshot(),
    staleTime: 15_000,
  });

export const calculationQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["calculation", id],
    queryFn: () => getCalculationRun({ data: { id } }),
    staleTime: 60_000,
  });
