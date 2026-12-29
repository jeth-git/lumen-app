import type { Category, Lang, Summary, Urgency } from './types';
import { categoryName, langLabel, trimToSentence } from './format';

export interface AiHistoryMessage {
  role: 'user' | 'ai';
  text: string;
}

export interface AiRequest {
  category: Category;
  lang: Lang;
  nickname: string;
  lowData: boolean;
  history: AiHistoryMessage[];
  summary: Summary | null;
  specialistNames: string[];
}

export interface AiResult {
  reply: string;
  patch: { mainConcern: string; background: string; urgency: Urgency } | null;
  escalate: boolean;
  crisis: boolean;
}

interface CatCopy {
  ack: string;
  q: [string, string, string];
  plan: [string, string, string];
}

const CAT_COPY: Record<string, Record<Lang, CatCopy>> = {
  academic: {
    en: {
      ack: 'That is a meaningful crossroads — balancing immediate responsibilities with long-term goals takes careful planning, not a rushed choice.',
      q: [
        'What deadline or decision is weighing on you most this week?',
        'What would make the next 30 days feel more manageable — money, timing, or support from people around you?',
        'Which option feels more reversible if it does not work out as planned?',
      ],
      plan: [
        'Separate the decision into two timelines: what you need in the next 3 months and where you want to be in 12 months.',
        'Write down the real numbers for each option — income, costs and key deadlines — so the trade-offs are visible.',
        'Pick one small step you can take this week that keeps both options open for now.',
      ],
    },
    fr: {
      ack: 'C’est un vrai carrefour — concilier des responsabilités immédiates et des objectifs à long terme demande de la réflexion, pas une décision précipitée.',
      q: [
        'Quelle échéance ou décision vous pèse le plus cette semaine ?',
        'Qu’est-ce qui rendrait les 30 prochains jours plus gérables : l’argent, le timing ou le soutien de votre entourage ?',
        'Quelle option vous semble la plus réversible si elle ne fonctionne pas comme prévu ?',
      ],
      plan: [
        'Séparez la décision en deux horizons : ce dont vous avez besoin dans les 3 prochains mois et où vous voulez être dans 12 mois.',
        'Notez les chiffres réels de chaque option — revenus, coûts et échéances clés — pour rendre les compromis visibles.',
        'Choisissez une petite action cette semaine qui garde les deux options ouvertes.',
      ],
    },
    pidgin: {
      ack: 'Na real crossroads you dey face — to balance money and responsibility you need now with your long-term plan no be small thing, so take time think well.',
      q: [
        'Which deadline or decision dey worry you pass this week?',
        'Wetin go make the next 30 days easy for you — money, time, or help from people around you?',
        'Which option you fit change later if e no work out as you want?',
      ],
      plan: [
        'Split the decision in two: wetin you need for next 3 months, and where you want dey for 12 months.',
        'Write the real numbers for each option — money, cost and deadline — so you see the trade-off clear.',
        'Pick one small step this week wey go keep both options open.',
      ],
    },
  },
  financial: {
    en: {
      ack: 'Money pressure can feel heavy, especially when other people depend on you — putting real numbers on it usually makes it easier to think clearly.',
      q: [
        'What does a typical month look like right now — what comes in and what must go out first?',
        'Which cost or debt is causing the most worry, and is there a payment date coming up soon?',
        'What is one expense you could pause for 30 days without harming anyone who depends on you?',
      ],
      plan: [
        'List essentials first — housing, food, transport, family support — then see what is genuinely left.',
        'Set one small automatic amount aside on payday, even if it is tiny, before other spending starts.',
        'Contact anyone you owe before the due date and ask about a payment plan or extension.',
      ],
    },
    fr: {
      ack: 'Les soucis d’argent pèsent lourd, surtout quand d’autres comptent sur vous — poser les vrais chiffres aide souvent à y voir plus clair.',
      q: [
        'À quoi ressemble un mois typique en ce moment : ce qui rentre et ce qui doit sortir en premier ?',
        'Quelle dépense ou dette vous inquiète le plus, et y a-t-il une échéance bientôt ?',
        'Quelle dépense pourriez-vous mettre en pause 30 jours sans pénaliser ceux qui comptent sur vous ?',
      ],
      plan: [
        'Listez d’abord l’essentiel — logement, nourriture, transport, soutien familial — puis regardez ce qui reste vraiment.',
        'Mettez de côté un petit montant automatique le jour du salaire, même minuscule, avant les autres dépenses.',
        'Contactez vos créanciers avant l’échéance pour demander un échelonnement ou un délai.',
      ],
    },
    pidgin: {
      ack: 'Money wahala dey heavy the mind, especially if people dey depend on you — but when you put the real numbers down, things dey clear small.',
      q: [
        'How a normal month be for you now — wetin dey enter and wetin must go out first?',
        'Which bill or debt dey worry you pass, and e get date wey e must pay?',
        'Which expense you fit stop for 30 days without hurting people wey depend on you?',
      ],
      plan: [
        'Write the must-pay things first — house, food, transport, family help — then see wetin remain.',
        'Put small money aside on payday, even if na small, before you start spend.',
        'Call the people you owe before the due date and ask if you fit pay small small.',
      ],
    },
  },
  emotional: {
    en: {
      ack: 'Thank you for putting that into words — carrying this on your own takes energy, and you do not have to sort it all out at once.',
      q: [
        'How have you been sleeping and eating this week, and has anything made the feeling lighter, even briefly?',
        'When did you first notice this feeling getting heavier, and what was happening around you then?',
        'Who is one person you could tell about this today, even a little?',
      ],
      plan: [
        'Name the feeling and when it shows up most — mornings, evenings, or after certain conversations.',
        'Choose one grounding routine you can repeat daily: a short walk, two minutes of slow breathing, or a fixed sleep and wake time.',
        'Tell one trusted person how you are doing this week so you are not carrying it alone.',
      ],
    },
    fr: {
      ack: 'Merci d’avoir mis des mots dessus — porter cela seul demande beaucoup d’énergie, et vous n’avez pas à tout régler d’un coup.',
      q: [
        'Comment avez-vous dormi et mangé cette semaine, et qu’est-ce qui a allégé le ressenti, même un instant ?',
        'Quand avez-vous remarqué que ce sentiment s’alourdissait, et que se passait-il autour de vous ?',
        'À quelle personne de confiance pourriez-vous en parler aujourd’hui, même un peu ?',
      ],
      plan: [
        'Nommez le ressenti et ses moments forts — le matin, le soir ou après certaines conversations.',
        'Choisissez un rituel d’ancrage quotidien : une courte marche, deux minutes de respiration lente, ou des horaires de sommeil réguliers.',
        'Dites à une personne de confiance comment vous allez cette semaine pour ne plus porter cela seul.',
      ],
    },
    pidgin: {
      ack: 'Thank you for talk am out — to carry this thing alone dey tire person, and you no need fix everything one time.',
      q: [
        'How you dey sleep and chop this week? Wetin make your heart lighter small, even if na small time?',
        'When you first notice sey this feeling dey heavy, and wetin been dey happen around you that time?',
        'Who be one person you fit tell small about this today?',
      ],
      plan: [
        'Name the feeling and when e dey come strong pass — morning, evening, or after some talk.',
        'Pick one small thing you go do every day: short walk, two minutes slow breathing, or sleep and wake same time.',
        'Tell one person you trust how you dey feel this week so you no carry am alone.',
      ],
    },
  },
  family: {
    en: {
      ack: 'Relationships matter deeply, and when expectations collide it can feel lonely even when people are close by — your feelings deserve room here.',
      q: [
        'What happened most recently that made the tension feel sharpest?',
        'What would you like the other person to understand about your side, if they could hear it without getting defensive?',
        'What boundary or small agreement would make things calmer at home this week?',
      ],
      plan: [
        'Separate what you can control — your words, limits and reactions — from what depends on the other person.',
        'Pick a calm moment and describe the issue using “I feel… when… I need…”, one topic at a time.',
        'Agree one small, specific change for the next seven days instead of re-opening every old argument.',
      ],
    },
    fr: {
      ack: 'Les relations comptent énormément, et quand les attentes se heurtent, on peut se sentir seul même entouré — ce que vous ressentez mérite sa place ici.',
      q: [
        'Qu’est-ce qui a rendu la tension la plus vive récemment ?',
        'Qu’aimeriez-vous que l’autre comprenne de votre point de vue, s’il pouvait l’entendre sans se braquer ?',
        'Quelle limite ou quel petit accord rendrait la maison plus calme cette semaine ?',
      ],
      plan: [
        'Séparez ce que vous pouvez contrôler — vos mots, vos limites, vos réactions — de ce qui dépend de l’autre.',
        'Choisissez un moment calme et parlez en « je » : « je me sens… quand… j’ai besoin de… », un sujet à la fois.',
        'Convenez d’un petit changement précis pour les sept prochains jours plutôt que de rouvrir les vieux conflits.',
      ],
    },
    pidgin: {
      ack: 'Family and love dey touch heart well well, and when expectation no match e fit make person feel alone even with people around — wetin you feel get space here.',
      q: [
        'Wetin happen recently wey make the palava hot pass?',
        'If the other person listen without vex, wetin you want make e understand about your side?',
        'Which boundary or small agreement go make house calm small this week?',
      ],
      plan: [
        'Separate wetin you fit control — your words, your limit and your reaction — from wetin depend on the other person.',
        'Find calm time talk am with “I feel… when… I need…”, one topic at a time.',
        'Agree one small change for the next seven days, no dey open old quarrel.',
      ],
    },
  },
  business: {
    en: {
      ack: 'Running something of your own means every decision lands on you — let us turn the pressure into a few decisions you can actually make this week.',
      q: [
        'What is the biggest constraint right now: customers, cash, pricing, or your own time?',
        'What do the numbers say about the last 60 days — revenue, regular costs and unpaid invoices?',
        'If you had to protect one part of the business for the next month, what would it be?',
      ],
      plan: [
        'Write one number for each lever: monthly revenue, fixed costs, and cash you can access within 14 days.',
        'Pick the single lever with the fastest effect — usually pricing, follow-up on unpaid invoices, or pausing one cost.',
        'Set a 14-day check-in with one clear target so you can see whether the change is working.',
      ],
    },
    fr: {
      ack: 'Diriger votre propre activité met chaque décision sur vos épaules — transformons la pression en quelques décisions concrètes pour cette semaine.',
      q: [
        'Quelle est la contrainte principale en ce moment : clients, trésorerie, prix ou votre temps ?',
        'Que disent les chiffres des 60 derniers jours : revenus, charges fixes et factures impayées ?',
        'Si vous deviez protéger une partie de l’activité le mois prochain, laquelle ?',
      ],
      plan: [
        'Notez un chiffre par levier : revenu mensuel, charges fixes et trésorerie disponible sous 14 jours.',
        'Choisissez le levier à l’effet le plus rapide — souvent le prix, la relance des factures ou la pause d’une dépense.',
        'Fixez un point à 14 jours avec un objectif clair pour vérifier si le changement fonctionne.',
      ],
    },
    pidgin: {
      ack: 'When you dey run your own thing, every decision dey land on your head — make we turn the pressure to small decisions you fit make this week.',
      q: [
        'Wetin be the main problem now: customers, cash, price, or your own time?',
        'Wetin the numbers talk for last 60 days — money wey enter, bills and invoice wey dem never pay?',
        'If you go protect one part of the business for next month, which one?',
      ],
      plan: [
        'Write one number for each: money wey enter per month, fixed bills, and cash you fit get in 14 days.',
        'Pick the one wey go change things fast — often na price, follow up unpaid invoice, or stop one cost.',
        'Set check-in after 14 days with one clear target so you know if e dey work.',
      ],
    },
  },
  health: {
    en: {
      ack: 'Your body and mind are usually the first to signal when life is out of balance — small, consistent changes tend to work better than drastic ones.',
      q: [
        'How are sleep, food and movement looking on a normal day this week?',
        'What usually gets in the way — time, tiredness, cost, or motivation?',
        'Which one habit, if it improved slightly, would make everything else easier?',
      ],
      plan: [
        'Anchor one habit to something you already do daily — for example, a 10-minute walk after lunch or a fixed wind-down time.',
        'Change one thing for two weeks and track it simply — a tick on your phone or a paper calendar.',
        'If symptoms are physical or getting worse, book a check-up with a health professional alongside these steps.',
      ],
    },
    fr: {
      ack: 'Le corps et l’esprit sont souvent les premiers à signaler un déséquilibre — de petits changements réguliers valent mieux que des bouleversements brutaux.',
      q: [
        'Comment se passent le sommeil, l’alimentation et l’activité physique un jour normal cette semaine ?',
        'Qu’est-ce qui vous freine le plus : le temps, la fatigue, le coût ou la motivation ?',
        'Quelle habitude, si elle s’améliorait un peu, rendrait le reste plus facile ?',
      ],
      plan: [
        'Accrochez une habitude à quelque chose que vous faites déjà chaque jour — par exemple 10 minutes de marche après le déjeuner.',
        'Changez une seule chose pendant deux semaines et suivez-la simplement, sur une note ou un calendrier.',
        'Si les symptômes sont physiques ou s’aggravent, prenez rendez-vous avec un professionnel de santé en parallèle.',
      ],
    },
    pidgin: {
      ack: 'Your body and mind dey talk first when things no balance — small change wey you dey do steady dey work pass big-big change.',
      q: [
        'How sleep, food and small exercise dey be for normal day this week?',
        'Wetin dey block you pass — time, tiredness, money, or motivation?',
        'Which one habit, if e improve small, go make everything else easy?',
      ],
      plan: [
        'Join one new habit with wetin you already dey do every day — like 10 minutes walk after lunch or fixed time to sleep.',
        'Change just one thing for two weeks and mark am for phone or paper.',
        'If the sickness na body or e dey worse, go check with health worker while you dey do these steps.',
      ],
    },
  },
  legal: {
    en: {
      ack: 'Legal situations can feel intimidating because the rules and paperwork are not always clear — getting the facts and dates straight is the right first move.',
      q: [
        'What kind of issue is this — housing, work, a contract, immigration or something else — and when did it start?',
        'Have you received anything in writing, like a notice, contract or message, and is there a deadline on it?',
        'What outcome would feel fair and practical to you?',
      ],
      plan: [
        'Collect every document and message in one folder, and write a short timeline of what happened and when.',
        'Check the deadline on any notice or contract; many rights depend on responding within a fixed number of days.',
        'Get advice before signing or paying anything — this is general guidance, not legal advice, and a verified legal specialist can review your documents with you.',
      ],
    },
    fr: {
      ack: 'Les situations juridiques intimident souvent car les règles et les documents ne sont pas toujours clairs — poser les faits et les dates est le bon premier pas.',
      q: [
        'De quel type de problème s’agit-il — logement, travail, contrat, immigration ou autre — et quand a-t-il commencé ?',
        'Avez-vous reçu un écrit (préavis, contrat, message) et comporte-t-il une date limite ?',
        'Quel résultat vous semblerait juste et réaliste ?',
      ],
      plan: [
        'Rassemblez tous les documents et messages dans un même dossier, et notez une courte chronologie des faits.',
        'Vérifiez la date limite de tout avis ou contrat ; beaucoup de droits dépendent d’une réponse dans un délai fixe.',
        'Demandez conseil avant de signer ou payer — ceci est une orientation générale, pas un avis juridique, et un spécialiste vérifié peut relire vos documents.',
      ],
    },
    pidgin: {
      ack: 'Legal matter dey fear person sometimes because the law and paper dem no dey clear — but to put the facts and dates straight na the first good step.',
      q: [
        'Na which kind case — house, work, contract, immigration or something else — and when e start?',
        'You get any paper or message (notice, contract, text), and e get deadline?',
        'Which result go make you feel say things fair and okay?',
      ],
      plan: [
        'Gather all the paper and message dem for one place, write short timeline of wetin happen and when.',
        'Check the deadline for any notice or contract; plenty rights dey depend on answer within some days.',
        'Ask advice before you sign or pay — this na general guidance, not legal advice, and verified legal specialist fit check your paper dem.',
      ],
    },
  },
  spiritual: {
    en: {
      ack: 'Questions of faith, purpose and meaning can feel tender and very personal — there is no rush here, and you can be honest about where you are.',
      q: [
        'What has been stirring in you lately — a question, a loss of certainty, or a desire for something more?',
        'What practices or people have helped you feel grounded in the past?',
        'Would you like to explore this through reflection, practical next steps, or a conversation with a spiritual companion?',
      ],
      plan: [
        'Set aside ten quiet minutes a day to write what you are feeling without judging it.',
        'Name the question underneath the question — for example, “What kind of life would feel meaningful to me now?”',
        'Consider speaking with a trusted spiritual companion or a verified Spiritual specialist who can listen without rushing you.',
      ],
    },
    fr: {
      ack: 'Les questions de foi, de sens et de vocation touchent à l’intime — rien ne presse, et vous pouvez dire honnêtement où vous en êtes.',
      q: [
        'Qu’est-ce qui remue en vous ces temps-ci : une question, une perte de certitude ou un désir de plus ?',
        'Quelles pratiques ou quelles personnes vous ont aidé à vous sentir ancré par le passé ?',
        'Souhaitez-vous explorer cela par la réflexion, par des étapes concrètes ou avec un accompagnant spirituel ?',
      ],
      plan: [
        'Prenez dix minutes calmes par jour pour écrire ce que vous ressentez sans jugement.',
        'Nommez la question derrière la question — par exemple : « Quelle vie aurait du sens pour moi maintenant ? »',
        'Envisagez de parler à un accompagnant de confiance ou à un spécialiste vérifié qui vous écoutera sans vous presser.',
      ],
    },
    pidgin: {
      ack: 'Question about faith, purpose and meaning dey touch person inside — no rush, you fit talk true about where you dey.',
      q: [
        'Wetin dey move your heart lately — one question, doubt, or you want something more?',
        'Which practice or which people don help you feel grounded before?',
        'You want explore am with reflection, practical step, or talk with spiritual person?',
      ],
      plan: [
        'Keep ten quiet minutes each day to write wetin you dey feel, no judge yourself.',
        'Find the question wey dey under the question — like “Which kind life go make sense to me now?”',
        'Think about talking to person you trust or verified Spiritual specialist wey go listen without rush.',
      ],
    },
  },
};

const PHRASES: Record<
  Lang,
  {
    welcome: (nick: string, topic: string) => string;
    offer: (n: number, topic: string, names: string) => string;
    offerNone: (topic: string) => string;
    planIntro: string;
    more: string;
    draftReady: (code: string, n: number, topic: string, names: string) => string;
    draftNone: (code: string, topic: string) => string;
    consentAsk: string;
    directAsk: (n: number, topic: string, names: string) => string;
    directAskNone: (topic: string) => string;
    directAskNoSummary: (n: number, topic: string, names: string) => string;
    crisis: string;
    crisisLow: string;
    reapprove: string;
    backgroundPrefix: string;
    backgroundFallback: (topic: string) => string;
    lowTail: string;
  }
> = {
  en: {
    welcome: (nick, topic) =>
      `Welcome back, ${nick}. You can speak or type in English, French, or Pidgin. What is weighing on your mind around ${topic.toLowerCase()} right now?`,
    offer: (n, topic, names) =>
      `If this feels bigger than a one-off chat, I can connect you with ${n} verified ${topic} specialist${n === 1 ? '' : 's'}${names} who can go deeper — you choose whether to book.`,
    offerNone: (topic) =>
      `If this feels bigger than a one-off chat, a verified ${topic} specialist will be able to help — none are online right now, so I will keep supporting you here in the meantime.`,
    planIntro: 'Here is a simple way to look at it:',
    more: 'Thank you for explaining more — that helps me see the full picture.',
    draftReady: (code, n, topic, names) =>
      `I have drafted your Case Summary (#${code}) on the right and matched ${n} verified ${topic} specialist${n === 1 ? '' : 's'}${names}. Review the summary, approve it when you are comfortable, then book a session. Nothing is shared until you approve.`,
    draftNone: (code, topic) =>
      `I have drafted your Case Summary (#${code}) on the right. There are no verified ${topic} specialists online right now, but your summary will be ready to share as soon as one is available — and I will keep supporting you here.`,
    consentAsk: 'When you are ready, use “Approve & share summary” so your specialist can read it before the session. Is there anything else you would like to add first?',
    directAsk: (n, topic, names) =>
      `Of course — you can go straight to a human specialist. I have matched ${n} verified ${topic} specialist${n === 1 ? '' : 's'}${names} for you. If you approve your Case Summary first, they will read it before the session so you do not have to repeat your story.`,
    directAskNone: (topic) =>
      `You can go straight to a human specialist any time. No verified ${topic} specialists are online right now, so I have kept your Case Summary ready — the directory will show them as soon as they are available.`,
    directAskNoSummary: (n, topic, names) =>
      `Of course — you can go straight to a human specialist. I have matched ${n} verified ${topic} specialist${n === 1 ? '' : 's'}${names}. Share a little about what is going on and I will prepare a short Case Summary you can approve before booking.`,
    crisis:
      'I am really glad you told me, and your safety matters most right now. If you might act on these thoughts or are in immediate danger, please contact your local emergency number or a crisis line right now, and stay with someone you trust. I am here with you — are you safe at this moment?',
    crisisLow:
      'Your safety matters most. If you are in immediate danger, call your local emergency number or a crisis line now, and stay with someone you trust. Are you safe right now?',
    reapprove:
      'I have updated your Case Summary with what you just shared, so it now needs your approval again before anything is sent.',
    backgroundPrefix: 'Follow-up details shared with Lumen AI:',
    backgroundFallback: (topic) => `Shared in a ${topic} session with Lumen AI. No additional background has been shared yet.`,
    lowTail: 'I am here when you are ready to continue.',
  },
  fr: {
    welcome: (nick, topic) =>
      `Bon retour, ${nick}. Vous pouvez parler ou écrire en anglais, en français ou en pidgin. Qu’est-ce qui vous pèse concernant « ${topic} » en ce moment ?`,
    offer: (n, topic, names) =>
      `Si cela dépasse une simple conversation, je peux vous orienter vers ${n} spécialiste${n === 1 ? '' : 's'} vérifié${n === 1 ? '' : 's'} en ${topic}${names} — c’est vous qui décidez de réserver ou non.`,
    offerNone: (topic) =>
      `Si cela dépasse une simple conversation, un spécialiste vérifié en ${topic} pourra vous aider — aucun n’est en ligne pour l’instant, je reste donc à vos côtés en attendant.`,
    planIntro: 'Voici une façon simple d’aborder la situation :',
    more: 'Merci pour ces précisions — cela m’aide à voir l’ensemble.',
    draftReady: (code, n, topic, names) =>
      `J’ai rédigé votre résumé de cas (#${code}) à droite et trouvé ${n} spécialiste${n === 1 ? '' : 's'} vérifié${n === 1 ? '' : 's'} en ${topic}${names}. Relisez le résumé, approuvez-le quand vous êtes à l’aise, puis réservez une séance. Rien n’est partagé sans votre accord.`,
    draftNone: (code, topic) =>
      `J’ai rédigé votre résumé de cas (#${code}) à droite. Aucun spécialiste vérifié en ${topic} n’est en ligne pour l’instant, mais votre résumé sera prêt à être partagé dès qu’un spécialiste sera disponible — et je continue à vous accompagner ici.`,
    consentAsk: 'Quand vous serez prêt, utilisez « Approuver & partager le résumé » pour que votre spécialiste le lise avant la séance. Souhaitez-vous ajouter quelque chose ?',
    directAsk: (n, topic, names) =>
      `Bien sûr — vous pouvez passer directement à un spécialiste humain. J’ai trouvé ${n} spécialiste${n === 1 ? '' : 's'} vérifié${n === 1 ? '' : 's'} en ${topic}${names} pour vous. Si vous approuvez d’abord votre résumé de cas, il le lira avant la séance et vous n’aurez pas à tout répéter.`,
    directAskNone: (topic) =>
      `Vous pouvez passer à un spécialiste humain à tout moment. Aucun spécialiste vérifié en ${topic} n’est en ligne pour l’instant ; votre résumé reste prêt et l’annuaire les affichera dès leur disponibilité.`,
    directAskNoSummary: (n, topic, names) =>
      `Bien sûr — vous pouvez passer directement à un spécialiste humain. J’ai trouvé ${n} spécialiste${n === 1 ? '' : 's'} vérifié${n === 1 ? '' : 's'} en ${topic}${names}. Dites-moi ce qui se passe et je préparerai un court résumé de cas que vous pourrez approuver avant de réserver.`,
    crisis:
      'Je vous remercie de me l’avoir dit, et votre sécurité passe avant tout. Si vous pourriez passer à l’acte ou si vous êtes en danger immédiat, contactez tout de suite les urgences ou une ligne d’écoute, et restez auprès d’une personne de confiance. Je reste avec vous — êtes-vous en sécurité maintenant ?',
    crisisLow:
      'Votre sécurité passe avant tout. En cas de danger immédiat, appelez les urgences ou une ligne d’écoute maintenant, et restez avec une personne de confiance. Êtes-vous en sécurité ?',
    reapprove:
      'J’ai mis à jour votre résumé de cas avec ce que vous venez de partager ; il a donc de nouveau besoin de votre approbation avant tout partage.',
    backgroundPrefix: 'Éléments complémentaires partagés avec Lumen AI :',
    backgroundFallback: (topic) => `Partagé lors d’une séance ${topic} avec Lumen AI. Aucun contexte complémentaire pour l’instant.`,
    lowTail: 'Je reste là quand vous voulez continuer.',
  },
  pidgin: {
    welcome: (nick, topic) =>
      `Welcome back, ${nick}. You can talk or type for English, French, or Pidgin. Wetin dey worry your mind about ${topic.toLowerCase()} right now?`,
    offer: (n, topic, names) =>
      `If this thing pass one small chat, I fit connect you with ${n} verified ${topic} specialist${n === 1 ? '' : 's'}${names} wey go help you deep — na you decide if you want book.`,
    offerNone: (topic) =>
      `If this thing pass one small chat, verified ${topic} specialist go fit help — but none dey online now, so I go stay here with you meantime.`,
    planIntro: 'See one simple way to look am:',
    more: 'Thank you for talk more — now I see the full picture.',
    draftReady: (code, n, topic, names) =>
      `I don write your Case Summary (#${code}) for the right side and match ${n} verified ${topic} specialist${n === 1 ? '' : 's'}${names} for you. Check the summary, approve am when you comfortable, then book session. Nothing no go share until you approve.`,
    draftNone: (code, topic) =>
      `I don write your Case Summary (#${code}) for the right side. No verified ${topic} specialist dey online now, but your summary go ready to share as soon as one dey available — and I go stay here with you.`,
    consentAsk: 'When you ready, press “Approve & share summary” so your specialist fit read am before the session. You wan add anything else first?',
    directAsk: (n, topic, names) =>
      `No wahala — you fit go straight to human specialist. I don match ${n} verified ${topic} specialist${n === 1 ? '' : 's'}${names} for you. If you approve your Case Summary first, dem go read am before the session so you no go repeat your story.`,
    directAskNone: (topic) =>
      `You fit go straight to human specialist anytime. No verified ${topic} specialist dey online now, so I keep your Case Summary ready — the directory go show dem once dem available.`,
    directAskNoSummary: (n, topic, names) =>
      `No wahala — you fit go straight to human specialist. I don match ${n} verified ${topic} specialist${n === 1 ? '' : 's'}${names}. Tell me small about wetin dey happen and I go prepare short Case Summary wey you fit approve before you book.`,
    crisis:
      'I glad say you tell me, and your safety matter pass everything now. If you feel say you go harm yourself or you dey danger right now, call emergency number or crisis line sharp sharp, and stay with person you trust. I dey here with you — you safe right now?',
    crisisLow:
      'Your safety matter pass everything. If you dey danger right now, call emergency number or crisis line now, and stay with person you trust. You safe right now?',
    reapprove: 'I don update your Case Summary with wetin you just share, so you need approve am again before anything go out.',
    backgroundPrefix: 'More things you share with Lumen AI:',
    backgroundFallback: (topic) => `You share this for ${topic} session with Lumen AI. No more background yet.`,
    lowTail: 'I dey here when you ready to continue.',
  },
};

const CRISIS_RE =
  /(suicid|kill (myself|me)|end(ing)? (my life|it all)|want to die|don'?t want to (live|be alive)|self[- ]?harm|hurt myself|take my (own )?life|me tuer|suicide|mettre fin à mes jours|envie de mourir|me faire du mal|i wan die|make i die|i go kill myself|abeg make i die)/i;

const HIGH_RE =
  /(urgent|immediately|right (now|today)|tonight|can'?t cope|cannot cope|no way out|in danger|abuse|abusing|violent|hitting me|beat(s|ing)? me|evict(ed|ion)?|homeless|overdose|runaway|deadline (is|na) (today|tomorrow)|tomorrow morning|urgent|immédiatement|ce soir|je n'en peux plus|en danger|violence|expuls|à la rue|e don reach|wahala plenty|e dey urgent|dem wan comot me)/i;

const MODERATE_RE =
  /(torn|worried|worry|worried|anxious|anxiety|stress(ed|ful)?|stuck|pressure|confus(ed|ion)?|afraid|scared|overwhelm|conflict|fight(ing)?|debt|broke|tension|struggl|hesitat|déprim|angoiss|stressé|inquiet|peur|perdu|hésit|difficile|wahala|fear|dey tire|dey confuse|no money|tight)/i;

const DIRECT_RE =
  /(specialist|counsel+or|therapist|human|book (a )?(session|appointment)|talk to (someone|somebody)|speak to (someone|somebody)|see someone|real person|spécialiste|conseiller|thérapeute|humain|réserv|rendez-vous|parler à quelqu'un|human being|real person|book session)/i;

export function isCrisisText(text: string): boolean {
  return CRISIS_RE.test(text);
}

export function detectUrgency(text: string, previous: Urgency = 'low'): Urgency {
  let found: Urgency = 'low';
  if (CRISIS_RE.test(text) || HIGH_RE.test(text)) found = 'high';
  else if (MODERATE_RE.test(text)) found = 'moderate';
  const rank = (u: Urgency) => (u === 'high' ? 2 : u === 'moderate' ? 1 : 0);
  return rank(found) >= rank(previous) ? found : previous;
}

function namesSuffix(names: string[]): string {
  if (!names.length) return '';
  if (names.length === 1) return ` (${names[0]})`;
  return ` (${names.slice(0, 2).join(', ')})`;
}

function buildPatch(category: Category, lang: Lang, userMessages: string[], previous?: Urgency): AiResult['patch'] {
  if (!userMessages.length) return null;
  const p = PHRASES[lang];
  const topic = categoryName(category, lang);
  const first = userMessages[0];
  const firstSummary = trimToSentence(first, 170);
  const mainConcern =
    firstSummary.replace(/\s+/g, ' ').trim().split(' ').length < 5 && userMessages.length > 1
      ? trimToSentence(`${first} ${userMessages[userMessages.length - 1]}`, 170)
      : firstSummary;

  const later = userMessages.slice(1);
  const background = later.length
    ? `${p.backgroundPrefix} ${trimToSentence(later.join(' '), 230)}`
    : p.backgroundFallback(topic);

  let urgency: Urgency = previous || 'low';
  for (const m of userMessages) urgency = detectUrgency(m, urgency);

  return { mainConcern, background, urgency };
}

function localReply(req: AiRequest): AiResult {
  const { category, lang, nickname, lowData, history, summary, specialistNames } = req;
  const userMessages = history.filter((m) => m.role === 'user').map((m) => m.text);
  const lastUser = userMessages[userMessages.length - 1] || '';
  const turns = userMessages.length;
  const patch = buildPatch(category, lang, userMessages, summary?.urgency);
  const p = PHRASES[lang];
  const copy = CAT_COPY[category.id]?.[lang] ?? CAT_COPY.academic[lang];
  const topic = categoryName(category, lang);
  const n = specialistNames.length;
  const names = namesSuffix(specialistNames);
  const crisis = CRISIS_RE.test(lastUser) || userMessages.some((m) => CRISIS_RE.test(m));
  const direct = DIRECT_RE.test(lastUser);
  const code = summary?.code || 'LM-NEW';

  if (crisis) {
    const base = lowData ? p.crisisLow : p.crisis;
    const tail = n > 0 && !lowData ? `\n\n${p.offer(n, topic, names)}` : '';
    return { reply: `${base}${tail}`, patch, escalate: true, crisis: true };
  }

  if (direct) {
    let text: string;
    if (n > 0 && summary) text = p.directAsk(n, topic, names);
    else if (n > 0) text = p.directAskNoSummary(n, topic, names);
    else text = p.directAskNone(topic);
    return { reply: text, patch, escalate: true, crisis: false };
  }

  if (lowData) {
    if (turns <= 1) {
      return { reply: `${copy.ack} ${copy.q[0]}`, patch, escalate: false, crisis: false };
    }
    if (turns === 2) {
      return {
        reply: `• ${copy.plan[0]}\n• ${copy.plan[1]}\n\n${copy.q[1]}`,
        patch,
        escalate: true,
        crisis: false,
      };
    }
    if (n > 0) {
      return {
        reply: `Case Summary #${code} ready to approve. ${n} verified ${topic} specialist${n === 1 ? '' : 's'} matched. ${p.lowTail}`,
        patch,
        escalate: true,
        crisis: false,
      };
    }
    return {
      reply: `Case Summary #${code} ready to approve. No verified ${topic} specialist online now. ${p.lowTail}`,
      patch,
      escalate: true,
      crisis: false,
    };
  }

  if (turns <= 1) {
    const offer = n > 0 ? p.offer(n, topic, names) : p.offerNone(topic);
    return { reply: `${copy.ack} ${copy.q[0]}\n\n${offer}`, patch, escalate: false, crisis: false };
  }

  if (turns === 2) {
    const reply = `${p.more}\n\n${p.planIntro}\n1. ${copy.plan[0]}\n2. ${copy.plan[1]}\n3. ${copy.plan[2]}\n\n${copy.q[1]}`;
    return { reply, patch, escalate: true, crisis: false };
  }

  const reminder = summary?.consent ? `${p.reapprove}\n\n` : '';
  const draft = n > 0 ? p.draftReady(code, n, topic, names) : p.draftNone(code, topic);
  return { reply: `${reminder}${draft}\n\n${copy.q[2]}`, patch, escalate: true, crisis: false };
}

function extractJson(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function remoteReply(req: AiRequest, local: AiResult): Promise<AiResult | null> {
  const key = process.env.AI_API_KEY;
  if (!key) return null;
  const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  const topic = categoryName(req.category, 'en');
  const system = [
    'You are Lumen AI, a calm, respectful, plain-spoken first-support guidance assistant for a counseling platform.',
    `Reply in ${langLabel(req.lang)}.`,
    `The client's chosen topic is "${topic}" and their nickname is @${req.nickname}. Never call yourself a bot; say "Lumen AI".`,
    req.lowData ? 'Low-data mode is ON: reply in at most 3 short sentences, plain text, no markdown.' : 'Keep replies under 140 words, warm and practical, with one clear question.',
    'Never diagnose, never prescribe medication, and for legal topics say this is general guidance, not legal advice.',
    'If the client mentions self-harm or suicide, urge them to contact local emergency services or a crisis line immediately and ask if they are safe.',
    req.summary
      ? `Existing case summary: main concern="${req.summary.mainConcern}", background="${req.summary.background}", urgency=${req.summary.urgency}.`
      : 'No case summary exists yet; draft one from the client messages.',
    req.specialistNames.length
      ? `Verified specialists matched: ${req.specialistNames.join(', ')}.`
      : 'No verified specialists are currently matched.',
    'Return strict JSON with keys: reply (string), mainConcern (string), background (string), urgency ("low"|"moderate"|"high"), escalate (boolean).',
  ].join(' ');

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          ...req.history.map((m) => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text })),
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    const parsed = extractJson(content);
    if (!parsed || typeof parsed.reply !== 'string' || !parsed.reply.trim()) return null;

    const urgency = parsed.urgency === 'high' || parsed.urgency === 'moderate' || parsed.urgency === 'low' ? parsed.urgency : local.patch?.urgency || 'low';
    let patch = local.patch;
    if (typeof parsed.mainConcern === 'string' && parsed.mainConcern.trim()) {
      patch = {
        mainConcern: trimToSentence(parsed.mainConcern, 220),
        background: typeof parsed.background === 'string' && parsed.background.trim() ? trimToSentence(parsed.background, 360) : local.patch?.background || '',
        urgency: detectUrgency(req.history.filter((m) => m.role === 'user').map((m) => m.text).join(' '), urgency),
      };
    }
    if (req.lowData) {
      const sentences = parsed.reply.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]?/g) || [parsed.reply];
      return {
        reply: sentences.slice(0, 3).join(' ').trim().slice(0, 320),
        patch,
        escalate: Boolean(parsed.escalate) || local.escalate,
        crisis: local.crisis,
      };
    }
    return {
      reply: parsed.reply.trim(),
      patch,
      escalate: Boolean(parsed.escalate) || local.escalate,
      crisis: local.crisis,
    };
  } catch {
    return null;
  }
}

export async function generateAiReply(req: AiRequest): Promise<AiResult> {
  const local = localReply(req);
  if (local.crisis) return local;
  const remote = await remoteReply(req, local);
  return remote ?? local;
}

export function welcomeMessage(lang: Lang, nickname: string, category: Category): string {
  const p = PHRASES[lang] || PHRASES.en;
  return p.welcome(nickname, categoryName(category, lang));
}

export function newConversationSummaryDraft(code: string, category: Category, lang: Lang): Summary['mainConcern'] {
  return `New ${categoryName(category, lang)} conversation`;
}
