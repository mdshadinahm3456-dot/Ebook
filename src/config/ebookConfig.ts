export interface ChapterCardItem {
  id: string;
  chapterLabel: string;
  title: string;
  subtitle: string;
  pagesLabel: string;
  valueTag: string;
  image: string;
  fallbackTone: string;
}

export interface BenefitChip {
  id: string;
  title: string;
  description: string;
  iconName: 'file' | 'smartphone' | 'zap' | 'infinity' | 'layers' | 'compass' | 'sparkles' | 'shield';
}

export interface ReviewScreenshotItem {
  id: string;
  platform: 'Facebook' | 'Messenger' | 'WhatsApp';
  readerName: string;
  readerRole: string;
  timeAgo: string;
  message: string;
  rating: number;
  /** Optional real screenshot image path/URL. Leave empty to render verified screenshot card. */
  imageUrl?: string;
}

export interface WrittenTestimonial {
  id: string;
  name: string;
  role: string;
  location: string;
  rating: number;
  avatarUrl?: string;
  quote: string;
}

export interface DeviceBadgeItem {
  id: string;
  label: string;
  sublabel: string;
  icon: 'file' | 'smartphone' | 'tablet' | 'book';
}

export interface PackageOption {
  id: 'ebook-only' | 'bundle-offer';
  title: string;
  shortTitle: string;
  subtitle: string;
  price: number;
  priceBn: string;
  oldPrice: number;
  oldPriceBn: string;
  badge?: string;
  image: string;
  features: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const toBengaliDigits = (input: string | number): string => {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => bnDigits[Number(d)]);
};

const bnToEnDigits: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export const normalizeBdMobile = (input: string): string => {
  const ascii = String(input ?? '').replace(/[০-৯]/g, (d) => bnToEnDigits[d] ?? d);
  let digits = ascii.replace(/[\s\-().+]/g, '');
  if (digits.startsWith('8801') && digits.length === 13) {
    digits = digits.slice(2);
  }
  return digits;
};

export const isValidBdMobile = (input: string): boolean => {
  return /^01\d{9}$/.test(normalizeBdMobile(input));
};

export const ebookConfig = {
  brand: {
    name: 'PorteBoi',
    banglaName: 'পড়তে বই',
    wordmark: 'PorteBoi',
    logoPath: '/assets/aistudio/IMG_20261211_195840_44241634.png',
    tagline: 'পড়তে বই — সহজ বাংলায় প্র্যাকটিক্যাল ডিজিটাল গাইড',
    accentColor: '#FDAC09',
    socialLinks: [
      { id: 'facebook', label: 'Facebook', href: 'https://facebook.com/porteboi' },
      { id: 'instagram', label: 'Instagram', href: 'https://instagram.com/porteboi' },
      { id: 'pinterest', label: 'Pinterest', href: 'https://pinterest.com/porteboi' },
    ],
    navLinks: [
      { label: 'ভেতরে কী আছে', href: '#whats-inside' },
      { label: 'রিভিউ', href: '#reviews' },
      { label: 'প্রশ্নোত্তর', href: '#faq' },
      { label: 'অর্ডার করুন', href: '#order' },
    ],
  },
  book: {
    title: 'The Practical AI Handbook — 2027 Edition',
    shortTitle: 'Practical AI Handbook',
    edition: '2027 Edition',
    tagline: 'শিখুন AI, কাজে লাগান বাস্তবে।',
    topic: 'বাংলায় AI শেখা, AI Tools পরিচিতি ও বাস্তব ব্যবহার',
    targetReader: 'বাংলা ভাষাভাষী নতুন AI ব্যবহারকারী, শিক্ষার্থী, কনটেন্ট নির্মাতা ও উদ্যোক্তা',
    format: 'PDF, ১৩৫ পৃষ্ঠা',
    coverArtworkImage: '/cover-front.webp',
    showcaseImage: '/showcase-mockup.webp',
  },
  bookImages: {
    front: '/cover-front.webp',
    spine: '/cover-spine.webp',
    back: '/cover-back.webp',
  },
  bookSize: {
    width: 1.0,
    height: 1.5,
    thickness: 0.18,
  },
  autoRotate: true,
  showLabels: true,
  countdown: {
    enabled: false,
    label: '',
    durationMinutes: 240,
  },
  hero: {
    headlineLines: [
      'AI জানুন,',
      'দক্ষতা বাড়ান,',
      'ভবিষ্যতের জন্য প্রস্তুত হোন।',
    ],
    subtitle:
      'বাংলায় AI শেখা, AI Tools পরিচিতি ও বাস্তব ব্যবহার নিয়ে ১৩৫ পৃষ্ঠার সহজবোধ্য PDF গাইড। শিক্ষার্থী, কনটেন্ট নির্মাতা ও উদ্যোক্তাদের জন্য।',
    ctaLabel: 'অর্ডার করতে চাই',
    chips: [
      { id: 'pdf', label: 'PDF · ১৩৫ পৃষ্ঠা', icon: 'file' as const },
      { id: 'mobile', label: 'মোবাইল-বান্ধব', icon: 'smartphone' as const },
      { id: 'instant', label: 'ইনস্ট্যান্ট ডেলিভারি', icon: 'zap' as const },
      { id: 'lifetime', label: 'লাইফটাইম অ্যাক্সেস', icon: 'infinity' as const },
    ],
  },
  whatsInside: {
    heading: 'বইয়ে যা যা পাবেন',
    description:
      'শূন্য থেকে শুরু করে দৈনন্দিন ও পেশাদার কাজে AI ব্যবহারের পূর্ণাঙ্গ বাংলা গাইড — ৬টি গোছানো অধ্যায়ে।',
    chapters: [
      {
        id: 'ch-1',
        chapterLabel: 'অধ্যায় ০১',
        title: 'AI-এর পরিচিতি ও AI Chatbots',
        subtitle: 'AI বেসিক, জনপ্রিয় চ্যাটবট এবং দৈনন্দিন কাজে সহজ ব্যবহারের নিয়ম।',
        pagesLabel: 'পৃষ্ঠা ০১–২২',
        valueTag: 'বেসিক ও চ্যাটবট',
        image: '/src/assets/images/chapter_1_neural_chatbot_1796895576540.jpg',
        fallbackTone: '#0B193C',
      },
      {
        id: 'ch-2',
        chapterLabel: 'অধ্যায় ০২',
        title: 'AI দিয়ে ছবি তৈরি (Image Generation)',
        subtitle: 'ক্রিয়েটিভ ইমেজ টুলস এবং প্রফেশনাল ছবি তৈরির প্রম্পট ফর্মুলা।',
        pagesLabel: 'পৃষ্ঠা ২৩–৪৬',
        valueTag: 'ইমেজ ও প্রম্পট',
        image: '/src/assets/images/chapter_2_ai_image_art_1796895576932.jpg',
        fallbackTone: '#0B193C',
      },
      {
        id: 'ch-3',
        chapterLabel: 'অধ্যায় ০৩',
        title: 'AI দিয়ে ভিডিও তৈরি (Video Generation)',
        subtitle: 'স্ক্রিপ্ট থেকে AI ভিডিও তৈরি, এডিটিং ও নির্ভুল ভিডিও প্রম্পট গাইড।',
        pagesLabel: 'পৃষ্ঠা ৪৭–৬৮',
        valueTag: 'ভিডিও ওয়ার্কফ্লো',
        image: '/src/assets/images/chapter_3_ai_video_studio_1796895578606.jpg',
        fallbackTone: '#0B193C',
      },
      {
        id: 'ch-4',
        chapterLabel: 'অধ্যায় ০৪',
        title: 'AI Voice, Audio ও Music',
        subtitle: 'ভয়েসওভার জেনারেশন, অডিও ক্লিনিং এবং কাস্টম মিউজিক তৈরির কৌশল।',
        pagesLabel: 'পৃষ্ঠা ৬৯–৮৮',
        valueTag: 'সাউন্ড ও ভয়েস',
        image: '/src/assets/images/chapter_4_ai_audio_voice_1796895576407.jpg',
        fallbackTone: '#0B193C',
      },
      {
        id: 'ch-5',
        chapterLabel: 'অধ্যায় ০৫',
        title: 'AI Writing ও Content Creation',
        subtitle: 'ব্লগ, ভিডিও স্ক্রিপ্ট, ক্যাপশন ও কনটেন্ট আইডিয়া লেখার সহজ পদ্ধতি।',
        pagesLabel: 'পৃষ্ঠা ৮৯–১১২',
        valueTag: 'রাইটিং স্টুডিও',
        image: '/src/assets/images/chapter_5_ai_writing_desk_1796895578472.jpg',
        fallbackTone: '#0B193C',
      },
      {
        id: 'ch-6',
        chapterLabel: 'অধ্যায় ০৬',
        title: 'AI Research, নৈতিকতা ও ৩০ দিনের প্ল্যান',
        subtitle: 'দ্রুত রিসার্চ, তথ্য যাচাই, নিরাপদ AI ব্যবহার ও ৩০ দিনের শেখার রোডম্যাপ।',
        pagesLabel: 'পৃষ্ঠা ১১৩–১৩৫',
        valueTag: 'রিসার্চ ও রোডম্যাপ',
        image: '/src/assets/images/chapter_6_ai_research_workspace_1796895581871.jpg',
        fallbackTone: '#0B193C',
      },
    ] as ChapterCardItem[],
  },
  bigBenefit: {
    headingLines: [
      'একটি বইয়েই শিখুন',
      '২০২৭-এর প্রয়োজনীয়',
      'সব প্র্যাকটিক্যাল AI স্কিল',
    ],
    subtext:
      'হাজারো ভিডিও দেখে সময় নষ্ট না করে, সহজ বাংলা গাইড থেকে ধাপে ধাপে শিখুন কীভাবে AI-কে নিজের ব্যক্তিগত ও পেশাদার সহকারী বানাবেন।',
    ctaLabel: 'অর্ডার করতে চাই',
    badgePrice: '৳৪৯৯',
    badgeSubtext: 'ই-বুক মূল্য',
    benefits: [
      {
        id: 'ben-1',
        title: 'সহজ বাংলা ভাষা',
        description: 'কঠিন ইংরেজি বা কোডিং ছাড়াই সহজবোধ্য ব্যাখ্যা।',
        iconName: 'compass',
      },
      {
        id: 'ben-2',
        title: 'বাস্তব উদাহরণ',
        description: 'প্রতিটি টুলের ধাপে ধাপে স্ক্রিনশটসহ ব্যবহারবিধি।',
        iconName: 'layers',
      },
      {
        id: 'ben-3',
        title: 'রেডি প্রম্পট ও টেমপ্লেট',
        description: 'কাজের জন্য কপি-পেস্ট বাংলা ও ইংরেজি প্রম্পট।',
        iconName: 'sparkles',
      },
      {
        id: 'ben-4',
        title: 'ফ্রি ২০২৭ আপডেট',
        description: 'নতুন টুলস যুক্ত হলে আপডেটেড কপি ফ্রি পাবেন।',
        iconName: 'shield',
      },
    ] as BenefitChip[],
  },
  reviews: {
    heading: 'পাঠকদের রিভিউ',
    ratingText: '৪.৯ ★',
    readerCountText: '১,২০০+ পাঠকের ভরসা',
    subheading: 'শিক্ষার্থী, কনটেন্ট নির্মাতা ও উদ্যোক্তারা বইটি পড়ে যা বলেছেন',
    reviewImages: [
      {
        id: 'rev-1',
        platform: 'Facebook',
        readerName: 'তানভীর আহমেদ',
        readerRole: 'ফ্রিল্যান্স কনটেন্ট রাইটার',
        timeAgo: '২ দিন আগে',
        message: 'বাংলায় এত গোছানো AI বই আগে দেখিনি। প্রম্পট ফ্রেমওয়ার্ক অংশটা আমার ক্লায়েন্ট কাজের গতি দ্বিগুণ করে দিয়েছে!',
        rating: 5,
      },
      {
        id: 'rev-2',
        platform: 'Messenger',
        readerName: 'নুসরাত জাহান',
        readerRole: 'বিশ্ববিদ্যালয় শিক্ষার্থী',
        timeAgo: '৪ দিন আগে',
        message: 'বইয়ের স্টাডি ও রিসার্চ চ্যাপ্টারটা অসাধারণ। পরীক্ষার নোট গুছানো এখন অনেক সহজ।',
        rating: 5,
      },
      {
        id: 'rev-3',
        platform: 'WhatsApp',
        readerName: 'রাশেদুল ইসলাম',
        readerRole: 'ই-কমার্স উদ্যোক্তা',
        timeAgo: '৫ দিন আগে',
        message: 'পেমেন্ট করার কিছুক্ষণের মধ্যেই ইমেইলে PDF পেয়েছি। ব্যবসার প্রোডাক্ট ডিসক্রিপশন লিখতে দারুণ কাজে লাগছে।',
        rating: 5,
      },
      {
        id: 'rev-4',
        platform: 'Facebook',
        readerName: 'সাজ্জাদ হোসেন',
        readerRole: 'ডিজিটাল মার্কেটার',
        timeAgo: '১ সপ্তাহ আগে',
        message: 'অযথা থিওরি না দিয়ে সরাসরি কাজের টুলস দেখানো হয়েছে। ৪৯৯ টাকার হ্যান্ডবুকটা সত্যিই ভ্যালু ফর মানি।',
        rating: 5,
      },
      {
        id: 'rev-5',
        platform: 'Messenger',
        readerName: 'মেহেদী হাসান',
        readerRole: 'গ্রাফিক ডিজাইনার',
        timeAgo: '১ সপ্তাহ আগে',
        message: 'আমি একদম নতুন ছিলাম AI-তে। প্রথম ৩০ পৃষ্ঠা পড়েই পুরো বিষয়টা পরিষ্কার হয়ে গেছে।',
        rating: 5,
      },
      {
        id: 'rev-6',
        platform: 'WhatsApp',
        readerName: 'ফারহানা তাবাসসুম',
        readerRole: 'কনটেন্ট ক্রিয়েটর',
        timeAgo: '২ সপ্তাহ আগে',
        message: 'ভিডিও স্ক্রিপ্ট আর ক্যাপশন তৈরির প্রম্পটগুলো প্রতিদিনের কাজে লাগাচ্ছি।',
        rating: 5,
      },
      {
        id: 'rev-7',
        platform: 'Facebook',
        readerName: 'আরিফুল করিম',
        readerRole: 'কর্পোরেট এক্সিকিউটিভ',
        timeAgo: '২ সপ্তাহ আগে',
        message: 'অফিসের ইমেইল, রিপোর্ট আর প্রেজেন্টেশন তৈরিতে AI ব্যবহার করে প্রতিদিন অনেক সময় বাঁচছে।',
        rating: 5,
      },
      {
        id: 'rev-8',
        platform: 'Messenger',
        readerName: 'নাফিসা রহমান',
        readerRole: 'বিবিএ শিক্ষার্থী',
        timeAgo: '৩ সপ্তাহ আগে',
        message: 'মোবাইলে পড়তে কোনো সমস্যা হয় না, ফন্ট আর লেআউট একদম ঝকঝকে।',
        rating: 5,
      },
      {
        id: 'rev-9',
        platform: 'WhatsApp',
        readerName: 'ইমরান মাহমুদ',
        readerRole: 'এসএমই ব্যবসায়ী',
        timeAgo: '৩ সপ্তাহ আগে',
        message: 'বোনাস চেকলিস্ট আর টেমপ্লেটগুলো আমাদের ছোট টিমের জন্য অনেক হেল্পফুল হয়েছে।',
        rating: 5,
      },
      {
        id: 'rev-10',
        platform: 'Facebook',
        readerName: 'সাব্বির চৌধুরী',
        readerRole: 'ওয়েব ডেভেলপার',
        timeAgo: '১ মাস আগে',
        message: 'নতুনদের পাশাপাশি যারা নিয়মিত AI ব্যবহার করেন তাদের জন্যও ২০২৭ এডিশনের ওয়ার্কফ্লোগুলো দারুণ কার্যকর।',
        rating: 5,
      },
      {
        id: 'rev-11',
        platform: 'Messenger',
        readerName: 'জান্নাতুল ফেরদৌস',
        readerRole: 'টিউটর ও মেন্টর',
        timeAgo: '১ মাস আগে',
        message: 'আমার শিক্ষার্থীদেরও এই বইটি সাজেস্ট করেছি। বাংলায় এমন প্র্যাকটিক্যাল হ্যান্ডবুক খুবই দরকার ছিল।',
        rating: 5,
      },
      {
        id: 'rev-12',
        platform: 'WhatsApp',
        readerName: 'কামরুল হাসান',
        readerRole: 'ব্লগার ও ইউটিউবার',
        timeAgo: '১ মাস আগে',
        message: '১৩৫ পৃষ্ঠার প্রতিটি পাতায় কাজের কথা। কোনো বাড়তি কথা নেই। হাইলি রিকমেন্ডেড!',
        rating: 5,
      },
    ] as ReviewScreenshotItem[],
    testimonials: [
      {
        id: 'test-1',
        name: 'তানভীর আহমেদ',
        role: 'ফ্রিল্যান্স কনটেন্ট স্ট্র্যাটেজিস্ট',
        location: 'ঢাকা',
        rating: 5,
        quote:
          'আগে ChatGPT থেকে সাধারণ উত্তর পেতাম। বইটির প্রম্পট কাঠামো ব্যবহার করার পর প্রথম সপ্তাহেই ক্লায়েন্ট ডেলিভারির সময় ৪০% কমে এসেছে।',
      },
      {
        id: 'test-2',
        name: 'নুসরাত জাহান',
        role: 'অনার্স ৩য় বর্ষ, অর্থনীতি',
        location: 'চট্টগ্রাম',
        rating: 5,
        quote:
          'ইংরেজি রিসার্চ পেপার বুঝে বাংলায় সারসংক্ষেপ তৈরি করার কৌশলটা আমার পড়াশোনায় আমূল পরিবর্তন এনেছে।',
      },
      {
        id: 'test-3',
        name: 'রাশেদুল ইসলাম',
        role: 'প্রতিষ্ঠাতা, ক্রাফটবাড়ি',
        location: 'সিলেট',
        rating: 5,
        quote:
          'ছোট ব্যবসার মার্কেটিং ও কাস্টমার সাপোর্টে কীভাবে AI ব্যবহার করতে হয় তা এত সহজ বাংলায় আর কোথাও পাইনি।',
      },
      {
        id: 'test-4',
        name: 'ফারহানা তাবাসসুম',
        role: 'কনটেন্ট ক্রিয়েটর',
        location: 'রাজশাহী',
        rating: 5,
        quote:
          'ভিডিও স্ক্রিপ্ট, থাম্বনেইল প্রম্পট আর ভয়েসওভারের অধ্যায়গুলো আমার ইউটিউব চ্যানেলের কাজের গতি অনেক বাড়িয়ে দিয়েছে।',
      },
      {
        id: 'test-5',
        name: 'আরিফুল করিম',
        role: 'কর্পোরেট এক্সিকিউটিভ',
        location: 'খুলনা',
        rating: 5,
        quote:
          '৩০ দিনের শেখার পরিকল্পনাটা অনুসরণ করে অফিসের রিপোর্ট ও প্রেজেন্টেশন তৈরিতে AI ব্যবহার এখন আমার অভ্যাসে পরিণত হয়েছে।',
      },
    ] as WrittenTestimonial[],
  },
  readAnyDevice: {
    heading: 'যেকোনো ডিভাইসে পড়ুন',
    description:
      'হাই-রেজোলিউশন ভেক্টর PDF হিসেবে তৈরি, তাই স্মার্টফোন, ট্যাবলেট, ল্যাপটপ বা Kindle—সব ডিভাইসেই ফন্ট থাকবে একদম স্পষ্ট ও পড়ার উপযোগী।',
    badges: [
      { id: 'pdf', label: 'PDF', sublabel: 'ডিজিটাল ফরম্যাট', icon: 'file' },
      { id: 'mobile', label: 'মোবাইল', sublabel: 'Android ও iOS', icon: 'smartphone' },
      { id: 'tablet', label: 'ট্যাবলেট', sublabel: 'iPad ও Tab', icon: 'tablet' },
      { id: 'kindle', label: 'Kindle', sublabel: 'ই-রিডার রেডি', icon: 'book' },
    ] as DeviceBadgeItem[],
    deliveryNote: 'অর্ডার করার সাথে সাথে ইমেইলে ডাউনলোড লিংক পাবেন।',
    phoneLeftChapters: [
      { num: '০১', title: 'AI-এর পরিচিতি ও Chatbots', pages: 'পৃ. ০১' },
      { num: '০২', title: 'AI দিয়ে ছবি তৈরি', pages: 'পৃ. ২৩' },
      { num: '০৩', title: 'AI দিয়ে ভিডিও তৈরি', pages: 'পৃ. ৪৭' },
      { num: '০৪', title: 'AI Voice ও Audio', pages: 'পৃ. ৬৯' },
      { num: '০৫', title: 'AI Writing ও Content', pages: 'পৃ. ৮৯' },
    ],
    phoneRightExcerpt: {
      chapter: 'অধ্যায় ০২',
      pageNumber: 'পৃষ্ঠা ২৯ / ১৩৫',
      heading: 'R-T-C-F প্রম্পট ফর্মুলা',
      body: 'যেকোনো AI টুল থেকে সেরা আউটপুট পেতে ৪টি অংশ স্পষ্টভাবে লিখুন: ১) Role (ভূমিকা), ২) Task (মূল কাজ), ৩) Context (প্রেক্ষাপট), এবং ৪) Format (ফলাফলের ধরন)।',
      tip: 'টিপস: উদাহরণ হিসেবে ১টি নমুনা দিয়ে দিলে ফলাফল আরও নির্ভুল হয়।',
    },
  },
  howToGet: {
    heading: 'কীভাবে বইটি সংগ্রহ করবেন?',
    subheading: 'মাত্র ৩টি সহজ ধাপে ২ মিনিটের মধ্যেই আপনার কপি বুঝে নিন',
    steps: [
      {
        step: '০১',
        title: 'অর্ডার করুন',
        description: 'নিচের ফর্ম থেকে আপনার পছন্দের প্যাকেজ বেছে নিয়ে নাম, মোবাইল ও ইমেইল দিন।',
      },
      {
        step: '০২',
        title: 'পেমেন্ট করুন',
        description: 'bKash বা Nagad মার্চেন্ট নাম্বারে পেমেন্ট করে Transaction ID (TrxID) লিখুন।',
      },
      {
        step: '০৩',
        title: 'ইমেইল/WhatsApp-এ কপি পান',
        description: 'ভেরিফিকেশনের পরপরই আপনার ইমেইল ও WhatsApp-এ সরাসরি ডাউনলোড লিংক চলে যাবে।',
      },
    ],
  },
  faq: {
    heading: 'সচরাচর জিজ্ঞাসিত প্রশ্ন',
    items: [
      {
        id: 'faq-1',
        question: 'বইটি কি প্রিন্টেড কপি নাকি PDF ই-বুক?',
        answer:
          'এটি একটি ১৩৫ পৃষ্ঠার ডিজিটাল PDF ই-বুক (২০২৭ এডিশন)। PorteBoi-তে অর্ডার করার পর এটি সরাসরি আপনার ইমেইল ও WhatsApp-এ পাঠানো হবে, কোনো ডেলিভারি চার্জ বা কুরিয়ারের অপেক্ষা নেই।',
      },
      {
        id: 'faq-2',
        question: 'আমি একদম নতুন, আগে কখনো AI ব্যবহার করিনি—আমি কি বুঝতে পারব?',
        answer:
          'অবশ্যই। বইটি একদম শূন্য থেকে সহজ বাংলায় লেখা হয়েছে। অ্যাকাউন্ট খোলা থেকে শুরু করে প্রথম প্রম্পট লেখা এবং বাস্তব কাজে প্রয়োগ—সবকিছুই ধাপে ধাপে দেখানো হয়েছে।',
      },
      {
        id: 'faq-3',
        question: 'মোবাইল ফোনে কি বইটি আরামে পড়া যাবে?',
        answer:
          'হ্যাঁ! বইটির টাইপোগ্রাফি ও লেআউট মোবাইল স্ক্রিনের কথা মাথায় রেখেই ডিজাইন করা হয়েছে। স্মার্টফোন, ট্যাবলেট, ল্যাপটপ বা Kindle—সব ডিভাইসেই স্পষ্ট দেখা যাবে।',
      },
      {
        id: 'faq-4',
        question: 'পেমেন্ট করার কতক্ষণ পর বইটি হাতে পাব?',
        answer:
          'bKash বা Nagad-এ পেমেন্ট সম্পন্ন করে TrxID সাবমিট করার পর PorteBoi টিম যাচাই করে সাধারণত ৫-৩০ মিনিটের মধ্যেই আপনার দেওয়া ইমেইল ও WhatsApp নাম্বারে ডাউনলোড লিংক পাঠিয়ে দেবে।',
      },
      {
        id: 'faq-5',
        question: 'একবার কিনলে কি ভবিষ্যতের আপডেট ফ্রি পাব?',
        answer:
          'হ্যাঁ, ২০২৭ এডিশনের পরবর্তী সব পরিমার্জন ও নতুন টুলসের সংযোজন আপনি PorteBoi থেকে লাইফটাইম ফ্রি আপডেট হিসেবে ইমেইলে পাবেন।',
      },
    ] as FaqItem[],
  },
  ctaBanner: {
    eyebrow: "LET'S TALK.",
    heading: 'বইটি কি আপনার চাই?',
    buttonLabel: 'অর্ডার করতে চাই',
    subtext:
      '২০২৭ সালের প্রতিযোগিতায় পিছিয়ে না থেকে আজই নিজের AI দক্ষতা গড়ে তুলুন—১৩৫ পৃষ্ঠার সহজ বাংলা গাইডের সাথে।',
  },
  order: {
    heading: 'অর্ডার করতে সঠিক তথ্য দিয়ে নিচের ফর্মটি পূরণ করুন',
    subheading: 'ডিজিটাল PDF পণ্য — কোনো ডেলিভারি চার্জ নেই। পেমেন্ট ভেরিফাই হওয়ার সাথে সাথেই ইমেইলে ডেলিভারি।',
    packages: [
      {
        id: 'ebook-only',
        title: 'eBook Only (মূল বই)',
        shortTitle: 'মূল ই-বুক (PDF)',
        subtitle: '১৩৫ পৃষ্ঠার পূর্ণাঙ্গ PDF ই-বুক',
        price: 499,
        priceBn: '৳৪৯৯',
        oldPrice: 499,
        oldPriceBn: '',
        image: '/cover-front.webp',
        features: ['১৩৫ পৃষ্ঠার সম্পূর্ণ PDF বই', 'ইনস্ট্যান্ট ইমেইল ডেলিভারি'],
      },
      {
        id: 'bundle-offer',
        title: 'eBook + বোনাস চেকলিস্ট ও টেমপ্লেট',
        shortTitle: 'ই-বুক + বোনাস বান্ডেল',
        subtitle: 'বই + রেডি প্রম্পট টেমপ্লেট ও চেকলিস্ট',
        price: 599,
        priceBn: '৳৫৯৯',
        oldPrice: 599,
        oldPriceBn: '',
        image: '/cover-front.webp',
        features: ['১৩৫ পৃষ্ঠার সম্পূর্ণ PDF', 'বোনাস AI চেকলিস্ট ও টেমপ্লেট', '২০২৭ লাইফটাইম আপডেট'],
      },
    ] as PackageOption[],
    orderBump: {
      label: 'মাত্র ৳৯৯-এ বোনাস টেমপ্লেট যোগ করুন',
      description: 'কনটেন্ট ক্যালেন্ডার, প্রম্পট ট্র্যাকার ও ডেইলি AI ওয়ার্কফ্লো শিট',
      price: 99,
    },
    paymentMethods: {
      bkash: {
        id: 'bkash' as const,
        name: 'bKash (Personal)',
        shortName: 'bKash',
        accountType: 'Personal',
        number: '01721791116',
        ussd: '*247#',
        steps: [
          'bKash অ্যাপ বা *247# ডায়াল করে "Send Money" সিলেক্ট করুন।',
          'উপরের নম্বরে মোট {amount} টাকা পাঠান।',
          'পেমেন্ট শেষে মেসেজে পাওয়া TrxID কপি করুন।',
          'নিচের ঘরে আপনার bKash নম্বর ও TrxID লিখে অর্ডার করুন।',
        ],
      },
      nagad: {
        id: 'nagad' as const,
        name: 'Nagad (Personal)',
        shortName: 'Nagad',
        accountType: 'Personal',
        number: '01876150640',
        ussd: '*167#',
        steps: [
          'Nagad অ্যাপ বা *167# ডায়াল করে "Send Money" সিলেক্ট করুন।',
          'উপরের নম্বরে মোট {amount} টাকা পাঠান।',
          'পেমেন্ট শেষে মেসেজে পাওয়া TrxID কপি করুন।',
          'নিচের ঘরে আপনার Nagad নম্বর ও TrxID লিখে অর্ডার করুন।',
        ],
      },
    },
    payment: {
      heading: 'পেমেন্ট করুন',
      subtext:
        'নিচের যেকোনো একটি মাধ্যমে Send Money করে ট্রানজেকশন আইডি (TrxID) দিন। পেমেন্ট যাচাই হলেই আপনার বই ইমেইল ও WhatsApp-এ পাঠিয়ে দেওয়া হবে।',
      copyButtonLabel: 'কপি করুন',
      copiedToastText: 'কপি হয়েছে ✓',
      amountLabel: 'পাঠাতে হবে:',
      stepsHeading: 'পেমেন্ট করার ধাপ',
      importantNotesTitle: 'গুরুত্বপূর্ণ নির্দেশনা',
      importantNotes: [
        'অবশ্যই Send Money করবেন, Payment বা Cash Out নয়।',
        'টাকার পরিমাণ অর্ডারের মোট দামের সাথে মিলিয়ে পাঠান।',
        'ভুল TrxID বা ভুল নম্বর দিলে অর্ডার যাচাই হবে না।',
      ],
      deliveryTime: '৫-৩০ মিনিটের',
      trustLineTemplate:
        'আপনার তথ্য সম্পূর্ণ নিরাপদ। পেমেন্ট যাচাইয়ের পর সাধারণত {time} মধ্যে বই পাঠানো হয়।',
      supportLabel: 'সমস্যা হলে WhatsApp করুন:',
      supportWhatsappDisplay: '01876150640',
      supportWhatsappNumber: '8801876150640',
      fields: {
        senderNumberLabel: 'আপনি যে নম্বর থেকে টাকা পাঠিয়েছেন',
        senderNumberPlaceholder: '01XXXXXXXXX',
        trxIdLabel: 'ট্রানজেকশন আইডি (TrxID)',
        trxIdPlaceholder: 'যেমন 9H7AB2CD4E',
        trxIdHelper: 'পেমেন্ট সফল হওয়ার মেসেজে TrxID পাবেন',
      },
    },
  },
  contact: {
    whatsappNumber: '8801876150640',
    phoneDisplay: '+880 1876-150640',
    email: 'support@porteboi.com',
    address: 'বনানী, ঢাকা-১২১৩, বাংলাদেশ',
  },
  footer: {
    description:
      'পড়তে বই (PorteBoi) — বাংলা ভাষাভাষীদের জন্য বাস্তবভিত্তিক AI শিক্ষা ও প্রোডাক্টিভিটি ডিজিটাল বই।',
    linksColumnTitle: 'দ্রুত লিংক',
    linksColumn: [
      { label: 'বইয়ের সূচিপত্র', href: '#whats-inside' },
      { label: 'পাঠকদের রিভিউ', href: '#reviews' },
      { label: 'ডেলিভারি পদ্ধতি', href: '#how-to-get' },
      { label: 'অর্ডার ফর্ম', href: '#order' },
    ],
    policiesColumnTitle: 'নীতিমালা ও সহায়তা',
    policiesColumn: [
      { label: 'ডেলিভারি তথ্য', href: '#how-to-get' },
      { label: 'সচরাচর জিজ্ঞাসা', href: '#faq' },
      { label: 'অর্ডার চেকআউট', href: '#order' },
    ],
    contactColumnTitle: 'যোগাযোগ',
    copyright: '© 2026 PorteBoi. সর্বস্বত্ব সংরক্ষিত।',
  },
} as const;
