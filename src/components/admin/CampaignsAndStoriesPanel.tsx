import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Megaphone,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import {
  deleteStory,
  saveCampaignPopup,
  saveStory,
} from '../../lib/firestoreService';
import type { Language } from '../../types/menu';
import {
  sanitizeId,
  type CampaignPopupConfig,
  type CategoryDoc,
  type RestaurantDoc,
  type StoryDoc,
} from '../../types/saas';
import { ImagePickerModal } from './ImagePickerModal';

interface CampaignsAndStoriesPanelProps {
  restaurant: RestaurantDoc;
  categories: CategoryDoc[];
  stories: StoryDoc[];
  sessionKey?: string;
  onChanged: () => Promise<void>;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    storiesTitle: string;
    storiesHint: string;
    addStory: string;
    noStories: string;
    active: string;
    hidden: string;
    popupTitle: string;
    popupHint: string;
    popupEnable: string;
    popupOnce: string;
    savePopup: string;
    saving: string;
    savedPopup: string;
    linkedCategory: string;
    noCategory: string;
    imageLabel: string;
    selectImage: string;
    removeImage: string;
    titleLabel: string;
    captionLabel: string;
    badgeLabel: string;
    ctaLabel: string;
    orderLabel: string;
    newStoryTitle: string;
    editStoryTitle: string;
    saveStory: string;
    cancel: string;
    errTitleRequired: string;
    errSave: string;
    deleteConfirm: string;
    popupBodyLabel: string;
  }
> = {
  az: {
    title: 'Hekayələr (Story) və Kampaniya Pop-up',
    subtitle:
      'Müştəri menyusunun yuxarısında dairəvi Story-lər göstərin və istəyə görə kampaniya Pop-up pəncərəsini aktiv edin.',
    storiesTitle: 'Hekayələr (Story dairələri)',
    storiesHint: 'Aktiv Story-lər müştəri menyusunun yuxarısında ardıcıllıqla görünür.',
    addStory: 'Yeni Story',
    noStories: 'Hələ Story əlavə edilməyib. İlk kampaniya və ya yenilik Story-sini yaradın.',
    active: 'Aktiv',
    hidden: 'Gizli',
    popupTitle: 'Kampaniya Pop-up pəncərəsi',
    popupHint: 'Menyu açıldıqda diqqətçəkən aksiya, set menyu və ya endirim elanı göstərin.',
    popupEnable: 'Kampaniya Pop-up-ı aktiv et',
    popupOnce: 'Hər ziyarətçiyə sessiyada yalnız 1 dəfə göstər',
    savePopup: 'Pop-up ayarlarını saxla',
    saving: 'Saxlanılır...',
    savedPopup: 'Kampaniya Pop-up yadda saxlandı.',
    linkedCategory: 'Keçid ediləcək bölmə (istəyə bağlı)',
    noCategory: 'Keçid yoxdur',
    imageLabel: 'Şəkil',
    selectImage: 'Şəkil yüklə / seç',
    removeImage: 'Şəkli sil',
    titleLabel: 'Başlıq',
    captionLabel: 'Qısa təsvir',
    badgeLabel: 'Qısa etiket (məs: Yeni, -20%)',
    ctaLabel: 'Düymə mətni (məs: Bölməyə bax)',
    orderLabel: 'Sıra nömrəsi',
    newStoryTitle: 'Yeni Story əlavə et',
    editStoryTitle: 'Story redaktəsi',
    saveStory: 'Story-ni saxla',
    cancel: 'Ləğv et',
    errTitleRequired: 'Azərbaycanca başlıq vacibdir.',
    errSave: 'Yadda saxlamaq alınmadı. Yenidən cəhd edin.',
    deleteConfirm: 'Bu Story silinsin?',
    popupBodyLabel: 'Kampaniya mətni',
  },
  ru: {
    title: 'Истории (Story) и Поп-ап акций',
    subtitle:
      'Показывайте кружочки Story в верхней части меню и при желании включайте всплывающий баннер акции.',
    storiesTitle: 'Истории (Story)',
    storiesHint: 'Активные Story отображаются вверху гостевого QR-меню.',
    addStory: 'Новая Story',
    noStories: 'Историй пока нет. Создайте первую акцию или новинку.',
    active: 'Активна',
    hidden: 'Скрыта',
    popupTitle: 'Всплывающая акция (Pop-up)',
    popupHint: 'Показывайте спецпредложение, сет-меню или скидку при открытии меню.',
    popupEnable: 'Включить Pop-up акции',
    popupOnce: 'Показывать каждому гостю 1 раз за сессию',
    savePopup: 'Сохранить Pop-up',
    saving: 'Сохранение...',
    savedPopup: 'Настройки Pop-up сохранены.',
    linkedCategory: 'Переход в раздел (необязательно)',
    noCategory: 'Без перехода',
    imageLabel: 'Изображение',
    selectImage: 'Загрузить фото',
    removeImage: 'Убрать фото',
    titleLabel: 'Заголовок',
    captionLabel: 'Описание',
    badgeLabel: 'Метка (напр.: Новинка, -20%)',
    ctaLabel: 'Текст кнопки',
    orderLabel: 'Порядок',
    newStoryTitle: 'Добавить Story',
    editStoryTitle: 'Редактировать Story',
    saveStory: 'Сохранить Story',
    cancel: 'Отмена',
    errTitleRequired: 'Укажите заголовок на азербайджанском.',
    errSave: 'Не удалось сохранить. Попробуйте снова.',
    deleteConfirm: 'Удалить эту Story?',
    popupBodyLabel: 'Текст акции',
  },
  en: {
    title: 'Stories & Campaign Pop-up',
    subtitle:
      'Display circular Story highlights above the customer menu and optionally enable a promotional pop-up.',
    storiesTitle: 'Menu Stories',
    storiesHint: 'Active stories appear as tappable rings at the top of the public QR menu.',
    addStory: 'New Story',
    noStories: 'No stories yet. Create your first special offer or new dish highlight.',
    active: 'Active',
    hidden: 'Hidden',
    popupTitle: 'Campaign Pop-up',
    popupHint: 'Show a featured promotion, set menu, or seasonal offer when guests open the menu.',
    popupEnable: 'Enable campaign pop-up',
    popupOnce: 'Show only once per guest session',
    savePopup: 'Save pop-up settings',
    saving: 'Saving...',
    savedPopup: 'Campaign pop-up saved.',
    linkedCategory: 'Link to category (optional)',
    noCategory: 'No category link',
    imageLabel: 'Image',
    selectImage: 'Upload image',
    removeImage: 'Remove',
    titleLabel: 'Title',
    captionLabel: 'Caption',
    badgeLabel: 'Short label (e.g. New, -20%)',
    ctaLabel: 'Button text',
    orderLabel: 'Display order',
    newStoryTitle: 'Create Story',
    editStoryTitle: 'Edit Story',
    saveStory: 'Save Story',
    cancel: 'Cancel',
    errTitleRequired: 'Azerbaijani title is required.',
    errSave: 'Could not save changes. Please try again.',
    deleteConfirm: 'Delete this Story?',
    popupBodyLabel: 'Offer message',
  },
};

type FormLangTab = 'az' | 'ru' | 'en' | 'ar';

const LANG_TABS: { code: FormLangTab; label: string }[] = [
  { code: 'az', label: 'AZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
  { code: 'ar', label: 'AR (العربية)' },
];

const DEFAULT_POPUP: CampaignPopupConfig = {
  enabled: false,
  title: { az: '', en: '', ru: '', ar: '' },
  body: { az: '', en: '', ru: '', ar: '' },
  ctaLabel: { az: 'Bölməyə bax', en: 'Explore menu', ru: 'Смотреть меню', ar: 'عرض القائمة' },
  imageUrl: '',
  linkedCategoryId: '',
  showOncePerSession: true,
};

export function CampaignsAndStoriesPanel({
  restaurant,
  categories,
  stories,
  sessionKey,
  onChanged,
}: CampaignsAndStoriesPanelProps) {
  const { lang } = useLanguage();
  const c = COPY[lang];

  // Story modal state
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<StoryDoc | null>(null);
  const [storyLangTab, setStoryLangTab] = useState<FormLangTab>('az');
  const [storyTitle, setStoryTitle] = useState({ az: '', ru: '', en: '', ar: '' });
  const [storyCaption, setStoryCaption] = useState({ az: '', ru: '', en: '', ar: '' });
  const [storyBadge, setStoryBadge] = useState({ az: '', ru: '', en: '', ar: '' });
  const [storyCta, setStoryCta] = useState({ az: '', ru: '', en: '', ar: '' });
  const [storyLinkedCat, setStoryLinkedCat] = useState('');
  const [storyImage, setStoryImage] = useState('');
  const [storyOrder, setStoryOrder] = useState(1);
  const [storyActive, setStoryActive] = useState(true);
  const [storySaving, setStorySaving] = useState(false);
  const [storyError, setStoryError] = useState('');
  const [storyPickerOpen, setStoryPickerOpen] = useState(false);

  // Campaign Pop-up state
  const initialPopup = restaurant.campaignPopup ?? DEFAULT_POPUP;
  const [popupLangTab, setPopupLangTab] = useState<FormLangTab>('az');
  const [popupEnabled, setPopupEnabled] = useState(Boolean(initialPopup.enabled));
  const [popupOnce, setPopupOnce] = useState(initialPopup.showOncePerSession !== false);
  const [popupTitle, setPopupTitle] = useState({
    az: initialPopup.title?.az ?? '',
    ru: initialPopup.title?.ru ?? '',
    en: initialPopup.title?.en ?? '',
    ar: initialPopup.title?.ar ?? '',
  });
  const [popupBody, setPopupBody] = useState({
    az: initialPopup.body?.az ?? '',
    ru: initialPopup.body?.ru ?? '',
    en: initialPopup.body?.en ?? '',
    ar: initialPopup.body?.ar ?? '',
  });
  const [popupCta, setPopupCta] = useState({
    az: initialPopup.ctaLabel?.az ?? 'Bölməyə bax',
    ru: initialPopup.ctaLabel?.ru ?? 'Открыть',
    en: initialPopup.ctaLabel?.en ?? 'Explore',
    ar: initialPopup.ctaLabel?.ar ?? 'استكشف',
  });
  const [popupImage, setPopupImage] = useState(initialPopup.imageUrl ?? '');
  const [popupLinkedCat, setPopupLinkedCat] = useState(initialPopup.linkedCategoryId ?? '');
  const [popupSaving, setPopupSaving] = useState(false);
  const [popupSaved, setPopupSaved] = useState(false);
  const [popupError, setPopupError] = useState('');
  const [popupPickerOpen, setPopupPickerOpen] = useState(false);

  const openNewStory = () => {
    setEditingStory(null);
    setStoryLangTab('az');
    setStoryTitle({ az: '', ru: '', en: '', ar: '' });
    setStoryCaption({ az: '', ru: '', en: '', ar: '' });
    setStoryBadge({ az: '', ru: '', en: '', ar: '' });
    setStoryCta({ az: '', ru: '', en: '', ar: '' });
    setStoryLinkedCat('');
    setStoryImage('');
    setStoryOrder(stories.length + 1);
    setStoryActive(true);
    setStoryError('');
    setStoryModalOpen(true);
  };

  const openEditStory = (story: StoryDoc) => {
    setEditingStory(story);
    setStoryLangTab('az');
    setStoryTitle({
      az: story.title.az ?? '',
      ru: story.title.ru ?? '',
      en: story.title.en ?? '',
      ar: story.title.ar ?? '',
    });
    setStoryCaption({
      az: story.caption.az ?? '',
      ru: story.caption.ru ?? '',
      en: story.caption.en ?? '',
      ar: story.caption.ar ?? '',
    });
    setStoryBadge({
      az: story.badge?.az ?? '',
      ru: story.badge?.ru ?? '',
      en: story.badge?.en ?? '',
      ar: story.badge?.ar ?? '',
    });
    setStoryCta({
      az: story.ctaLabel?.az ?? '',
      ru: story.ctaLabel?.ru ?? '',
      en: story.ctaLabel?.en ?? '',
      ar: story.ctaLabel?.ar ?? '',
    });
    setStoryLinkedCat(story.linkedCategoryId ?? '');
    setStoryImage(story.imageUrl ?? '');
    setStoryOrder(story.order ?? 1);
    setStoryActive(story.active !== false);
    setStoryError('');
    setStoryModalOpen(true);
  };

  const handleSaveStory = async (e: FormEvent) => {
    e.preventDefault();
    if (!storyTitle.az.trim()) {
      setStoryLangTab('az');
      setStoryError(c.errTitleRequired);
      return;
    }
    setStorySaving(true);
    setStoryError('');
    try {
      const id =
        editingStory?.id ??
        `${sanitizeId(storyTitle.az) || 'story'}-${Date.now().toString(36).slice(-4)}`;
      await saveStory({
        restaurantId: restaurant.id,
        id,
        title: storyTitle,
        caption: storyCaption,
        badge: storyBadge,
        ctaLabel: storyCta,
        linkedCategoryId: storyLinkedCat,
        imageUrl: storyImage,
        order: storyOrder,
        active: storyActive,
        isNew: !editingStory,
        sessionKey,
      });
      await onChanged();
      setStoryModalOpen(false);
    } catch {
      setStoryError(c.errSave);
    } finally {
      setStorySaving(false);
    }
  };

  const handleToggleStoryActive = async (story: StoryDoc) => {
    try {
      await saveStory({
        restaurantId: restaurant.id,
        id: story.id,
        title: story.title,
        caption: story.caption,
        badge: story.badge,
        ctaLabel: story.ctaLabel,
        linkedCategoryId: story.linkedCategoryId,
        imageUrl: story.imageUrl,
        order: story.order,
        active: !story.active,
        isNew: false,
        sessionKey,
      });
      await onChanged();
    } catch {
      // ignore transient toggle error
    }
  };

  const handleDeleteStory = async (story: StoryDoc) => {
    try {
      await deleteStory(restaurant.id, story.id, sessionKey);
      await onChanged();
    } catch {
      // ignore
    }
  };

  const handleSavePopup = async (e: FormEvent) => {
    e.preventDefault();
    setPopupSaving(true);
    setPopupError('');
    setPopupSaved(false);
    try {
      await saveCampaignPopup(
        restaurant.id,
        {
          enabled: popupEnabled,
          title: popupTitle,
          body: popupBody,
          ctaLabel: popupCta,
          imageUrl: popupImage,
          linkedCategoryId: popupLinkedCat,
          showOncePerSession: popupOnce,
        },
        sessionKey,
      );
      await onChanged();
      setPopupSaved(true);
    } catch {
      setPopupError(c.errSave);
    } finally {
      setPopupSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">{c.title}</h1>
        <p className="mt-1 text-sm text-zinc-400">{c.subtitle}</p>
      </div>

      {/* ─── Stories Section ─────────────────────────────────────────── */}
      <section className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Sparkles className="h-4 w-4 text-amber-300" />
              {c.storiesTitle}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">{c.storiesHint}</p>
          </div>
          <button
            type="button"
            onClick={openNewStory}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
          >
            <Plus className="h-4 w-4" />
            {c.addStory}
          </button>
        </div>

        {stories.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-zinc-950/50 px-4 py-8 text-center text-sm text-zinc-400">
            {c.noStories}
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stories.map((story) => (
              <div
                key={story.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-zinc-950/65 p-3"
              >
                <div
                  className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 p-0.5"
                  style={{
                    borderColor: story.active ? '#D9B16C' : 'rgba(255,255,255,0.16)',
                  }}
                >
                  {story.imageUrl ? (
                    <img
                      src={story.imageUrl}
                      alt={story.title.az}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-zinc-800 text-zinc-400">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-white">{story.title.az}</p>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        story.active ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    >
                      · {story.active ? c.active : c.hidden}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-zinc-400">{story.caption.az}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditStory(story)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStoryActive(story)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
                      title={story.active ? c.hidden : c.active}
                    >
                      {story.active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStory(story)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/20 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ─── Campaign Pop-up Section ─────────────────────────────────── */}
      <section className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5">
        <div className="mb-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Megaphone className="h-4 w-4 text-amber-300" />
            {c.popupTitle}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">{c.popupHint}</p>
        </div>

        <form onSubmit={handleSavePopup} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-zinc-950/60 px-3.5 py-3">
              <span className="text-sm font-medium text-zinc-100">{c.popupEnable}</span>
              <input
                type="checkbox"
                checked={popupEnabled}
                onChange={(e) => setPopupEnabled(e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-zinc-950/60 px-3.5 py-3">
              <span className="text-sm font-medium text-zinc-200">{c.popupOnce}</span>
              <input
                type="checkbox"
                checked={popupOnce}
                onChange={(e) => setPopupOnce(e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 pb-2.5">
            {LANG_TABS.map((t) => (
              <button
                key={t.code}
                type="button"
                onClick={() => setPopupLangTab(t.code)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  popupLangTab === t.code
                    ? 'bg-amber-400 text-zinc-950'
                    : 'bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3" dir={popupLangTab === 'ar' ? 'rtl' : 'ltr'}>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">
                  {c.titleLabel} ({popupLangTab.toUpperCase()})
                </label>
                <input
                  type="text"
                  value={popupTitle[popupLangTab]}
                  onChange={(e) =>
                    setPopupTitle((prev) => ({ ...prev, [popupLangTab]: e.target.value }))
                  }
                  maxLength={120}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">
                  {c.popupBodyLabel} ({popupLangTab.toUpperCase()})
                </label>
                <textarea
                  rows={3}
                  value={popupBody[popupLangTab]}
                  onChange={(e) =>
                    setPopupBody((prev) => ({ ...prev, [popupLangTab]: e.target.value }))
                  }
                  maxLength={400}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">
                  {c.ctaLabel} ({popupLangTab.toUpperCase()})
                </label>
                <input
                  type="text"
                  value={popupCta[popupLangTab]}
                  onChange={(e) =>
                    setPopupCta((prev) => ({ ...prev, [popupLangTab]: e.target.value }))
                  }
                  maxLength={60}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">
                  {c.linkedCategory}
                </label>
                <select
                  value={popupLinkedCat}
                  onChange={(e) => setPopupLinkedCat(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                >
                  <option value="">{c.noCategory}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name.az}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">
                  {c.imageLabel}
                </label>
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-zinc-950/60 p-3">
                  {popupImage ? (
                    <img
                      src={popupImage}
                      alt="Popup"
                      className="h-16 w-24 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-24 items-center justify-center rounded-lg bg-zinc-800 text-zinc-500">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPopupPickerOpen(true)}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
                    >
                      {c.selectImage}
                    </button>
                    {popupImage && (
                      <button
                        type="button"
                        onClick={() => setPopupImage('')}
                        className="rounded-lg border border-rose-500/20 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
                      >
                        {c.removeImage}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {popupError && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {popupError}
            </p>
          )}
          {popupSaved && (
            <p className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              {c.savedPopup}
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={popupSaving}
              className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60"
            >
              {popupSaving ? c.saving : c.savePopup}
            </button>
          </div>
        </form>
      </section>

      {/* ─── Story Create/Edit Modal ─────────────────────────────────── */}
      {storyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setStoryModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-zinc-900 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingStory ? c.editStoryTitle : c.newStoryTitle}
              </h3>
              <button
                type="button"
                onClick={() => setStoryModalOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStory} className="space-y-4">
              <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-2.5">
                {LANG_TABS.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => setStoryLangTab(t.code)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      storyLangTab === t.code
                        ? 'bg-amber-400 text-zinc-950'
                        : 'bg-zinc-950 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="space-y-3" dir={storyLangTab === 'ar' ? 'rtl' : 'ltr'}>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-400">
                    {c.titleLabel} ({storyLangTab.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={storyTitle[storyLangTab]}
                    onChange={(e) =>
                      setStoryTitle((prev) => ({ ...prev, [storyLangTab]: e.target.value }))
                    }
                    maxLength={80}
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-400">
                    {c.captionLabel} ({storyLangTab.toUpperCase()})
                  </label>
                  <textarea
                    rows={2}
                    value={storyCaption[storyLangTab]}
                    onChange={(e) =>
                      setStoryCaption((prev) => ({ ...prev, [storyLangTab]: e.target.value }))
                    }
                    maxLength={280}
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-400">
                      {c.badgeLabel}
                    </label>
                    <input
                      type="text"
                      value={storyBadge[storyLangTab]}
                      onChange={(e) =>
                        setStoryBadge((prev) => ({ ...prev, [storyLangTab]: e.target.value }))
                      }
                      maxLength={32}
                      className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-400">
                      {c.ctaLabel}
                    </label>
                    <input
                      type="text"
                      value={storyCta[storyLangTab]}
                      onChange={(e) =>
                        setStoryCta((prev) => ({ ...prev, [storyLangTab]: e.target.value }))
                      }
                      maxLength={48}
                      className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-400">
                    {c.linkedCategory}
                  </label>
                  <select
                    value={storyLinkedCat}
                    onChange={(e) => setStoryLinkedCat(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                  >
                    <option value="">{c.noCategory}</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name.az}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-400">
                    {c.orderLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={storyOrder}
                    onChange={(e) => setStoryOrder(Number(e.target.value) || 1)}
                    className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-zinc-950/70 p-3">
                {storyImage ? (
                  <img
                    src={storyImage}
                    alt="Story"
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-800 text-zinc-500">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setStoryPickerOpen(true)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
                >
                  {c.selectImage}
                </button>
                <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-zinc-200">
                  <input
                    type="checkbox"
                    checked={storyActive}
                    onChange={(e) => setStoryActive(e.target.checked)}
                    className="h-4 w-4 accent-amber-400"
                  />
                  {c.active}
                </label>
              </div>

              {storyError && (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {storyError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStoryModalOpen(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/5"
                >
                  {c.cancel}
                </button>
                <button
                  type="submit"
                  disabled={storySaving}
                  className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-300 disabled:opacity-60"
                >
                  {storySaving ? c.saving : c.saveStory}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImagePickerModal
        open={storyPickerOpen}
        slot="item"
        currentUrl={storyImage}
        onClose={() => setStoryPickerOpen(false)}
        onSelect={(url) => {
          setStoryImage(url);
          setStoryPickerOpen(false);
        }}
      />

      <ImagePickerModal
        open={popupPickerOpen}
        slot="cover"
        currentUrl={popupImage}
        onClose={() => setPopupPickerOpen(false)}
        onSelect={(url) => {
          setPopupImage(url);
          setPopupPickerOpen(false);
        }}
      />
    </div>
  );
}
