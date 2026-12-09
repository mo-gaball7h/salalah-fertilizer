import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { companyLinks } from '../shared/company-links';

type ChatRole = 'user' | 'assistant';
type ChatMessage = { id: number; role: ChatRole; text: string };
type QuickQuestion = { label: string; query: string };
type CannedReply = { text: string; suggestions: QuickQuestion[] };

const DEFAULT_QUESTIONS: QuickQuestion[] = [
  { label: 'عرفني بالشركة', query: 'عرفني بالشركة' },
  { label: 'فين موقع المصنع؟', query: 'فين موقع المصنع؟' },
  { label: 'عايز أعرف عن المنتجات', query: 'عايز أعرف عن المنتجات' },
  { label: 'أتواصل معاكم إزاي؟', query: 'أتواصل معاكم إزاي؟' },
];

@Component({
  selector: 'app-site-chatbot',
  templateUrl: './site-chatbot.html',
})
export class SiteChatbot {
  readonly companyLinks = companyLinks;
  readonly isOpen = signal(false);
  readonly isBusy = signal(false);
  readonly draft = signal('');
  readonly visitorName = signal('');
  readonly visitorPhone = signal('');
  readonly showLeadForm = signal(false);
  readonly suggestions = signal(DEFAULT_QUESTIONS);
  readonly messages = signal<ChatMessage[]>([
    {
      id: 1,
      role: 'assistant',
      text: 'أهلًا بيك في صلاله الخضراء 🌱\nاسألني عن الشركة والمصنع والمنتجات، أو دردش معايا في أسئلة عامة وحسابات بسيطة. ولو محتاج الفريق، أوصلك بيهم على واتساب.',
    },
  ]);

  private readonly messageList = viewChild<ElementRef<HTMLDivElement>>('messageList');
  private nextId = 2;

  toggleChat(): void {
    this.isOpen.update((open) => !open);
  }

  onDraftInput(event: Event): void {
    this.draft.set((event.target as HTMLTextAreaElement).value);
  }

  onNameInput(event: Event): void {
    this.visitorName.set((event.target as HTMLInputElement).value);
  }

  onPhoneInput(event: Event): void {
    this.visitorPhone.set((event.target as HTMLInputElement).value);
  }

  onEnter(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.shiftKey || keyboardEvent.isComposing) return;
    event.preventDefault();
    void this.sendMessage();
  }

  async sendMessage(suggestedMessage?: string): Promise<void> {
    const text = (suggestedMessage ?? this.draft()).trim();
    if (!text || this.isBusy()) return;

    this.messages.update((messages) => [...messages, { id: this.nextId++, role: 'user', text }]);
    this.draft.set('');
    this.isBusy.set(true);
    this.scrollToLatest();

    await new Promise((resolve) => setTimeout(resolve, 350));
    const reply = this.getReply(text);
    this.suggestions.set(reply.suggestions);
    this.messages.update((messages) => [...messages, { id: this.nextId++, role: 'assistant', text: reply.text }]);
    this.isBusy.set(false);
    this.scrollToLatest();
  }

  onLeadSubmit(event: Event): void {
    event.preventDefault();
    const name = this.visitorName().trim();
    const phone = this.visitorPhone().replace(/[^\d+]/g, '');
    if (!name || phone.replace(/\D/g, '').length < 10) return;

    const lastQuestion = [...this.messages()].reverse().find((message) => message.role === 'user')?.text;
    const message = [
      'مرحبًا، أود أن يتواصل معي فريق صلاله الخضراء.',
      `الاسم: ${name}`,
      `رقم الهاتف: ${phone}`,
      lastQuestion ? `الاستفسار: ${lastQuestion.slice(0, 400)}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    const link = `${this.companyLinks.whatsapp}?text=${encodeURIComponent(message)}`;
    window.open(link, '_blank', 'noopener,noreferrer');
    this.showLeadForm.set(false);
    this.messages.update((messages) => [
      ...messages,
      {
        id: this.nextId++,
        role: 'assistant',
        text: 'فتحت لك واتساب برسالة جاهزة. اضغط إرسال عشان يوصل طلبك لفريقنا، وهيتواصلوا معاك على الرقم اللي كتبته.',
      },
    ]);
    this.scrollToLatest();
  }

  private getReply(question: string): CannedReply {
    const normalized = this.normalize(question);
    const has = (...terms: string[]) => terms.some((term) => normalized.includes(this.normalize(term)));
    const locationQuestion = has('فين', 'اين', 'عنوان', 'موقع', 'مكان', 'اروح', 'ازاي اوصل');
    const toContact: QuickQuestion[] = [
      DEFAULT_QUESTIONS[1],
      DEFAULT_QUESTIONS[2],
      { label: 'اطلب تواصل الفريق', query: 'اطلب تواصل الفريق' },
    ];

    const calculation = normalized.match(
      /^\s*(?:احسب|كام|ناتج|ايه ناتج)?\s*(-?\d+(?:\.\d+)?)\s*([+\-*/×÷])\s*(-?\d+(?:\.\d+)?)\s*(?:يساوي)?\s*\??\s*$/,
    );
    if (calculation) {
      const left = Number(calculation[1]);
      const right = Number(calculation[3]);
      const operator = calculation[2];
      const result =
        operator === '+'
          ? left + right
          : operator === '-'
            ? left - right
            : operator === '*' || operator === '×'
              ? left * right
              : right === 0
                ? Number.NaN
                : left / right;
      return {
        text: Number.isFinite(result)
          ? `الناتج ${new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 4 }).format(result)} 😊`
          : 'مينفعش نقسم على صفر 😄',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('النهارده كام', 'التاريخ النهارده', 'تاريخ اليوم', 'النهارده ايه')) {
      const today = new Intl.DateTimeFormat('ar-EG', {
        dateStyle: 'full',
        timeZone: 'Africa/Cairo',
      }).format(new Date());
      return { text: `النهارده ${today} 📅`, suggestions: DEFAULT_QUESTIONS };
    }

    if (has('الساعه كام', 'الوقت كام', 'كام الساعه')) {
      const time = new Intl.DateTimeFormat('ar-EG', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Africa/Cairo',
      }).format(new Date());
      return { text: `الساعة دلوقتي تقريبًا ${time} بتوقيت مصر ⏰`, suggestions: DEFAULT_QUESTIONS };
    }

    if (has('السلام عليكم', 'سلام عليكم', 'اهلا', 'اهلين', 'هاي', 'هلو', 'صباح الخير', 'مساء الخير')) {
      return {
        text: 'وعليكم السلام، أهلًا بيك 😊 عامل إيه؟ اسألني عن أي حاجة في معلومات الشركة، أو دردش معايا في سؤال عام.',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('ازيك', 'عامل ايه', 'عامله ايه', 'اخبارك', 'كيف حالك')) {
      return {
        text: 'الحمد لله تمام، نورتني 😊 إنت عامل إيه؟ أقدر أساعدك في معلومات الشركة أو أرد على شوية أسئلة عامة.',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اسمك', 'انت مين', 'انت ايه', 'مين المساعد', 'بتعرف تعمل ايه')) {
      return {
        text: 'أنا مساعد صلاله الخضراء 🌱 موجود أجاوبك عن الشركة، وكمان أساعد في دردشة خفيفة وأسئلة عامة بسيطة. قول سؤالك بطريقتك.',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('شكرا', 'متشكر', 'تسلم', 'ميرسي', 'ربنا يخليك', 'كتر خيرك')) {
      return {
        text: 'العفو يا فندم، تحت أمرك 😊 لو عندك سؤال تاني قولهولي.',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('مع السلامه', 'سلام', 'باي', 'هقفل', 'اشوفك')) {
      return {
        text: 'مع السلامة، نورت صلاله الخضراء 🌱 ابقى كلّمنا وقت ما تحب.',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('نكت', 'اضحكني', 'قول حاجه مضحكه')) {
      const jokes = [
        'مرة واحد زرع ساعة… استنى عليها لحد ما طلعت له مواعيد 😄',
        'مرة كمبيوتر عطس… قالوله عندك فيروس 🤧💻',
        'مرة كتاب راح للدكتور… قاله عندي صفحات كتير متعبة 📚😄',
        'مرة واحد اشترى سرير دورين… نام في الدور الأرضي عشان ما يتعبش في الطلوع 😄',
        'مرة قلم رصاص زعل… عشان محدش بيسأله عن رأيه، كله بيمسحه ✏️😄',
      ];
      return {
        text: `${jokes[Math.floor(Math.random() * jokes.length)]} تحب واحدة كمان؟`,
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('زهقان', 'ملان', 'متضايق', 'مخنوق', 'يوم صعب')) {
      return {
        text: 'معلش، ساعات اليوم بيبقى تقيل فعلًا. خد نفس واهدأ شوية، ولو حابب تحكي أو تغيّر جو بسؤال خفيف أنا معاك 😊',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('عاصمة مصر', 'عاصمه مصر')) {
      return {
        text: 'عاصمة مصر هي القاهرة 🇪🇬',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اكبر كوكب', 'أكبر كوكب')) {
      return {
        text: 'أكبر كواكب المجموعة الشمسية هو المشتري 🪐',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('عاصمة السعوديه', 'عاصمه السعوديه')) {
      return { text: 'عاصمة المملكة العربية السعودية هي الرياض 🇸🇦', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عاصمة عمان', 'عاصمه عمان')) {
      return { text: 'عاصمة سلطنة عُمان هي مسقط 🇴🇲', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عاصمة الامارات', 'عاصمه الامارات')) {
      return { text: 'عاصمة دولة الإمارات العربية المتحدة هي أبوظبي 🇦🇪', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عاصمة الاردن', 'عاصمه الاردن')) {
      return { text: 'عاصمة الأردن هي عمّان 🇯🇴', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عاصمة العراق', 'عاصمه العراق')) {
      return { text: 'عاصمة العراق هي بغداد 🇮🇶', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عاصمة فرنسا', 'عاصمه فرنسا')) {
      return { text: 'عاصمة فرنسا هي باريس 🇫🇷', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عاصمة اليابان', 'عاصمه اليابان')) {
      return { text: 'عاصمة اليابان هي طوكيو 🇯🇵', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عاصمة امريكا', 'عاصمه امريكا', 'عاصمة الولايات المتحده')) {
      return { text: 'عاصمة الولايات المتحدة الأمريكية هي واشنطن العاصمة 🇺🇸', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عاصمة ايطاليا', 'عاصمه ايطاليا')) {
      return { text: 'عاصمة إيطاليا هي روما 🇮🇹', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('اكبر محيط', 'أكبر محيط')) {
      return { text: 'أكبر محيط على الأرض هو المحيط الهادئ 🌊', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('اطول جبل', 'أطول جبل', 'اعلى جبل', 'أعلى جبل', 'قمة ايفرست')) {
      return { text: 'أعلى جبل فوق مستوى سطح البحر هو جبل إيفرست، في سلسلة جبال الهيمالايا 🏔️', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('اكبر حيوان', 'أكبر حيوان', 'الحوت الازرق')) {
      return { text: 'أكبر حيوان معروف هو الحوت الأزرق، وبيعيش في المحيطات 🐋', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('ليه السما زرقا', 'لماذا السماء زرقاء', 'سبب لون السماء')) {
      return {
        text: 'لأن الغلاف الجوي بيشتّت الضوء الأزرق من ضوء الشمس في اتجاهات مختلفة أكتر من ألوان تانية، فبتبان لنا السما زرقا في النهار 🌤️',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('الشمس كوكب', 'الشمس نجم', 'ما هي الشمس')) {
      return { text: 'الشمس نجم، مش كوكب؛ هي مصدر الضوء والحرارة الأساسي للأرض ☀️', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('عدد كواكب', 'كام كوكب', 'كواكب المجموعة الشمسية')) {
      return { text: 'المجموعة الشمسية فيها 8 كواكب، من عطارد لحد نبتون 🪐', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('كام يوم في السنه', 'عدد ايام السنه', 'السنه كام يوم')) {
      return { text: 'السنة الميلادية العادية 365 يوم، والسنة الكبيسة 366 يوم 📅', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('الماء بيغلي', 'درجة غليان الماء', 'درجة غليان الميه')) {
      return { text: 'المياه بتغلي عند حوالي 100 درجة مئوية عند ضغط الجو العادي، ودرجة الغليان بتتغير مع الارتفاع والضغط 🌡️', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('الماء بيتجمد', 'الميه بتتجمد', 'درجة تجمد الماء')) {
      return { text: 'المياه النقية بتتجمد عند حوالي صفر درجة مئوية في الظروف المعتادة 🧊', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('ترجم صباح الخير', 'صباح الخير بالانجليزي')) {
      return { text: 'صباح الخير بالإنجليزي: Good morning ☀️', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('ترجم شكرا', 'شكرا بالانجليزي')) {
      return { text: 'شكرًا بالإنجليزي: Thank you، وممكن تقول Thanks بشكل أبسط 😊', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('ترجم بحبك', 'بحبك بالانجليزي')) {
      return { text: 'بحبك بالإنجليزي: I love you ❤️', suggestions: DEFAULT_QUESTIONS };
    }

    if (has('الطقس', 'الجو عامل', 'درجة الحرارة')) {
      return {
        text: 'معنديش وصول مباشر لحالة الطقس دلوقتي، فمش هقدر أأكد لك الجو الحالي. شوف تطبيق الطقس في موبايلك علشان تعرف توقعات مدينتك.',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('سعر الدولار', 'سعر الذهب', 'سعر العمله', 'سعر العملات', 'كام الدولار')) {
      return {
        text: 'الأسعار وأسعار الصرف بتتغير باستمرار ومش عندي تحديث مباشر ليها. راجع مصدر مالي موثوق أو البنك قبل أي قرار 💱',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('نتيجة الماتش', 'مين كسب', 'ماتش النهارده', 'اخر الاخبار', 'الاخبار دلوقتي')) {
      return {
        text: 'معنديش تحديث مباشر للأخبار أو نتائج المباريات دلوقتي. شوف مصدر أخبار موثوق أو التطبيق الرسمي للبطولة علشان تعرف آخر نتيجة 📰',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('معلومة غريبة', 'قول معلومه', 'معلومة عامة', 'معلومه عامه')) {
      return {
        text: 'معلومة سريعة: الأخطبوط عنده 3 قلوب، ودمه لونه أزرق 🐙 تحب معلومة عن الفضاء ولا الحيوانات؟',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('لغز', 'فزوره', 'فزورة')) {
      return {
        text: 'فزورة: إيه الحاجة اللي كل ما تاخد منها تكبر؟ 🤔\nالإجابة: الحفرة 😄',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اذاكر', 'مذاكره', 'مذاكرة', 'امتحان', 'مذاكرتي')) {
      return {
        text: 'جرّب تقسّم اللي وراك لأجزاء صغيرة: 25 دقيقة تركيز وبعدها 5 دقايق راحة، وابدأ بأصعب جزء وإنت لسه فايق. وخلي الموبايل بعيد شوية 📚',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اتعلم انجليزي', 'تعلم الانجليزي', 'احسن الانجليزي', 'كلمات انجليزي')) {
      return {
        text: 'ابدأ كل يوم بـ 10 دقايق: اتعلم 5 كلمات في جمل، اسمع مقطع قصير، وكرر الجمل بصوت عالي. الاستمرار أهم من إنك تذاكر كتير مرة واحدة 🙂',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اقترح اكله', 'اكل ايه', 'اطبخ ايه', 'فكرة غدا', 'فكره غدا')) {
      return {
        text: 'لو عايز حاجة سهلة: مكرونة بصلصة طماطم وسلطة، أو شكشوكة لو عايز حاجة أسرع 😋 عندك مكونات معينة أظبط لك اقتراح عليها؟',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اعمل شاي', 'طريقه الشاي', 'ازاي اعمل الشاي')) {
      return {
        text: 'اغلي الميه، حط الشاي في الكوباية أو البراد، وصب عليه الميه وسيبه دقيقتين لتلاتة حسب ما بتحبه تقيل ولا خفيف. بالهنا ☕',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اسلق بيض', 'سلق البيض', 'مدة سلق البيض')) {
      return {
        text: 'حط البيض في ميه باردة، ولما تبدأ تغلي سيبه تقريبًا 9–12 دقيقة للصفار المتماسك، وبعدها حطه في ميه باردة شوية 🥚',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('عايز نصيحه', 'محتاج نصيحه', 'اديني نصيحه')) {
      return {
        text: 'نصيحة خفيفة: اختار خطوة صغيرة تقدر تعملها النهارده، وابدأ بيها بدل ما تستنى الظروف تبقى مثالية. تحب النصيحة تكون في الشغل ولا المذاكرة ولا تنظيم الوقت؟',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('نظم وقتي', 'تنظيم الوقت', 'مش عارف ابدأ', 'ابدأ منين')) {
      return {
        text: 'اكتب كل اللي محتاج تعمله، اختار أهم حاجة واحدة، وقسّمها لأول خطوة صغيرة تاخد 10 دقايق. لما تخلصها هتلاقي البداية بقت أسهل ✅',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('مقابلة شغل', 'انترفيو', 'مقابله عمل')) {
      return {
        text: 'قبل المقابلة، حضّر تعريف بسيط بنفسك، ومثال لموقف حلّيت فيه مشكلة، واقرأ عن المكان اللي رايح له. وخليك صريح لو حاجة مش عارفها؛ قول هتتعلمها إزاي 💼',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اكتبلي تهنئه', 'رسالة تهنئة', 'رساله تهنئه', 'اهني')) {
      return {
        text: 'ممكن تقول: «ألف مبروك، فرحتلك جدًا! تستاهل كل خير، وعقبال نجاحات وفرح أكتر دايمًا 🎉»',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('رساله اعتذار', 'رسالة اعتذار', 'اعتذر ازاي', 'اكتبلي اعتذار')) {
      return {
        text: 'ممكن تبدأ ببساطة: «أنا آسف على اللي حصل، ماكانش قصدي أزعلك. مقدّر إحساسك، ويهمني أصلّح الموضوع لو تسمحلي». والأهم تكون صادق وتسمع الطرف التاني 🤝',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('بطارية الموبايل', 'البطاريه بتخلص', 'شحن الموبايل', 'الموبايل بيسخن')) {
      return {
        text: 'جرّب تقلل سطوع الشاشة، وتقفل التطبيقات اللي مش محتاجها، وتراجع استهلاك البطارية من الإعدادات. لو الموبايل بيسخن جدًا أو البطارية منتفخة، افصله عن الشاحن وخليه عند فني موثوق 🔋',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('النت بطيء', 'الانترنت بطيء', 'الواي فاي ضعيف', 'الواي فاي فاصل')) {
      return {
        text: 'جرّب تقرّب من الراوتر، وتفصله من الكهرباء 30 ثانية وترجعه، وبعدها اختبر النت على جهاز تاني. لو المشكلة مستمرة على كل الأجهزة، كلم شركة الإنترنت 📶',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('سكرين شوت', 'لقطة شاشة', 'اصور الشاشه', 'صورة للشاشة')) {
      return {
        text: 'لو على ويندوز، اضغط Win + Shift + S وحدد الجزء اللي عايز تصوره. ولو على الموبايل، غالبًا زر التشغيل مع زر خفض الصوت بياخد لقطة شاشة 📸',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('مش فاهم', 'مش فاهمه', 'اشرحلي', 'وضحلي')) {
      return {
        text: 'ولا يهمك، ابعتلي الموضوع أو الجملة اللي مش واضحة، وأنا أحاول أبسطهالك خطوة خطوة 😊',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('حاسس اني فاشل', 'حاسه اني فاشله', 'مفيش فايده', 'مش نافع', 'مش نافعه')) {
      return {
        text: 'الإحساس ده صعب، بس مش معناه إنه حقيقة أو إنك مش قادر. خُد الموضوع خطوة خطوة، وافتكر حاجة صغيرة نجحت فيها قبل كده. ولو الإحساس مستمر أو تقيل عليك، احكي لشخص قريب بتثق فيه 🤍',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اوفر فلوس', 'ازاي اوفر', 'تنظيم المصاريف', 'ميزانيه')) {
      return {
        text: 'ابدأ بتسجيل مصاريفك أسبوعين، وبعدها قسّم دخلك لأساسيات وادخار ومصاريف مرنة. حتى مبلغ بسيط ثابت كل أسبوع أحسن من انتظار آخر الشهر 💰',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('ابدأ رياضه', 'ابدأ جيم', 'عايز اتمرن', 'ازاي اتمرن')) {
      return {
        text: 'ابدأ بحاجة خفيفة تقدر تلتزم بيها، زي مشي 15–20 دقيقة كذا مرة في الأسبوع، وزوّد بالتدريج. لو عندك حالة صحية أو ألم، اسأل مختص قبل التمرين 🏃',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اكتب ايميل', 'اكتبلي ايميل', 'صيغه ايميل', 'صيغة ايميل')) {
      return {
        text: 'صيغة بسيطة: «السلام عليكم،\nأرجو أن تكونوا بخير. بخصوص [الموضوع]، أود الاستفسار عن [طلبك].\nشكرًا لوقتكم،\n[اسمك]». ابعتلي موضوع الإيميل وأظبطهولك بصياغة أنسب ✉️',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اللابتوب بطيء', 'الكمبيوتر بطيء', 'الجهاز بطيء', 'اللابتوب تقيل')) {
      return {
        text: 'ابدأ بإعادة التشغيل، واقفل البرامج اللي مش بتستخدمها، وتأكد إن مساحة التخزين مش ممتلئة. كمان راجع البرامج اللي بتفتح مع بدء التشغيل واعمل تحديث للنظام بعد حفظ ملفاتك 💻',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('تحويل ملف pdf', 'اعمل pdf', 'احول ل pdf', 'احفظ pdf')) {
      return {
        text: 'في أغلب البرامج تقدر تختار «طباعة» ثم «Microsoft Print to PDF» أو «Save as PDF»، وبعدها تختار مكان الحفظ واسم الملف 📄',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('ازاي انضف بقعه', 'بقعة قهوة', 'بقعه قهوه', 'وقع قهوة على')) {
      return {
        text: 'لو على قماش، نشّف السائل بفوطة من غير فرك، واشطف البقعة بمياه باردة من ظهر القماش، وبعدها استخدم منظف مناسب لنوعه. جرّب المنظف على جزء مخفي الأول 🧽',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('اسألني سؤال', 'اسألني', 'نلعب لعبه', 'نلعب لعبة', 'عايز العب')) {
      return {
        text: 'يلا سؤال خفيف 😄 لو تقدر تتعلم مهارة جديدة في يوم واحد، تختار إيه؟',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('بحبك', 'انت جميل', 'انت لطيف', 'انت جامد')) {
      return {
        text: 'ده من ذوقك 😊 أنا هنا علشان أساعدك وأخلي الكلام أسهل.',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('تعبان', 'عندي وجع', 'عندي سخونيه', 'عندي حرارة', 'دواء اخد')) {
      return {
        text: 'سلامتك. مقدرش أشخّص الحالة أو أحدد دواء مناسب من الشات؛ الأفضل تسأل طبيب أو صيدلي، ولو الأعراض شديدة أو طارئة اطلب المساعدة الطبية فورًا.',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (locationQuestion && has('اداره', 'اداري', 'شبين', 'المنوفيه')) {
      return {
        text: 'مقر الإدارة في شبين الكوم، محافظة المنوفية، جمهورية مصر العربية. لو محتاج تفاصيل الوصول، كلمنا قبل الزيارة على ' + this.companyLinks.phone + '.',
        suggestions: toContact,
      };
    }

    if (locationQuestion && has('مصنع', 'انتاج', 'انتاجنا', 'وادي النطرون', 'البحيره', 'المنطقه الصناعيه')) {
      return {
        text: 'مصنع صلاله الخضراء في المنطقة الصناعية الثانية، وادي النطرون، محافظة البحيرة، مصر. مفيش خريطة أو عنوان تفصيلي منشور حاليًا؛ كلمنا على ' + this.companyLinks.phone + ' قبل الزيارة علشان نأكد لك تفاصيل الوصول.',
        suggestions: toContact,
      };
    }

    if (locationQuestion && has('الشركه', 'صلاله', 'المقر')) {
      return {
        text: 'لصلاله الخضراء موقعان: المصنع في المنطقة الصناعية الثانية، وادي النطرون، محافظة البحيرة؛ ومقر الإدارة في شبين الكوم، محافظة المنوفية. لا توجد خريطة أو تفاصيل عنوان دقيقة منشورة حاليًا، فتواصل معنا على ' + this.companyLinks.phone + ' لتحديد المكان المناسب لك.',
        suggestions: toContact,
      };
    }

    if (locationQuestion && has('مصر', 'القاهره', 'اسكندريه', 'الجيزه')) {
      return {
        text: 'مصر في شمال شرق أفريقيا، والقاهرة عاصمتها. لو تقصد مدينة أو مكان تاني، اكتب اسمه وأنا أحاول أساعدك 🌍',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (locationQuestion && has('السعوديه', 'الرياض', 'جده', 'مكه')) {
      return {
        text: 'المملكة العربية السعودية في شبه الجزيرة العربية، غرب آسيا، وعاصمتها الرياض 🇸🇦',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (locationQuestion && has('عمان', 'مسقط')) {
      return {
        text: 'سلطنة عُمان في جنوب شرق شبه الجزيرة العربية، وعاصمتها مسقط 🇴🇲',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (locationQuestion && has('فرنسا', 'باريس')) {
      return {
        text: 'فرنسا دولة في غرب أوروبا، وعاصمتها باريس 🇫🇷',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (locationQuestion && has('اليابان', 'طوكيو')) {
      return {
        text: 'اليابان دولة جزرية في شرق آسيا، وعاصمتها طوكيو 🇯🇵',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (locationQuestion) {
      return {
        text: 'تقصد مكان إيه تحديدًا؟ اكتب اسم المدينة أو المكان، وأنا أحاول أساعدك. ولو تقصد صلاله الخضراء، المصنع في وادي النطرون والإدارة في شبين الكوم 📍',
        suggestions: DEFAULT_QUESTIONS,
      };
    }

    if (has('مواعيد', 'ساعات العمل', 'مواعيد العمل', 'زيارة', 'ازور', 'ازوركم', 'ميعاد', 'استقبال')) {
      return {
        text: `يسعدنا استقبال استفسارك. مواعيد الزيارة وتفاصيل الوصول تتأكد مباشرة مع الفريق قبل التحرك؛ اتصل أو ابعت واتساب على ${this.companyLinks.phone}.`,
        suggestions: toContact,
      };
    }

    if (has('تواصل', 'رقم', 'واتساب', 'موبايل', 'تليفون', 'اتصل', 'اكلم', 'كلم', 'فيسبوك', 'انستجرام', 'سوشيال')) {
      return {
        text: `تقدر تتواصل مع فريق صلاله الخضراء بالاتصال أو واتساب على ${this.companyLinks.phone}. وتقدر تتابعنا على فيسبوك وإنستجرام من روابط الموقع. ولو حابب الفريق يتواصل معاك، اختار «اطلب تواصل الفريق».`,
        suggestions: toContact,
      };
    }

    if (has('اداره', 'مقر الاداره', 'المقر الاداري', 'شبين', 'المنوفيه')) {
      return {
        text: 'مقر الإدارة في شبين الكوم، محافظة المنوفية، جمهورية مصر العربية. لو محتاج تفاصيل الوصول أو ترتيب زيارة، تواصل معنا على ' + this.companyLinks.phone + '.',
        suggestions: [DEFAULT_QUESTIONS[1], DEFAULT_QUESTIONS[3], DEFAULT_QUESTIONS[2]],
      };
    }

    if (has('مصنع', 'وادي النطرون', 'البحيره', 'المنطقه الصناعيه')) {
      return {
        text: 'مصنع صلاله الخضراء في المنطقة الصناعية الثانية، وادي النطرون، محافظة البحيرة، مصر. لا توجد خريطة أو تفاصيل عنوان دقيقة منشورة حاليًا؛ كلمنا على ' + this.companyLinks.phone + ' قبل الزيارة لتأكيد الوصول.',
        suggestions: toContact,
      };
    }

    if (has('شحن', 'توصيل', 'توزيع', 'موزع', 'تجار', 'جمله', 'جملة', 'توريد', 'محافظه', 'محافظات')) {
      return {
        text: `للاستفسار عن التوريد أو التوزيع أو التوفر في منطقتك، تواصل مع فريق المبيعات على ${this.companyLinks.phone} واذكر المحافظة ونوع المنتج المطلوب.`,
        suggestions: toContact,
      };
    }

    if (has('منتج', 'اسمده', 'npk', 'بودره', 'سائل', 'عضوي', 'تركيبه', 'مكونات', 'جرعه', 'جرعات', 'طريقه الاستخدام', 'سعر', 'اسعار', 'ثمن')) {
      return {
        text: `تفاصيل المنتجات والأسعار والاستخدام بتتحدد حسب التركيبة والمحصول، ولسه بيانات المنتجات بتتجهز للنشر على الموقع. ابعت للفريق اسم المنتج أو صورة العبوة ونوع المحصول على واتساب ${this.companyLinks.phone} علشان يردوا عليك بمعلومة دقيقة.`,
        suggestions: [DEFAULT_QUESTIONS[0], DEFAULT_QUESTIONS[1], DEFAULT_QUESTIONS[3]],
      };
    }

    if (has('جوده', 'ضمان', 'مراقبه', 'معايير', 'تصنيع', 'خطوط انتاج', 'جودة')) {
      return {
        text: 'تهتم صلاله الخضراء بجودة التصنيع وتطوير منتجاتها، وذكرت الشركة أن منتجاتها صُنعت بخطوط إنتاج حديثة. لو عندك سؤال عن مواصفة أو شهادة لمنتج بعينه، ابعت اسم المنتج للفريق على ' + this.companyLinks.phone + ' للتأكيد.',
        suggestions: [DEFAULT_QUESTIONS[2], DEFAULT_QUESTIONS[3], DEFAULT_QUESTIONS[0]],
      };
    }

    if (has('بحث', 'اكاديميه', 'الطحالب', 'براءه', 'اختراع', 'تجارب', 'تعاون', 'علمي')) {
      return {
        text: 'للشركة تجربة في البحث بتكنولوجيا الطحالب البحرية للتسميد الزراعي، بالتعاون مع أكاديمية البحث العلمي، وشملت تجارب حقلية وتسويقية. وذكرت الشركة حصولها على براءة اختراع في هذا المجال.',
        suggestions: [DEFAULT_QUESTIONS[0], DEFAULT_QUESTIONS[2], DEFAULT_QUESTIONS[3]],
      };
    }

    if (has('معرض', 'معارض', 'مؤتمر', 'مؤتمرات', 'روما', 'اجري اكسبو', 'الابتكار', 'مشاركه')) {
      return {
        text: 'شاركت صلاله الخضراء في معرض القاهرة الدولي للابتكار، ومعرض أجري إكسبو، ومعرض ومؤتمر دولي في روما بإيطاليا.',
        suggestions: [DEFAULT_QUESTIONS[0], DEFAULT_QUESTIONS[2], DEFAULT_QUESTIONS[3]],
      };
    }

    if (has('عمان', 'سلطنه', 'زاويه المربع', 'المربع الذهبي')) {
      return {
        text: 'في 2023 تجددت هوية الشركة باسم صلاله الخضراء للأسمدة، بالتعاون مع زاوية المربع الذهبي للمشاريع المثالية في سلطنة عُمان.',
        suggestions: [DEFAULT_QUESTIONS[0], DEFAULT_QUESTIONS[1], DEFAULT_QUESTIONS[3]],
      };
    }

    if (has('وظيفه', 'وظائف', 'توظيف', 'تقديم', 'شغل', 'عمل عندكم')) {
      return {
        text: `للاستفسار عن فرص العمل أو إرسال طلب توظيف، تواصل مباشرة مع الشركة على ${this.companyLinks.phone}، وسيوجهك الفريق للشخص المختص.`,
        suggestions: toContact,
      };
    }

    if (has('شكوي', 'شكوى', 'مشكله', 'مشكلة', 'اقتراح', 'خدمه العملاء', 'خدمة العملاء', 'دعم فني')) {
      return {
        text: `نقدر ملاحظتك. ابعت تفاصيل المشكلة واسم المنتج ورقم التشغيلة إن وجد لفريق صلاله الخضراء على واتساب ${this.companyLinks.phone} علشان يراجعوها معاك.`,
        suggestions: toContact,
      };
    }

    if (has('رؤيه', 'رساله الشركه', 'هدف الشركه', 'شعار', 'على قدر حلمك')) {
      return {
        text: 'تعبر صلاله الخضراء عن هويتها بعبارة «رواية زراعية بتكنولوجيا الأسمدة»، وبفكرة أن على قدر الحلم تتسع الأرض؛ مع اهتمام بالبحث والتجربة والتطوير في مجال الأسمدة.',
        suggestions: [DEFAULT_QUESTIONS[0], DEFAULT_QUESTIONS[2], DEFAULT_QUESTIONS[3]],
      };
    }

    if (has('الشركه', 'عرفني', 'نبذه', 'من انتم', 'بتعملوا ايه', 'مجالكم', 'نشاطكم', 'صلاله')) {
      return {
        text: 'صلاله الخضراء شركة ومصنع للأسمدة. بدأت رحلتها في 2010، وتجددت هويتها باسم صلاله الخضراء للأسمدة في 2023. وتهتم بتطوير تكنولوجيا الأسمدة والبحث والتجارب الحقلية.',
        suggestions: [DEFAULT_QUESTIONS[1], DEFAULT_QUESTIONS[2], DEFAULT_QUESTIONS[3]],
      };
    }

    return {
      text: `مش عندي إجابة مؤكدة عن السؤال ده حاليًا، ومش هخمن لك معلومة. أقدر أرد على أسئلة عامة بسيطة كمان، بس معرفتي هنا محددة. جرّب توضّح سؤالك أو اسألني عن الشركة ومواقعها ومنتجاتها، أو كلم فريق صلاله الخضراء على ${this.companyLinks.phone}.`,
      suggestions: [DEFAULT_QUESTIONS[0], DEFAULT_QUESTIONS[1], DEFAULT_QUESTIONS[2], DEFAULT_QUESTIONS[3]],
    };
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - '٠'.charCodeAt(0)))
      .trim();
  }

  private scrollToLatest(): void {
    requestAnimationFrame(() => {
      const element = this.messageList()?.nativeElement;
      if (element) element.scrollTop = element.scrollHeight;
    });
  }
}
