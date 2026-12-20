import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "../lib/queries";
import {
  ENTITY_CONFIG,
  type CatalogEntity,
  type CatalogRecord,
  type CatalogSearch,
} from "../lib/domain";
import { CatalogManager } from "./catalog-manager";
import { findDuplicateHashGroups } from "../lib/document-integrity";
import { recordText } from "../lib/domain";
import { Notice, PageHeader } from "./ui-kit";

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
      {entity === "technical_documents" ? (
        <DuplicateHashNotice documents={snapshot.technical_documents} />
      ) : null}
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

function DuplicateHashNotice({ documents }: { documents: CatalogRecord[] }) {
  const groups = findDuplicateHashGroups(documents);
  if (groups.length === 0) return null;
  return (
    <div className="mb-6">
      <Notice title="Documentos con el mismo contenido (hash SHA-256 idéntico)" tone="warning">
        <p>
          No se eliminan automáticamente. Compara ubicación y revisión, y marca el duplicado como
          «duplicado confirmado» en su estado documental.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {groups.map((group) => (
            <li key={group.sha256}>
              <span className="mono-value">{group.sha256.slice(0, 12)}…</span>{" "}
              {group.documents
                .map(
                  (document) =>
                    `${recordText(document, "title")} (rev. ${recordText(document, "revision") || "—"})`,
                )
                .join(" · ")}
            </li>
          ))}
        </ul>
      </Notice>
    </div>
  );
}
