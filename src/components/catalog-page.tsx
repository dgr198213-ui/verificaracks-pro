import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "../lib/queries";
import { ENTITY_CONFIG, type CatalogEntity, type CatalogSearch } from "../lib/domain";
import { CatalogManager } from "./catalog-manager";
import { PageHeader } from "./ui-kit";

export function CatalogPage({
  entity,
  secondaryEntity,
  search,
  onSearch,
}: {
  entity: CatalogEntity;
  secondaryEntity?: CatalogEntity;
  search: CatalogSearch;
  onSearch: (patch: Partial<CatalogSearch>) => void;
}) {
  const { data: snapshot } = useSuspenseQuery(catalogQueryOptions());
  const config = ENTITY_CONFIG[entity];
  return (
    <div>
      <PageHeader
        eyebrow="Catálogo técnico / procedencia"
        title={config.title}
        description={config.description}
      />
      <div className="space-y-6">
        <CatalogManager
          entity={entity}
          rows={snapshot[entity]}
          snapshot={snapshot}
          search={search}
          onSearch={onSearch}
        />
        {secondaryEntity ? (
          <CatalogManager
            entity={secondaryEntity}
            rows={snapshot[secondaryEntity]}
            snapshot={snapshot}
            search={search}
            onSearch={onSearch}
          />
        ) : null}
      </div>
    </div>
  );
}
