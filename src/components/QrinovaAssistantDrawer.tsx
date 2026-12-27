import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  ClipboardList,
  Loader2,
  MessageSquare,
  Minus,
  Plus,
  Send,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { pickLocalized, type MenuItem, type MenuLanguage } from '../types/menu';
import type { GuestSheetTheme } from './MenuGuestInfoSheets';
import { QrinovaRobotHead3D } from './QrinovaRobotHead3D';
import type { QrinovaRobotController, RobotMood } from '../lib/qrinovaRobot3D';
import {
  attachCornerCompanion,
  type CompanionBubbleState,
  type CornerCompanionController,
} from '../lib/qrinovaRobotFlight';
import type { ActiveSeasonalThemeId } from '../types/saas';
import { detectCalendarSeasonalTheme } from '../lib/seasonalThemes';

export interface WaiterOrderEntry {
  itemId: string;
  sizeId?: string;
  sizeLabel?: string;
  unitPrice: number;
  quantity: number;
}

interface AssistantRecommendation {
  itemId: string;
  reason: string;
}

interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedItems?: AssistantRecommendation[];
  followUpSuggestions?: string[];
  error?: boolean;
}

interface QrinovaAssistantDrawerProps {
  restaurantId: string;
  restaurantName: string;
  items: MenuItem[];
  serviceChargePercent: number;
  tableNumber?: string;
  lang: MenuLanguage;
  seasonalTheme?: ActiveSeasonalThemeId | null;
  theme: GuestSheetTheme;
  open: boolean;
  initialTab?: 'chat' | 'order';
  orderEntries: WaiterOrderEntry[];
  onOpenChange: (open: boolean, tab?: 'chat' | 'order') => void;
  onAddOrderItem: (item: MenuItem, sizeId?: string) => void;
  onUpdateOrderQty: (itemId: string, sizeId: string | undefined, delta: number) => void;
  onClearOrder: () => void;
}

const ASSISTANT_COPY: Record<
  MenuLanguage,
  {
    triggerLabel: string;
    assistantName: string;
    assistantRole: string;
    tabChat: string;
    tabOrder: string;
    welcome: (restaurantName: string) => string;
    bubbleLines: string[];
    quickPrompts: string[];
    placeholder: string;
    send: string;
    thinking: string;
    addToList: string;
    inList: (qty: number) => string;
    emptyOrderTitle: string;
    emptyOrderDesc: string;
    askPairingBtn: string;
    askPairingPrompt: string;
    subtotal: string;
    serviceCharge: (pct: number) => string;
    total: string;
    showWaiterBtn: string;
    exitWaiterBtn: string;
    waiterHeader: string;
    waiterSubtitle: string;
    tableLabel: (t: string) => string;
    clearList: string;
    close: string;
    retry: string;
  }
> = {
  az: {
    triggerLabel: 'Qrinova',
    assistantName: 'Qrinova',
    assistantRole: 'Menyu, Wi-Fi, iş saatı və sifariş AI köməkçisi',
    tabChat: 'Qrinova Söhbəti',
    tabOrder: 'Sifariş siyahım',
    welcome: (name) =>
      `Salam! Mən Qrinova — ${name} menyusu üzrə AI köməkçinizəm. Yeməklər, qiymətlər, tərkiblər, set seçimi, Wi-Fi parolu, iş saatları və servis haqqı barədə istənilən sualınızı soruşa bilərsiniz.`,
    bubbleLines: [
      'Salam! Nə tövsiyə edim?',
      'Şefin ən yaxşı seçimi?',
      'Wi-Fi və iş saatı lazımdır?',
      'Büdcəyə uyğun set seçək!',
    ],
    quickPrompts: [
      'Şefin ən yaxşı tövsiyəsi nədir?',
      '2 nəfərlik 45 AZN-ə qədər set seç',
      'Wi-Fi parolu və bu gün iş saatları nədir?',
      'Yüngül, acısız və ya içki cütü tövsiyə et',
    ],
    placeholder: 'Yemək, tərkib, qiymət, Wi-Fi və ya saat soruşun...',
    send: 'Göndər',
    thinking: 'Qrinova menyunu yoxlayır...',
    addToList: 'Siyahıya əlavə et',
    inList: (n) => `Siyahıda (${n})`,
    emptyOrderTitle: 'Sifariş siyahınız boşdur',
    emptyOrderDesc:
      'Qrinova-nın tövsiyə etdiyi və ya menyudakı istənilən yeməyi əlavə edib hazır siyahını ofisianta göstərə bilərsiniz.',
    askPairingBtn: 'Bu siyahıya uyğun içki tövsiyə et',
    askPairingPrompt: 'Sifariş siyahımdakı yeməklərə uyğun içki və ya desert tövsiyə et.',
    subtotal: 'Ara cəm',
    serviceCharge: (pct) => `Servis haqqı (+${pct}%)`,
    total: 'Təxmini cəm',
    showWaiterBtn: 'Ofisianta göstər',
    exitWaiterBtn: 'Siyahıya qayıt',
    waiterHeader: 'Sifariş Siyahısı',
    waiterSubtitle: 'Zəhmət olmasa aşağıdakı seçimlər',
    tableLabel: (t) => `Masa ${t}`,
    clearList: 'Təmizlə',
    close: 'Bağla',
    retry: 'Yenidən yoxla',
  },
  en: {
    triggerLabel: 'Qrinova',
    assistantName: 'Qrinova',
    assistantRole: 'Menu, Wi-Fi, hours & order AI assistant',
    tabChat: 'Qrinova Chat',
    tabOrder: 'Waiter List',
    welcome: (name) =>
      `Hello! I'm Qrinova — your AI menu host at ${name}. Ask me anything about dishes, ingredients, prices, budget sets, Wi-Fi password, live working hours, or service charge.`,
    bubbleLines: [
      'Hi! What can I recommend?',
      "Curious about chef's picks?",
      'Need Wi-Fi or opening hours?',
      'Let me build a set for you!',
    ],
    quickPrompts: [
      "What are the chef's top picks?",
      'Build a set for 2 under 45 AZN',
      'What is the Wi-Fi password & opening hours?',
      'Light options or best drink pairing',
    ],
    placeholder: 'Ask about dishes, ingredients, Wi-Fi, or hours...',
    send: 'Send',
    thinking: 'Qrinova is checking the menu...',
    addToList: 'Add to list',
    inList: (n) => `In list (${n})`,
    emptyOrderTitle: 'Your waiter list is empty',
    emptyOrderDesc:
      'Add dishes recommended by Qrinova or directly from the menu to show your selections cleanly to your waiter.',
    askPairingBtn: 'Suggest drinks for my list',
    askPairingPrompt: 'Suggest drinks or desserts that pair well with my current list.',
    subtotal: 'Subtotal',
    serviceCharge: (pct) => `Service charge (+${pct}%)`,
    total: 'Estimated total',
    showWaiterBtn: 'Show to Waiter',
    exitWaiterBtn: 'Back to list',
    waiterHeader: 'Guest Order List',
    waiterSubtitle: 'Selected menu items',
    tableLabel: (t) => `Table ${t}`,
    clearList: 'Clear',
    close: 'Close',
    retry: 'Retry',
  },
  ru: {
    triggerLabel: 'Qrinova',
    assistantName: 'Qrinova',
    assistantRole: 'AI-помощник по меню, Wi-Fi и часам работы',
    tabChat: 'Чат Qrinova',
    tabOrder: 'Список заказа',
    welcome: (name) =>
      `Здравствуйте! Я Qrinova — ваш AI-помощник по меню ${name}. Спрашивайте о любых блюдах, составе, ценах, сетах, пароле Wi-Fi, графике работы и сервисе.`,
    bubbleLines: [
      'Привет! Что посоветовать?',
      'Показать выбор шефа?',
      'Нужен Wi-Fi или график?',
      'Подберу сет под бюджет!',
    ],
    quickPrompts: [
      'Что рекомендует шеф?',
      'Сет на двоих до 45 AZN',
      'Какой пароль Wi-Fi и часы работы сегодня?',
      'Лёгкие блюда или пара десерт + напиток',
    ],
    placeholder: 'Блюда, состав, цены, Wi-Fi или часы работы...',
    send: 'Отправить',
    thinking: 'Qrinova изучает меню...',
    addToList: 'В список',
    inList: (n) => `В списке (${n})`,
    emptyOrderTitle: 'Список заказа пока пуст',
    emptyOrderDesc:
      'Добавляйте блюда из рекомендаций Qrinova или из меню, чтобы удобно показать готовый выбор официанту.',
    askPairingBtn: 'Подобрать напитки к списку',
    askPairingPrompt: 'Подбери напитки или десерт к блюдам в моём текущем списке.',
    subtotal: 'Подытог',
    serviceCharge: (pct) => `Обслуживание (+${pct}%)`,
    total: 'Итого ориентировочно',
    showWaiterBtn: 'Показать официанту',
    exitWaiterBtn: 'Назад к списку',
    waiterHeader: 'Список для официанта',
    waiterSubtitle: 'Выбранные позиции из меню',
    tableLabel: (t) => `Стол ${t}`,
    clearList: 'Очистить',
    close: 'Закрыть',
    retry: 'Повторить',
  },
  ar: {
    triggerLabel: 'Qrinova',
    assistantName: 'Qrinova',
    assistantRole: 'مساعد الذكاء الاصطناعي للقائمة والواي فاي والساعات',
    tabChat: 'محادثة Qrinova',
    tabOrder: 'قائمة طلبي',
    welcome: (name) =>
      `مرحباً! أنا Qrinova — مساعدك الذكي في ${name}. اسألني عن أي طبق أو مكونات أو أسعار أو كلمة مرور Wi-Fi أو ساعات العمل ورسوم الخدمة.`,
    bubbleLines: [
      'مرحباً! بماذا أنصحك؟',
      'هل ترغب باختيار الشيف؟',
      'تحتاج Wi-Fi أو ساعات العمل؟',
      'دعني أختار وجبة مناسبة لك!',
    ],
    quickPrompts: [
      'ما هي أفضل توصيات الشيف؟',
      'اقترح وجبة لشخصين ضمن 45 AZN',
      'ما هي كلمة مرور Wi-Fi وساعات العمل اليوم؟',
      'خيارات خفيفة أو أفضل حلوى مع قهوة',
    ],
    placeholder: 'اسأل عن الأطباق أو المكونات أو Wi-Fi أو الساعات...',
    send: 'إرسال',
    thinking: 'Qrinova تراجع القائمة...',
    addToList: 'أضف للقائمة',
    inList: (n) => `في القائمة (${n})`,
    emptyOrderTitle: 'قائمة طلبك فارغة',
    emptyOrderDesc:
      'أضف الأطباق من توصيات Qrinova أو من القائمة لعرض اختياراتك بوضوح للنادل.',
    askPairingBtn: 'اقترح مشروبات لقائمتي',
    askPairingPrompt: 'اقترح مشروبات أو حلويات تناسب الأطباق في قائمتي الحالية.',
    subtotal: 'المجموع الفرعي',
    serviceCharge: (pct) => `رسوم الخدمة (+${pct}%)`,
    total: 'الإجمالي التقديري',
    showWaiterBtn: 'عرض للنادل',
    exitWaiterBtn: 'العودة للقائمة',
    waiterHeader: 'قائمة الطلب',
    waiterSubtitle: 'الأطباق المختارة من القائمة',
    tableLabel: (t) => `طاولة ${t}`,
    clearList: 'مسح',
    close: 'إغلاق',
    retry: 'إعادة المحاولة',
  },
};

const SEASONAL_MENU_BUBBLES: Record<ActiveSeasonalThemeId, Record<MenuLanguage, string[]>> = {
  new_year: {
    az: ['Yeni iliniz mübarək! Nə tövsiyə edim?', 'Bayram süfrəsi üçün seçim edək!'],
    en: ['Happy New Year! What can I recommend?', 'Let me pick a festive dish for you!'],
    ru: ['С Новым годом! Что посоветовать?', 'Подберу праздничное блюдо!'],
    ar: ['عام جديد سعيد! بماذا أنصحك؟', 'دعني أختار لك طبقاً احتفالياً!'],
  },
  halloween: {
    az: ['Sehrli Halloween axşamı! Nə seçək?', 'Şefin xüsusi seçimini göstərim?'],
    en: ['Spooky Halloween! What sounds good?', 'Want a magical chef recommendation?'],
    ru: ['Волшебного Хэллоуина! Что выберем?', 'Подсказать лучший выбор шефа?'],
    ar: ['هالوين سعيد! ماذا تود أن تختار؟', 'هل ترغب بتوصية مميزة من الشيف؟'],
  },
  novruz: {
    az: ['Novruz bayramınız mübarək! Nə seçək?', 'Bayram süfrəsi üçün isti tövsiyə?'],
    en: ['Happy Novruz! What can I recommend?', 'Celebrate with our festive favorites!'],
    ru: ['С праздником Новруз! Что посоветовать?', 'Подберу лучшие блюда к празднику!'],
    ar: ['نوروز مبارك! بماذا أنصحك اليوم؟', 'دعني أختار لك أطيب أطباق العيد!'],
  },
  valentine: {
    az: ['Sevgililər gününüz mübarək! Nə seçək?', 'İki nəfərlik romantik set seçək?'],
    en: ['Happy Valentine’s Day! Any favorites?', 'Want a romantic pairing for two?'],
    ru: ['С Днём влюблённых! Что посоветовать?', 'Подобрать романтический сет?'],
    ar: ['عيد حب سعيد! بماذا أنصحك؟', 'هل أختار لكما وجبة رومانسية؟'],
  },
  autumn: {
    az: ['Gözəl payız axşamı! İsti nə seçək?', 'Payız əhvalına uyğun tövsiyə edim?'],
    en: ['Cozy autumn evening! Craving something warm?', 'Let me pick a comforting dish!'],
    ru: ['Уютной осени! Что-нибудь согревающее?', 'Подберу идеальное осеннее блюдо!'],
    ar: ['مساء خريفي دافئ! ماذا تفضل؟', 'دعني أقترح عليك طبقاً دافئاً!'],
  },
  spring: {
    az: ['Baharınız mübarək! Təravətli nə seçək?', 'Yaz menyusundan ən yaxşı seçimlər?'],
    en: ['Happy Spring! Want something fresh?', 'Let me suggest light seasonal picks!'],
    ru: ['С весной! Посоветовать что-то свежее?', 'Покажу лучшие лёгкие блюда!'],
    ar: ['ربيع سعيد! هل تبحث عن طبق منعش؟', 'دعني أقترح عليك أشهى الأطباق!'],
  },
};

function formatAzn(price: number): string {
  const fixed = Number.isInteger(price) ? String(price) : price.toFixed(2);
  return `${fixed} AZN`;
}

export function QrinovaAssistantDrawer({
  restaurantId,
  restaurantName,
  items,
  serviceChargePercent,
  tableNumber,
  lang,
  seasonalTheme,
  theme,
  open,
  initialTab = 'chat',
  orderEntries,
  onOpenChange,
  onAddOrderItem,
  onUpdateOrderQty,
  onClearOrder,
}: QrinovaAssistantDrawerProps) {
  const copy = ASSISTANT_COPY[lang];
  const resolvedSeasonalTheme = useMemo(
    () => (seasonalTheme === undefined ? detectCalendarSeasonalTheme() : seasonalTheme),
    [seasonalTheme],
  );
  const effectiveBubbleLines = useMemo(() => {
    const seasonalLines = resolvedSeasonalTheme
      ? SEASONAL_MENU_BUBBLES[resolvedSeasonalTheme][lang]
      : [];
    return [...seasonalLines, ...copy.bubbleLines];
  }, [resolvedSeasonalTheme, lang, copy.bubbleLines]);

  const [activeTab, setActiveTab] = useState<'chat' | 'order'>(initialTab);
  const [waiterMode, setWaiterMode] = useState(false);
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [triggerHovered, setTriggerHovered] = useState(false);
  const [bubbleState, setBubbleState] = useState<CompanionBubbleState>({
    text: '',
    visible: false,
  });
  const [lastUserMessage, setLastUserMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const cornerMotionRef = useRef<HTMLDivElement | null>(null);
  const fabRobotCtrlRef = useRef<QrinovaRobotController | null>(null);
  const companionCtrlRef = useRef<CornerCompanionController | null>(null);
  const bubbleLinesRef = useRef<string[]>(effectiveBubbleLines);
  bubbleLinesRef.current = effectiveBubbleLines;

  useEffect(() => {
    return () => {
      if (speakTimerRef.current) window.clearTimeout(speakTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const motionEl = cornerMotionRef.current;
    if (!motionEl) return;
    const ctrl = attachCornerCompanion({
      motionEl,
      getRobot: () => fabRobotCtrlRef.current,
      getBubbleLines: () => bubbleLinesRef.current,
      onBubbleChange: (next) => setBubbleState(next),
    });
    companionCtrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      companionCtrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    companionCtrlRef.current?.setPaused(open);
    if (open) setTriggerHovered(false);
  }, [open]);

  useEffect(() => {
    companionCtrlRef.current?.setHovered(triggerHovered);
  }, [triggerHovered]);

  useEffect(() => {
    companionCtrlRef.current?.refreshBubbleLocale();
  }, [lang]);

  const robotMood: RobotMood = sending ? 'thinking' : speaking ? 'speaking' : 'idle';

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setWaiterMode(false);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open && activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, open, activeTab]);

  const itemMap = useMemo(() => new Map(items.map((it) => [it.id, it])), [items]);

  const orderCount = useMemo(
    () => orderEntries.reduce((sum, e) => sum + e.quantity, 0),
    [orderEntries],
  );

  const subtotal = useMemo(
    () => orderEntries.reduce((sum, e) => sum + e.unitPrice * e.quantity, 0),
    [orderEntries],
  );
  const serviceFee =
    serviceChargePercent > 0 ? Math.round(subtotal * (serviceChargePercent / 100) * 100) / 100 : 0;
  const grandTotal = Math.round((subtotal + serviceFee) * 100) / 100;

  const getItemOrderQty = (itemId: string): number =>
    orderEntries
      .filter((e) => e.itemId === itemId)
      .reduce((sum, e) => sum + e.quantity, 0);

  const sendMessage = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || sending) return;
    setActiveTab('chat');
    setWaiterMode(false);
    setInput('');
    setLastUserMessage(clean);

    const userMsg: AssistantChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);

    try {
      const response = await fetch('/api/menu-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId,
          message: clean,
          lang,
          tableNumber: tableNumber || undefined,
          history: messages
            .filter((m) => !m.error)
            .slice(-6)
            .map((m) => ({ role: m.role, text: m.text })),
          currentOrder: orderEntries.map((e) => ({
            itemId: e.itemId,
            quantity: e.quantity,
          })),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        recommendedItems?: AssistantRecommendation[];
        followUpSuggestions?: string[];
        error?: string;
      };

      if (!response.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text:
              data.error ||
              (lang === 'en'
                ? 'Could not reach Qrinova right now. Please try again.'
                : lang === 'ru'
                  ? 'Не удалось связаться с Qrinova. Попробуйте ещё раз.'
                  : 'Qrinova ilə əlaqə alınmadı. Zəhmət olmasa yenidən cəhd edin.'),
            error: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          recommendedItems: Array.isArray(data.recommendedItems) ? data.recommendedItems : [],
          followUpSuggestions: Array.isArray(data.followUpSuggestions)
            ? data.followUpSuggestions
            : [],
        },
      ]);
      setSpeaking(true);
      if (speakTimerRef.current) window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = window.setTimeout(() => setSpeaking(false), 2600);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text:
            lang === 'en'
              ? 'Connection error. Please try again.'
              : lang === 'ru'
                ? 'Ошибка соединения. Попробуйте ещё раз.'
                : 'Bağlantı xətası baş verdi. Yenidən cəhd edin.',
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const isRtl = lang === 'ar';

  // Signature Qrinova luxury obsidian & champagne-gold palette for the AI chat console
  const qrinovaPalette = {
    shellBg: '#09090D',
    panelBg: '#121117',
    cardBg: '#16151C',
    gold: '#E2BE74',
    goldBright: '#F6D88C',
    goldDim: 'rgba(226, 190, 116, 0.24)',
    goldBorder: 'rgba(226, 190, 116, 0.32)',
    goldBorderSoft: 'rgba(226, 190, 116, 0.16)',
    ivory: '#F5F0E6',
    muted: '#A8A095',
    inkOnGold: '#0A090C',
    goldGradient: 'linear-gradient(135deg, #F1D084 0%, #CFA352 55%, #B88A3B 100%)',
    shellGradient:
      'radial-gradient(120% 55% at 50% 0%, rgba(214, 177, 106, 0.13) 0%, rgba(9, 9, 13, 0) 62%), #09090D',
  };

  return (
    <>
      {/* Bottom-Right Docked Lively Qrinova Companion (hop, 360° spin, head-tilt & mini speech bubble) */}
      <div
        className={`fixed bottom-4 z-40 items-end gap-2.5 ${
          isRtl ? 'left-4 flex-row-reverse' : 'right-4'
        } ${open ? 'hidden' : 'flex'}`}
      >
        {orderCount > 0 && (
          <button
            type="button"
            onClick={() => onOpenChange(true, 'order')}
            className="mb-1 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold shadow-lg transition-transform active:scale-[0.97] whitespace-nowrap"
            style={{
              backgroundColor: qrinovaPalette.shellBg,
              borderColor: qrinovaPalette.goldBorder,
              color: qrinovaPalette.ivory,
              boxShadow: '0 10px 24px rgba(0,0,0,0.45)',
            }}
            aria-label={copy.tabOrder}
          >
            <ClipboardList className="h-4 w-4 shrink-0" style={{ color: qrinovaPalette.gold }} aria-hidden="true" />
            <span className="tabular-nums">{orderCount}</span>
          </button>
        )}

        <div className="relative flex flex-col items-center">
          {/* Obsidian & Gold Mini Speech Bubble */}
          <div
            role="status"
            aria-live="polite"
            dir={isRtl ? 'rtl' : 'ltr'}
            className={`pointer-events-none absolute top-2 z-10 w-max max-w-[192px] rounded-xl border px-3 py-1.5 text-[11.5px] font-medium leading-snug shadow-xl transition-all duration-200 ${
              isRtl ? 'left-full ml-2.5' : 'right-full mr-2.5'
            } ${
              bubbleState.visible && bubbleState.text
                ? 'translate-y-0 scale-100 opacity-100'
                : 'translate-y-1 scale-95 opacity-0'
            }`}
            style={{
              backgroundColor: '#111015',
              borderColor: 'rgba(226, 190, 116, 0.44)',
              color: '#F7F3EB',
              boxShadow: '0 14px 32px -10px rgba(0,0,0,0.82), 0 0 18px rgba(214,177,106,0.16)',
            }}
          >
            <span className="block">{bubbleState.text}</span>
            <span
              aria-hidden="true"
              className={`absolute top-3.5 h-2 w-2 rotate-45 border ${
                isRtl
                  ? '-left-[5px] border-t-0 border-r-0'
                  : '-right-[5px] border-b-0 border-l-0'
              }`}
              style={{
                backgroundColor: '#111015',
                borderColor: 'rgba(226, 190, 116, 0.44)',
              }}
            />
          </div>

          <div ref={cornerMotionRef} className="will-change-transform">
            <button
              type="button"
              onClick={() => {
                setTriggerHovered(false);
                onOpenChange(true, 'chat');
              }}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setTriggerHovered(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') setTriggerHovered(false);
              }}
              onBlur={() => setTriggerHovered(false)}
              className="group relative flex cursor-pointer touch-manipulation flex-col items-center border-0 bg-transparent p-0 shadow-none transition-transform duration-200 hover:scale-[1.06] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D6B16A]"
              aria-label={`${copy.assistantName} — ${copy.assistantRole}`}
            >
              <div
                className="pointer-events-none"
                style={{
                  filter: theme.isLight
                    ? 'drop-shadow(0 6px 12px rgba(15, 12, 8, 0.24))'
                    : 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.65))',
                }}
              >
                <QrinovaRobotHead3D
                  size={80}
                  mood={robotMood}
                  hovered={triggerHovered}
                  interactive={true}
                  seasonalTheme={resolvedSeasonalTheme}
                  onControllerReady={(ctrl) => {
                    fabRobotCtrlRef.current = ctrl;
                  }}
                />
              </div>
              <span
                className="-mt-1.5 text-[11px] font-bold tracking-wider whitespace-nowrap"
                style={{
                  color: theme.text,
                  textShadow: theme.isLight
                    ? `0 1px 6px ${theme.bg}, 0 0 10px ${theme.bg}`
                    : '0 2px 10px rgba(0, 0, 0, 0.95), 0 0 14px rgba(0, 0, 0, 0.8)',
                }}
              >
                {copy.triggerLabel}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Assistant Bottom Sheet (Mobile) / Right Drawer (Desktop) — Signature Qrinova Luxury Console */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.assistantName}
          className="fixed inset-0 z-50 flex items-end justify-end bg-black/75 sm:items-stretch"
          onClick={() => onOpenChange(false)}
        >
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="modal-sheet-in relative flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:h-full sm:max-w-md sm:rounded-none sm:border-y-0 sm:border-e-0"
            style={{
              background: qrinovaPalette.shellGradient,
              borderColor: qrinovaPalette.goldBorder,
              color: qrinovaPalette.ivory,
              boxShadow: '0 24px 72px rgba(0, 0, 0, 0.82), 0 0 36px rgba(214, 177, 106, 0.14)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Animated Golden LED Top Hairline */}
            <div className="pointer-events-none relative h-[2px] w-full shrink-0 overflow-hidden bg-[#221D15]">
              <div
                className="qrinova-led-sweep h-full w-2/5"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(246,216,140,0) 0%, #F6D88C 50%, rgba(246,216,140,0) 100%)',
                  boxShadow: '0 0 14px rgba(246, 216, 140, 0.9)',
                }}
              />
            </div>

            {/* Header */}
            <div
              className="shrink-0 border-b px-4 pt-3 pb-3.5 sm:px-5 sm:pt-4"
              style={{
                borderColor: qrinovaPalette.goldBorderSoft,
                background: 'linear-gradient(180deg, rgba(214,177,106,0.06) 0%, rgba(9,9,13,0) 100%)',
              }}
            >
              <div
                className="mx-auto mb-2.5 h-1 w-10 rounded-full sm:hidden"
                style={{ backgroundColor: 'rgba(226, 190, 116, 0.35)' }}
              />
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center overflow-visible bg-transparent"
                    style={{
                      filter:
                        'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.7)) drop-shadow(0 0 12px rgba(226, 190, 116, 0.28))',
                    }}
                  >
                    <QrinovaRobotHead3D
                      size={50}
                      mood={robotMood}
                      interactive={true}
                      seasonalTheme={resolvedSeasonalTheme}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2
                        className="truncate text-xl font-semibold tracking-wide leading-tight"
                        style={{
                          fontFamily: '"Cormorant Garamond", Georgia, serif',
                          color: qrinovaPalette.goldBright,
                        }}
                      >
                        {copy.assistantName}
                      </h2>
                      <span
                        className="text-[10px] font-semibold uppercase tracking-[0.2em]"
                        style={{ color: 'rgba(226, 190, 116, 0.72)' }}
                      >
                        AI
                      </span>
                    </div>
                    <p className="truncate text-xs" style={{ color: qrinovaPalette.muted }}>
                      {copy.assistantRole}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label={copy.close}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors hover:border-[#E2BE74]"
                  style={{
                    borderColor: qrinovaPalette.goldBorderSoft,
                    backgroundColor: qrinovaPalette.panelBg,
                    color: qrinovaPalette.muted,
                  }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* 2-Tab Segmented Switch */}
              <div
                className="mt-3.5 grid grid-cols-2 gap-1 rounded-xl border p-1"
                style={{
                  borderColor: qrinovaPalette.goldBorderSoft,
                  backgroundColor: '#0E0D12',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('chat');
                    setWaiterMode(false);
                  }}
                  className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-all whitespace-nowrap"
                  style={
                    activeTab === 'chat'
                      ? {
                          background: qrinovaPalette.goldGradient,
                          color: qrinovaPalette.inkOnGold,
                          boxShadow: '0 4px 14px rgba(214, 177, 106, 0.25)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          color: qrinovaPalette.muted,
                        }
                  }
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.tabChat}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('order')}
                  className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-all whitespace-nowrap"
                  style={
                    activeTab === 'order'
                      ? {
                          background: qrinovaPalette.goldGradient,
                          color: qrinovaPalette.inkOnGold,
                          boxShadow: '0 4px 14px rgba(214, 177, 106, 0.25)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          color: qrinovaPalette.muted,
                        }
                  }
                >
                  <ClipboardList className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {copy.tabOrder}
                    {orderCount > 0 ? ` (${orderCount})` : ''}
                  </span>
                </button>
              </div>
            </div>

            {/* Body: Chat Tab */}
            {activeTab === 'chat' ? (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
                  {/* Welcome message */}
                  <div
                    className="rounded-2xl border p-3.5 text-sm leading-relaxed"
                    style={{
                      borderColor: qrinovaPalette.goldDim,
                      background:
                        'linear-gradient(155deg, rgba(226,190,116,0.08) 0%, rgba(18,17,23,0.96) 52%)',
                      color: qrinovaPalette.ivory,
                    }}
                  >
                    <p>{copy.welcome(restaurantName)}</p>
                  </div>

                  {/* Quick Prompt Buttons (initial state) */}
                  {messages.length === 0 && (
                    <div className="grid grid-cols-1 gap-2">
                      {copy.quickPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt)}
                          className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-start text-xs font-medium transition-colors hover:border-[#E2BE74]/60 hover:bg-[#1A1821]"
                          style={{
                            borderColor: qrinovaPalette.goldBorderSoft,
                            backgroundColor: qrinovaPalette.panelBg,
                            color: qrinovaPalette.ivory,
                          }}
                        >
                          <span
                            className="shrink-0 text-[10px]"
                            style={{ color: qrinovaPalette.gold }}
                            aria-hidden="true"
                          >
                            ◆
                          </span>
                          <span>{prompt}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Chat transcript */}
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-2.5 ${
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className="max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed"
                        style={
                          msg.role === 'user'
                            ? {
                                background: qrinovaPalette.goldGradient,
                                color: qrinovaPalette.inkOnGold,
                                fontWeight: 500,
                                boxShadow: '0 6px 18px rgba(207, 163, 82, 0.2)',
                              }
                            : {
                                backgroundColor: qrinovaPalette.panelBg,
                                border: `1px solid ${qrinovaPalette.goldBorderSoft}`,
                                color: qrinovaPalette.ivory,
                              }
                        }
                      >
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                        {msg.error && lastUserMessage && (
                          <button
                            type="button"
                            onClick={() => void sendMessage(lastUserMessage)}
                            className="mt-2 inline-flex min-h-[34px] cursor-pointer items-center rounded-lg border px-2.5 text-xs font-semibold"
                            style={{
                              borderColor: qrinovaPalette.goldBorder,
                              color: qrinovaPalette.goldBright,
                            }}
                          >
                            {copy.retry}
                          </button>
                        )}
                      </div>

                      {/* Recommended Dish Cards */}
                      {msg.recommendedItems && msg.recommendedItems.length > 0 && (
                        <div className="w-full space-y-2">
                          {msg.recommendedItems.map((rec) => {
                            const dish = itemMap.get(rec.itemId);
                            if (!dish) return null;
                            const dishTitle = pickLocalized(dish.name, lang);
                            const qtyInList = getItemOrderQty(dish.id);
                            const displayPrice =
                              dish.hasSizes && dish.sizes && dish.sizes.length > 0
                                ? dish.sizes[0].price
                                : dish.price;
                            return (
                              <div
                                key={`${msg.id}-${dish.id}`}
                                className="flex items-center gap-3 rounded-xl border p-2.5 transition-colors hover:border-[#E2BE74]/50"
                                style={{
                                  borderColor: qrinovaPalette.goldBorderSoft,
                                  backgroundColor: qrinovaPalette.cardBg,
                                }}
                              >
                                {dish.image ? (
                                  <img
                                    src={dish.image}
                                    alt={dishTitle}
                                    referrerPolicy="no-referrer"
                                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div
                                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border"
                                    style={{
                                      borderColor: qrinovaPalette.goldBorderSoft,
                                      color: qrinovaPalette.gold,
                                    }}
                                  >
                                    <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-baseline justify-between gap-2">
                                    <p className="truncate text-sm font-semibold text-[#F5F0E6]">
                                      {dishTitle}
                                    </p>
                                    <span
                                      className="shrink-0 font-mono text-xs font-semibold tabular-nums"
                                      style={{ color: qrinovaPalette.goldBright }}
                                    >
                                      {formatAzn(displayPrice)}
                                    </span>
                                  </div>
                                  {rec.reason && (
                                    <p
                                      className="mt-0.5 line-clamp-2 text-xs"
                                      style={{ color: qrinovaPalette.muted }}
                                    >
                                      {rec.reason}
                                    </p>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAddOrderItem(
                                        dish,
                                        dish.hasSizes && dish.sizes?.[0]
                                          ? dish.sizes[0].id
                                          : undefined,
                                      )
                                    }
                                    className="mt-2 inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-opacity hover:opacity-90"
                                    style={
                                      qtyInList > 0
                                        ? {
                                            background: qrinovaPalette.goldGradient,
                                            borderColor: qrinovaPalette.gold,
                                            color: qrinovaPalette.inkOnGold,
                                          }
                                        : {
                                            borderColor: qrinovaPalette.goldBorder,
                                            backgroundColor: 'rgba(226, 190, 116, 0.08)',
                                            color: qrinovaPalette.goldBright,
                                          }
                                    }
                                  >
                                    {qtyInList > 0 ? (
                                      <>
                                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>{copy.inList(qtyInList)}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>{copy.addToList}</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Follow-up suggestions */}
                      {msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.followUpSuggestions.map((s) => (
                            <button
                              key={`${msg.id}-${s}`}
                              type="button"
                              disabled={sending}
                              onClick={() => void sendMessage(s)}
                              className="min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors hover:border-[#E2BE74]/55 hover:text-[#F6D88C] disabled:opacity-50"
                              style={{
                                borderColor: qrinovaPalette.goldBorderSoft,
                                backgroundColor: qrinovaPalette.panelBg,
                                color: qrinovaPalette.muted,
                              }}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}

                  {sending && (
                    <div
                      className="inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-medium"
                      style={{
                        borderColor: qrinovaPalette.goldDim,
                        backgroundColor: qrinovaPalette.panelBg,
                        color: qrinovaPalette.goldBright,
                      }}
                    >
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        style={{ color: qrinovaPalette.gold }}
                        aria-hidden="true"
                      />
                      <span>{copy.thinking}</span>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Input Bar */}
                <form
                  onSubmit={handleSubmit}
                  className="shrink-0 border-t p-3 sm:p-4"
                  style={{
                    borderColor: qrinovaPalette.goldBorderSoft,
                    backgroundColor: '#0C0B10',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={input}
                      maxLength={400}
                      disabled={sending}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={copy.placeholder}
                      className="min-h-[44px] flex-1 rounded-xl border px-3.5 text-sm placeholder:text-[#7A7267] focus:border-[#E2BE74] focus:outline-none"
                      style={{
                        borderColor: qrinovaPalette.goldBorderSoft,
                        backgroundColor: qrinovaPalette.panelBg,
                        color: qrinovaPalette.ivory,
                      }}
                    />
                    <button
                      type="submit"
                      disabled={sending || !input.trim()}
                      aria-label={copy.send}
                      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-transform active:scale-[0.96] disabled:opacity-40"
                      style={{
                        background: qrinovaPalette.goldGradient,
                        color: qrinovaPalette.inkOnGold,
                        boxShadow: '0 6px 16px rgba(214, 177, 106, 0.25)',
                      }}
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              /* Body: Waiter Order List Tab */
              <div className="flex flex-1 flex-col overflow-hidden">
                {orderEntries.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                    <span
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border"
                      style={{
                        borderColor: qrinovaPalette.goldDim,
                        backgroundColor: qrinovaPalette.panelBg,
                        color: qrinovaPalette.gold,
                      }}
                    >
                      <ClipboardList className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-[#F5F0E6]">
                      {copy.emptyOrderTitle}
                    </h3>
                    <p
                      className="mt-1.5 max-w-xs text-xs leading-relaxed"
                      style={{ color: qrinovaPalette.muted }}
                    >
                      {copy.emptyOrderDesc}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('chat')}
                      className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold"
                      style={{
                        background: qrinovaPalette.goldGradient,
                        color: qrinovaPalette.inkOnGold,
                      }}
                    >
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      <span>{copy.tabChat}</span>
                    </button>
                  </div>
                ) : waiterMode ? (
                  /* High-clarity Waiter Presentation Mode */
                  <div className="flex flex-1 flex-col overflow-y-auto px-5 py-5">
                    <div
                      className="flex items-baseline justify-between gap-2 border-b pb-3"
                      style={{ borderColor: qrinovaPalette.goldDim }}
                    >
                      <div>
                        <p className="text-xs font-medium" style={{ color: qrinovaPalette.muted }}>
                          {restaurantName}
                        </p>
                        <h3
                          className="text-2xl font-semibold tracking-tight"
                          style={{
                            fontFamily: '"Cormorant Garamond", Georgia, serif',
                            color: qrinovaPalette.goldBright,
                          }}
                        >
                          {copy.waiterHeader}
                        </h3>
                      </div>
                      {tableNumber && (
                        <span
                          className="font-mono text-base font-bold tabular-nums"
                          style={{ color: qrinovaPalette.goldBright }}
                        >
                          {copy.tableLabel(tableNumber)}
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-xs" style={{ color: qrinovaPalette.muted }}>
                      {copy.waiterSubtitle}
                    </p>

                    <div
                      className="mt-3 flex-1 divide-y"
                      style={{ borderColor: qrinovaPalette.goldBorderSoft }}
                    >
                      {orderEntries.map((entry) => {
                        const dish = itemMap.get(entry.itemId);
                        if (!dish) return null;
                        return (
                          <div
                            key={`${entry.itemId}:${entry.sizeId || ''}`}
                            className="flex items-baseline justify-between gap-3 py-3.5"
                            style={{ borderColor: qrinovaPalette.goldBorderSoft }}
                          >
                            <div className="min-w-0">
                              <span
                                className="me-2 font-mono text-lg font-bold tabular-nums"
                                style={{ color: qrinovaPalette.goldBright }}
                              >
                                {entry.quantity}×
                              </span>
                              <span className="text-lg font-semibold text-[#F5F0E6]">
                                {pickLocalized(dish.name, lang)}
                              </span>
                              {entry.sizeLabel && (
                                <span
                                  className="ms-1.5 text-sm"
                                  style={{ color: qrinovaPalette.muted }}
                                >
                                  ({entry.sizeLabel})
                                </span>
                              )}
                            </div>
                            <span
                              className="shrink-0 font-mono text-sm font-semibold tabular-nums"
                              style={{ color: qrinovaPalette.muted }}
                            >
                              {formatAzn(entry.unitPrice * entry.quantity)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div
                      className="mt-4 space-y-1.5 border-t pt-4 text-sm"
                      style={{ borderColor: qrinovaPalette.goldDim }}
                    >
                      {serviceChargePercent > 0 && (
                        <div className="flex justify-between text-xs" style={{ color: qrinovaPalette.muted }}>
                          <span>{copy.serviceCharge(serviceChargePercent)}</span>
                          <span className="font-mono tabular-nums">{formatAzn(serviceFee)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-lg font-bold">
                        <span>{copy.total}</span>
                        <span
                          className="font-mono tabular-nums"
                          style={{ color: qrinovaPalette.goldBright }}
                        >
                          {formatAzn(grandTotal)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setWaiterMode(false)}
                      className="mt-5 min-h-[46px] w-full cursor-pointer rounded-xl border text-sm font-semibold transition-colors hover:border-[#E2BE74]"
                      style={{
                        borderColor: qrinovaPalette.goldBorder,
                        backgroundColor: qrinovaPalette.panelBg,
                        color: qrinovaPalette.ivory,
                      }}
                    >
                      {copy.exitWaiterBtn}
                    </button>
                  </div>
                ) : (
                  /* Editable Order List */
                  <>
                    <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4 sm:px-5">
                      {orderEntries.map((entry) => {
                        const dish = itemMap.get(entry.itemId);
                        if (!dish) return null;
                        return (
                          <div
                            key={`${entry.itemId}:${entry.sizeId || ''}`}
                            className="flex items-center justify-between gap-3 rounded-xl border p-3"
                            style={{
                              borderColor: qrinovaPalette.goldBorderSoft,
                              backgroundColor: qrinovaPalette.cardBg,
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[#F5F0E6]">
                                {pickLocalized(dish.name, lang)}
                              </p>
                              <p
                                className="mt-0.5 text-xs tabular-nums"
                                style={{ color: qrinovaPalette.muted }}
                              >
                                {entry.sizeLabel ? `${entry.sizeLabel} · ` : ''}
                                {formatAzn(entry.unitPrice)}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onUpdateOrderQty(entry.itemId, entry.sizeId, -1)}
                                aria-label="-"
                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border hover:border-[#E2BE74]"
                                style={{
                                  borderColor: qrinovaPalette.goldBorderSoft,
                                  backgroundColor: qrinovaPalette.panelBg,
                                  color: qrinovaPalette.ivory,
                                }}
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="w-6 text-center font-mono text-sm font-semibold tabular-nums">
                                {entry.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateOrderQty(entry.itemId, entry.sizeId, 1)}
                                aria-label="+"
                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border hover:border-[#E2BE74]"
                                style={{
                                  borderColor: qrinovaPalette.goldBorderSoft,
                                  backgroundColor: qrinovaPalette.panelBg,
                                  color: qrinovaPalette.ivory,
                                }}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => void sendMessage(copy.askPairingPrompt)}
                        className="mt-2 flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors hover:border-[#E2BE74]/60"
                        style={{
                          borderColor: qrinovaPalette.goldDim,
                          backgroundColor: 'rgba(226, 190, 116, 0.06)',
                          color: qrinovaPalette.goldBright,
                        }}
                      >
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.askPairingBtn}</span>
                      </button>
                    </div>

                    <div
                      className="shrink-0 space-y-3 border-t px-4 py-4 sm:px-5"
                      style={{
                        borderColor: qrinovaPalette.goldBorderSoft,
                        backgroundColor: '#0C0B10',
                      }}
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between" style={{ color: qrinovaPalette.muted }}>
                          <span>{copy.subtotal}</span>
                          <span className="font-mono tabular-nums">{formatAzn(subtotal)}</span>
                        </div>
                        {serviceChargePercent > 0 && (
                          <div className="flex justify-between" style={{ color: qrinovaPalette.muted }}>
                            <span>{copy.serviceCharge(serviceChargePercent)}</span>
                            <span className="font-mono tabular-nums">{formatAzn(serviceFee)}</span>
                          </div>
                        )}
                        <div className="flex justify-between pt-1 text-sm font-semibold">
                          <span>{copy.total}</span>
                          <span
                            className="font-mono tabular-nums"
                            style={{ color: qrinovaPalette.goldBright }}
                          >
                            {formatAzn(grandTotal)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={onClearOrder}
                          aria-label={copy.clearList}
                          className="flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-colors hover:border-[#E2BE74]/60"
                          style={{
                            borderColor: qrinovaPalette.goldBorderSoft,
                            backgroundColor: qrinovaPalette.panelBg,
                            color: qrinovaPalette.muted,
                          }}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          <span>{copy.clearList}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setWaiterMode(true)}
                          className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-transform active:scale-[0.98]"
                          style={{
                            background: qrinovaPalette.goldGradient,
                            color: qrinovaPalette.inkOnGold,
                            boxShadow: '0 8px 22px rgba(214, 177, 106, 0.28)',
                          }}
                        >
                          <ClipboardList className="h-4 w-4" aria-hidden="true" />
                          <span>{copy.showWaiterBtn}</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
