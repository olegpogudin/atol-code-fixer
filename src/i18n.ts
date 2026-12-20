import { CodeCategory } from './api';

export type LangCode = 'en' | 'uk' | 'pl' | 'ru' | 'de' | 'fr' | 'es' | 'it' | 'ja' | 'zh' | 'ko' | 'th';

export const LANGUAGES: { code: LangCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'uk', label: 'UK' },
  { code: 'pl', label: 'PL' },
  { code: 'ru', label: 'RU' },
  { code: 'de', label: 'DE' },
  { code: 'fr', label: 'FR' },
  { code: 'es', label: 'ES' },
  { code: 'it', label: 'IT' },
  { code: 'ja', label: 'JA' },
  { code: 'zh', label: 'ZH' },
  { code: 'ko', label: 'KO' },
  { code: 'th', label: 'TH' }
];

export interface CopyPack {
  mission: string;
  tagline: string;
  howBtn: string;
  plansBtn: string;
  howTitle: string;
  howSteps: [string, string, string];
  planTitle: string;
  freeDesc: string;
  persDesc: string;
  famDesc: string;
  payBtn: string;
  shieldNote: string;
  placeholder: string;
  paste: string;
  clear: string;
  testScam: string;
  testSafe: string;
  scanBtn: string;
  scanning: string;
  riskScore: string;
  safe: string;
  suspicious: string;
  danger: string;
  redFlags: string;
  advice: string;
  linkXray: string;
  history: string;
  proKey: string;
  proHint: string;
  save: string;
  cats: Record<CodeCategory, string>;
  sampleScam: string;
  sampleSafe: string;
}

const BASE_COPY: Record<'en' | 'uk' | 'ru', CopyPack> = {
  en: {
    mission: 'YOUR CYBERSECURITY — our mission',
    tagline: 'AI code repair, automatic secret scrubbing, AST syntax verification & OWASP security audit',
    howBtn: 'How it works',
    plansBtn: 'Plans',
    howTitle: 'How ATOL Code Fixer Works',
    howSteps: [
      '1. Language selection is optional — AI automatically detects Python, JS/TS, SQL, Go, Rust & more.',
      '2. Paste broken or vulnerable code (API keys and passwords are scrubbed automatically before AI review).',
      '3. Tap Repair Code — AI compares 2–3 architectural alternatives and verifies AST syntax.'
    ],
    planTitle: 'ATOL Code Fixer · Plans',
    freeDesc: 'Free ($0/mo): 5 fixes/24h (up to 5,000 chars), secret scrubbing + AST check.',
    persDesc: 'PRO ($9.99/mo): 150 fixes/mo (up to 20,000 chars), OWASP security audit, priority queue.',
    famDesc: 'Studio & API ($19.99/mo): 350 fixes/mo (up to 35,000 chars) + API key for IDE & CI/CD.',
    
    payBtn: 'Pay',
    shieldNote: 'BONUS: ATOL SHIELD Enterprise ($99/mo) includes free access to Studio & API ($19.99/mo). Lite ($9) & PRO ($29) plans require a separate Code Fixer key.',

    
    placeholder: 'Paste broken code, stack trace, or snippet for OWASP security audit...',
    paste: 'Paste',
    clear: 'Clear',
    testScam: 'Test Bug',
    testSafe: 'Test Clean',
    scanBtn: 'Repair Code',
    scanning: 'Repairing...',
    riskScore: 'Confidence',
    safe: 'SYNTAX VERIFIED',
    suspicious: 'REPAIRED & VERIFIED',
    danger: 'SECURITY FIXED',
    redFlags: 'Root Cause',
    advice: 'Architectural Fix',
    linkXray: 'Alternatives Compared',
    history: 'Recent Repairs',
    proKey: 'Access Key',
    proHint: 'Free: 5 fixes/24h. Enter your ATOL Code Fixer or ATOL SHIELD key.',
    
    save: 'Save',
    cats: { auto: 'Auto-Detect', python: 'Python', javascript: 'JS / TS', sql: 'SQL / DB', security: 'OWASP Audit' },
    sampleScam: 'def check(x)\n    DB_PASS = "AdminSecret2026!"\n    if x > 10\n        return {"ok": True, "p": DB_PASS}',
    
    sampleSafe: 'def check(x: int) -> dict:\n    return {"ok": x > 10}'
  },
  
  uk: {
    mission: 'ВАША КІБЕРБЕЗПЕКА — наша місія',
    tagline: 'ШІ-ремонт коду, очищення секретів, перевірка AST та аудит безпеки OWASP',
    howBtn: 'Як це працює',
    plansBtn: 'Тарифи',
    howTitle: 'Як працює ATOL Code Fixer',
    howSteps: [
      '1. Вибір мови необов’язковий — система автоматично розпізнає Python, JS/TS, SQL, Go, Rust та інші мови.',
      '2. Вставте фрагмент коду з багом або вразливістю (API-ключі та паролі очищаються автоматично до відправки).',
      '3. Натисніть Виправити — ШІ порівняє 2–3 архітектурні варіанти та перевірить синтаксис AST.'
    ],
    planTitle: 'ATOL Code Fixer · Тарифи',
    freeDesc: 'Free ($0/міс): 5 фіксів/24 год (до 5 000 символів), очищення секретів + перевірка AST.',
    persDesc: 'PRO ($9.99/міс): 150 фіксів/міс (до 20 000 символів), аудит OWASP, пріоритетна черга.',
    famDesc: 'Studio & API ($19.99/міс): 350 фіксів/міс (до 35 000 символів) + API-ключ для IDE та CI/CD.',
    
    payBtn: 'Оплатити',
    shieldNote: 'БОНУС: Тариф ATOL SHIELD Enterprise ($99/міс) включає безкоштовний доступ до Studio & API ($19.99/міс). Для тарифів Lite ($9) та PRO ($29) потрібен окремий ключ Code Fixer.',
    
    placeholder: 'Вставте код із помилкою або фрагмент для аудиту безпеки...',
    paste: 'Вставити',
    clear: 'Очистити',
    testScam: 'Тест багу',
    testSafe: 'Тест норми',
    scanBtn: 'Виправити код',
    scanning: 'Аналізуємо...',
    riskScore: 'Точність',
    safe: 'СИНТАКСИС OK',
    suspicious: 'ВИПРАВЛЕНО',
    danger: 'УСУНЕНО ВРАЗЛИВІСТЬ',
    redFlags: 'Причина помилки',
    advice: 'Архітектурне рішення',
    linkXray: 'Порівняння альтернатив',
    history: 'Історія ремонтів',
    proKey: 'Ключ доступу',
    proHint: 'Безкоштовно: 5 фіксів/24 год. Введіть ключ ATOL Code Fixer або ATOL SHIELD.',
    
    save: 'Зберегти',
    cats: { auto: 'Авто-вибір', python: 'Python', javascript: 'JS / TS', sql: 'SQL / БД', security: 'Аудит OWASP' },
    sampleScam: 'def check(x)\n    DB_PASS = "AdminSecret2026!"\n    if x > 10\n        return {"ok": True, "p": DB_PASS}',
    
    sampleSafe: 'def check(x: int) -> dict:\n    return {"ok": x > 10}'
  },
  ru: {
    mission: 'ВАША КИБЕРБЕЗОПАСНОСТЬ — наша миссия',
    tagline: 'ИИ-ремонт кода, очистка секретов, проверка AST и аудит безопасности OWASP',
    howBtn: 'Как это работает',
    plansBtn: 'Тарифы',
    howTitle: 'Как работает ATOL Code Fixer',
    howSteps: [
      '1. Выбор языка необязателен — система автоматически определяет Python, JS/TS, SQL, Go, Rust и другие языки.',
      '2. Вставьте фрагмент кода с ошибкой или уязвимостью (API-ключи и пароли вырезаются автоматически до отправки).',
      '3. Нажмите Исправить — ИИ сравнит 2–3 архитектурных варианта и проверит синтаксис AST.'
    ],
    planTitle: 'ATOL Code Fixer · Тарифы',
    freeDesc: 'Free ($0/мес): 5 фиксов/24 ч (до 5 000 символов), очистка секретов + проверка AST.',
    persDesc: 'PRO ($9.99/мес): 150 фиксов/мес (до 20 000 символов), аудит OWASP, приоритет.',
    famDesc: 'Studio & API ($19.99/мес): 350 фиксов/мес (до 35 000 символов) + API-ключ для IDE и CI/CD.',
    
    payBtn: 'Оплатить',
    shieldNote: 'БОНУС: Тариф ATOL SHIELD Enterprise ($99/мес) включает бесплатный доступ к Studio & API ($19.99/мес). Для тарифов Lite ($9) и PRO ($29) требуется отдельный ключ Code Fixer.',
    
    placeholder: 'Вставьте код с ошибкой или фрагмент для аудита безопасности...',
    paste: 'Вставить',
    clear: 'Очистить',
    testScam: 'Тест бага',
    testSafe: 'Тест нормы',
    scanBtn: 'Исправить код',
    scanning: 'Ремонтируем...',
    riskScore: 'Точность',
    safe: 'СИНТАКСИС OK',
    suspicious: 'ИСПРАВЛЕНО',
    danger: 'УСТРАНЕНА УЯЗВИМОСТЬ',
    redFlags: 'Причина ошибки',
    advice: 'Архитектурное решение',
    linkXray: 'Сравнение альтернатив',
    history: 'История ремонтов',
    proKey: 'Ключ доступа',
    proHint: 'Бесплатно: 5 фиксов/24 ч. Введите ключ ATOL Code Fixer или ATOL SHIELD.',
    
    save: 'Сохранить',
    cats: { auto: 'Авто-выбор', python: 'Python', javascript: 'JS / TS', sql: 'SQL / БД', security: 'Аудит OWASP' },
    sampleScam: 'def check(x)\n    DB_PASS = "AdminSecret2026!"\n    if x > 10\n        return {"ok": True, "p": DB_PASS}',
    
    sampleSafe: 'def check(x: int) -> dict:\n    return {"ok": x > 10}'
  },
};

export const COPY: Record<LangCode, CopyPack> = {
  en: BASE_COPY.en,
  uk: BASE_COPY.uk,
  ru: BASE_COPY.ru,
  pl: BASE_COPY.en,
  de: BASE_COPY.en,
  fr: BASE_COPY.en,
  es: BASE_COPY.en,
  it: BASE_COPY.en,
  ja: BASE_COPY.en,
  zh: BASE_COPY.en,
  ko: BASE_COPY.en,
  th: BASE_COPY.en,
};

export function detectLang(): LangCode {
  try {
    const saved = localStorage.getItem('atol_code_fixer_lang') as LangCode | null;
    if (saved && saved in COPY) return saved;
    const nav = (navigator.language || 'en').slice(0, 2).toLowerCase() as LangCode;
    return nav in COPY ? nav : 'en';
  } catch {
    return 'en';
  }
}
export interface DemoExplanation {
  rootCause: string;
  alternatives: string;
}

const DEMO_EXPLANATIONS: Record<LangCode, DemoExplanation> = {
  en: {
    rootCause: "Hardcoded database credentials pose a severe security risk, and the function lacks error handling or return types for inputs where x <= 10.",
    alternatives: "Storing credentials in environment variables was chosen over external secret managers to keep the fix self-contained while eliminating hardcoded leaks.",
  },
  uk: {
    rootCause: "Жорстко зашиті облікові дані БД становлять критичний ризик безпеки, а функція не має обробки помилок та типізації повернення для значень x <= 10.",
    alternatives: "Зберігання секретів у змінних оточення обрано замість зовнішніх менеджерів секретів, щоб виправлення залишалося автономним і повністю усувало витік пароля в коді.",
  },
  ru: {
    rootCause: "Жёстко зашитые учётные данные БД создают критический риск безопасности, а функция не имеет обработки ошибок и явного возврата для случаев x <= 10.",
    alternatives: "Хранение секретов в переменных окружения выбрано вместо внешних менеджеров секретов, чтобы исправление оставалось автономным и полностью исключало утечку пароля в коде.",
  },
  pl: {
    rootCause: "Zahardkodowane poświadczenia bazy danych stanowią poważne zagrożenie bezpieczeństwa, a funkcja nie obsługuje błędów ani typów zwracanych dla x <= 10.",
    alternatives: "Przechowywanie poświadczeń w zmiennych środowiskowych wybrano zamiast zewnętrznych menedżerów sekretów, aby poprawka była samodzielna i eliminowała wyciek hasła.",
  },
  de: {
    rootCause: "Hartcodierte Datenbank-Zugangsdaten stellen ein hohes Sicherheitsrisiko dar, zudem fehlen Fehlerbehandlung und Rückgabetypen für Eingaben mit x <= 10.",
    alternatives: "Umgebungsvariablen wurden externen Secret-Managern vorgezogen, damit der Fix eigenständig bleibt und hartcodierte Passwort-Leaks vollständig beseitigt.",
  },
  fr: {
    rootCause: "Les identifiants de base de données codés en dur posent un risque critique, et la fonction manque de gestion d'erreurs ou de retour explicite lorsque x <= 10.",
    alternatives: "Les variables d'environnement ont été choisies plutôt qu'un gestionnaire externe afin de garder le correctif autonome tout en éliminant les fuites de secrets.",
  },
  es: {
    rootCause: "Las credenciales de base de datos codificadas representan un grave riesgo de seguridad, y la función carece de manejo de errores o retorno para x <= 10.",
    alternatives: "Se eligieron variables de entorno en lugar de gestores externos de secretos para mantener la solución autocontenida y eliminar filtraciones en el código.",
  },
  it: {
    rootCause: "Le credenziali del database hardcoded rappresentano un grave rischio di sicurezza e la funzione manca di gestione degli errori o valori di ritorno per x <= 10.",
    alternatives: "Le variabili d'ambiente sono state preferite ai gestori esterni di segreti per mantenere la correzione autonoma ed eliminare perdite di credenziali nel codice.",
  },
  ja: {
    rootCause: "ハードコードされたDB認証情報は重大なセキュリティリスクとなり、x <= 10 の入力に対するエラー処理や戻り値の型定義も欠落しています。",
    alternatives: "外部シークレットマネージャーではなく環境変数を選択することで、単体で完結する修正を保ちつつ認証情報のハードコード漏洩を解消しました。",
  },
  zh: {
    rootCause: "硬编码的数据库凭据会带来严重的安全风险，且该函数在 x <= 10 时缺少错误处理和明确的返回类型。",
    alternatives: "选择环境变量而非外部密钥管理器，可在保持修复方案独立自洽的同时彻底消除硬编码凭据泄露。",
  },
  ko: {
    rootCause: "하드코딩된 DB 자격 증명은 심각한 보안 위험을 초래하며, x <= 10 입력에 대한 오류 처리와 반환 타입 정의가 누락되어 있습니다.",
    alternatives: "외부 시크릿 매니저 대신 환경 변수를 선택하여 코드를 독립적으로 유지하면서도 하드코딩된 비밀번호 유출을 원천 차단했습니다.",
  },
  th: {
    rootCause: "ข้อมูลรับรองฐานข้อมูลที่ฝังไว้ในโค้ดมีความเสี่ยงด้านความปลอดภัยสูง และฟังก์ชันขาดการจัดการข้อผิดพลาดหรือค่าที่ส่งกลับเมื่อ x <= 10",
    alternatives: "เลือกใช้ตัวแปรสภาพแวดล้อมแทนตัวจัดการความลับภายนอก เพื่อให้โค้ดทำงานได้ด้วยตนเองและขจัดการรั่วไหลของรหัสผ่านในโค้ด",
  },
};

export function getDemoExplanation(lang: LangCode): DemoExplanation {
  return DEMO_EXPLANATIONS[lang] || DEMO_EXPLANATIONS.en;
}

    
   
    
    
    
    
  
