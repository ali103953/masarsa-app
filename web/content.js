export const scenarios = [
  {
    id: "project-delay",
    title: "تأخر توريد قطعة للمشروع",
    titleEn: "A key delivery is late",
    context: "تأخّر توريد لوحة كهربائية ثلاثة أيام. يمكن للفريق مواصلة الأعمال التحضيرية، لكن موعد الاختبار لم يتأكد بعد.",
    contextEn: "An electrical panel delivery is three days late. The team can continue preparing the site, but the test date is still uncertain.",
    prompt: "Your project lead asks, “How will the delivery delay affect the test date?”",
    options: [
      {
        text: "The panel is three days late. We'll update you once it arrives.",
        feedback: "ذكرت مدة التأخير بوضوح. الفريق يحتاج أيضًا معرفة الأعمال التي يمكن مواصلتها وموعد التحديث القادم.",
        feedbackEn: "You stated how late the delivery is. Also say what work can continue and when the team can expect an update.",
      },
      {
        text: "The panel is three days late. Prep can continue, and I'll confirm the impact on testing by tomorrow noon.",
        feedback: "ربطت سبب التأخير بما يستطيع الفريق عمله الآن، وحددت موعدًا لمراجعة أثره من دون تأكيد موعد اختبار غير محسوم.",
        feedbackEn: "You explained the delay, identified work that can continue, and gave an update time while the test date is still uncertain.",
      },
      {
        text: "The panel is three days late, but we should still be able to test as planned.",
        feedback: "يمكن طمأنة الفريق بعد مراجعة الجدول. هنا بقاء موعد الاختبار مجرد افتراض، فاذكر ما ستتحقق منه ومتى.",
        feedbackEn: "The team can make a firm plan after a schedule check. Say when you will confirm whether the original test date still works.",
      },
    ],
    correctIndex: 1,
    model: "The panel delivery is three days behind schedule. We can continue the prep work, and I'll confirm the impact on the test date by tomorrow noon.",
    translation: "توريد اللوحة متأخر ثلاثة أيام عن الجدول. يمكننا مواصلة الأعمال التحضيرية، وسأؤكد أثر التأخير على موعد الاختبار بحلول ظهر الغد.",
    takeaway: "اذكر مدة التأخير، وما يمكن إنجازه الآن، وموعد تحديث أثره على الجدول.",
    takeawayEn: "State the length of the delay, what the team can do now, and when you will confirm the schedule impact.",
    phraseId: "schedule-01",
    templateId: "delay-update",
  },
  {
    id: "missing-approval",
    title: "بدء العمل بانتظار الاعتماد",
    titleEn: "Approval is still pending",
    context: "الفريق جاهز لبدء التركيب يوم الأحد، واعتماد المخططات شرط للبدء. يحتاج منسق المشروع قرار الاعتماد بحلول ظهر الخميس لتأكيد الخطة.",
    contextEn: "The crew is ready to install on Sunday. The drawings must be approved before work starts, and the coordinator needs a decision by Thursday at noon.",
    prompt: "The site supervisor asks, “Can I confirm Sunday's installation with the crew?”",
    options: [
      {
        text: "Please keep the crew on standby. Installation can start after the drawings are approved, and we need a decision by Thursday noon.",
        feedback: "أوضحت شرط البدء، وأبقيت الفريق مستعدًا، وحددت الموعد الذي يحتاج فيه المشروع إلى القرار.",
        feedbackEn: "You clarified what must happen before work starts, kept the crew available, and stated when the decision is needed.",
      },
      {
        text: "Please confirm Sunday with the crew. I expect the approval to come through before then.",
        feedback: "توقّع الاعتماد يساعد في التخطيط المبدئي. تأكيد التركيب قبل صدور الاعتماد قد يجعل الفريق يستعد لموعد يتغير.",
        feedbackEn: "Expected approval is useful for planning. Confirming Sunday before approval comes through could leave the crew preparing for a date that may change.",
      },
      {
        text: "Let's hold the installation until the drawings are approved.",
        feedback: "احترمت شرط الاعتماد. أضف موعد القرار المطلوب، وما ينبغي للفريق فعله إلى أن يصل.",
        feedbackEn: "You respected the approval requirement. Add the decision deadline and tell the crew what to do while they wait.",
      },
    ],
    correctIndex: 0,
    model: "Let's keep the crew available without confirming the start. We need drawing approval by Thursday noon to proceed on Sunday.",
    translation: "خلّونا نبقي فريق التركيب متاحًا من دون تأكيد موعد البدء. نحتاج اعتماد المخططات بحلول ظهر الخميس حتى نبدأ يوم الأحد.",
    takeaway: "فرّق بين جاهزية الفريق والإذن ببدء العمل، وحدّد متى يلزم القرار.",
    takeawayEn: "Distinguish crew readiness from approval to start, and state when you need the decision.",
    phraseId: "progress-04",
    templateId: "approval-request",
  },
  {
    id: "scope-change",
    title: "طلب إضافة خارج نطاق العمل",
    titleEn: "A request to add to the scope",
    context: "طُلبت إضافة نقطتي شبكة إلى خطة تجهيز قاعة تدريب. يمكن تنفيذ الإضافة، لكن أثرها على التكلفة والموعد يحتاج إلى مراجعة.",
    contextEn: "Someone asks for two additional network outlets in a training room. The work is feasible. The team still needs to assess the cost and schedule impact.",
    prompt: "A stakeholder asks, “Can you add the two network points to the current work order?”",
    options: [
      {
        text: "Yes, I'll ask the team to add both points and check the cost afterward.",
        feedback: "أجبت بسرعة وبأسلوب متعاون. بدء التنفيذ قبل تقدير الأثر قد يضيف تكلفة أو يؤخر أعمالًا أخرى.",
        feedbackEn: "Your response is cooperative. Starting before the review could add costs or delay other work.",
      },
      {
        text: "The points aren't in the current scope. Please send me the details in writing.",
        feedback: "وثّقت حدود النطاق وطلبت التفاصيل. أضف الخطوة التي تلي الطلب ومتى سيعرف صاحب الطلب أثر التغيير.",
        feedbackEn: "You identified the scope boundary and asked for details. Tell the requester what you will do with those details and when they can expect an estimate.",
      },
      {
        text: "Please share both locations. I'll assess the cost and schedule impact by tomorrow, then we can decide whether to proceed.",
        feedback: "طلبت معلومة يحتاجها الفريق، وحددت موعدًا لتقييم الأثر، وتركت قرار التنفيذ إلى ما بعد المراجعة.",
        feedbackEn: "You asked for information the team needs, gave a deadline for the estimate, and left the decision until after the review.",
      },
    ],
    correctIndex: 2,
    model: "Could you confirm the two locations? I'll review the cost and schedule impact by tomorrow so we can decide whether to add them.",
    translation: "هل يمكنك تأكيد الموقعين؟ سأراجع الأثر على التكلفة والجدول بحلول الغد حتى نقرر إذا كنا سنضيف النقطتين.",
    takeaway: "رحّب بالطلب، وحدد تفاصيله وموعد مراجعة أثره قبل الالتزام بالتنفيذ.",
    takeawayEn: "Acknowledge the request, confirm the details, and say when you will assess the impact before anyone commits to the work.",
    phraseId: "schedule-03",
    templateId: "scope-review",
  },
  {
    id: "qa-handover",
    title: "التسليم وفيه بند فحص مفتوح",
    titleEn: "One check remains before handover",
    context: "اكتمل تركيب أجهزة قاعة تدريب، ولا يزال اختبار الاتصال النهائي متبقيًا. يستطيع الفريق إجراء الاختبار صباح الغد.",
    contextEn: "Equipment installation in a training room is complete. The team can run the final network test tomorrow morning.",
    prompt: "The facilities lead asks, “Can we mark the room as handed over today?”",
    options: [
      {
        text: "Installation is complete, so let's mark the room as handed over and finish the test tomorrow.",
        feedback: "أوضحت أن التركيب اكتمل، لكن إقفال التسليم الآن قد يوحي بأن اختبار الاتصال أُنجز.",
        feedbackEn: "You stated that installation is complete. Marking the room as handed over today could give the impression that the network test has already passed.",
      },
      {
          text: "Installation is complete. We'll run the final network test tomorrow morning and confirm handover if it passes.",
        feedback: "فرّقت بين اكتمال التركيب وإقفال التسليم، وذكرت الاختبار المتبقي وشرط تأكيد التسليم.",
        feedbackEn: "You distinguished installation from handover, named the remaining test, and explained when handover can be confirmed.",
      },
      {
        text: "We still have a test to run, so I'll follow up after we check the room.",
        feedback: "أشرت إلى أن التسليم يحتاج فحصًا. تسمية الاختبار وإعطاء موعد التحقق يساعدان فريق المرافق على التخطيط.",
        feedbackEn: "You flagged the remaining check. Naming the test and giving its scheduled time would help the facilities team plan.",
      },
    ],
    correctIndex: 1,
    model: "Installation is complete, and the final network test is still pending. We'll run it tomorrow morning and confirm handover once it passes.",
    translation: "اكتمل تجهيز القاعة، لكن اختبار الاتصال النهائي لا يزال متبقيًا. سنجريه صباح الغد ونؤكد التسليم بعد اجتيازه.",
    takeaway: "اذكر البند المتبقي وموعد فحصه، واربط تأكيد التسليم بشرط واضح.",
    takeawayEn: "Name the outstanding check, say when it will happen, and explain what must pass before handover.",
    phraseId: "actions-02",
    templateId: "handover-check",
  },
  {
    id: "meeting-disagreement",
    title: "الاختلاف حول ترتيب أعمال الموقع",
    titleEn: "Disagreeing on the work sequence",
    context: "يقترح زميلك تنفيذ الأعمال في مبنيين في الوقت نفسه. المشرف الفني متاح في مبنى واحد في كل مرة، ويمكن تنفيذ الأعمال على مراحل.",
    contextEn: "A teammate proposes working in two buildings at once. The technical supervisor can cover one building at a time, and the work can be done in phases.",
    prompt: "A teammate says, “We should start work in both buildings at the same time.” How would you respond?",
    options: [
      {
        text: "I see the time benefit. With one supervisor, could we compare parallel and phased work before deciding?",
        feedback: "اعترفت بفائدة الاقتراح، وذكرت قيد الإشراف، وطلبت مقارنة خيارين على أساس عملي.",
        feedbackEn: "You acknowledged the benefit, explained the supervision constraint, and asked the team to compare two practical options.",
      },
      {
        text: "I prefer to work in phases, so let's go with that.",
        feedback: "طرحت بديلًا واضحًا. شرح قيد الإشراف يعطي الفريق أساسًا للمقارنة بدل أن يبدو القرار تفضيلًا شخصيًا.",
        feedbackEn: "You offered a clear alternative. Explain the supervision constraint so the team has a reason to compare the two plans.",
      },
      {
        text: "Let's start in both buildings and review the supervisor's availability after the first week.",
        feedback: "حددت موعدًا للمراجعة، لكن الإشراف مطلوب من بداية العمل. الأفضل تقييم قدرة المشرف قبل اعتماد التنفيذ المتزامن.",
        feedbackEn: "You set a review date. Since both sites need supervision from day one, check the supervisor's availability before agreeing to start them together.",
      },
    ],
    correctIndex: 0,
    model: "I understand the schedule benefit. With one supervisor, could we compare the timelines and supervision needs for both options?",
    translation: "أتفهم فائدة الاقتراح للجدول الزمني. في ظل وجود مشرف واحد، هل يمكننا مقارنة مدة التنفيذ واحتياجات الإشراف في كلا الخيارين؟",
    takeaway: "اعترف بفائدة الرأي الآخر، واذكر سبب التحفظ، واقترح معيارًا مشتركًا للمقارنة.",
    takeawayEn: "Recognize what the other proposal does well, explain your concern, and suggest a fair way to compare the options.",
    phraseId: "alternatives-03",
    templateId: "options-comparison",
  },
  {
    id: "progress-update",
    title: "ملخص حالة المشروع للإدارة",
    titleEn: "A quick update for your manager",
    context: "اكتملت مراجعة التصميم، ولا يزال رد المورّد على المواصفات متبقيًا. ردّه متوقع يوم الأربعاء، وبعده يمكن تأكيد موعد التوريد.",
    contextEn: "The design review is complete. The supplier is expected to respond to the specifications by Wednesday. The team can confirm the delivery date once the reply arrives.",
    prompt: "Your manager says, “Give me a brief progress update and tell me what happens next.”",
    options: [
      {
        text: "The design review is complete, and the team is working through the remaining items.",
        feedback: "بدأت بإنجاز واضح. حدّد البند المعلق ومتى يتوقع الفريق حسمه حتى يفيد التحديث في اتخاذ القرار.",
        feedbackEn: "You opened with a clear milestone. Name the outstanding item and say when you expect it to be resolved.",
      },
      {
        text: "The supplier should respond on Wednesday, so delivery is on track.",
        feedback: "توقيت الرد مفيد، لكن بقاء موعد التوريد غير مؤكد. اذكر إنجاز المراجعة وحدّد كيف ومتى ستؤكد الموعد.",
        feedbackEn: "The expected reply date is useful, while the delivery date is still open. Mention the completed review and explain when you can confirm delivery.",
      },
      {
        text: "Design review is complete. We expect the supplier's reply by Wednesday, and I'll confirm the delivery date after that.",
        feedback: "بدأت بالمنجز، وذكرت ما ينتظره الفريق ومتى يتوقعه، ووضّحت الإجراء التالي دون تأكيد أمر لم يُحسم.",
        feedbackEn: "You started with the completed work, gave a date for the expected reply, and explained how you will confirm delivery.",
      },
    ],
    correctIndex: 2,
    model: "The design review is complete. We expect the supplier's reply by Wednesday, and I'll confirm the delivery date once we have it.",
    translation: "اكتملت مراجعة التصميم. نتوقع ردّ المورّد يوم الأربعاء، وسأؤكد موعد التوريد بعد وصول الرد.",
    takeaway: "رتّب تحديثك المختصر حسب ما أُنجز، وما تبقّى، والخطوة التالية.",
    takeawayEn: "Keep a short update in this order: what is complete, what is pending, and what happens next.",
    phraseId: "progress-06",
    templateId: "weekly-update",
  },
];

export const emailTemplates = [
  {
    id: "delay-update",
    title: "إبلاغ الفريق بتأخر التوريد",
    titleEn: "Notify the team about a delivery delay",
    purpose: "اشرح التأخير وما يمكن إنجازه أثناء الانتظار، وحدد موعد التحديث القادم.",
    purposeEn: "Explain the delay, say what work can continue, and give the time of the next update.",
    subject: "Schedule update for {item}",
    body: `Hello team,

Delivery of {item} is currently {delay} behind schedule. The team can continue {work} while we wait.

I will confirm the impact on {milestone} by {updateTime}.

Best regards`,
    fields: [
      { key: "item", label: "العنصر المتأخر", labelEn: "Delayed item", placeholder: "مثال: the electrical panel", example: "the electrical panel" },
      { key: "delay", label: "مدة التأخير", labelEn: "Length of delay", placeholder: "مثال: three days", example: "three days" },
      { key: "work", label: "الأعمال المتاحة", labelEn: "Work that can continue", placeholder: "مثال: site preparation", example: "site preparation" },
      { key: "milestone", label: "الموعد الذي قد يتأثر", labelEn: "Milestone that may be affected", placeholder: "مثال: the scheduled test", example: "the scheduled test" },
      { key: "updateTime", label: "موعد التحديث", labelEn: "Next update time", placeholder: "مثال: noon tomorrow", example: "noon tomorrow" },
    ],
    tone: "مهني ومباشر",
    toneEn: "Professional and direct",
  },
  {
    id: "approval-request",
    title: "طلب اعتماد قبل البدء",
    titleEn: "Request approval before work starts",
    purpose: "اطلب قرار الاعتماد في الوقت اللازم لتأكيد بدء العمل.",
    purposeEn: "Set a deadline for the approval decision so the team can confirm its start date.",
    subject: "Approval requested for {item}",
    body: `Hello,

Could you please approve {item} or send your comments by {deadline}? We need approval before we can start {activity} on {startDay}.

Please let me know if you need any additional information to make the decision.

Best regards`,
    fields: [
      { key: "item", label: "العنصر المطلوب اعتماده", labelEn: "Item for approval", placeholder: "مثال: the installation drawings", example: "the installation drawings" },
      { key: "deadline", label: "آخر وقت للرد", labelEn: "Response deadline", placeholder: "مثال: Thursday at noon", example: "Thursday at noon" },
      { key: "activity", label: "العمل المرتبط بالاعتماد", labelEn: "Work awaiting approval", placeholder: "مثال: equipment installation", example: "equipment installation" },
      { key: "startDay", label: "موعد البدء المقترح", labelEn: "Proposed start date", placeholder: "مثال: Sunday", example: "Sunday" },
    ],
    tone: "مهذب وواضح",
    toneEn: "Polite and clear",
  },
  {
    id: "scope-review",
    title: "متابعة طلب تغيير النطاق",
    titleEn: "Follow up on a scope change",
    purpose: "اجمع التفاصيل وحدد موعد تقديم أثر التغيير حتى يستطيع الفريق اتخاذ القرار.",
    purposeEn: "Request the missing details and set a date for the impact estimate so the team can decide.",
    subject: "Review of the request to add {change}",
    body: `Hello,

Thanks for requesting the addition of {change}. Could you please confirm {details}?

I will share the estimated cost and schedule impact by {deadline}. Once we review the estimate, we can decide whether to include the change in the work order.

Best regards`,
    fields: [
      { key: "change", label: "التغيير المطلوب", labelEn: "Requested change", placeholder: "مثال: two network points", example: "two network points" },
      { key: "details", label: "التفاصيل المطلوبة", labelEn: "Details to confirm", placeholder: "مثال: the location of each point", example: "the location of each point" },
      { key: "deadline", label: "موعد تقديم التقدير", labelEn: "Estimate deadline", placeholder: "مثال: noon tomorrow", example: "noon tomorrow" },
    ],
    tone: "تعاوني",
    toneEn: "Collaborative",
  },
  {
    id: "handover-check",
    title: "تحديث حالة الفحص والتسليم",
    titleEn: "Give a handover readiness update",
    purpose: "ميّز بين الأعمال المكتملة والفحص المتبقي قبل إعلان التسليم.",
    purposeEn: "Report the work that is complete and the remaining check required before handover.",
    subject: "Handover readiness for {area}",
    body: `Hello team,

Installation is complete in {area}. The remaining check is {check}, which is scheduled for {testTime}.

{owner} will share the result after the check. We will confirm handover once the check passes.

Best regards`,
    fields: [
      { key: "area", label: "المكان المراد تسليمه", labelEn: "Area for handover", placeholder: "مثال: the training room", example: "the training room" },
      { key: "check", label: "الفحص المتبقي", labelEn: "Remaining check", placeholder: "مثال: the network connectivity test", example: "the network connectivity test" },
      { key: "testTime", label: "وقت الفحص", labelEn: "Scheduled test time", placeholder: "مثال: tomorrow morning", example: "tomorrow morning" },
      { key: "owner", label: "المسؤول عن مشاركة النتيجة", labelEn: "Person responsible for sharing the result", placeholder: "مثال: The site lead", example: "The site lead" },
    ],
    tone: "واضح ودقيق",
    toneEn: "Clear and precise",
  },
  {
    id: "options-comparison",
    title: "طلب مقارنة خيارين بعد الاجتماع",
    titleEn: "Ask the team to compare two options",
    purpose: "تابع اختلاف الرأي بطلب مقارنة واضحة تساعد الفريق على الاختيار.",
    purposeEn: "Follow up after a disagreement by asking the team to compare the options before choosing a plan.",
    subject: "Comparing work plans for {activity}",
    body: `Hello team,

Thank you for discussing {activity}. We have two options: {firstOption} or {secondOption}.

Could you send your assessment of the schedule and supervision needs for both options by {deadline}? We can review the comparison together before choosing a plan.

Best regards`,
    fields: [
      { key: "activity", label: "العمل محل النقاش", labelEn: "Work under discussion", placeholder: "مثال: installation across both buildings", example: "installation across both buildings" },
      { key: "firstOption", label: "الخيار الأول", labelEn: "First option", placeholder: "مثال: start in both buildings together", example: "start in both buildings together" },
      { key: "secondOption", label: "الخيار الثاني", labelEn: "Second option", placeholder: "مثال: complete the work in phases", example: "complete the work in phases" },
      { key: "deadline", label: "موعد إرسال المقارنة", labelEn: "Comparison deadline", placeholder: "مثال: Thursday afternoon", example: "Thursday afternoon" },
    ],
    tone: "تعاوني ومحايد",
    toneEn: "Collaborative and neutral",
  },
  {
    id: "weekly-update",
    title: "تحديث مختصر عن تقدم المشروع",
    titleEn: "Send a brief project update",
    purpose: "أرسل موجزًا يذكر ما اكتمل، وما ينتظره الفريق، ومتى يصدر التحديث التالي.",
    purposeEn: "Summarize what is complete, what the team is waiting for, and when the next update will come.",
    subject: "Progress update for {project}",
    body: `Hello team,

This week we completed {completed}. We are waiting for {pending}, which we expect by {expectedDay}.

Once we have that, we can {nextStep}. I will share an update after that step.

Best regards`,
    fields: [
      { key: "project", label: "اسم المشروع", labelEn: "Project name", placeholder: "مثال: Training Room Setup", example: "Training Room Setup" },
      { key: "completed", label: "الأعمال المكتملة", labelEn: "Completed work", placeholder: "مثال: the design review", example: "the design review" },
      { key: "pending", label: "ما ينتظره الفريق", labelEn: "What the team is waiting for", placeholder: "مثال: the supplier's response", example: "the supplier's response" },
      { key: "expectedDay", label: "وقت الاستلام المتوقع", labelEn: "Expected response date", placeholder: "مثال: Wednesday", example: "Wednesday" },
      { key: "nextStep", label: "الخطوة التالية", labelEn: "Next step", placeholder: "مثال: confirm the delivery date", example: "confirm the delivery date" },
    ],
    tone: "موجز ومهني",
    toneEn: "Brief and professional",
  },
];
