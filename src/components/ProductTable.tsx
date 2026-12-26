import { useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ProductBrandTitle } from "./ProductBrandTitle";
import type { BuilderProfile, ProductItem } from "../data/types";
import { formatNumber, formatReleaseTag, formatShortDate } from "../lib/format";

interface ProductTableProps {
  products: ProductItem[];
  builderMap: Map<string, BuilderProfile>;
  onSelect: (slug: string) => void;
}

const columnHelper = createColumnHelper<ProductItem>();

export function ProductTable({
  products,
  builderMap,
  onSelect,
}: ProductTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "stars", desc: true },
  ]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", {
        header: "Product",
        cell: (info) => {
          const p = info.row.original;
          return (
            <div className="min-w-[240px]">
              <div className="flex items-center gap-2.5">
                <ProductBrandTitle product={p} size="sm" active eager />
                {p.video && (
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.06em] text-white/58">
                    Film
                  </span>
                )}
              </div>
              <p className="mt-1 truncate max-w-[380px] text-xs text-white/66">
                {p.tagline}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor("category", {
        header: "Category",
        cell: (info) => (
          <span className="text-xs text-white/66">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor("builders", {
        header: "Builder",
        enableSorting: false,
        cell: (info) => {
          const lead = info.getValue()[0];
          const prof = lead
            ? builderMap.get(lead.handle.toLowerCase())
            : undefined;
          return (
            <div className="flex items-center gap-2.5">
              {prof && (
                <img
                  src={prof.avatar}
                  alt={lead.name}
                  className="portrait-mono h-5 w-5 rounded-full object-cover"
                />
              )}
              <span className="text-xs text-white/60">
                {lead ? lead.name : "Anomaly"}
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("language", {
        header: "Lang",
        cell: (info) => (
          <span className="font-mono-tech text-xs text-white/66">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("stars", {
        header: "Stars",
        cell: (info) => {
          const p = info.row.original;
          return (
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-white/75">
              <span>{info.getValue() > 0 ? formatNumber(info.getValue()) : "—"}</span>
              {p.live && p.live.starDelta > 0 && (
                <span className="text-[10px] text-white/66">
                  +{formatNumber(p.live.starDelta)}
                </span>
              )}
            </span>
          );
        },
      }),
      columnHelper.accessor("latestRelease", {
        header: "Release",
        cell: (info) => (
          <span className="font-mono-tech text-xs text-white/66">
            {formatReleaseTag(info.getValue()) || "—"}
          </span>
        ),
      }),
      columnHelper.accessor("pushedAt", {
        header: "Updated",
        cell: (info) => (
          <span className="font-mono-tech text-xs text-white/62">
            {formatShortDate(info.getValue())}
          </span>
        ),
      }),
    ],
    [builderMap],
  );

  const table = useReactTable({
    data: products,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b border-white/[0.14]">
              {hg.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const canSort = header.column.getCanSort();
                return (
                  <th
                    key={header.id}
                    onClick={
                      canSort
                        ? header.column.getToggleSortingHandler()
                        : undefined
                    }
                    className={`py-3 pr-4 anomaly-eyebrow text-white/62 ${
                      canSort ? "cursor-pointer select-none hover:text-white" : ""
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                      {sorted === "asc" && (
                        <ArrowUp className="h-3 w-3 text-white" />
                      )}
                      {sorted === "desc" && (
                        <ArrowDown className="h-3 w-3 text-white" />
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onSelect(row.original.slug)}
              className="group cursor-pointer border-b border-white/[0.07] transition-colors hover:bg-white/[0.03]"
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="py-4 pr-4 align-middle">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
