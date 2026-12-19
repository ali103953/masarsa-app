export const meetingTypes = [
  {
    id: "delay",
    titleAr: "تأخّر في المشروع",
    titleEn: "Project delay",
    hints: {
      situation: "ما الذي تأخّر؟ اذكر السبب إذا كان معروفًا.",
      impact: "ما أثر التأخير؟ اذكر أي عمل يستطيع الفريق مواصلته.",
      nextStep: "ما الخطوة التي ستتخذها؟ أضف موعد التحديث إذا كان محددًا.",
    },
  },
  {
    id: "approval",
    titleAr: "اعتماد مطلوب",
    titleEn: "Approval needed",
    hints: {
      situation: "ما البند الذي يحتاج إلى اعتماد؟",
      impact: "ما العمل الذي ينتظر القرار؟ اذكر ما يمكن تجهيزه حاليًا.",
      nextStep: "ما القرار أو الإجراء المطلوب؟ اذكر الموعد إذا كان معروفًا.",
    },
  },
  {
    id: "progress",
    titleAr: "تحديث تقدّم العمل",
    titleEn: "Progress update",
    hints: {
      situation: "ما العمل الذي اكتمل حتى الآن؟",
      impact: "ما الذي يعمل عليه الفريق حاليًا أو ما الذي ينتظره؟",
      nextStep: "ما الخطوة التالية التي اتفق عليها الفريق أو تخطط لها؟",
    },
  },
];

const subjects = new Map([
  ["delay", "Project schedule update"],
  ["approval", "Approval request and next steps"],
  ["progress", "Project progress update"],
]);

export function normalizeEnglish(fact) {
  if (typeof fact !== "string" || !fact.trim()) {
    throw new TypeError("Each meeting fact must contain text.");
  }

  const text = fact.trim().replace(/\s+/g, " ");
  const sentence = text.replace(/^[a-z](?![A-Z])/, firstLetter => firstLetter.toUpperCase());
  if (/[.!?…]["'’”)\]]*$/u.test(sentence)) {
    return sentence;
  }
  return sentence.replace(/[,;:]+$/, "") + ".";
}

export function formatMeetingDraft({ type, situation, impact, nextStep }) {
  const subject = subjects.get(type);
  if (!subject) {
    throw new TypeError("Select a supported meeting type.");
  }

  const sentences = [situation, impact, nextStep].map(normalizeEnglish);
  const [situationSentence, impactSentence, nextStepSentence] = sentences;
  return {
    reply: `Here's a quick update. ${sentences.join(" ")}`,
    subject,
    email: `Hello team,

${situationSentence} ${impactSentence}

${nextStepSentence}

Best regards,`,
  };
}

const exampleType = "delay";
const exampleInput = {
  situation: "تأخّر توريد لوحة الكهرباء.",
  impact: "يستطيع الفريق مواصلة تجهيز الموقع.",
  nextStep: "سأراجع أثر التأخير على الجدول بعد أن يؤكد المورّد موعد التوريد الجديد.",
};
const exampleTranslation = {
  situation: "Delivery of the electrical panel is delayed.",
  impact: "The team can continue preparing the site.",
  nextStep: "I'll review the impact on the schedule once the supplier confirms a new delivery date.",
};

export const meetingExample = {
  type: exampleType,
  input: exampleInput,
  translated: exampleTranslation,
  draft: formatMeetingDraft({ type: exampleType, ...exampleTranslation }),
};
