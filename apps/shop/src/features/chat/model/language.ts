import type { LanguageCode } from "@nb/platform/i18n";
import { searchHelp, type HelpEntry } from "@nb/commerce/help";

/**
 * How the assistant reads what visitors type, in every storefront language: intent phrases
 * (greeting, thanks, goodbye, a person, order tracking) and keywords for the help-centre search.
 */

export type Intent = "greeting" | "thanks" | "bye" | "human" | "track";

/**
 * Phrases per language, `|`-separated. They are compared without accents or other marks and
 * case-insensitively, as whole words in space-separated scripts (a trailing `*` also accepts
 * endings, for inflected words) and anywhere in the text in Chinese, Japanese, Korean and Arabic.
 * Greetings count only at the start of a message. Every language is checked whatever the
 * storefront language, so avoid phrases that are ordinary words in another language ("mens",
 * "trims", "à plus").
 */
const PHRASES: Record<LanguageCode, Record<Intent, string>> = {
  en: {
    human:
      "human|real person|live person|live agent|agent|agents|representative|operator|real people|speak to|speak with|talk to|talk with|customer care|customer service",
    track:
      "track|tracking|tracked|where is my|where's my|wheres my|order status|status of my order|my parcel|my package",
    thanks: "thanks|thank you|thank u|thx|cheers|much appreciated",
    bye: "bye|goodbye|good bye|see you|see ya",
    greeting: "hi|hello|hey|hiya|howdy|good morning|good afternoon|good evening",
  },
  es: {
    human:
      "humano|una persona real|agente|asesor|asesora|operador|operadora|hablar con|atención al cliente|servicio al cliente",
    track:
      "rastrear|rastreo|seguimiento|dónde está mi|estado de mi pedido|estado del pedido|mi paquete",
    thanks: "gracias",
    bye: "adiós|hasta luego|hasta pronto|nos vemos|chao",
    greeting: "hola|buenos días|buenas tardes|buenas noches|buenas|saludos",
  },
  fr: {
    human:
      "humain|une vraie personne|conseiller|conseillère|agent|opérateur|opératrice|parler à|parler avec|service client|service clients",
    track:
      "suivre ma|suivre mon|suivi de commande|suivi de ma|suivi du colis|où est ma|où est mon|où en est ma|statut de ma commande|état de ma commande|mon colis",
    thanks: "merci",
    bye: "au revoir|à bientôt|bonne journée|bonne soirée",
    greeting: "bonjour|bonsoir|salut|coucou",
  },
  de: {
    human:
      "einem menschen|echten menschen|mitarbeiter|mitarbeiterin|berater|beraterin|kundenservice|kundendienst|sprechen mit|mit jemandem sprechen",
    track:
      "sendungsverfolgung|verfolgen|wo ist meine|wo ist mein|wo bleibt meine|wo bleibt mein|bestellstatus|status meiner bestellung|mein paket",
    thanks: "danke|dankeschön|vielen dank",
    bye: "tschüss|tschüs|auf wiedersehen|bis bald|bis dann",
    greeting: "hallo|guten tag|guten morgen|guten abend|servus|moin|grüß gott",
  },
  pt: {
    human:
      "humano|uma pessoa real|pessoa de verdade|atendente|falar com|atendimento ao cliente|suporte humano",
    track:
      "rastrear|rastreio|rastreamento|onde está meu|onde está minha|status do pedido|status do meu pedido|meu pacote|minha encomenda",
    thanks: "obrigado|obrigada|valeu",
    bye: "tchau|até logo|até mais|adeus",
    greeting: "olá|oi|bom dia|boa tarde|boa noite",
  },
  it: {
    human:
      "umano|una persona reale|operatore|operatrice|parlare con|assistenza clienti|servizio clienti",
    track:
      "tracciare|tracciamento|traccia|dov'è il mio|dove è il mio|dov'è la mia|stato del mio ordine|stato dell'ordine|il mio pacco",
    thanks: "grazie",
    bye: "arrivederci|a presto|a dopo",
    greeting: "ciao|buongiorno|buonasera|salve",
  },
  nl: {
    human: "een mens|echte persoon|medewerker|iemand spreken|klantenservice|spreken met|praten met",
    track:
      "volgen|track en trace|track & trace|waar is mijn|waar blijft mijn|status van mijn bestelling|bestelstatus|mijn pakket",
    thanks: "bedankt|dank je|dank u|dankjewel|dankuwel",
    bye: "doei|tot ziens|tot later|fijne dag",
    greeting: "hallo|hoi|goedemorgen|goedemiddag|goedenavond|goedendag",
  },
  pl: {
    human:
      "człowiek*|konsultant*|pracownik*|rozmawiać z|porozmawiać z|obsługa klienta|obsługą klienta|obsługi klienta",
    track:
      "śledzić|śledzenie|śledzenia|gdzie jest moja|gdzie jest moje|gdzie jest mój|status zamówienia|moja paczka|moją paczkę",
    thanks: "dziękuję|dziękuje|dzięki",
    bye: "do widzenia|do zobaczenia|pa pa",
    greeting: "cześć|dzień dobry|witam|hej",
  },
  ru: {
    human:
      "живым человеком|живой человек|с человеком|оператор*|консультант*|менеджер*|поговорить с|связаться с|поддержк*",
    track:
      "отследить|отслеживание|отслеживания|где мой заказ|где моя посылка|где заказ|статус заказа|статус моего заказа|трек-номер|трек номер",
    thanks: "спасибо|благодарю",
    bye: "до свидания|всего доброго|до встречи|пока-пока",
    greeting: "привет|здравствуйте|здравствуй|добрый день|добрый вечер|доброе утро",
  },
  tr: {
    human: "temsilci*|müşteri hizmetleri*|canlı destek|yetkili*|biriyle görüş*|insanla|operatör*",
    track:
      "takip|takibi|kargom nerede|siparişim nerede|sipariş durumu|sipariş durumum*|kargo takip|kargo takibi|paketim nerede",
    thanks: "teşekkürler|teşekkür ederim|sağ ol|sağol|eyvallah",
    bye: "hoşça kal|güle güle|görüşürüz",
    greeting: "merhaba|selam|iyi günler|günaydın|iyi akşamlar",
  },
  ar: {
    human: "موظف|خدمة العملاء|التحدث مع|اتحدث مع|شخص حقيقي|إنسان|ممثل خدمة",
    track: "تتبع|أين طلبي|وين طلبي|حالة الطلب|حالة طلبي|شحنتي|طردي",
    thanks: "شكرا|مشكور|متشكر",
    bye: "مع السلامة|وداعا|إلى اللقاء|الى اللقاء",
    greeting: "مرحبا|السلام عليكم|أهلا|صباح الخير|مساء الخير",
  },
  hi: {
    human:
      "इंसान|व्यक्ति से|एजेंट|कस्टमर केयर|ग्राहक सेवा|बात करनी|बात करना|प्रतिनिधि|insaan|kisi se baat|baat karni",
    track:
      "ट्रैक|कहाँ है मेरा|ऑर्डर कहाँ|ऑर्डर की स्थिति|ऑर्डर स्टेटस|order kahan|order kaha hai|order kab aayega",
    thanks: "धन्यवाद|शुक्रिया|थैंक्स|थैंक यू|dhanyavaad|dhanyavad|shukriya",
    bye: "अलविदा|फिर मिलेंगे|बाय",
    greeting: "नमस्ते|नमस्कार|हैलो|हाय|namaste|namaskar",
  },
  id: {
    human:
      "manusia|agen|petugas|customer service|layanan pelanggan|bicara dengan|berbicara dengan|cs",
    track:
      "lacak|melacak|pelacakan|di mana pesanan|dimana pesanan|status pesanan|cek resi|paket saya",
    thanks: "terima kasih|makasih|trima kasih",
    bye: "sampai jumpa|selamat tinggal|dadah",
    greeting: "halo|hai|selamat pagi|selamat siang|selamat sore|selamat malam",
  },
  zh: {
    human: "人工|真人|客服|转接",
    track: "订单在哪|订单到哪|快递到哪|包裹在哪|物流信息|订单状态|追踪|跟踪订单|查询订单|查物流",
    thanks: "谢谢|感谢|多谢",
    bye: "再见|拜拜",
    greeting: "你好|您好|嗨|哈喽",
  },
  ja: {
    human: "オペレーター|担当者|有人|人と話|スタッフと話|人間と話|窓口",
    track: "追跡|配送状況|注文状況|荷物はどこ|注文はどこ|届いていない|トラッキング",
    thanks: "ありがとう|感謝",
    bye: "さようなら|またね|バイバイ|じゃあね",
    greeting: "こんにちは|こんばんは|おはよう|はじめまして|もしもし",
  },
  ko: {
    human: "상담원|상담사|사람과|사람이랑|사람하고|직원|고객센터|담당자|연결해",
    track: "배송 조회|배송조회|주문 조회|주문조회|추적|택배 어디|주문 상태|배송 상태|어디쯤",
    thanks: "감사합니다|감사해요|고마워|고맙습니다|땡큐",
    bye: "안녕히|잘 있어|다음에 봐",
    greeting: "안녕하세요|안녕|여보세요|반가워요|반갑습니다",
  },
};

/** Checked in this order: asking for a person or an order wins over small talk. */
const INTENT_ORDER: readonly Intent[] = ["human", "track", "thanks", "bye", "greeting"];

/** Scripts written without spaces between words, or with words joined to particles. */
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Arabic}]/u;
const WORD_CHAR = /[\p{L}\p{N}]/u;

/** Lower-case without accents or other marks (also full-width → normal Latin letters). */
const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

interface Phrase {
  text: string;
  /** Matches inside words (unspaced scripts). */
  anywhere: boolean;
  /** Accepts endings after the phrase. */
  prefix: boolean;
}

const compile = (phrase: string): Phrase => {
  const prefix = phrase.endsWith("*");
  const text = fold(prefix ? phrase.slice(0, -1) : phrase);
  return { text, anywhere: UNSPACED.test(text), prefix };
};

const INTENT_PHRASES = INTENT_ORDER.map((intent) => ({
  intent,
  phrases: Object.values(PHRASES).flatMap((language) => language[intent].split("|").map(compile)),
}));

function occurs(text: string, phrase: Phrase, atStart: boolean): boolean {
  for (let from = 0; ;) {
    const index = text.indexOf(phrase.text, from);
    if (index < 0 || (atStart && index > 0)) return false;
    if (phrase.anywhere) return true;
    const before = text.charAt(index - 1);
    const after = text.charAt(index + phrase.text.length);
    if (!WORD_CHAR.test(before) && (phrase.prefix || !WORD_CHAR.test(after))) return true;
    from = index + 1;
  }
}

/** The intent of a free-text message, if it is one of the scripted ones. */
export function detectIntent(text: string): Intent | null {
  const value = fold(text).replace(/^[^\p{L}\p{N}]+/u, "");
  return (
    INTENT_PHRASES.find(({ intent, phrases }) =>
      phrases.some((phrase) => occurs(value, phrase, intent === "greeting"))
    )?.intent ?? null
  );
}

const STOPWORDS = new Set(
  "a an and are can could do does for from have how i if in is it its me my of on or the to what when where which who why will with you your please".split(
    " "
  )
);

/** Chinese, Japanese and Korean words are often two characters long. */
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const HIRAGANA = /\p{Script=Hiragana}/u;
/** Runs of Han characters, katakana (with the long-vowel mark ー), hiragana, or other letters. */
const TOKEN =
  /(\p{Script=Han}+)|([\p{Script=Katakana}\u30fc]+)|(\p{Script=Hiragana}+)|((?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u30fc])[\p{L}\p{M}\p{N}])+)/gu;

/**
 * Words worth searching for, in the help centre's comparison form (lower-case, no Latin accents;
 * marks of other scripts are kept, so Hindi words stay whole). Chinese and Japanese write words
 * without spaces, so runs of Han characters are indexed as overlapping pairs ("礼品卡" → "礼品",
 * "品卡"), the usual way to search CJK text without a dictionary; a single kanji keeps its kana
 * ending ("届き"). Hiragana (Japanese particles and verb endings), very short words and English
 * stop words are dropped.
 */
export function keywords(text: string): string[] {
  const value = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase();
  const words: string[] = [];
  for (const match of value.matchAll(TOKEN)) {
    const [token, han, , hiragana] = match;
    if (hiragana) continue;
    if (!han) {
      words.push(token);
      continue;
    }
    const next = value.charAt(match.index + han.length);
    if (han.length === 1 && HIRAGANA.test(next)) words.push(han + next);
    for (let index = 0; index + 1 < han.length; index += 1) words.push(han.slice(index, index + 2));
  }
  return [...new Set(words)].filter(
    (word) => (CJK.test(word) ? word.length >= 2 : word.length > 2) && !STOPWORDS.has(word)
  );
}

/**
 * The entries containing a word. Inflected words that match nothing are retried with shorter
 * stems ("cancelled" → "cancel", "siparişimi" → "sipariş", "반품하고" → "반품").
 */
function entriesWith(entries: readonly HelpEntry[], word: string) {
  const shortest = Math.min(
    word.length,
    CJK.test(word) ? 2 : Math.max(5, Math.ceil(word.length * 0.6))
  );
  for (let end = word.length; end >= shortest; end -= 1) {
    const term = word.slice(0, end);
    const hits = searchHelp(entries, term);
    if (hits.length) return { term, hits };
  }
  return null;
}

/**
 * The help answers that best match a question. Words found in no answer, or in more than a third
 * of them ("vous", "wie", "如何", "and"), say little about the topic and are ignored. Answers
 * containing every remaining word come first; otherwise answers are ranked by their rarest
 * matching words.
 */
export function findAnswers(entries: readonly HelpEntry[], text: string, limit = 2): HelpEntry[] {
  const common = Math.max(1, entries.length / 3);
  const matches = keywords(text).flatMap((word) => {
    const match = entriesWith(entries, word);
    return match && match.hits.length <= common ? [match] : [];
  });
  if (!matches.length) return [];
  const all = searchHelp(entries, matches.map((match) => match.term).join(" "));
  if (all.length) return all.slice(0, limit);
  const scores = new Map<HelpEntry, number>();
  for (const match of matches) {
    const weight = Math.log(entries.length / match.hits.length);
    for (const entry of match.hits) scores.set(entry, (scores.get(entry) ?? 0) + weight);
  }
  return [...scores]
    .sort((a, b) => b[1] - a[1] || entries.indexOf(a[0]) - entries.indexOf(b[0]))
    .slice(0, limit)
    .map(([entry]) => entry);
}
