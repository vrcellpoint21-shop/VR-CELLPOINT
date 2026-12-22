"use client";

import { ChevronDown, ChevronRight, GripVertical } from "lucide-react";
import { ActionInfoMenu } from "../../../shared/components/ui/ActionInfoMenu";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../../shared/components/layout/AdminShell";
import { AdminPageHeader } from "../../../shared/components/ui/AdminPageHeader";
import { AdminToast } from "../../../shared/components/ui/AdminToast";
import { TableSkeleton } from "../../../shared/components/ui/TableSkeleton";
import { ImagePickerField } from "../../../shared/components/media/ImagePickerField";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  code?: string;
  description: string;
  parentId: string | null;
  parentName: string | null;
  brandId: string | null;
  brandName: string | null;
  imageUrl: string | null;
  bannerUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
  showInB2C?: boolean;
  showInB2B?: boolean;
  productCount: number;
  childCount: number;
}

interface BrandOption {
  id: string;
  name: string;
  isActive?: boolean;
}

interface TreeNode extends CategoryRow {
  depth: number;
  children: TreeNode[];
}

function getLevelLabel(depth: number): string {
  if (depth === 0) return "Main";
  if (depth === 1) return "Subcategory";
  if (depth === 2) return "Child";
  return `Level ${depth + 1}`;
}

function buildCategoryTree(rows: CategoryRow[]): TreeNode[] {
  const byParent = new Map<string | null, CategoryRow[]>();
  for (const row of rows) {
    const key = row.parentId ?? null;
    const list = byParent.get(key) ?? [];
    list.push(row);
    byParent.set(key, list);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  }

  const visited = new Set<string>();
  const attach = (parentId: string | null, depth: number): TreeNode[] => {
    const list = byParent.get(parentId) ?? [];
    return list
      .filter((r) => !visited.has(r.id))
      .map((r) => {
        visited.add(r.id);
        return {
          ...r,
          depth,
          children: attach(r.id, depth + 1),
        };
      });
  };

  return attach(null, 0);
}

function collectDescendantIds(
  rootId: string,
  rows: CategoryRow[]
): Set<string> {
  const result = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const r of rows) {
      if (r.parentId && result.has(r.parentId) && !result.has(r.id)) {
        result.add(r.id);
        added = true;
      }
    }
  }
  return result;
}

export function CategoriesBrandsView() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Filters & tree expansion
  const [searchQuery, setSearchQuery] = useState("");
  const [mainCategoryFilter, setMainCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [withProductsOnly, setWithProductsOnly] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Drag-and-drop reorder state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);

  // Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);
  const [formName, setFormName] = useState("");
  const [formParentId, setFormParentId] = useState("");
  const [formBrandId, setFormBrandId] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [formBannerUrl, setFormBannerUrl] = useState("");
  const [formSortOrder, setFormSortOrder] = useState("0");
  const [formActive, setFormActive] = useState(true);
  const [formShowB2C, setFormShowB2C] = useState(true);
  const [formShowB2B, setFormShowB2B] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadCategories = async (expandNewRoots = false) => {
    try {
      const [cRes, bRes] = await Promise.all([
        fetch("/api/admin/categories"),
        fetch("/api/admin/brands"),
      ]);
      const json = (await cRes.json()) as { categories?: CategoryRow[]; error?: string };
      const bJson = (await bRes.json().catch(() => ({}))) as { brands?: BrandOption[] };
      if (!cRes.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to load categories." });
        return;
      }
      const rows = json.categories ?? [];
      setCategories(rows);
      setBrands((bJson.brands ?? []).filter((b) => b.isActive !== false));
      if (expandNewRoots) {
        setExpandedIds(new Set(rows.filter((r) => r.childCount > 0).map((r) => r.id)));
      }
    } catch {
      setFeedback({ type: "err", text: "Unable to load categories." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetch("/api/admin/categories"), fetch("/api/admin/brands")])
      .then(async ([cRes, bRes]) => {
        const json = (await cRes.json()) as {
          categories?: CategoryRow[];
          error?: string;
        };
        const bJson = (await bRes.json().catch(() => ({}))) as {
          brands?: BrandOption[];
        };
        if (cancelled) return;
        if (!cRes.ok) {
          setFeedback({
            type: "err",
            text: json.error ?? "Unable to load categories.",
          });
          return;
        }
        const rows = json.categories ?? [];
        setCategories(rows);
        setBrands((bJson.brands ?? []).filter((b) => b.isActive !== false));
        setExpandedIds(new Set(rows.filter((r) => r.childCount > 0).map((r) => r.id)));
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({ type: "err", text: "Unable to load categories." });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  const mainCategories = useMemo(
    () => tree.map((node) => ({ id: node.id, name: node.name })),
    [tree]
  );

  // Only allow Main Categories as parents (2-level hierarchy: Main Category -> Subcategory)
  const hierarchicalParentOptions = useMemo(() => {
    const excluded = editingCategory
      ? collectDescendantIds(editingCategory.id, categories)
      : new Set<string>();

    return tree
      .filter((node) => !excluded.has(node.id))
      .map((node) => ({
        id: node.id,
        label: node.name,
      }));
  }, [tree, categories, editingCategory]);

  // Filter tree nodes while preserving ancestor paths for matching descendants
  const filteredTree = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const hasFilter =
      q.length > 0 ||
      mainCategoryFilter !== "ALL" ||
      statusFilter !== "ALL" ||
      withProductsOnly;

    if (!hasFilter) return tree;

    const roots =
      mainCategoryFilter === "ALL"
        ? tree
        : tree.filter((root) => root.id === mainCategoryFilter);

    const matchesNode = (node: TreeNode): boolean => {
      const matchName = !q || node.name.toLowerCase().includes(q);
      const matchStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" ? node.isActive : !node.isActive);
      const matchProducts = !withProductsOnly || node.productCount > 0;
      return matchName && matchStatus && matchProducts;
    };

    const filterBranch = (nodes: TreeNode[]): TreeNode[] => {
      const result: TreeNode[] = [];
      for (const node of nodes) {
        const filteredChildren = filterBranch(node.children);
        if (matchesNode(node) || filteredChildren.length > 0) {
          result.push({
            ...node,
            children: filteredChildren,
          });
        }
      }
      return result;
    };

    return filterBranch(roots);
  }, [tree, searchQuery, mainCategoryFilter, statusFilter, withProductsOnly]);

  // Flatten visible rows according to expandedIds (auto-expand when searching/filtering)
  const visibleRows = useMemo(() => {
    const forceExpand =
      searchQuery.trim().length > 0 ||
      statusFilter !== "ALL" ||
      withProductsOnly;

    const list: TreeNode[] = [];
    const walk = (nodes: TreeNode[]) => {
      for (const node of nodes) {
        list.push(node);
        if (
          node.children.length > 0 &&
          (forceExpand || expandedIds.has(node.id))
        ) {
          walk(node.children);
        }
      }
    };
    walk(filteredTree);
    return list;
  }, [filteredTree, expandedIds, searchQuery, statusFilter, withProductsOnly]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedIds(
      new Set(categories.filter((c) => c.childCount > 0).map((c) => c.id))
    );
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  const openAddModal = (presetParentId = "") => {
    const parentCat = presetParentId
      ? categories.find((c) => c.id === presetParentId)
      : undefined;
    setEditingCategory(null);
    setFormName("");
    setFormParentId(presetParentId);
    setFormBrandId(parentCat?.brandId ?? "");
    setFormImageUrl("");
    setFormBannerUrl("");
    const siblingCount = categories.filter(
      (c) => (c.parentId ?? "") === presetParentId
    ).length;
    setFormSortOrder(String(siblingCount));
    setFormActive(true);
    setFormShowB2C(true);
    setFormShowB2B(true);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryRow) => {
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormParentId(cat.parentId ?? "");
    setFormBrandId(cat.brandId ?? "");
    setFormImageUrl(cat.imageUrl ?? "");
    setFormBannerUrl(cat.bannerUrl ?? "");
    setFormSortOrder(String(cat.sortOrder ?? 0));
    setFormActive(cat.isActive);
    setFormShowB2C(cat.showInB2C !== false);
    setFormShowB2B(cat.showInB2B !== false);
    setModalError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingCategory(null);
    setModalError(null);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setModalError("Category name is required.");
      return;
    }

    setSaving(true);
    setModalError(null);
    setFeedback(null);

    try {
      const isEdit = Boolean(editingCategory);
      const res = await fetch("/api/admin/categories", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEdit ? { id: editingCategory!.id } : {}),
          name: formName.trim(),
          parentId: formParentId || null,
          brandId: isEdit ? formBrandId || null : null,
          imageUrl: formImageUrl.trim() || null,
          bannerUrl: isEdit ? formBannerUrl.trim() || null : null,
          sortOrder: Number(formSortOrder) || 0,
          isActive: isEdit ? formActive : true,
          showInB2C: formShowB2C,
          showInB2B: formShowB2B,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setModalError(json.error ?? "Failed to save category.");
        return;
      }

      if (formParentId) {
        setExpandedIds((prev) => new Set(prev).add(formParentId));
      }
      setModalOpen(false);
      setEditingCategory(null);
      setFeedback({
        type: "ok",
        text: isEdit
          ? `Updated "${formName.trim()}".`
          : `Added "${formName.trim()}".`,
      });
      await loadCategories(false);
    } catch {
      setModalError("Network error saving category.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (cat: CategoryRow) => {
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: cat.id,
          isActive: !cat.isActive,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to update status." });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${cat.name} ${!cat.isActive ? "activated" : "deactivated"}.`,
      });
      await loadCategories(false);
    } catch {
      setFeedback({ type: "err", text: "Network error updating status." });
    }
  };

  const handleToggleVisibility = async (
    cat: CategoryRow,
    field: "showInB2C" | "showInB2B"
  ) => {
    setFeedback(null);
    const current = field === "showInB2C" ? cat.showInB2C !== false : cat.showInB2B !== false;
    const next = !current;
    try {
      const res = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: cat.id,
          [field]: next,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error ?? "Unable to update visibility." });
        return;
      }
      setFeedback({
        type: "ok",
        text: `${cat.name}: ${field === "showInB2C" ? "B2C" : "B2B"} turned ${next ? "ON" : "OFF"}.`,
      });
      await loadCategories(false);
    } catch {
      setFeedback({ type: "err", text: "Network error updating visibility." });
    }
  };

  const handleDelete = async (cat: CategoryRow) => {
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/categories?id=${encodeURIComponent(cat.id)}`,
        { method: "DELETE" }
      );
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error ?? `Unable to delete ${cat.name}.`,
        });
        return;
      }
      setFeedback({ type: "ok", text: `Deleted category "${cat.name}".` });
      await loadCategories(false);
    } catch {
      setFeedback({ type: "err", text: "Network error deleting category." });
    }
  };

  const handleDropReorder = async (targetCat: CategoryRow) => {
    if (!draggedId || draggedId === targetCat.id) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const draggedCat = categories.find((c) => c.id === draggedId);
    setDraggedId(null);
    setDragOverId(null);

    if (!draggedCat) return;
    if ((draggedCat.parentId ?? null) !== (targetCat.parentId ?? null)) {
      setFeedback({
        type: "err",
        text: "Drag and drop reordering works between categories at the same level.",
      });
      return;
    }

    const siblings = categories
      .filter((c) => (c.parentId ?? null) === (targetCat.parentId ?? null))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

    const fromIdx = siblings.findIndex((c) => c.id === draggedCat.id);
    const toIdx = siblings.findIndex((c) => c.id === targetCat.id);
    if (fromIdx === -1 || toIdx === -1) return;

    const reordered = [...siblings];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const orderedIds = reordered.map((c) => c.id);
    setCategories((prev) =>
      prev.map((c) => {
        const idx = orderedIds.indexOf(c.id);
        return idx !== -1 ? { ...c, sortOrder: idx } : c;
      })
    );

    try {
      const res = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds }),
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: "Failed to save category order." });
        await loadCategories(false);
      } else {
        setFeedback({ type: "ok", text: "Category order updated." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error saving category order." });
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-col gap-5">
        <AdminPageHeader
          title="Categories & Subcategories"
          subtitle="Organize spare part categories, subcategories, and nested hierarchies."
          actions={
            <button
              type="button"
              onClick={() => openAddModal("")}
              className="h-9 rounded-lg bg-primary px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-secondary active:scale-[0.98]"
            >
              + Add Main Category
            </button>
          }
        />

        <AdminToast feedback={feedback} onDismiss={() => setFeedback(null)} />

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search category by name..."
              className="h-8 w-full sm:w-56 rounded-md border border-slate-200 bg-white px-2.5 text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500"
            />
            <select
              value={mainCategoryFilter}
              onChange={(e) => setMainCategoryFilter(e.target.value)}
              aria-label="Filter by Main Category"
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12px] text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="ALL">All Main Categories</option>
              {mainCategories.map((mc) => (
                <option key={mc.id} value={mc.id}>
                  {mc.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")
              }
              aria-label="Filter by Status"
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12px] text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <label className="flex items-center gap-1.5 text-[12px] text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={withProductsOnly}
                onChange={(e) => setWithProductsOnly(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Has Products
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={expandAll}
              className="h-7 rounded-md border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="h-7 rounded-md border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            >
              Collapse All
            </button>
          </div>
        </div>

        {/* Hierarchical Tree Table */}
        <div className="overflow-x-auto lg:overflow-visible rounded-lg border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-slate-200 bg-slate-50/70">
              <tr>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Category / Subcategory
                </th>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Level
                </th>
                <th className="px-3 py-2.5 text-[12px] font-medium text-slate-600">
                  Subcategories
                </th>
                <th className="px-3 py-2.5 text-right text-[12px] font-medium text-slate-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeleton columns={4} rows={6} />
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-[13px] text-slate-500">
                    No categories match the current filters.
                  </td>
                </tr>
              ) : (
                visibleRows.map((node) => {
                  const hasChildren = node.children.length > 0;
                  const isExpanded =
                    searchQuery.trim().length > 0 ||
                    statusFilter !== "ALL" ||
                    withProductsOnly ||
                    expandedIds.has(node.id);
                  const isDragTarget = dragOverId === node.id && draggedId !== node.id;

                  return (
                    <tr
                      key={node.id}
                      draggable
                      onDragStart={() => setDraggedId(node.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverId !== node.id) setDragOverId(node.id);
                      }}
                      onDragLeave={() => {
                        if (dragOverId === node.id) setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        void handleDropReorder(node);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverId(null);
                      }}
                      className={`hover:bg-slate-50/70 ${
                        isDragTarget ? "bg-blue-50/70 outline outline-1 outline-blue-400" : ""
                      }`}
                    >
                      <td className="px-3 py-2">
                        <div
                          className="flex items-center gap-1.5"
                          style={{ paddingLeft: `${node.depth * 20}px` }}
                        >
                          <span
                            title="Drag to reorder within same level"
                            className="cursor-grab text-slate-300 hover:text-slate-500"
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </span>

                          {hasChildren ? (
                            <button
                              type="button"
                              onClick={() => toggleExpand(node.id)}
                              aria-label={isExpanded ? "Collapse" : "Expand"}
                              className="flex h-5 w-5 items-center justify-center rounded text-slate-500 hover:bg-slate-100"
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="inline-block w-5 text-center text-[11px] text-slate-300">
                              {node.depth > 0 ? "└" : ""}
                            </span>
                          )}

                          {node.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={node.imageUrl}
                              alt={node.name}
                              className="h-7 w-7 shrink-0 rounded border border-slate-200 bg-white object-cover"
                            />
                          ) : (
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-50 text-[10px] text-slate-400">
                              —
                            </div>
                          )}

                          <span
                            className={`text-[13px] ${
                              node.depth === 0
                                ? "font-semibold text-slate-900"
                                : "font-medium text-slate-800"
                            }`}
                          >
                            {node.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-2">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            node.depth === 0
                              ? "bg-blue-50 text-blue-700"
                              : node.depth === 1
                              ? "bg-slate-100 text-slate-700"
                              : "bg-slate-50 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {getLevelLabel(node.depth)}
                        </span>
                      </td>

                      <td className="px-3 py-2 text-[13px] text-slate-700 tabular-nums">
                        {node.childCount}
                      </td>

                      <td className="px-3 py-2 text-right">
                        <ActionInfoMenu
                          label={`Actions for ${node.name}`}
                          items={[
                            ...(node.depth === 0
                              ? [
                                  {
                                    label: "+ Add Subcategory",
                                    tone: "primary" as const,
                                    onClick: () => openAddModal(node.id),
                                  },
                                ]
                              : []),
                            {
                              label: "Edit",
                              onClick: () => openEditModal(node),
                            },
                            {
                              label: `B2C Visibility: ${node.showInB2C !== false ? "ON" : "OFF"}`,
                              tone: node.showInB2C !== false ? "primary" : "danger",
                              dividerBefore: true,
                              onClick: () => void handleToggleVisibility(node, "showInB2C"),
                            },
                            {
                              label: `B2B Visibility: ${node.showInB2B !== false ? "ON" : "OFF"}`,
                              tone: node.showInB2B !== false ? "primary" : "danger",
                              onClick: () => void handleToggleVisibility(node, "showInB2B"),
                            },
                            {
                              label: node.isActive ? "Deactivate" : "Activate",
                              dividerBefore: true,
                              onClick: () => void handleToggleStatus(node),
                            },
                            {
                              label: "Delete",
                              tone: "danger" as const,
                              dividerBefore: true,
                              onClick: () => void handleDelete(node),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Add / Edit Category Modal */}
        {modalOpen ? (
          <div
            className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-modal-title"
          >
            <div className="animate-modal-in w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 id="category-modal-title" className="text-[16px] font-semibold text-slate-900">
                  {editingCategory
                    ? `Edit Category — ${editingCategory.name}`
                    : formParentId
                    ? "Add Subcategory"
                    : "Add Main Category"}
                </h2>
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded px-2 py-1 text-[12px] text-slate-500 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>

              <form onSubmit={(e) => void handleSaveCategory(e)} className="mt-4 flex flex-col gap-3">
                {modalError ? (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700">
                    {modalError}
                  </div>
                ) : null}

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    {!editingCategory && formParentId
                      ? "Subcategory Name *"
                      : "Category Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder={
                      !editingCategory && formParentId
                        ? "e.g. OLED Displays"
                        : "e.g. Display & Touch Screens"
                    }
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-[13px] text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    {!editingCategory && formParentId
                      ? "Main Category"
                      : "Parent Category"}
                  </label>
                  <select
                    value={formParentId}
                    onChange={(e) => setFormParentId(e.target.value)}
                    className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-[13px] text-slate-900 outline-none focus:border-blue-500"
                  >
                    <option value="">Main Category (None)</option>
                    {hierarchicalParentOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    {!editingCategory && formParentId
                      ? "Subcategory Image / Icon"
                      : "Category Image / Icon"}
                  </label>
                  <ImagePickerField
                    minimal
                    value={formImageUrl}
                    onChange={setFormImageUrl}
                    searchQuery={formName ? `${formName} mobile spare part` : "mobile spare parts"}
                    placeholder="Paste image URL or upload"
                    recommendedText=""
                    guideline={formParentId ? "subcategory" : "category"}
                    maxKb={512}
                    onError={(msg) => setModalError(msg)}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
                  <span className="text-[12px] font-medium text-slate-600">
                    App Visibility:
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[12px] text-slate-700">
                    <input
                      type="checkbox"
                      checked={formShowB2C}
                      onChange={(e) => setFormShowB2C(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Show in B2C App
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[12px] text-slate-700">
                    <input
                      type="checkbox"
                      checked={formShowB2B}
                      onChange={(e) => setFormShowB2B(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Show in B2B App
                  </label>
                </div>

                <div className="mt-1 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="h-8 rounded-md border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-8 rounded-md bg-blue-600 px-3 text-[12px] font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Category"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
