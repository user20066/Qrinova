import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Edit2,
  Folder,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import {
  deleteCategoryCascade,
  deleteItem,
  saveCategory,
  saveItem,
  toggleItemAvailability,
  verifyRestaurantSession,
} from '../../lib/firestoreService';
import { formatItemPrice, formatPrice } from '../../data/menuData';
import { resolveCategoryImage, resolveItemImage } from '../../lib/menuImageMatcher';
import { useLanguage } from '../../lib/LanguageContext';
import { ADMIN_TRANSLATIONS } from '../../data/adminTranslations';
import type { FeaturedBadge, Language, MenuItemSize } from '../../types/menu';
import { sanitizeId, slugify, type CategoryDoc, type ItemDoc } from '../../types/saas';
import { ImagePickerModal } from './ImagePickerModal';

interface MenuExplorerProps {
  restaurantId: string;
  sessionKey?: string;
  categories: CategoryDoc[];
  items: ItemDoc[];
  onRefresh: () => Promise<void>;
  onSessionExpired?: () => void;
}

interface FolderNode {
  cat: CategoryDoc;
  children: FolderNode[];
  depth: number;
}

interface FolderFormState {
  id: string;
  isNew: boolean;
  parentId: string;
  group: 'kitchen' | 'bar';
  order: string;
  nameAz: string;
  nameRu: string;
  nameEn: string;
  nameAr: string;
  imageUrl: string;
}

interface SizeDraft {
  id: string;
  nameAz: string;
  nameRu: string;
  nameEn: string;
  nameAr: string;
  price: string;
}

interface ItemFormState {
  id: string;
  isNew: boolean;
  categoryId: string;
  price: string;
  hasSizes: boolean;
  hadSizes: boolean;
  sizes: SizeDraft[];
  portion: string;
  order: string;
  available: boolean;
  featured: boolean;
  featuredBadge: FeaturedBadge;
  nameAz: string;
  nameRu: string;
  nameEn: string;
  nameAr: string;
  descAz: string;
  descRu: string;
  descEn: string;
  descAr: string;
  imageUrl: string;
}

const EXPLORER_EXTRA: Record<
  Language,
  {
    pageTitle: string;
    pageSubtitle: string;
    createSubfolderBtn: string;
    treeTitle: string;
    rootFolderBtn: string;
    allItemsBtn: string;
    noFoldersHint: string;
    breadcrumbAria: string;
    editFolderBtn: string;
    deleteFolderWithSubsTitle: string;
    deleteFolderWithSubsAria: (name: string) => string;
    deleteSubfolderTitle: string;
    deleteSubfolderAria: (name: string) => string;
    collapseAria: string;
    expandAria: string;
    createSubfolderTitle: string;
    editFolderTitle: string;
    filterSoldout: string;
    emptyFolderTitle: string;
    emptyFolderDesc: string;
    addFirstItemBtn: string;
    colItemAndDesc: string;
    noIngredientsNote: string;
    statusSoldout: string;
  }
> = {
  az: {
    pageTitle: 'Papkalar və Məhsullar',
    pageSubtitle:
      'İstənilən sayda papka və alt-papka yaradıb məhsulun şəklini, qiymətini və tərkibini idarə edin.',
    createSubfolderBtn: 'Alt-papka yarat',
    treeTitle: 'Papka ağacı',
    rootFolderBtn: 'Kök papka',
    allItemsBtn: 'Bütün məhsullar',
    noFoldersHint: 'Hələ papka yoxdur. İlk papkanızı yaradın.',
    breadcrumbAria: 'Papka yolu',
    editFolderBtn: 'Papkanı düzəlt',
    deleteFolderWithSubsTitle: 'Papkanı və alt-papkaları sil',
    deleteFolderWithSubsAria: (n) => `${n} papkasını və alt-papkalarını sil`,
    deleteSubfolderTitle: 'Alt-papkanı sil',
    deleteSubfolderAria: (n) => `${n} alt-papkasını sil`,
    collapseAria: 'Yığ',
    expandAria: 'Genişləndir',
    createSubfolderTitle: 'Alt-papka yarat',
    editFolderTitle: 'Papkanı redaktə et',
    filterSoldout: 'Bitib',
    emptyFolderTitle: 'Bu papkada məhsul tapılmadı.',
    emptyFolderDesc: 'Yeni məhsul əlavə edərək şəkli, qiyməti və tərkibini qeyd edin.',
    addFirstItemBtn: 'İlk məhsulu əlavə et',
    colItemAndDesc: 'Məhsul & Tərkib',
    noIngredientsNote: 'Tərkib qeyd edilməyib',
    statusSoldout: 'Bitib',
  },
  ru: {
    pageTitle: 'Папки и позиции',
    pageSubtitle:
      'Создавайте папки и подпапки, управляйте фото, ценами и составом каждого блюда.',
    createSubfolderBtn: 'Создать подпапку',
    treeTitle: 'Дерево папок',
    rootFolderBtn: 'Корневая',
    allItemsBtn: 'Все позиции',
    noFoldersHint: 'Папок пока нет. Создайте первую папку.',
    breadcrumbAria: 'Путь папки',
    editFolderBtn: 'Изменить папку',
    deleteFolderWithSubsTitle: 'Удалить папку и подпапки',
    deleteFolderWithSubsAria: (n) => `Удалить папку «${n}» и подпапки`,
    deleteSubfolderTitle: 'Удалить подпапку',
    deleteSubfolderAria: (n) => `Удалить подпапку «${n}»`,
    collapseAria: 'Свернуть',
    expandAria: 'Развернуть',
    createSubfolderTitle: 'Создать подпапку',
    editFolderTitle: 'Редактировать папку',
    filterSoldout: 'Нет в наличии',
    emptyFolderTitle: 'В этой папке позиций не найдено.',
    emptyFolderDesc: 'Добавьте новую позицию, указав фото, цену и состав.',
    addFirstItemBtn: 'Добавить первую позицию',
    colItemAndDesc: 'Позиция и состав',
    noIngredientsNote: 'Состав не указан',
    statusSoldout: 'Нет в наличии',
  },
  en: {
    pageTitle: 'Folders & Items',
    pageSubtitle:
      'Create unlimited folders and subfolders, and manage photos, pricing, and ingredients.',
    createSubfolderBtn: 'Add subfolder',
    treeTitle: 'Folder tree',
    rootFolderBtn: 'Root folder',
    allItemsBtn: 'All items',
    noFoldersHint: 'No folders yet. Create your first folder.',
    breadcrumbAria: 'Folder path',
    editFolderBtn: 'Edit folder',
    deleteFolderWithSubsTitle: 'Delete folder & subfolders',
    deleteFolderWithSubsAria: (n) => `Delete folder "${n}" and subfolders`,
    deleteSubfolderTitle: 'Delete subfolder',
    deleteSubfolderAria: (n) => `Delete subfolder "${n}"`,
    collapseAria: 'Collapse',
    expandAria: 'Expand',
    createSubfolderTitle: 'Create subfolder',
    editFolderTitle: 'Edit folder',
    filterSoldout: 'Sold out',
    emptyFolderTitle: 'No items found in this folder.',
    emptyFolderDesc: 'Add a new item with its photo, price, and ingredients.',
    addFirstItemBtn: 'Add first item',
    colItemAndDesc: 'Item & Ingredients',
    noIngredientsNote: 'No ingredients listed',
    statusSoldout: 'Sold out',
  },
};

function makeEmptySizeDraft(index: number): SizeDraft {
  return {
    id: sanitizeId(`sz-${Date.now().toString(36).slice(-4)}-${index}`),
    nameAz: '',
    nameRu: '',
    nameEn: '',
    nameAr: '',
    price: '',
  };
}

function collectDescendants(catId: string, childrenMap: Map<string, CategoryDoc[]>): Set<string> {
  const result = new Set<string>();
  const stack = [...(childrenMap.get(catId) ?? [])];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (!result.has(curr.id)) {
      result.add(curr.id);
      const nextChildren = childrenMap.get(curr.id);
      if (nextChildren) stack.push(...nextChildren);
    }
  }
  return result;
}

export function MenuExplorer({
  restaurantId,
  sessionKey,
  categories,
  items,
  onRefresh,
  onSessionExpired,
}: MenuExplorerProps) {
  const { lang } = useLanguage();
  const commonT = ADMIN_TRANSLATIONS[lang].common;
  const expT = ADMIN_TRANSLATIONS[lang].explorer;
  const extra = EXPLORER_EXTRA[lang];

  const [activeFolderId, setActiveFolderId] = useState<string>('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'soldout'>('all');
  const [error, setError] = useState<string | null>(null);

  const getLocalizedName = (n: { az: string; ru?: string; en?: string }) =>
    (n[lang] && n[lang]!.trim()) || n.az;

  const handleMutationError = async (err: unknown, fallbackMessage: string) => {
    const msg = err instanceof Error ? err.message : '';
    const isPermissionError =
      msg.includes('Missing or insufficient permissions') ||
      msg.includes('permission-denied') ||
      msg.includes('PERMISSION_DENIED');

    if (isPermissionError && sessionKey) {
      const stillValid = await verifyRestaurantSession(restaurantId, sessionKey);
      if (!stillValid) {
        onSessionExpired?.();
        return;
      }
    }
    setError(fallbackMessage);
  };

  // Folder Modal
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [folderForm, setFolderForm] = useState<FolderFormState>({
    id: '',
    isNew: true,
    parentId: '',
    group: 'kitchen',
    order: '1',
    nameAz: '',
    nameRu: '',
    nameEn: '',
    nameAr: '',
    imageUrl: '',
  });
  const [savingFolder, setSavingFolder] = useState(false);
  const [deletingFolderId, setDeletingFolderId] = useState<string | null>(null);
  const [pendingDeleteFolder, setPendingDeleteFolder] = useState<{
    cat: CategoryDoc;
    descendantIds: string[];
    itemIds: string[];
    isSubfolder: boolean;
  } | null>(null);

  // Item Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemForm, setItemForm] = useState<ItemFormState>({
    id: '',
    isNew: true,
    categoryId: '',
    price: '',
    hasSizes: false,
    hadSizes: false,
    sizes: [],
    portion: '',
    order: '1',
    available: true,
    featured: false,
    featuredBadge: 'chef',
    nameAz: '',
    nameRu: '',
    nameEn: '',
    nameAr: '',
    descAz: '',
    descRu: '',
    descEn: '',
    descAr: '',
    imageUrl: '',
  });
  const [activeLangTab, setActiveLangTab] = useState<'az' | 'ru' | 'en' | 'ar'>('az');
  const [savingItem, setSavingItem] = useState(false);
  const [togglingItemId, setTogglingItemId] = useState<string | null>(null);
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null);

  const [pickerTarget, setPickerTarget] = useState<'folder' | 'item' | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const childrenMap = useMemo(() => {
    const map = new Map<string, CategoryDoc[]>();
    for (const c of categories) {
      const parentKey = c.parentId && categoryMap.has(c.parentId) ? c.parentId : '';
      const arr = map.get(parentKey) ?? [];
      arr.push(c);
      map.set(parentKey, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.order - b.order);
    }
    return map;
  }, [categories, categoryMap]);

  const treeNodes = useMemo(() => {
    const build = (parentId: string, depth: number, visited: Set<string>): FolderNode[] => {
      const list = childrenMap.get(parentId) ?? [];
      return list
        .filter((c) => !visited.has(c.id))
        .map((c) => {
          const nextVisited = new Set(visited);
          nextVisited.add(c.id);
          return {
            cat: c,
            depth,
            children: build(c.id, depth + 1, nextVisited),
          };
        });
    };
    return build('', 0, new Set());
  }, [childrenMap]);

  const flattenedOptions = useMemo(() => {
    const out: { id: string; label: string; depth: number; cat: CategoryDoc }[] = [];
    const walk = (nodes: FolderNode[], prefix: string) => {
      for (const n of nodes) {
        const displayName = (n.cat.name[lang] && n.cat.name[lang].trim()) || n.cat.name.az;
        const pathLabel = prefix ? `${prefix} › ${displayName}` : displayName;
        out.push({ id: n.cat.id, label: pathLabel, depth: n.depth, cat: n.cat });
        walk(n.children, pathLabel);
      }
    };
    walk(treeNodes, '');
    return out;
  }, [treeNodes, lang]);

  const directItemCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of items) {
      map[item.categoryId] = (map[item.categoryId] ?? 0) + 1;
    }
    return map;
  }, [items]);

  const totalItemCounts = useMemo(() => {
    const map: Record<string, number> = {};
    const calc = (id: string, seen: Set<string>): number => {
      if (seen.has(id)) return 0;
      seen.add(id);
      let count = directItemCounts[id] ?? 0;
      for (const child of childrenMap.get(id) ?? []) {
        count += calc(child.id, seen);
      }
      return count;
    };
    for (const c of categories) {
      map[c.id] = calc(c.id, new Set());
    }
    return map;
  }, [categories, childrenMap, directItemCounts]);

  const breadcrumbPath = useMemo(() => {
    if (activeFolderId === 'all') return [];
    const trail: CategoryDoc[] = [];
    const seen = new Set<string>();
    let curr = categoryMap.get(activeFolderId);
    while (curr && !seen.has(curr.id)) {
      seen.add(curr.id);
      trail.unshift(curr);
      curr = curr.parentId ? categoryMap.get(curr.parentId) : undefined;
    }
    return trail;
  }, [activeFolderId, categoryMap]);

  const currentSubfolders = useMemo(() => {
    const parentKey = activeFolderId === 'all' ? '' : activeFolderId;
    return childrenMap.get(parentKey) ?? [];
  }, [activeFolderId, childrenMap]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const allowedIds =
      activeFolderId === 'all'
        ? null
        : new Set([activeFolderId, ...collectDescendants(activeFolderId, childrenMap)]);

    return items.filter((item) => {
      if (allowedIds && !allowedIds.has(item.categoryId)) return false;
      if (availabilityFilter === 'available' && !item.available) return false;
      if (availabilityFilter === 'soldout' && item.available) return false;
      if (q) {
        const hay = `${item.name.az} ${item.name.ru} ${item.name.en} ${item.description?.az ?? ''} ${item.description?.ru ?? ''} ${item.description?.en ?? ''} ${item.portion ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeFolderId, childrenMap, availabilityFilter, search]);

  const getFolderBreadcrumbLabel = (catId: string): string => {
    const parts: string[] = [];
    const seen = new Set<string>();
    let curr = categoryMap.get(catId);
    while (curr && !seen.has(curr.id)) {
      seen.add(curr.id);
      parts.unshift(getLocalizedName(curr.name));
      curr = curr.parentId ? categoryMap.get(curr.parentId) : undefined;
    }
    return parts.join(' › ') || '—';
  };

  const disallowedParentIds = useMemo(() => {
    if (folderForm.isNew || !folderForm.id) return new Set<string>();
    const set = collectDescendants(folderForm.id, childrenMap);
    set.add(folderForm.id);
    return set;
  }, [folderForm.isNew, folderForm.id, childrenMap]);

  const openCreateFolder = (parentId = '') => {
    setError(null);
    const siblings = childrenMap.get(parentId) ?? [];
    setFolderForm({
      id: '',
      isNew: true,
      parentId,
      group: 'kitchen',
      order: String(siblings.length + 1),
      nameAz: '',
      nameRu: '',
      nameEn: '',
      nameAr: '',
      imageUrl: '',
    });
    setFolderModalOpen(true);
  };

  const openEditFolder = (cat: CategoryDoc) => {
    setError(null);
    setFolderForm({
      id: cat.id,
      isNew: false,
      parentId: cat.parentId && categoryMap.has(cat.parentId) ? cat.parentId : '',
      group: cat.group,
      order: String(cat.order),
      nameAz: cat.name.az,
      nameRu: cat.name.ru,
      nameEn: cat.name.en,
      nameAr: cat.name.ar ?? '',
      imageUrl: cat.imageUrl,
    });
    setFolderModalOpen(true);
  };

  const handleSaveFolder = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!folderForm.nameAz.trim()) {
      setError(expT.errFolderNameRequired);
      return;
    }

    const finalId = folderForm.isNew
      ? sanitizeId(`cat-${slugify(folderForm.nameAz)}-${Date.now().toString(36).slice(-4)}`)
      : folderForm.id;

    setSavingFolder(true);
    try {
      await saveCategory({
        restaurantId,
        id: finalId,
        parentId: folderForm.parentId,
        group: folderForm.group,
        order: Number(folderForm.order) || 1,
        name: {
          az: folderForm.nameAz,
          ru: folderForm.nameRu,
          en: folderForm.nameEn,
          ar: folderForm.nameAr,
        },
        imageUrl: folderForm.imageUrl,
        isNew: folderForm.isNew,
        sessionKey,
      });

      if (folderForm.parentId) {
        setExpanded((prev) => ({ ...prev, [folderForm.parentId]: true }));
      }
      await onRefresh();
      setFolderModalOpen(false);
    } catch (err) {
      await handleMutationError(err, expT.errFolderSave);
    } finally {
      setSavingFolder(false);
    }
  };

  const requestDeleteFolder = (cat: CategoryDoc) => {
    setError(null);
    const descendantSet = collectDescendants(cat.id, childrenMap);
    const descendantIds = Array.from(descendantSet);
    const targetCatIds = new Set<string>([cat.id, ...descendantIds]);
    const itemIds = items
      .filter((item) => targetCatIds.has(item.categoryId))
      .map((item) => item.id);
    const isSubfolder = Boolean(cat.parentId && categoryMap.has(cat.parentId));
    setPendingDeleteFolder({
      cat,
      descendantIds,
      itemIds,
      isSubfolder,
    });
  };

  const confirmDeleteFolder = async () => {
    if (!pendingDeleteFolder) return;
    const { cat, descendantIds, itemIds } = pendingDeleteFolder;
    const removedSet = new Set<string>([cat.id, ...descendantIds]);

    setError(null);
    setDeletingFolderId(cat.id);
    try {
      await deleteCategoryCascade({
        restaurantId,
        categoryIds: [...descendantIds, cat.id],
        itemIds,
        sessionKey,
      });
      if (activeFolderId !== 'all' && removedSet.has(activeFolderId)) {
        const fallbackParent =
          cat.parentId && categoryMap.has(cat.parentId) && !removedSet.has(cat.parentId)
            ? cat.parentId
            : 'all';
        setActiveFolderId(fallbackParent);
      }
      setPendingDeleteFolder(null);
      await onRefresh();
    } catch (err) {
      await handleMutationError(err, expT.errDeleteFolder);
    } finally {
      setDeletingFolderId(null);
    }
  };

  const openCreateItem = () => {
    if (categories.length === 0) {
      setError(expT.errCreateFolderFirst);
      return;
    }
    setError(null);
    setActiveLangTab(lang);
    const defaultFolderId =
      activeFolderId !== 'all' && categoryMap.has(activeFolderId)
        ? activeFolderId
        : categories[0].id;
    setItemForm({
      id: '',
      isNew: true,
      categoryId: defaultFolderId,
      price: '',
      hasSizes: false,
      hadSizes: false,
      sizes: [],
      portion: '',
      order: String(items.length + 1),
      available: true,
      featured: false,
      featuredBadge: 'chef',
      nameAz: '',
      nameRu: '',
      nameEn: '',
      nameAr: '',
      descAz: '',
      descRu: '',
      descEn: '',
      descAr: '',
      imageUrl: '',
    });
    setItemModalOpen(true);
  };

  const openEditItem = (item: ItemDoc) => {
    setError(null);
    setActiveLangTab(lang);
    const existingSizes = Array.isArray(item.sizes) ? item.sizes : [];
    const hasSizes = Boolean(item.hasSizes && existingSizes.length > 0);
    setItemForm({
      id: item.id,
      isNew: false,
      categoryId: item.categoryId,
      price: String(item.price),
      hasSizes,
      hadSizes: Boolean(item.hasSizes || existingSizes.length > 0),
      sizes: hasSizes
        ? existingSizes.map((s) => ({
            id: s.id,
            nameAz: s.name.az,
            nameRu: s.name.ru,
            nameEn: s.name.en,
            nameAr: s.name.ar ?? '',
            price: String(s.price),
          }))
        : [],
      portion: item.portion ?? '',
      order: String(item.order),
      available: item.available,
      featured: Boolean(item.featured),
      featuredBadge: item.featuredBadge || 'chef',
      nameAz: item.name.az,
      nameRu: item.name.ru,
      nameEn: item.name.en,
      nameAr: item.name.ar ?? '',
      descAz: item.description?.az ?? '',
      descRu: item.description?.ru ?? '',
      descEn: item.description?.en ?? '',
      descAr: item.description?.ar ?? '',
      imageUrl: item.imageUrl,
    });
    setItemModalOpen(true);
  };

  const handleToggleHasSizes = (next: boolean) => {
    setError(null);
    setItemForm((prev) => ({
      ...prev,
      hasSizes: next,
      sizes: next && prev.sizes.length === 0 ? [makeEmptySizeDraft(1)] : prev.sizes,
    }));
  };

  const handleAddSizeRow = () => {
    setItemForm((prev) => {
      if (prev.sizes.length >= 12) return prev;
      return {
        ...prev,
        sizes: [...prev.sizes, makeEmptySizeDraft(prev.sizes.length + 1)],
      };
    });
  };

  const handleUpdateSizeRow = (idx: number, field: keyof SizeDraft, value: string) => {
    setItemForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    }));
  };

  const handleRemoveSizeRow = (idx: number) => {
    setItemForm((prev) => ({
      ...prev,
      sizes: prev.sizes.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveItem = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!itemForm.nameAz.trim()) {
      setActiveLangTab('az');
      setError(expT.errItemNameRequired);
      return;
    }

    let finalPrice = 0;
    let finalSizes: MenuItemSize[] = [];

    if (itemForm.hasSizes) {
      if (itemForm.sizes.length === 0) {
        setError(expT.errSizeAtLeastOne);
        return;
      }
      for (let i = 0; i < itemForm.sizes.length; i++) {
        const row = itemForm.sizes[i];
        const az = row.nameAz.trim();
        if (!az) {
          setError(expT.errSizeNameRequired(i + 1));
          return;
        }
        const rowPrice = Number(row.price.replace(',', '.'));
        if (row.price.trim() === '' || Number.isNaN(rowPrice) || rowPrice < 0 || rowPrice > 100000) {
          setError(expT.errSizePriceInvalid(i + 1));
          return;
        }
        finalSizes.push({
          id: sanitizeId(row.id) || `sz-${i + 1}`,
          name: {
            az: az.slice(0, 60),
            ru: (row.nameRu.trim() || az).slice(0, 60),
            en: (row.nameEn.trim() || az).slice(0, 60),
            ...(row.nameAr.trim() ? { ar: row.nameAr.trim().slice(0, 60) } : {}),
          },
          price: rowPrice,
        });
      }
      finalPrice = Math.min(...finalSizes.map((s) => s.price));
    } else {
      const priceNum = Number(itemForm.price.replace(',', '.'));
      if (itemForm.price.trim() === '' || Number.isNaN(priceNum) || priceNum < 0 || priceNum > 100000) {
        setError(expT.errPriceInvalid);
        return;
      }
      finalPrice = priceNum;
    }

    const finalId = itemForm.isNew
      ? sanitizeId(`item-${slugify(itemForm.nameAz)}-${Date.now().toString(36).slice(-4)}`)
      : itemForm.id;

    setSavingItem(true);
    try {
      const targetCat = categoryMap.get(itemForm.categoryId);
      await saveItem({
        restaurantId,
        id: finalId,
        categoryId: itemForm.categoryId,
        price: finalPrice,
        hasSizes: itemForm.hasSizes,
        sizes: finalSizes,
        clearSizes: !itemForm.hasSizes && itemForm.hadSizes,
        available: itemForm.available,
        featured: itemForm.featured,
        featuredBadge: itemForm.featured ? itemForm.featuredBadge : '',
        order: Number(itemForm.order) || 1,
        portion: itemForm.hasSizes ? '' : itemForm.portion,
        name: {
          az: itemForm.nameAz,
          ru: itemForm.nameRu,
          en: itemForm.nameEn,
          ar: itemForm.nameAr,
        },
        description: {
          az: itemForm.descAz,
          ru: itemForm.descRu,
          en: itemForm.descEn,
          ar: itemForm.descAr,
        },
        imageUrl: itemForm.imageUrl,
        isNew: itemForm.isNew,
        categoryName: targetCat?.name,
        categoryGroup: targetCat?.group,
        sessionKey,
      });
      await onRefresh();
      setItemModalOpen(false);
    } catch (err) {
      await handleMutationError(err, expT.errItemSave);
    } finally {
      setSavingItem(false);
    }
  };

  const handleToggleItem = async (item: ItemDoc) => {
    setTogglingItemId(item.id);
    try {
      await toggleItemAvailability(restaurantId, item.id, !item.available, sessionKey);
      await onRefresh();
    } catch (err) {
      await handleMutationError(err, expT.errToggleAvailability);
    } finally {
      setTogglingItemId(null);
    }
  };

  const handleDeleteItem = async (item: ItemDoc) => {
    setDeletingItemId(item.id);
    try {
      await deleteItem(restaurantId, item.id, sessionKey);
      await onRefresh();
    } catch (err) {
      await handleMutationError(err, expT.errDeleteItem);
    } finally {
      setDeletingItemId(null);
    }
  };

  const renderTree = (nodes: FolderNode[]) =>
    nodes.map(({ cat, children, depth }) => {
      const hasChildren = children.length > 0;
      const isExpanded = expanded[cat.id] ?? depth < 1;
      const isActive = activeFolderId === cat.id;
      const count = totalItemCounts[cat.id] ?? 0;
      const isRoot = depth === 0;
      const catLabel = getLocalizedName(cat.name);

      return (
        <div key={cat.id}>
          <div
            className={`group flex items-center gap-1 rounded-lg border px-2 py-1.5 text-sm transition-colors ${
              isActive
                ? 'border-[#C9A46B]/40 bg-[#C9A46B]/18 text-[#F8F5EF]'
                : 'border-transparent text-[#D6CFC5] hover:bg-white/[0.05] hover:text-[#F8F5EF]'
            }`}
            style={{ paddingLeft: `${6 + depth * 14}px` }}
          >
            {isRoot && (
              <button
                type="button"
                title={extra.deleteFolderWithSubsTitle}
                aria-label={extra.deleteFolderWithSubsAria(catLabel)}
                disabled={deletingFolderId === cat.id}
                onClick={(e) => {
                  e.stopPropagation();
                  requestDeleteFolder(cat);
                }}
                className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-rose-300/80 transition-colors hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setExpanded((prev) => ({ ...prev, [cat.id]: !isExpanded }))
              }
              aria-label={isExpanded ? extra.collapseAria : extra.expandAria}
              className={`flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[#A8A095] hover:text-[#F8F5EF] ${
                hasChildren ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              {isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveFolderId(cat.id)}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
            >
              {isActive || (hasChildren && isExpanded) ? (
                <FolderOpen
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#C9A46B]' : 'text-[#A8A095]'}`}
                  aria-hidden="true"
                />
              ) : (
                <Folder className="h-4 w-4 shrink-0 text-[#8C8378]" aria-hidden="true" />
              )}
              <span className="truncate font-medium">{catLabel}</span>
            </button>

            <span
              className={`mr-0.5 shrink-0 text-[11px] tabular-nums ${
                isActive ? 'text-[#C9A46B]' : 'text-[#8F867B]'
              }`}
            >
              {count}
            </span>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                title={extra.createSubfolderTitle}
                onClick={(e) => {
                  e.stopPropagation();
                  openCreateFolder(cat.id);
                }}
                className="hidden h-6 w-6 cursor-pointer items-center justify-center rounded text-[#C5BDB2] transition-colors hover:bg-white/10 hover:text-[#F8F5EF] group-hover:inline-flex"
              >
                <FolderPlus className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                title={extra.editFolderTitle}
                onClick={(e) => {
                  e.stopPropagation();
                  openEditFolder(cat);
                }}
                className="hidden h-6 w-6 cursor-pointer items-center justify-center rounded text-[#C5BDB2] transition-colors hover:bg-white/10 hover:text-[#F8F5EF] group-hover:inline-flex"
              >
                <Edit2 className="h-3 w-3" aria-hidden="true" />
              </button>
              {!isRoot && (
                <button
                  type="button"
                  title={extra.deleteSubfolderTitle}
                  aria-label={extra.deleteSubfolderAria(catLabel)}
                  disabled={deletingFolderId === cat.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    requestDeleteFolder(cat);
                  }}
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-rose-300/80 transition-colors hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {hasChildren && isExpanded && (
            <div className="mt-0.5">{renderTree(children)}</div>
          )}
        </div>
      );
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#F8F5EF]">{extra.pageTitle}</h2>
          <p className="text-sm text-[#A8A095]">{extra.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openCreateFolder(activeFolderId === 'all' ? '' : activeFolderId)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3.5 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap shrink-0"
          >
            <FolderPlus className="h-4 w-4 text-[#C9A46B]" aria-hidden="true" />
            <span>{activeFolderId === 'all' ? expT.newFolderBtn : extra.createSubfolderBtn}</span>
          </button>
          <button
            type="button"
            onClick={openCreateItem}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{expT.newItemBtn}</span>
          </button>
        </div>
      </div>

      {error && !folderModalOpen && !itemModalOpen && (
        <div role="alert" className="rounded-lg border border-rose-500/35 bg-rose-500/14 px-4 py-2.5 text-sm text-rose-200 backdrop-blur-md">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <aside className="rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-3 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl lg:col-span-4 xl:col-span-3">
          <div className="mb-2 flex items-center justify-between px-2 py-1">
            <span className="text-xs font-semibold text-[#A8A095]">{extra.treeTitle}</span>
            <button
              type="button"
              onClick={() => openCreateFolder('')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#C9A46B] transition-colors hover:text-[#E5C99A] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{extra.rootFolderBtn}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveFolderId('all')}
            className={`mb-1 flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              activeFolderId === 'all'
                ? 'border-[#C9A46B]/40 bg-[#C9A46B]/18 text-[#F8F5EF]'
                : 'border-transparent text-[#D6CFC5] hover:bg-white/[0.05] hover:text-[#F8F5EF]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Utensils
                className={`h-4 w-4 ${activeFolderId === 'all' ? 'text-[#C9A46B]' : 'text-[#8C8378]'}`}
                aria-hidden="true"
              />
              <span>{extra.allItemsBtn}</span>
            </span>
            <span className={`text-xs tabular-nums ${activeFolderId === 'all' ? 'text-[#C9A46B]' : 'text-[#8F867B]'}`}>
              {items.length}
            </span>
          </button>

          {treeNodes.length === 0 ? (
            <p className="px-3 py-4 text-xs text-[#8F867B]">{extra.noFoldersHint}</p>
          ) : (
            <div className="space-y-0.5">{renderTree(treeNodes)}</div>
          )}
        </aside>

        <div className="min-w-0 space-y-4 lg:col-span-8 xl:col-span-9">
          <div className="flex flex-col gap-3 rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <nav aria-label={extra.breadcrumbAria} className="flex flex-wrap items-center gap-1 text-sm">
                <button
                  type="button"
                  onClick={() => setActiveFolderId('all')}
                  className={`cursor-pointer rounded px-1.5 py-0.5 transition-colors hover:bg-white/6 ${
                    activeFolderId === 'all' ? 'font-semibold text-[#F8F5EF]' : 'text-[#A8A095]'
                  }`}
                >
                  {commonT.all}
                </button>
                {breadcrumbPath.map((node, idx) => {
                  const isLast = idx === breadcrumbPath.length - 1;
                  return (
                    <span key={node.id} className="inline-flex items-center gap-1">
                      <ChevronRight className="h-3.5 w-3.5 text-[#7E766C]" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setActiveFolderId(node.id)}
                        className={`cursor-pointer rounded px-1.5 py-0.5 transition-colors hover:bg-white/6 ${
                          isLast ? 'font-semibold text-[#C9A46B]' : 'text-[#A8A095]'
                        }`}
                      >
                        {getLocalizedName(node.name)}
                      </button>
                    </span>
                  );
                })}
              </nav>

              {activeFolderId !== 'all' && categoryMap.get(activeFolderId) && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditFolder(categoryMap.get(activeFolderId)!)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#332D26] bg-[#1B1815]/90 px-2.5 py-1 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                  >
                    <Edit2 className="h-3 w-3 text-[#C9A46B]" aria-hidden="true" />
                    <span>{extra.editFolderBtn}</span>
                  </button>
                </div>
              )}
            </div>

            {currentSubfolders.length > 0 && (
              <div
                key={`subfolders-${activeFolderId}`}
                className="menu-fade-reveal grid grid-cols-1 gap-2 border-t border-[#2B251F] pt-3 sm:grid-cols-2 xl:grid-cols-3"
              >
                {currentSubfolders.map((sub) => {
                  const isSubRoot = activeFolderId === 'all';
                  const subName = getLocalizedName(sub.name);
                  return (
                    <div
                      key={sub.id}
                      className="flex items-center gap-2 rounded-lg border border-[#2E2923] bg-[#0F0D0B]/75 p-2 transition-colors hover:border-[#C9A46B]/45 hover:bg-[#1B1815]"
                    >
                      {isSubRoot && (
                        <button
                          type="button"
                          title={extra.deleteFolderWithSubsTitle}
                          aria-label={extra.deleteFolderWithSubsAria(subName)}
                          disabled={deletingFolderId === sub.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            requestDeleteFolder(sub);
                          }}
                          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-rose-500/25 bg-rose-500/10 text-rose-300 transition-colors hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setActiveFolderId(sub.id);
                          if (activeFolderId !== 'all') {
                            setExpanded((prev) => ({ ...prev, [activeFolderId]: true }));
                          }
                        }}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                      >
                        {(() => {
                          const parentCat = sub.parentId ? categoryMap.get(sub.parentId) : undefined;
                          const subThumb = resolveCategoryImage(sub, parentCat?.name);
                          return subThumb ? (
                            <img
                              src={subThumb}
                              alt={subName}
                              className="h-10 w-10 shrink-0 rounded-md border border-[#2E2923] object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#2E2923] bg-[#1A1714] text-[#C9A46B]">
                              <Folder className="h-4 w-4" aria-hidden="true" />
                            </div>
                          );
                        })()}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#F5F1EA]">{subName}</p>
                          <p className="text-xs text-[#8F867B] tabular-nums">
                            {expT.itemsCount(totalItemCounts[sub.id] ?? 0)}
                            {(childrenMap.get(sub.id)?.length ?? 0) > 0
                              ? ` · ${expT.subfoldersCount(childrenMap.get(sub.id)!.length)}`
                              : ''}
                          </p>
                        </div>
                      </button>

                      {!isSubRoot && (
                        <button
                          type="button"
                          title={extra.deleteSubfolderTitle}
                          aria-label={extra.deleteSubfolderAria(subName)}
                          disabled={deletingFolderId === sub.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            requestDeleteFolder(sub);
                          }}
                          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-rose-500/25 bg-rose-500/10 text-rose-300 transition-colors hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col gap-2.5 border-t border-[#2B251F] pt-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8378]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={expT.searchPlaceholder}
                  className="min-h-[38px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-3 pl-9 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                />
              </div>

              <div className="inline-flex self-start rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 p-0.5 sm:self-auto">
                {(
                  [
                    { id: 'all', label: expT.filterAll },
                    { id: 'available', label: expT.filterAvailable },
                    { id: 'soldout', label: extra.filterSoldout },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAvailabilityFilter(opt.id)}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      availabilityFilter === opt.id
                        ? 'bg-[#C9A46B] text-[#0E0D0C]'
                        : 'text-[#A8A095] hover:text-[#F5F1EA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            key={`items-stage-${activeFolderId}-${availabilityFilter}`}
            className="menu-fade-reveal overflow-hidden rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl"
          >
            {visibleItems.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="text-sm font-medium text-[#E8E2D8]">{extra.emptyFolderTitle}</p>
                <p className="mt-1 text-xs text-[#8F867B]">{extra.emptyFolderDesc}</p>
                <button
                  type="button"
                  onClick={categories.length === 0 ? () => openCreateFolder('') : openCreateItem}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#C9A46B] px-4 py-2 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {categories.length === 0 ? expT.createFirstFolder : extra.addFirstItemBtn}
                  </span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-[#2B251F] bg-[#1A1714]/85 text-xs font-medium text-[#A8A095]">
                    <tr>
                      <th className="px-4 py-3">{extra.colItemAndDesc}</th>
                      <th className="px-4 py-3">{expT.colFolder}</th>
                      <th className="px-4 py-3 text-right">{expT.colPrice}</th>
                      <th className="px-4 py-3">{expT.colStatus}</th>
                      <th className="px-4 py-3 text-right">{expT.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#25201B]">
                    {visibleItems.map((item) => {
                      const cat = categoryMap.get(item.categoryId);
                      const itemThumb = resolveItemImage(item, cat);
                      const itemName = getLocalizedName(item.name);
                      const itemDesc =
                        (item.description?.[lang] && item.description[lang]!.trim()) ||
                        item.description?.az ||
                        '';
                      return (
                        <tr key={item.id} className="transition-colors hover:bg-[#1E1A16]/75">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {itemThumb ? (
                                <img
                                  src={itemThumb}
                                  alt={itemName}
                                  className="h-12 w-16 shrink-0 rounded-md border border-[#2E2923] object-cover"
                                />
                              ) : (
                                <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-md border border-dashed border-[#332D26] bg-[#0F0D0B] text-[#7E766C]">
                                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                                </div>
                              )}
                              <div className="min-w-0 max-w-xs">
                                <p className="truncate font-medium text-[#F5F1EA]">
                                  {itemName}
                                  {item.portion ? (
                                    <span className="ml-1.5 text-xs font-normal text-[#8F867B]">
                                      · {item.portion}
                                    </span>
                                  ) : null}
                                </p>
                                <p className="line-clamp-1 text-xs text-[#9E968C]">
                                  {itemDesc || extra.noIngredientsNote}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#C5BDB2]">
                            {getFolderBreadcrumbLabel(item.categoryId)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <p className="font-mono font-semibold tabular-nums text-[#C9A46B]">
                              {formatItemPrice(item.price, item.hasSizes, item.sizes)}
                            </p>
                            {item.hasSizes && item.sizes && item.sizes.length > 0 && (
                              <p className="text-[11px] text-[#8F867B] tabular-nums">
                                {expT.sizesCount(item.sizes.length)}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              disabled={togglingItemId === item.id}
                              onClick={() => handleToggleItem(item)}
                              className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                                item.available
                                  ? 'border-emerald-400/35 bg-emerald-500/14 text-emerald-200 hover:bg-emerald-500/24'
                                  : 'border-[#332D26] bg-[#1C1916] text-[#9E968C] hover:bg-[#26221D]'
                              }`}
                            >
                              {item.available ? expT.statusActive : extra.statusSoldout}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditItem(item)}
                                aria-label={commonT.edit}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#B5AEA4] transition-colors hover:bg-white/8 hover:text-[#F8F5EF]"
                              >
                                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={deletingItemId === item.id}
                                onClick={() => handleDeleteItem(item)}
                                aria-label={commonT.delete}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#B5AEA4] transition-colors hover:bg-rose-500/18 hover:text-rose-300 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Folder Modal */}
      {folderModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="modal-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-[#060505]/75 p-4 backdrop-blur-sm"
          onClick={() => setFolderModalOpen(false)}
        >
          <div
            className="modal-sheet-in w-full max-w-lg overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2B251F] px-5 py-4">
              <h3 className="text-base font-semibold text-[#F8F5EF]">
                {folderForm.isNew ? expT.folderModalNewTitle : expT.folderModalEditTitle}
              </h3>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                aria-label={commonT.close}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveFolder} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#D6CFC5]">
                    {expT.parentFolderLabel}
                  </label>
                  <select
                    value={folderForm.parentId}
                    onChange={(e) => setFolderForm((p) => ({ ...p, parentId: e.target.value }))}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] [color-scheme:dark] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  >
                    <option value="">{expT.parentRootOption}</option>
                    {flattenedOptions
                      .filter((opt) => !disallowedParentIds.has(opt.id))
                      .map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D6CFC5]">
                    {expT.orderLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={folderForm.order}
                    onChange={(e) => setFolderForm((p) => ({ ...p, order: e.target.value }))}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm tabular-nums text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {expT.folderNameAzLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={folderForm.nameAz}
                  onChange={(e) => setFolderForm((p) => ({ ...p, nameAz: e.target.value }))}
                  placeholder={expT.folderNameAzPlaceholder}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#D6CFC5]">
                    {expT.nameRuLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={folderForm.nameRu}
                    onChange={(e) => setFolderForm((p) => ({ ...p, nameRu: e.target.value }))}
                    placeholder={expT.nameRuPlaceholder}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D6CFC5]">
                    {expT.nameEnLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={folderForm.nameEn}
                    onChange={(e) => setFolderForm((p) => ({ ...p, nameEn: e.target.value }))}
                    placeholder={expT.nameEnPlaceholder}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                </div>
              </div>

              <div dir="rtl">
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  AR — الاسم بالعربية (istəyə bağlı)
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={folderForm.nameAr}
                  onChange={(e) => setFolderForm((p) => ({ ...p, nameAr: e.target.value }))}
                  placeholder="مثال: الأطباق الرئيسية"
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {expT.folderCoverLabel}
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  {folderForm.imageUrl ? (
                    <img
                      src={folderForm.imageUrl}
                      alt={expT.folderCoverAlt}
                      className="h-14 w-20 rounded-md border border-[#2E2923] object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-20 items-center justify-center rounded-md border border-dashed border-[#332D26] bg-[#0C0B0A]/90 text-[#7E766C]">
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setPickerTarget('folder')}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                    <span>{folderForm.imageUrl ? expT.changeImage : expT.uploadFromDevice}</span>
                  </button>
                  {folderForm.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setFolderForm((p) => ({ ...p, imageUrl: '' }))}
                      className="cursor-pointer text-xs text-[#A8A095] hover:text-rose-300"
                    >
                      {commonT.remove}
                    </button>
                  )}
                </div>
              </div>

              {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}

              <div className="flex justify-end gap-2 border-t border-[#2B251F] pt-4">
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(false)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                >
                  {commonT.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingFolder}
                  className="min-h-[40px] cursor-pointer rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60"
                >
                  {savingFolder ? commonT.saving : commonT.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Item Modal */}
      {itemModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="modal-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-[#060505]/75 p-4 backdrop-blur-sm"
          onClick={() => setItemModalOpen(false)}
        >
          <div
            className="modal-sheet-in max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#2B251F] bg-[#141210]/96 px-5 py-4 backdrop-blur-xl">
              <h3 className="text-base font-semibold text-[#F8F5EF]">
                {itemForm.isNew ? expT.itemModalNewTitle : expT.itemModalEditTitle}
              </h3>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                aria-label={commonT.close}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#D6CFC5]">
                    {expT.folderLabel}
                  </label>
                  <select
                    value={itemForm.categoryId}
                    onChange={(e) => setItemForm((p) => ({ ...p, categoryId: e.target.value }))}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] [color-scheme:dark] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  >
                    {flattenedOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D6CFC5]">
                    {expT.orderLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={itemForm.order}
                    onChange={(e) => setItemForm((p) => ({ ...p, order: e.target.value }))}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm tabular-nums text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-[#2E2923] bg-[#0F0D0B]/75 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#F5F1EA]">{expT.hasSizesQuestion}</p>
                    <p className="text-[11px] text-[#9E968C]">{expT.hasSizesHint}</p>
                  </div>
                  <div
                    role="group"
                    aria-label={expT.hasSizesGroupAria}
                    className="inline-flex rounded-lg border border-[#2E2923] bg-[#141210] p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleHasSizes(false)}
                      className={`min-h-[34px] min-w-[60px] cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors ${
                        !itemForm.hasSizes
                          ? 'bg-[#C9A46B] text-[#0E0D0C]'
                          : 'text-[#A8A095] hover:text-[#F5F1EA]'
                      }`}
                    >
                      {commonT.no}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleHasSizes(true)}
                      className={`min-h-[34px] min-w-[60px] cursor-pointer rounded-md px-3 text-xs font-semibold transition-colors ${
                        itemForm.hasSizes
                          ? 'bg-[#C9A46B] text-[#0E0D0C]'
                          : 'text-[#A8A095] hover:text-[#F5F1EA]'
                      }`}
                    >
                      {commonT.yes}
                    </button>
                  </div>
                </div>

                {!itemForm.hasSizes ? (
                  <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#2B251F] pt-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {expT.priceLabel}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        required={!itemForm.hasSizes}
                        value={itemForm.price}
                        onChange={(e) => setItemForm((p) => ({ ...p, price: e.target.value }))}
                        placeholder="12.50"
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm tabular-nums text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {expT.portionLabel}
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={itemForm.portion}
                        onChange={(e) => setItemForm((p) => ({ ...p, portion: e.target.value }))}
                        placeholder={expT.portionPlaceholder}
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 self-end pb-2">
                      <input
                        type="checkbox"
                        checked={itemForm.available}
                        onChange={(e) => setItemForm((p) => ({ ...p, available: e.target.checked }))}
                        className="h-4 w-4 rounded border-[#433B32] bg-[#0C0B0A] accent-[#C9A46B]"
                      />
                      <span className="text-xs font-medium text-[#D6CFC5]">{expT.inStockLabel}</span>
                    </label>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5 border-t border-[#2B251F] pt-3">
                    {itemForm.sizes.map((row, idx) => (
                      <div
                        key={row.id}
                        className="space-y-2 rounded-lg border border-[#2E2923] bg-[#141210]/90 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#C9A46B] tabular-nums">
                            {expT.sizeIndexLabel(idx + 1)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSizeRow(idx)}
                            aria-label={expT.deleteSizeAria(idx + 1)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#8F867B] transition-colors hover:bg-rose-500/18 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                          <div className="sm:col-span-3">
                            <label className="block text-[11px] font-medium text-[#B5AEA4]">
                              {expT.sizeNameAzLabel}
                            </label>
                            <input
                              type="text"
                              maxLength={60}
                              value={row.nameAz}
                              onChange={(e) => handleUpdateSizeRow(idx, 'nameAz', e.target.value)}
                              placeholder="300 ml"
                              className="mt-0.5 min-h-[38px] w-full rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-2.5 text-xs text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[11px] font-medium text-[#B5AEA4]">
                              {expT.sizeNameRuLabel}
                            </label>
                            <input
                              type="text"
                              maxLength={60}
                              value={row.nameRu}
                              onChange={(e) => handleUpdateSizeRow(idx, 'nameRu', e.target.value)}
                              placeholder="300 мл"
                              className="mt-0.5 min-h-[38px] w-full rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-2.5 text-xs text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[11px] font-medium text-[#B5AEA4]">
                              {expT.sizeNameEnLabel}
                            </label>
                            <input
                              type="text"
                              maxLength={60}
                              value={row.nameEn}
                              onChange={(e) => handleUpdateSizeRow(idx, 'nameEn', e.target.value)}
                              placeholder="300 ml"
                              className="mt-0.5 min-h-[38px] w-full rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-2.5 text-xs text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[11px] font-medium text-[#B5AEA4]">
                              {expT.priceLabel}
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={row.price}
                              onChange={(e) => handleUpdateSizeRow(idx, 'price', e.target.value)}
                              placeholder="6.00"
                              className="mt-0.5 min-h-[38px] w-full rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-2.5 font-mono text-xs tabular-nums text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={itemForm.sizes.length >= 12}
                        onClick={handleAddSizeRow}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-semibold text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                        <span>{expT.addSizeBtn}</span>
                      </button>

                      <div className="flex items-center gap-3 text-[11px] text-[#A8A095] tabular-nums">
                        {(() => {
                          const validPrices = itemForm.sizes
                            .map((r) => Number(r.price.replace(',', '.')))
                            .filter((p) => !Number.isNaN(p) && p >= 0);
                          if (validPrices.length === 0) {
                            return <span>{expT.sizesOnlyCount(itemForm.sizes.length)}</span>;
                          }
                          return (
                            <span>
                              {expT.lowestPriceSummary(
                                formatPrice(Math.min(...validPrices)),
                                itemForm.sizes.length,
                              )}
                            </span>
                          );
                        })()}
                        <label className="flex cursor-pointer items-center gap-1.5 text-[#D6CFC5]">
                          <input
                            type="checkbox"
                            checked={itemForm.available}
                            onChange={(e) => setItemForm((p) => ({ ...p, available: e.target.checked }))}
                            className="h-4 w-4 rounded border-[#433B32] bg-[#0C0B0A] accent-[#C9A46B]"
                          />
                          <span className="text-xs font-medium">{expT.inStockLabel}</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Featured Dish Highlight */}
              <div className="rounded-lg border border-[#2E2923] bg-[#0F0D0B]/75 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={itemForm.featured}
                      onChange={(e) =>
                        setItemForm((p) => ({
                          ...p,
                          featured: e.target.checked,
                          featuredBadge: e.target.checked ? p.featuredBadge || 'chef' : '',
                        }))
                      }
                      className="h-4 w-4 rounded border-[#433B32] bg-[#0C0B0A] accent-[#C9A46B]"
                    />
                    <span className="text-xs font-semibold text-[#F5F1EA]">
                      {lang === 'ru'
                        ? 'Выделить блюдо в меню (Рекомендуем)'
                        : lang === 'en'
                          ? 'Highlight dish in Featured showcase'
                          : 'Məhsulu önə çıxar (Seçilmişlər vitrini)'}
                    </span>
                  </label>
                  {itemForm.featured && (
                    <div className="inline-flex rounded-lg border border-[#2E2923] bg-[#141210] p-0.5">
                      {(
                        [
                          {
                            id: 'chef',
                            label:
                              lang === 'ru'
                                ? 'Выбор шефа'
                                : lang === 'en'
                                  ? "Chef's Pick"
                                  : 'Şefin tövsiyəsi',
                          },
                          {
                            id: 'popular',
                            label:
                              lang === 'ru' ? 'Хит' : lang === 'en' ? 'Popular' : 'Populyar',
                          },
                          {
                            id: 'new',
                            label:
                              lang === 'ru' ? 'Новинка' : lang === 'en' ? 'New' : 'Yeni',
                          },
                        ] as const
                      ).map((badge) => (
                        <button
                          key={badge.id}
                          type="button"
                          onClick={() =>
                            setItemForm((p) => ({ ...p, featuredBadge: badge.id }))
                          }
                          className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            itemForm.featuredBadge === badge.id
                              ? 'bg-[#C9A46B] text-[#0E0D0C]'
                              : 'text-[#A8A095] hover:text-[#F5F1EA]'
                          }`}
                        >
                          {badge.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-[#2E2923] bg-[#0F0D0B]/75 p-3.5">
                <div className="mb-3 flex flex-wrap gap-1 border-b border-[#2B251F] pb-2">
                  {(['az', 'ru', 'en', 'ar'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setActiveLangTab(code)}
                      className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold uppercase transition-colors ${
                        activeLangTab === code
                          ? 'bg-[#C9A46B] text-[#0E0D0C]'
                          : 'text-[#A8A095] hover:bg-white/6 hover:text-[#F5F1EA]'
                      }`}
                    >
                      {code === 'ar' ? 'AR (العربية)' : code}
                    </button>
                  ))}
                </div>

                {activeLangTab === 'az' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {expT.itemNameAzLabel}
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={itemForm.nameAz}
                        onChange={(e) => setItemForm((p) => ({ ...p, nameAz: e.target.value }))}
                        placeholder={expT.itemNameAzPlaceholder}
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {expT.itemDescAzLabel}
                      </label>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={itemForm.descAz}
                        onChange={(e) => setItemForm((p) => ({ ...p, descAz: e.target.value }))}
                        placeholder={expT.itemDescAzPlaceholder}
                        className="mt-1 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 py-2 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                  </div>
                )}

                {activeLangTab === 'ru' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {expT.itemNameRuLabel}
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={itemForm.nameRu}
                        onChange={(e) => setItemForm((p) => ({ ...p, nameRu: e.target.value }))}
                        placeholder={expT.itemNameRuPlaceholder}
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {expT.itemDescRuLabel}
                      </label>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={itemForm.descRu}
                        onChange={(e) => setItemForm((p) => ({ ...p, descRu: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 py-2 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                  </div>
                )}

                {activeLangTab === 'en' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {expT.itemNameEnLabel}
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={itemForm.nameEn}
                        onChange={(e) => setItemForm((p) => ({ ...p, nameEn: e.target.value }))}
                        placeholder={expT.itemNameEnPlaceholder}
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {expT.itemDescEnLabel}
                      </label>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={itemForm.descEn}
                        onChange={(e) => setItemForm((p) => ({ ...p, descEn: e.target.value }))}
                        className="mt-1 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 py-2 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                  </div>
                )}

                {activeLangTab === 'ar' && (
                  <div className="space-y-3" dir="rtl">
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        الاسم بالعربية (AR)
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={itemForm.nameAr}
                        onChange={(e) => setItemForm((p) => ({ ...p, nameAr: e.target.value }))}
                        placeholder="مثال: ستيك ريب آي مشوي"
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        الوصف والمكونات (AR)
                      </label>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={itemForm.descAr}
                        onChange={(e) => setItemForm((p) => ({ ...p, descAr: e.target.value }))}
                        placeholder="مكونات الطبق..."
                        className="mt-1 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 py-2 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {expT.itemImageLabel}
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  {itemForm.imageUrl ? (
                    <img
                      src={itemForm.imageUrl}
                      alt={expT.itemImageAlt}
                      className="h-14 w-20 rounded-md border border-[#2E2923] object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-20 items-center justify-center rounded-md border border-dashed border-[#332D26] bg-[#0C0B0A]/90 text-[#7E766C]">
                      <ImageIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setPickerTarget('item')}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                    <span>{itemForm.imageUrl ? expT.changeImage : expT.uploadFromDevice}</span>
                  </button>
                  {itemForm.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setItemForm((p) => ({ ...p, imageUrl: '' }))}
                      className="cursor-pointer text-xs text-[#A8A095] hover:text-rose-300"
                    >
                      {commonT.remove}
                    </button>
                  )}
                </div>
              </div>

              {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}

              <div className="flex justify-end gap-2 border-t border-[#2B251F] pt-4">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                >
                  {commonT.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="min-h-[40px] cursor-pointer rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60"
                >
                  {savingItem ? commonT.saving : commonT.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Folder Modal */}
      {pendingDeleteFolder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-folder-modal-title"
          className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#060505]/78 p-4 backdrop-blur-sm"
          onClick={() => !deletingFolderId && setPendingDeleteFolder(null)}
        >
          <div
            className="modal-sheet-in w-full max-w-md overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/96 p-6 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/14 text-rose-300">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h3
                  id="delete-folder-modal-title"
                  className="text-base font-semibold text-[#F8F5EF]"
                >
                  {expT.deleteModalTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#A8A095]">
                  {expT.deleteModalDesc(
                    getLocalizedName(pendingDeleteFolder.cat.name),
                    pendingDeleteFolder.isSubfolder,
                    pendingDeleteFolder.descendantIds.length,
                    pendingDeleteFolder.itemIds.length,
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={Boolean(deletingFolderId)}
                onClick={() => setPendingDeleteFolder(null)}
                className="min-h-[40px] min-w-[84px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815] px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] disabled:opacity-50"
              >
                {commonT.no}
              </button>
              <button
                type="button"
                disabled={Boolean(deletingFolderId)}
                onClick={() => void confirmDeleteFolder()}
                className="min-h-[40px] min-w-[84px] cursor-pointer rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-60"
              >
                {deletingFolderId ? commonT.deleting : commonT.yes}
              </button>
            </div>
          </div>
        </div>
      )}

      <ImagePickerModal
        open={pickerTarget !== null}
        slot={pickerTarget ?? 'item'}
        currentUrl={pickerTarget === 'folder' ? folderForm.imageUrl : itemForm.imageUrl}
        onSelect={(url) => {
          if (pickerTarget === 'folder') {
            setFolderForm((p) => ({ ...p, imageUrl: url }));
          } else if (pickerTarget === 'item') {
            setItemForm((p) => ({ ...p, imageUrl: url }));
          }
        }}
        onClose={() => setPickerTarget(null)}
      />
    </div>
  );
}
