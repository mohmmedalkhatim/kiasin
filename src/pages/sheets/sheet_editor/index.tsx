import { RootState } from "../../../contexts/store";
import { useCallback, useMemo, useRef, useState } from "react";
import * as exceljs from "exceljs";
import { useAsync } from "react-use";
import Header from "../../../components/header";
import HeaderAction from "../../dashboard/Header/action";
import {
  IconRowInsertTop,
  IconTableColumn,
  IconTable,
  IconTrash,
  IconSearch,
  IconSortAscending,
  IconSortDescending,
  IconX,
  IconCheck,
  IconGripVertical,
  IconMathFunction,
  IconBookmark,
  IconPin,
  IconSettings,
  IconInfoCircle,
  IconLayoutKanban,
} from "@tabler/icons-react";
import CreateTableDialog from "../sheets_list/create_table_dialog";
import { Dialog } from "../../../components/Dialog";
import Button from "../../../components/Button";
import Input from "../../../components/input";
import NativeSelect from "../../../components/native-select";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "../../../contexts/store";
import {
  ExcelFunction,
  EXCEL_FUNCTIONS,
  ColumnFunctionEntry,
  SavedCustomFunction,
  loadColumnFunctions,
  saveColumnFunctions,
  loadCustomFunctionLibrary,
  saveCustomFunctionLibrary,
  computeColumnResult,
} from "../../../contexts/sheets/column_functions";

import { ColumnType, SortState, IndexedRow } from "./types";
import {
  loadTableFromSheet,
  persistTable,
  getColumnType,
  sortRows,
  validateCell,
} from "./utils";
import EditableCell from "./components/EditableCell";
import CustomExpressionEditor from "./components/CustomExpressionEditor";
import FocusBaseInput from "./components/FocusBaseInput";
import PipelineView from "./components/PipelineView";

function SheetEditor() {
  const dispatch = useDispatch<AppDispatch>();
  const { active } = useSelector((state: RootState) => state.database);
  const [table, setTable] = useState<exceljs.Table | null>(null);
  const [rowsCount, setRowsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const pendingSave = useRef(false);

  const [addRowOpen, setAddRowOpen] = useState(false);
  const [addColOpen, setAddColOpen] = useState(false);
  const [fnDialogOpen, setFnDialogOpen] = useState(false);
  const [editPropsOpen, setEditPropsOpen] = useState(false);
  const [tempRow, setTempRow] = useState<string[]>([]);
  const [tempCol, setTempCol] = useState({
    name: "",
    type: "string" as ColumnType,
  });
  const [rowErrors, setRowErrors] = useState<(string | null)[]>([]);

  const [colFunctions, setColFunctions] = useState<Record<string, ColumnFunctionEntry>>({});
  const [savedFormulas, setSavedFormulas] = useState<SavedCustomFunction[]>([]);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState>({ column: 0, dir: null });

  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  const [pinnedCols, setPinnedCols] = useState<string[]>([]);
  const [showAddRowHelp, setShowAddRowHelp] = useState(false);

  const [viewMode, setViewMode] = useState<"table" | "pipeline">("table");
  const [pipelineStageCol, setPipelineStageCol] = useState<number>(0);
  const [pipelineTitleCol, setPipelineTitleCol] = useState<number>(0);
  const [pipelineSubtitleCol, setPipelineSubtitleCol] = useState<number | null>(null);
  const [pipelineConfigOpen, setPipelineConfigOpen] = useState(false);

  const saveTable = useCallback(
    async (nextTable: exceljs.Table | null, typeHints?: Record<string, string>) => {
      if (pendingSave.current) return;
      pendingSave.current = true;
      try {
        await persistTable(active, nextTable, dispatch, typeHints);
      } finally {
        pendingSave.current = false;
      }
    },
    [active, dispatch],
  );

  const applyAndSave = useCallback(
    (updater: (prev: exceljs.Table) => exceljs.Table, typeHints?: Record<string, string>) => {
      setTable((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        saveTable(next, typeHints);
        return next;
      });
    },
    [saveTable],
  );

  useAsync(async () => {
    setLoading(true);
    setSort({ column: 0, dir: null });
    setSearch("");
    setColFunctions({});
    setPinnedCols([]);
    await loadTableFromSheet(active, setTable, setRowsCount);
    if (active?.name) {
      const saved = await loadColumnFunctions(active.name);
      setColFunctions(saved);
    }
    const lib = await loadCustomFunctionLibrary();
    setSavedFormulas(lib);
    setLoading(false);
  }, [active]);

  const setColumnFunction = useCallback(
    async (colName: string, fn: ExcelFunction, customExpr?: string) => {
      const entry: ColumnFunctionEntry = { fn, customExpr };
      const next = { ...colFunctions, [colName]: entry };
      setColFunctions(next);

      if (active?.name) {
        await saveColumnFunctions(active.name, next);
      }

      applyAndSave((prev) => ({
        ...prev,
        totalsRow: Object.values(next).some((e) => e.fn !== "none"),
        columns: prev.columns.map((col) => {
          const e = next[col.name];
          const hasFn = e && e.fn !== "none" && e.fn !== "custom";
          return {
            ...col,
            totalsRowFunction: hasFn ? e.fn : undefined,
          };
        }),
      }));
    },
    [colFunctions, active, applyAndSave],
  );

  const saveFormulaToLibrary = useCallback(
    async (fn: SavedCustomFunction) => {
      const exists = savedFormulas.findIndex((f) => f.name === fn.name);
      let next: SavedCustomFunction[];
      if (exists >= 0) {
        next = savedFormulas.map((f, i) => (i === exists ? fn : f));
      } else {
        next = [...savedFormulas, fn];
      }
      setSavedFormulas(next);
      await saveCustomFunctionLibrary(next);
    },
    [savedFormulas],
  );

  const deleteFormulaFromLibrary = useCallback(
    async (name: string) => {
      const next = savedFormulas.filter((f) => f.name !== name);
      setSavedFormulas(next);
      await saveCustomFunctionLibrary(next);
    },
    [savedFormulas],
  );

  const addRow = useCallback(() => {
    if (!table) return;
    const errors = table.columns.map((col, i) =>
      validateCell(tempRow[i] ?? "", getColumnType(active, col.name, table)),
    );
    if (errors.some(Boolean)) {
      setRowErrors(errors);
      return;
    }
    applyAndSave((prev) => ({
      ...prev,
      rows: [...(prev.rows ?? []), [...tempRow]],
    }));
    setRowsCount((c) => c + 1);
    setTempRow([]);
    setRowErrors([]);
    setAddRowOpen(false);
  }, [tempRow, table, active, applyAndSave]);

  const deleteRow = useCallback(
    (rowIndex: number) => {
      applyAndSave((prev) => ({
        ...prev,
        rows: (prev.rows ?? []).filter((_, i) => i !== rowIndex),
      }));
      setRowsCount((c) => Math.max(0, c - 1));
    },
    [applyAndSave],
  );

  const updateCell = useCallback(
    (rowIndex: number, colIndex: number, value: string) => {
      applyAndSave((prev) => {
        const rows = (prev.rows ?? []).map((r) => [...r]);
        if (rows[rowIndex]) rows[rowIndex][colIndex] = value;
        return { ...prev, rows };
      });
    },
    [applyAndSave],
  );

  const pipelineMoveCard = useCallback(
    (rowIndex: number, newStage: string) => {
      updateCell(rowIndex, pipelineStageCol, newStage);
    },
    [updateCell, pipelineStageCol],
  );

  const addColumn = useCallback(() => {
    const name = tempCol.name.trim();
    if (!name) return;
    applyAndSave(
      (prev) => ({
        ...prev,
        columns: [...prev.columns, { name, filterButton: false }],
        rows: (prev.rows ?? []).map((r) => [...r, ""]),
      }),
      { [name]: tempCol.type },
    );
    setTempCol({ name: "", type: "string" });
    setAddColOpen(false);
  }, [tempCol, applyAndSave]);

  const toggleSort = useCallback((colIndex: number) => {
    setSort((prev) => {
      if (prev.column !== colIndex) return { column: colIndex, dir: "asc" };
      if (prev.dir === "asc") return { column: colIndex, dir: "desc" };
      if (prev.dir === "desc") return { column: colIndex, dir: null };
      return { column: colIndex, dir: "asc" };
    });
  }, []);

  const canDrag = !search && sort.dir === null;

  const moveRow = useCallback(
    (from: number, to: number) => {
      if (from === to) return;
      applyAndSave((prev) => {
        const rows = [...(prev.rows ?? [])];
        const [moved] = rows.splice(from, 1);
        rows.splice(to, 0, moved);
        return { ...prev, rows };
      });
    },
    [applyAndSave],
  );

  const emptyImg = useRef<HTMLImageElement | null>(null);
  if (!emptyImg.current && typeof Image !== "undefined") {
    emptyImg.current = new Image();
    emptyImg.current.src =
      "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  }

  const handleDragStart = useCallback((e: React.DragEvent, rowIndex: number) => {
    setDragFrom(rowIndex);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(rowIndex));
    if (emptyImg.current) e.dataTransfer.setDragImage(emptyImg.current, 0, 0);
    if (e.currentTarget instanceof HTMLElement) e.currentTarget.style.opacity = "0.4";
  }, []);

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    setDragFrom(null);
    setDragOver(null);
    if (e.currentTarget instanceof HTMLElement) e.currentTarget.style.opacity = "";
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, rowIndex: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOver(rowIndex);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, toIndex: number) => {
      e.preventDefault();
      if (dragFrom !== null && dragFrom !== toIndex) moveRow(dragFrom, toIndex);
      setDragFrom(null);
      setDragOver(null);
    },
    [dragFrom, moveRow],
  );

  const togglePin = useCallback((colName: string) => {
    setPinnedCols((prev) =>
      prev.includes(colName) ? prev.filter((n) => n !== colName) : [...prev, colName],
    );
  }, []);

  const displayOrder = useMemo(() => {
    if (!table?.columns) return [] as number[];
    const pinSet = new Set(pinnedCols);
    const pinned = pinnedCols
      .map((name) => table.columns.findIndex((c) => c.name === name))
      .filter((i) => i >= 0);
    const unpinned = table.columns
      .map((_, i) => i)
      .filter((i) => !pinSet.has(table.columns[i].name));
    return [...pinned, ...unpinned];
  }, [table?.columns, pinnedCols]);

  const hasPinned = pinnedCols.length > 0;
  const PIN_W = 192;
  const PRE_W = 76;

  const columnCount = table?.columns?.length ?? 0;
  const gridCols = useMemo(() => {
    if (!hasPinned || !table?.columns)
      return `28px 48px repeat(${columnCount}, minmax(8rem, 1fr)) 48px`;
    const sizes = displayOrder.map((i) =>
      pinnedCols.includes(table.columns[i].name) ? "12rem" : "minmax(8rem, 1fr)",
    );
    return `28px 48px ${sizes.join(" ")} 48px`;
  }, [hasPinned, columnCount, displayOrder, pinnedCols, table]);

  const visibleRows = useMemo(() => {
    if (!table?.rows) return [];
    let rows: IndexedRow[] = table.rows.map((r, i) => ({
      cells: r,
      originalIndex: i,
    }));
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter((r) =>
        r.cells.some((c) =>
          String(c ?? "")
            .toLowerCase()
            .includes(q),
        ),
      );
    }
    if (sort.dir !== null) {
      const colType = getColumnType(active, table.columns[sort.column]?.name ?? "", table);
      rows = sortRows(rows, sort, colType);
    }
    return rows;
  }, [table, search, sort, active]);

  const hasFunctions = useMemo(
    () => Object.values(colFunctions).some((e) => e.fn !== "none"),
    [colFunctions],
  );

  const totalsResults = useMemo(() => {
    if (!hasFunctions || !table?.columns || !table.rows) return [];
    return table.columns.map((col, i) => {
      const entry = colFunctions[col.name] ?? { fn: "none" as const };
      return computeColumnResult(table.rows ?? [], i, entry, table.columns);
    });
  }, [table, colFunctions, hasFunctions]);

  if (loading) {
    return (
      <main className="relative w-full">
        <Header className="!left-[calc(4.75rem+18rem)] !w-[calc(100vw-4.75rem-18rem)]">
          <div className="text-sm font-medium">{active?.name ?? "Sheet"}</div>
        </Header>
        <div className="pt-20 flex items-center justify-center min-h-[60vh]">
          <p className="text-sm text-support-500">Loading sheet...</p>
        </div>
      </main>
    );
  }

  if (!table?.columns) {
    return (
      <main className="relative w-full">
        <Header className="!left-[calc(4.75rem+18rem)] !w-[calc(100vw-4.75rem-18rem)]">
          <div className="text-sm font-medium">{active?.name ?? "Sheet"}</div>
        </Header>
        <div className="pt-20 flex flex-col items-center justify-center min-h-[60vh] gap-3">
          <div className="p-4 rounded-lg bg-hover-subtle border border-border-main">
            <IconTable size={28} className="text-support-600" strokeWidth={1.5} />
          </div>
          <p className="text-sm text-support-500">No table data found</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <Header className="w-[calc(100vw-4.75rem)]">
        <div className="text-sm font-medium">{active?.name}</div>
        <div className="flex items-center gap-1">
          <HeaderAction description="Functions" onClick={() => setFnDialogOpen(true)}>
            <IconMathFunction size={18} stroke={1.5} />
          </HeaderAction>
          <HeaderAction description="Add column" onClick={() => setAddColOpen(true)}>
            <IconTableColumn size={18} stroke={1.5} />
          </HeaderAction>
          <HeaderAction
            description="Add row"
            onClick={() => {
              setTempRow([]);
              setRowErrors([]);
              setAddRowOpen(true);
            }}
          >
            <IconRowInsertTop size={18} stroke={1.5} />
          </HeaderAction>
          <div className="w-px h-5 bg-border-main mx-1" />
          <div className="flex items-center bg-hover-subtle/50 rounded-lg p-0.5">
            <button
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer ${
                viewMode === "table"
                  ? "bg-dark-900 text-support-100 shadow-sm"
                  : "text-support-500 hover:text-support-300"
              }`}
              onClick={() => setViewMode("table")}
            >
              <IconTable size={14} className="inline -mt-0.5 mr-1" />Table
            </button>
            <button
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer ${
                viewMode === "pipeline"
                  ? "bg-dark-900 text-support-100 shadow-sm"
                  : "text-support-500 hover:text-support-300"
              }`}
              onClick={() => {
                if (viewMode !== "pipeline") {
                  setViewMode("pipeline");
                  setPipelineConfigOpen(true);
                }
              }}
            >
              <IconLayoutKanban size={14} className="inline -mt-0.5 mr-1" />Pipeline
            </button>
          </div>
          <div className="w-px h-5 bg-border-main mx-1" />
          <HeaderAction description="Table settings" onClick={() => setEditPropsOpen(true)}>
            <IconSettings size={18} stroke={1.5} />
          </HeaderAction>
        </div>
      </Header>

      <main className="w-full">
        {viewMode === "pipeline" && table ? (
          <div className="pt-[112px] px-4 pb-6 flex flex-col h-[calc(100vh-2.5rem)]">
            <PipelineView
              table={table}
              stageColIndex={pipelineStageCol}
              titleColIndex={pipelineTitleCol}
              subtitleColIndex={pipelineSubtitleCol}
              onMoveCard={pipelineMoveCard}
            />
          </div>
        ) : (
        <div className="pt-[112px] px-10 pb-6 flex flex-col h-[calc(100vh-2.5rem)]">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="relative w-64">
              <IconSearch
                size={14}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-8 pl-8 pr-8 text-xs bg-transparent border border-border-main rounded-lg outline-none placeholder:text-support-500 focus:border-primary-600/50 transition-all duration-200"
              />
              {search && (
                <button
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-support-500 hover:text-support-200 rounded transition-colors"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <IconX size={12} />
                </button>
              )}
            </div>
            <span role="status" aria-live="polite" className="text-[11px] text-support-600 tabular-nums">
              {search
                ? `${visibleRows.length} of ${rowsCount} rows`
                : `${rowsCount} ${rowsCount === 1 ? "row" : "rows"} · ${columnCount} ${columnCount === 1 ? "col" : "cols"}`}
            </span>
          </div>

          <div
            role="grid"
            aria-label={active?.name ?? "Sheet"}
            aria-rowcount={visibleRows.length + 1}
            aria-colcount={columnCount + 2}
            className="border border-border-main rounded-lg flex-1 flex flex-col overflow-hidden"
            style={{ minHeight: 0 }}
          >
            <div
              role="row"
              aria-rowindex={1}
              className="grid border-b border-border-main bg-dark-800/60 backdrop-blur-sm shrink-0"
              style={{ gridTemplateColumns: gridCols }}
            >
              <div
                role="presentation"
                className={hasPinned ? "bg-dark-800" : ""}
                style={hasPinned ? { position: "sticky", left: 0, zIndex: 2 } : undefined}
              />
              <div
                role="columnheader"
                className={`px-1 py-2.5 text-[10px] text-center text-support-600 font-medium ${hasPinned ? "bg-dark-800" : ""}`}
                style={hasPinned ? { position: "sticky", left: 28, zIndex: 2 } : undefined}
              >
                #
              </div>
              {displayOrder.map((colIdx, displayIdx) => {
                const col = table.columns[colIdx];
                const isPinned = displayIdx < pinnedCols.length;
                const isSorted = sort.column === colIdx && sort.dir !== null;
                return (
                  <div
                    key={col.name ?? colIdx}
                    role="columnheader"
                    aria-sort={isSorted ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
                    className={`group/col flex items-center ${isPinned ? "bg-dark-800 border-r border-border-main/40" : ""}`}
                    style={
                      isPinned
                        ? { position: "sticky", left: PRE_W + displayIdx * PIN_W, zIndex: 2 }
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      className="flex-1 min-w-0 px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-support-400 truncate flex items-center gap-1.5 hover:text-support-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary-400 focus-visible:outline-offset-[-2px]"
                      onClick={() => toggleSort(colIdx)}
                    >
                      <span className="truncate">{col.name}</span>
                      {sort.column === colIdx && sort.dir === "asc" && (
                        <IconSortAscending size={13} className="shrink-0 text-primary-400" aria-hidden="true" />
                      )}
                      {sort.column === colIdx && sort.dir === "desc" && (
                        <IconSortDescending size={13} className="shrink-0 text-primary-400" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      className={`shrink-0 p-1 mr-1.5 rounded transition-all cursor-pointer ${
                        isPinned
                          ? "text-primary-400 hover:text-primary-300"
                          : "text-support-600 opacity-0 group-hover/col:opacity-100 hover:text-support-300"
                      }`}
                      onClick={() => togglePin(col.name)}
                      aria-label={isPinned ? `Unpin ${col.name}` : `Pin ${col.name}`}
                    >
                      <IconPin size={12} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
              <div role="presentation" />
            </div>

            <div
              role="rowgroup"
              tabIndex={0}
              className="flex-1 overflow-y-auto sheet-scroll-shadow"
              style={{ minHeight: 0 }}
            >
            {visibleRows.length === 0 ? (
              <div className="px-3 py-16 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-dark-800/60 border border-border-main/50 mb-3">
                  <IconTable size={22} className="text-support-600" strokeWidth={1.5} />
                </div>
                <p className="text-sm text-support-500">
                  {search ? "No matching rows" : "No rows yet"}
                </p>
                {search && (
                  <p className="mt-1 text-xs text-support-600">
                    Try a different search term
                  </p>
                )}
                {!search && (
                  <button
                    className="mt-2 text-xs text-primary-400 hover:text-primary-300 transition-colors cursor-pointer"
                    onClick={() => {
                      setTempRow([]);
                      setRowErrors([]);
                      setAddRowOpen(true);
                    }}
                  >
                    Add your first row
                  </button>
                )}
              </div>
            ) : (
              <div role="presentation">
                {visibleRows.map(({ cells, originalIndex }, rowIdx) => (
                  <div
                    key={originalIndex}
                    role="row"
                    aria-rowindex={originalIndex + 2}
                    draggable={canDrag}
                    onDragStart={canDrag ? (e) => handleDragStart(e, originalIndex) : undefined}
                    onDragEnd={canDrag ? handleDragEnd : undefined}
                    onDragOver={canDrag ? (e) => handleDragOver(e, originalIndex) : undefined}
                    onDrop={canDrag ? (e) => handleDrop(e, originalIndex) : undefined}
                    className={`grid group transition-colors duration-75 border-b border-border-main/30 last:border-b-0 ${dragOver === originalIndex && dragFrom !== originalIndex
                      ? "bg-primary-600/10 border-t-2 border-t-primary-500"
                      : rowIdx % 2 === 1 ? "bg-dark-900/40 hover:bg-hover-main" : "hover:bg-hover-main"
                      }`}
                    style={{ gridTemplateColumns: gridCols }}
                  >
                    <div
                      role="presentation"
                      className={`flex items-center justify-center ${hasPinned ? "bg-dark-900" : ""}`}
                      style={hasPinned ? { position: "sticky", left: 0, zIndex: 2 } : undefined}
                    >
                      {canDrag ? (
                        <span className="cursor-grab active:cursor-grabbing text-support-600 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                          <IconGripVertical size={13} aria-hidden="true" />
                        </span>
                      ) : (
                        <span />
                      )}
                    </div>
                    <div
                      role="rowheader"
                      className={`px-1 py-2 text-[10px] text-center text-support-500 self-center tabular-nums select-none ${hasPinned ? "bg-dark-900" : ""}`}
                      style={hasPinned ? { position: "sticky", left: 28, zIndex: 2 } : undefined}
                    >
                      {originalIndex + 1}
                    </div>
                    {displayOrder.map((colIdx, displayIdx) => {
                      const isPinned = displayIdx < pinnedCols.length;
                      return (
                        <div
                          key={colIdx}
                          role="gridcell"
                          className={isPinned ? "bg-dark-900 border-r border-border-main/40" : ""}
                          style={
                            isPinned
                              ? { position: "sticky", left: PRE_W + displayIdx * PIN_W, zIndex: 2 }
                              : undefined
                          }
                        >
                          <EditableCell
                            value={cells[colIdx]}
                            colType={getColumnType(active, table.columns[colIdx]?.name ?? "", table)}
                            onCommit={(v) => updateCell(originalIndex, colIdx, v)}
                          />
                        </div>
                      );
                    })}
                    <div role="presentation" className="flex items-center justify-center">
                      <button
                        type="button"
                        className="p-2 rounded text-support-600 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-danger-400 hover:bg-danger-900/30 transition-all focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                        onClick={() => deleteRow(originalIndex)}
                        aria-label={`Delete row ${originalIndex + 1}`}
                      >
                        <IconTrash size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {hasFunctions && visibleRows.length > 0 && (
              <div
                role="row"
                aria-label="Totals"
                className="grid sticky bottom-0 border-t border-border-main bg-dark-900"
                style={{ gridTemplateColumns: gridCols }}
              >
                <div
                  role="presentation"
                  className="bg-dark-900"
                  style={hasPinned ? { position: "sticky", left: 0, zIndex: 2 } : undefined}
                />
                <div
                  role="presentation"
                  className="px-1 py-2 text-xs text-center text-support-400 self-center bg-dark-900"
                  style={hasPinned ? { position: "sticky", left: 28, zIndex: 2 } : undefined}
                >
                  <IconMathFunction size={12} aria-hidden="true" />
                </div>
                {displayOrder.map((colIdx, displayIdx) => {
                  const col = table.columns[colIdx];
                  const isPinned = displayIdx < pinnedCols.length;
                  const entry = colFunctions[col.name];
                  const fn = entry?.fn ?? "none";
                  const result = totalsResults[colIdx];
                  const label =
                    fn === "custom" && entry?.customExpr
                      ? entry.customExpr.length > 16
                        ? entry.customExpr.slice(0, 14) + "..."
                        : entry.customExpr
                      : fn;
                  return (
                    <div
                      key={col.name ?? colIdx}
                      className={`px-3 py-2 text-sm font-mono tabular-nums bg-dark-900 ${isPinned ? "border-r border-border-main/40" : ""}`}
                      style={
                        isPinned
                          ? { position: "sticky", left: PRE_W + displayIdx * PIN_W, zIndex: 2 }
                          : undefined
                      }
                    >
                      {result != null ? (
                        <span className="flex items-baseline justify-end gap-1.5">
                          <span
                            className="text-[10px] uppercase text-support-500 truncate max-w-[5rem]"
                            title={fn === "custom" ? entry?.customExpr : fn}
                          >
                            {label}
                          </span>
                          <span className="font-medium text-primary-300 text-right">{result}</span>
                        </span>
                      ) : (
                        <span className="text-support-600 text-right block">&mdash;</span>
                      )}
                    </div>
                  );
                })}
                <div className="bg-dark-900" />
              </div>
            )}

            </div>

            <div className="shrink-0 border-t border-border-main px-3 py-2">
              <button
                className="flex items-center gap-1.5 text-[11px] text-support-500 hover:text-primary-400 transition-colors cursor-pointer"
                onClick={() => {
                  setTempRow([]);
                  setRowErrors([]);
                  setAddRowOpen(true);
                }}
              >
                <IconRowInsertTop size={13} />
                Add row
              </button>
            </div>
          </div>
        </div>
        )}
      </main>

      <Dialog
        title="Add row"
        description={`${columnCount} fields`}
        bodyClassName="px-6"
        open={addRowOpen}
        onClose={() => setAddRowOpen(false)}
        widthClass="w-[36rem]"
        footer={
          <div className="flex items-center justify-between gap-2">
            <div className="relative">
              <button
                type="button"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-support-600 hover:text-support-400 hover:bg-hover-main active:scale-95 transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                onClick={() => setShowAddRowHelp((p) => !p)}
                aria-label="Show help"
                aria-expanded={showAddRowHelp}
              >
                <IconInfoCircle size={14} />
              </button>
              {showAddRowHelp && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowAddRowHelp(false)} />
                  <div className="absolute bottom-full left-0 mb-3 w-72 p-3.5 rounded-lg bg-dark-900 border border-border-main/60 shadow-xl z-20">
                    <p className="text-xs text-support-200 leading-relaxed">
                      Fill in the fields to append a new row to the table. Each field maps to a column in your sheet.
                    </p>
                    <div className="absolute -bottom-1.5 left-4 w-3 h-3 rotate-45 bg-dark-900 border-r border-b border-border-main/60" />
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="tonal" size="sm" onClick={() => setAddRowOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" icon={<IconCheck size={14} />} onClick={addRow}>
                Add row
              </Button>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
          {table.columns.map((col, index) => {
            const colType = getColumnType(active, col.name, table);
            return (
              <FocusBaseInput
                key={col.name ?? index}
                col={col}
                index={index}
                colType={colType}
                tempRow={tempRow}
                setTempRow={setTempRow}
                rowErrors={rowErrors}
                setRowErrors={setRowErrors}
              />
            );
          })}
        </div>
      </Dialog>

      <Dialog
        title="Add column"
        bodyClassName="px-6"
        open={addColOpen}
        onClose={() => setAddColOpen(false)}
        widthClass="w-[24rem]"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="tonal" size="sm" onClick={() => setAddColOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              icon={<IconCheck size={14} />}
              onClick={addColumn}
              disabled={!tempCol.name.trim()}
            >
              Add column
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Column name"
            value={tempCol.name}
            onChange={(e) => setTempCol((prev) => ({ ...prev, name: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing && tempCol.name.trim()) addColumn();
            }}
          />
          <NativeSelect
            label="Data type"
            value={tempCol.type}
            onChange={(e) =>
              setTempCol((prev) => ({ ...prev, type: e.target.value as ColumnType }))
            }
            options={[
              { value: "string", label: "Text" },
              { value: "number", label: "Number" },
              { value: "date", label: "Date" },
              { value: "boolean", label: "Boolean" },
            ]}
          />
        </div>
      </Dialog>

      <Dialog
        title="Column functions"
        description="Assign aggregation functions to columns"
        bodyClassName="px-6"
        open={fnDialogOpen}
        onClose={() => setFnDialogOpen(false)}
        widthClass="w-[34rem]"
      >
        <div className="flex flex-col gap-1.5 max-h-[50vh] overflow-y-auto -mx-1 px-1">
          {table.columns.map((col) => {
            const entry = colFunctions[col.name] ?? { fn: "none" as const };
            const isActive = entry.fn !== "none";
            return (
              <div
                key={col.name}
                className={`rounded-lg border p-3.5 transition-colors ${isActive ? "border-primary-500/20 bg-primary-600/5" : "border-border-main/40"}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-semibold flex-1 min-w-0 truncate ${isActive ? "text-primary-400" : "text-support-300"}`}
                  >
                    {col.name}
                  </span>
                  <div className="w-32 shrink-0">
                    <NativeSelect
                      size="sm"
                      value={entry.fn}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val !== "custom") {
                          setColumnFunction(col.name, val as any);
                        } else {
                          setColumnFunction(col.name, "custom", entry.customExpr ?? "");
                        }
                      }}
                      options={EXCEL_FUNCTIONS.map((fn) => ({ value: fn.value, label: fn.label }))}
                    />
                  </div>
                </div>

                {entry.fn === "custom" && (
                  <CustomExpressionEditor
                    expr={entry.customExpr ?? ""}
                    columns={table.columns}
                    savedFns={savedFormulas}
                    onSave={(expr) => setColumnFunction(col.name, "custom", expr)}
                    onSaveToLibrary={saveFormulaToLibrary}
                  />
                )}
              </div>
            );
          })}
        </div>

        {savedFormulas.length > 0 && (
          <div className="border-t border-border-main/50 pt-4 mt-4">
            <p className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-2">
              Saved formulas
            </p>
            <div className="flex flex-col gap-1">
              {savedFormulas.map((fn) => (
                <div
                  key={fn.name}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-dark-800/30 group"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <IconBookmark size={11} className="shrink-0 text-primary-400" />
                    <span className="text-xs font-medium truncate text-support-200">{fn.name}</span>
                    <span className="text-[10px] font-mono text-support-600 truncate">
                      {fn.expr}
                    </span>
                  </div>
                  <button
                    className="shrink-0 p-1.5 rounded text-support-700 opacity-0 group-hover:opacity-100 hover:text-danger-400 transition-all"
                    onClick={() => deleteFormulaFromLibrary(fn.name)}
                    aria-label={`Delete ${fn.name}`}
                  >
                    <IconTrash size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end pt-4 mt-2 border-t border-border-main/50">
          <Button size="sm" variant="tonal" onClick={() => setFnDialogOpen(false)}>
            Done
          </Button>
        </div>
      </Dialog>

      <CreateTableDialog
        open={editPropsOpen}
        setOpen={setEditPropsOpen}
        editSheet={active}
        onCreated={() => {
          loadTableFromSheet(active, setTable, setRowsCount);
        }}
      />

      <Dialog
        title="Pipeline configuration"
        description="Choose which columns to use for the pipeline view"
        bodyClassName="px-6"
        open={pipelineConfigOpen}
        onClose={() => setPipelineConfigOpen(false)}
        widthClass="w-[24rem]"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="tonal" size="sm" onClick={() => { setPipelineConfigOpen(false); setViewMode("table") }}>
              Cancel
            </Button>
            <Button size="sm" icon={<IconCheck size={14} />} onClick={() => setPipelineConfigOpen(false)}>
              Apply
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <NativeSelect
            label="Stage column"
            value={String(pipelineStageCol)}
            onChange={(e) => setPipelineStageCol(Number(e.target.value))}
            options={table.columns.map((col, i) => ({ value: String(i), label: col.name }))}
          />
          <NativeSelect
            label="Card title column"
            value={String(pipelineTitleCol)}
            onChange={(e) => setPipelineTitleCol(Number(e.target.value))}
            options={table.columns.map((col, i) => ({ value: String(i), label: col.name }))}
          />
          <NativeSelect
            label="Subtitle column (optional)"
            value={pipelineSubtitleCol != null ? String(pipelineSubtitleCol) : "none"}
            onChange={(e) => setPipelineSubtitleCol(e.target.value === "none" ? null : Number(e.target.value))}
            options={[
              { value: "none", label: "None" },
              ...table.columns.map((col, i) => ({ value: String(i), label: col.name })),
            ]}
          />
        </div>
      </Dialog>
    </>
  );
}

export default SheetEditor;
