import React, { useEffect, useState } from 'react';
import {
  ShieldAlert, ShieldX, Link2, Sparkles, ClipboardPaste, Trash2,
  KeyRound, History, AlertTriangle, CheckCircle2, HelpCircle, CreditCard,
  Settings, Copy, Check
} from 'lucide-react';
import {
  ScamCategory, ScamResult, HistoryItem, WhoAmI, AdminOverview,
  checkScam, getSavedKey, setSavedKey, fetchWhoAmI, adminIssueSgKey,
  recordVisit, adminGetOverview, adminSetKeyRevoked
} from './api';
import { COPY, LANGUAGES, LangCode, detectLang } from './i18n';
import { AtolHumanGate } from './components/AtolHumanGate';

const CAT_ORDER: ScamCategory[] = ['links', 'messages', 'jobs', 'marketplace', 'business'];

const PAY_PERSONAL_URL = 'https://' + 'app.agentaos.ai/pay/aDgb-xafLLZwz9uIrMjAMA';
const PAY_FAMILY_URL = 'https://' + 'app.agentaos.ai/pay/J0LQrI0QkRUN2u-XtAesnQ';



export default function App() {
  const [lang, setLang] = useState<LangCode>(detectLang);
  const [cat, setCat] = useState<ScamCategory>('links');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ScamResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [apiKey, setApiKey] = useState(getSavedKey);
  const [keyInput, setKeyInput] = useState(getSavedKey);
  const [who, setWho] = useState<WhoAmI | null>(null);
  const [panel, setPanel] = useState<'none' | 'key' | 'guide' | 'plans' | 'admin'>('none');
  const [legal, setLegal] = useState<'none' | 'terms' | 'privacy' | 'refund'>('none');
  const [sgPlan, setSgPlan] = useState<'sg_personal' | 'sg_family'>('sg_personal');
  const [sgLabel, setSgLabel] = useState('');
  const [issuedKey, setIssuedKey] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminData, setAdminData] = useState<AdminOverview | null>(null);
  const [copied, setCopied] = useState(false);

  const t = COPY[lang];
  const isTwa = typeof window !== 'undefined' && (document.referrer.startsWith('android-app://') || new URLSearchParams(window.location.search).get('twa') === '1');
  
  useEffect(() => {
    recordVisit();
  }, []);
    useEffect(() => {
    const playClickSound = () => {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(620, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.04);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
        setTimeout(() => ctx.close().catch(() => {}), 80);
      } catch {}
    };
    const onBtnClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest('button')) playClickSound();
    };
    document.addEventListener('click', onBtnClick, true);
    return () => document.removeEventListener('click', onBtnClick, true);
  }, []);


useEffect(() => {
    if (!apiKey) { setWho(null); return; }
    let cancelled = false;
    fetchWhoAmI(apiKey)
      .then((res) => { if (!cancelled) setWho(res); })
      .catch(() => { if (!cancelled) setWho(null); });
    return () => { cancelled = true; };
  }, [apiKey]);
  

  const loadAdmin = async () => {
    setAdminBusy(true);
    setError('');
    try {
      setAdminData(await adminGetOverview());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Admin load failed');
    } finally {
      setAdminBusy(false);
    }
  };

  const changeLang = (next: LangCode) => {
    setLang(next);
    try { localStorage.setItem('atol_scam_lang', next); } catch {}
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) { setText(clip); setError(''); }
    } catch {
      setError('Clipboard blocked — paste manually.');
    }
  };

  const handleScan = async (overrideText?: string, overrideCat?: ScamCategory) => {
    const payload = (overrideText ?? text).trim();
    const activeCat = overrideCat ?? cat;
    if (!payload || loading) return;
    setLoading(true);
    setError('');
    setResult(null);
    
    try {
      const res = await checkScam(payload, activeCat);
      setResult(res);
      setHistory((prev) => [{
        id: `${Date.now()}`,
        ts: Date.now(),
        snippet: payload.slice(0, 140),
        fullText: payload,
        category: activeCat,
        result: res,
      }, ...prev].slice(0, 10));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Scan failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResetKey = () => {
    setSavedKey(''); setApiKey(''); setKeyInput('');
    setWho(null); setAdminData(null); setIssuedKey('');
    setError(''); setPanel('none');
  };

  const handleSaveKey = async () => {
    const clean = keyInput.trim();
    if (!clean) { handleResetKey(); return; }
    try {
      const info = await fetchWhoAmI(clean);
      setSavedKey(clean);
      setApiKey(clean);
      setWho(info);
      setError('');
      if (info.admin) await loadAdmin();
      else setPanel('none');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Invalid key');
    }
  };
  

  const handleIssueKey = async () => {
    if (adminBusy) return;
    setAdminBusy(true);
    setError('');
    try {
      const k = await adminIssueSgKey(sgPlan, sgLabel);
      setIssuedKey(k);
      setSgLabel('');
      await loadAdmin();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Issue failed');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleToggleKey = async (name: string, revoke: boolean) => {
    if (adminBusy) return;
    setAdminBusy(true);
    setError('');
    try {
      await adminSetKeyRevoked(name, revoke);
      await loadAdmin();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setAdminBusy(false);
    }
  };

  const copyText = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const badgeLabel = who?.role || (apiKey ? 'KEY' : 'FREE');
  const isAdmin = Boolean(who?.admin);

  const riskColor = !result ? '#2dd4bf'
    : result.risk_level === 'DANGEROUS' ? '#ef4444'
    : result.risk_level === 'SUSPICIOUS' ? '#f59e0b'
    : '#10b981';

  const riskLabel = !result ? ''
    : result.risk_level === 'DANGEROUS' ? t.danger
    : result.risk_level === 'SUSPICIOUS' ? t.suspicious
    : t.safe;

  return (
    <AtolHumanGate isTwa={isTwa} productName="ATOL SCAM & LINK GUARD">
    <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at 50% 0%, #0f1f3a 0%, #060b19 55%)', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      <style>{`@keyframes atolPulse { 0%, 100% { opacity: 1; transform: scale(1); box-shadow: 0 0 8px #34d399; } 50% { opacity: 0.35; transform: scale(0.82); box-shadow: 0 0 2px #10b981; } }`}</style>
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '14px 12px 54px' }}>
        
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <img src="/icon-512.png" alt="ATOL" width={42} height={42} style={{ borderRadius: 11, flexShrink: 0, objectFit: 'cover', border: '1px solid rgba(52, 211, 153, 0.45)', boxShadow: '0 0 16px rgba(52, 211, 153, 0.25)' }} />
            <div style={{ minWidth: 0 }}>
              <div style={{
                fontWeight: 900,
                fontSize: 17.5,
                letterSpacing: '0.02em',
                lineHeight: 1.1,
                background: 'linear-gradient(180deg, #a7f3d0 0%, #34d399 45%, #059669 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 1px 0 #064e3b) drop-shadow(0 2px 0 #022c22) drop-shadow(0 5px 10px rgba(16, 185, 129, 0.4))'
              }}>
                ATOL Scam &amp; Link Guard
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34d399', display: 'inline-block', animation: 'atolPulse 2s ease-in-out infinite', flexShrink: 0 }} />
                <span style={{
                  fontSize: 13.5,
                  fontWeight: 900,
                  color: '#34d399',
                  letterSpacing: '0.04em',
                  textShadow: '0 1px 0 #064e3b, 0 2px 6px rgba(16, 185, 129, 0.4)'
                }}>
                  GUARD ACTIVE
                </span>
                <span style={{ fontSize: 10.5, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.04em' }}>
                  · PLAN: {badgeLabel}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => { const next = panel === 'key' ? 'none' : 'key'; setPanel(next); if (next === 'key' && isAdmin) loadAdmin(); }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 12px', borderRadius: 11, flexShrink: 0,
              border: `1px solid ${isAdmin ? 'rgba(251, 191, 36, 0.65)' : apiKey ? 'rgba(52, 211, 153, 0.6)' : 'rgba(56, 189, 248, 0.45)'}`,
              background: isAdmin
                ? 'linear-gradient(180deg, rgba(120, 53, 15, 0.96) 0%, rgba(69, 26, 3, 0.99) 100%)'
                : apiKey
                  ? 'linear-gradient(180deg, rgba(6, 95, 70, 0.96) 0%, rgba(2, 44, 34, 0.99) 100%)'
                  : 'linear-gradient(180deg, rgba(30, 58, 95, 0.96) 0%, rgba(15, 23, 42, 0.99) 100%)',
              boxShadow: isAdmin
                ? 'inset 0 1px 0 rgba(254, 240, 138, 0.28), 0 4px 0 #451a03, 0 6px 14px rgba(245, 158, 11, 0.3)'
                : apiKey
                  ? 'inset 0 1px 0 rgba(167, 243, 208, 0.28), 0 4px 0 #022c22, 0 6px 14px rgba(16, 185, 129, 0.3)'
                  : 'inset 0 1px 0 rgba(186, 230, 253, 0.22), 0 4px 0 #082f49, 0 6px 14px rgba(2, 132, 199, 0.25)',
              color: isAdmin ? '#fef08a' : apiKey ? '#a7f3d0' : '#e0f2fe',
              fontSize: 12, fontWeight: 800, cursor: 'pointer'
            }}
          >
            <KeyRound size={14} />
            {badgeLabel}
          </button>
        </header>

        <div style={{
          textAlign: 'center', padding: '7px 10px', borderRadius: 11, marginBottom: 10,
          border: '1px solid rgba(251, 191, 36, 0.45)',
          background: 'linear-gradient(180deg, rgba(120, 53, 15, 0.28) 0%, rgba(69, 26, 3, 0.45) 100%)',
          boxShadow: 'inset 0 1px 0 rgba(254, 240, 138, 0.15)',
          fontSize: 11.5, fontWeight: 800, color: '#fbbf24', letterSpacing: '0.02em'
        }}>
          {t.mission}
        </div>
        {(() => {
          const anonMap: Record<string, { title: string; body: string }> = {
            en: {
              title: 'YOUR ANONYMITY IN ECOSYSTEM ATOL IS GUARANTEED',
              body: 'We do not require personal data, accounts, or passwords to access our services. Your email is used solely once to deliver your access key and is never stored. Please keep your key secure — we cannot recover lost keys without compromising your privacy.',
            },
            uk: {
              title: 'ВАША АНОНІМНІСТЬ В ECOSYSTEM ATOL ГАРАНТОВАНА',
              body: 'Нам не потрібні ваші персональні дані, акаунти чи паролі для входу. Ваш email використовується одноразово виключно для доставки ключа доступу. Будь ласка, надійно зберігайте ключ — ми не зберігаємо дублікати заради вашої приватності.',
            },
            ru: {
              title: 'ВАША АНОНИМНОСТЬ В ECOSYSTEM ATOL ГАРАНТИРОВАНА',
              body: 'Нам не нужны ваши персональные данные, аккаунты или пароли для входа. Ваш email используется однократно исключительно для доставки ключа доступа. Пожалуйста, надёжно берегите ключ от утери — ради вашей приватности мы не храним персональные профили.',
            },
            pl: {
              title: 'TWOJA ANONIMOWOŚĆ W ECOSYSTEM ATOL JEST GWARANTOWANA',
              body: 'Nie wymagamy danych osobowych, kont ani haseł do korzystania z usług. Twój e-mail służy jednorazowo wyłącznie do dostarczenia klucza dostępu. Prosimy chronić klucz przed utratą — nie przechowujemy kopii w trosce o Twoją prywatność.',
            },
            de: {
              title: 'IHRE ANONYMITÄT IM ECOSYSTEM ATOL IST GARANTIERT',
              body: 'Wir benötigen keine persönlichen Daten, Konten oder Passwörter für den Zugang. Ihre E-Mail wird nur einmalig zur Zustellung Ihres Zugangsschlüssels verwendet. Bitte bewahren Sie Ihren Schlüssel sicher auf — wir speichern keine Kopien.',
            },
            fr: {
              title: 'VOTRE ANONYMAT DANS ECOSYSTEM ATOL EST GARANTI',
              body: 'Nous n’exigeons aucune donnée personnelle, compte ou mot de passe. Votre e-mail est utilisé une seule fois uniquement pour livrer votre clé d’accès. Veuillez conserver votre clé en lieu sûr — nous ne conservons aucun double.',
            },
            es: {
              title: 'SU ANONIMATO EN ECOSYSTEM ATOL ESTÁ GARANTIZADO',
              body: 'No requerimos datos personales, cuentas ni contraseñas para acceder. Su correo electrónico se utiliza una sola vez únicamente para entregar su clave de acceso. Guarde su clave de forma segura — no almacenamos copias por su privacidad.',
            },
            it: {
              title: 'IL TUO ANONIMATO IN ECOSYSTEM ATOL È GARANTITO',
              body: 'Non richiediamo dati personali, account o password per l’accesso. La tua email viene utilizzata una sola volta esclusivamente per inviare la chiave di accesso. Conserva con cura la tua chiave — non conserviamo copie per la tua privacy.',
            },
            ja: {
              title: 'ECOSYSTEM ATOL における匿名性は完全に保証されます',
              body: 'サービスの利用に個人情報、アカウント、パスワードは一切不要です。メールアドレスはアクセスキーの送付に一度だけ使用され、保存されません。プライバシー保護のため再発行はできませんので、キーは大切に保管してください。',
            },
            zh: {
              title: 'ECOSYSTEM ATOL 全面保障您的匿名性',
              body: '使用我们的服务无需任何个人资料、账号或密码。您的电子邮箱仅用于一次性发送访问密钥，绝不留存。为保护您的隐私，我们不保存密钥备份，请妥善保管您的密钥以防丢失。',
            },
            ko: {
              title: 'ECOSYSTEM ATOL에서 귀하의 익명성은 철저히 보장됩니다',
              body: '서비스 이용을 위해 개인정보, 계정 또는 비밀번호가 필요하지 않습니다. 이메일은 액세스 키 전달을 위해 단 한 번만 사용되며 저장되지 않습니다. 개인정보 보호를 위해 키 사본을 보관하지 않으니 분실에 유의해 주세요.',
            },
            th: {
              title: 'รับประกันความเป็นนิรนามของคุณใน ECOSYSTEM ATOL',
              body: 'เราไม่ต้องการข้อมูลส่วนบุคคล บัญชี หรือรหัสผ่านในการเข้าใช้งาน อีเมลของคุณจะถูกใช้เพียงครั้งเดียวเพื่อส่งคีย์การเข้าถึงเท่านั้น โปรดเก็บรักษาคีย์ของคุณไว้อย่างปลอดภัย เราไม่เก็บสำเนาเพื่อความเป็นส่วนตัวของคุณ',
            },
            hi: {
              title: 'ECOSYSTEM ATOL में आपकी गोपनीयता की पूरी गारंटी है',
              body: 'हमारी सेवाओं के उपयोग के लिए व्यक्तिगत डेटा, खाते या पासवर्ड की आवश्यकता नहीं है। आपका ईमेल केवल एक बार एक्सेस कुंजी भेजने के लिए उपयोग किया जाता है और सहेजा नहीं जाता। कृपया अपनी कुंजी सुरक्षित रखें — हम आपकी गोपनीयता के लिए इसकी प्रतियां नहीं रखते।',
            },
          };
          const b = anonMap[lang] || anonMap.en;
          return (
            <div
              style={{
                marginBottom: 10,
                padding: '10px 12px',
                borderRadius: 12,
                border: '1px solid rgba(45, 212, 191, 0.35)',
                background: 'rgba(13, 28, 36, 0.72)',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 11, fontWeight: 800, letterSpacing: '0.04em', color: '#5eead4', marginBottom: 5 }}>
                <span style={{ flexShrink: 0 }}>🛡️</span>
                <span>{b.title}</span>
              </div>
              <div style={{ fontSize: 11.5, lineHeight: 1.45, color: '#fde68a' }}>
                {b.body}
              </div>
            </div>
          );
        })()}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 5, marginBottom: 10 }}>
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              onClick={() => changeLang(item.code)}
              style={{
                padding: '6px 0', borderRadius: 8, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', textAlign: 'center',
                border: lang === item.code ? '1px solid #2dd4bf' : '1px solid #1e293b',
                background: lang === item.code ? '#2dd4bf22' : '#0f172a',
                color: lang === item.code ? '#2dd4bf' : '#94a3b8'
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

                <div style={{ display: 'grid', gridTemplateColumns: isTwa ? '1fr' : '1fr 1fr', gap: 8, marginBottom: 12 }}>
          <button
            onClick={() => setPanel(panel === 'guide' ? 'none' : 'guide')}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 10px', borderRadius: 12,
              border: '1px solid rgba(56, 189, 248, 0.5)',
              background: 'linear-gradient(180deg, rgba(12, 74, 110, 0.95) 0%, rgba(8, 47, 73, 0.98) 100%)',
              boxShadow: 'inset 0 1px 0 rgba(186, 230, 253, 0.25), 0 4px 0 #082f49, 0 6px 14px rgba(14, 165, 233, 0.28)',
              color: '#e0f2fe',
              fontSize: 12.5, fontWeight: 800, cursor: 'pointer'
            }}
          >
            <HelpCircle size={14} /> {t.howBtn}
          </button>
          {!isTwa && (
            <button
              onClick={() => setPanel(panel === 'plans' ? 'none' : 'plans')}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 10px', borderRadius: 12,
                border: '1px solid rgba(251, 191, 36, 0.55)',
                background: 'linear-gradient(180deg, rgba(120, 53, 15, 0.95) 0%, rgba(69, 26, 3, 0.98) 100%)',
                boxShadow: 'inset 0 1px 0 rgba(254, 240, 138, 0.28), 0 4px 0 #451a03, 0 6px 14px rgba(245, 158, 11, 0.3)',
                color: '#fef08a',
                fontSize: 12.5, fontWeight: 800, cursor: 'pointer'
              }}
            >
              <CreditCard size={14} /> ✦ {t.plansBtn}
            </button>
          )}
        </div>


        <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.45, margin: '0 0 12px', textAlign: 'center' }}>{t.tagline}</p>

        {panel === 'guide' && (
          <div style={{ background: '#0f172a', border: '1px solid #38bdf855', borderRadius: 14, padding: 12, marginBottom: 12, fontSize: 12.5, lineHeight: 1.55, color: '#e2e8f0' }}>
            <div style={{ fontWeight: 800, color: '#38bdf8', marginBottom: 6 }}>{t.howTitle}</div>
            {t.howSteps.map((s, i) => <div key={i} style={{ marginBottom: 3 }}>{s}</div>)}
          </div>
        )}

        {!isTwa && panel === 'plans' && (
          <div style={{ background: '#0f172a', border: '1px solid #f59e0b66', borderRadius: 14, padding: 12, marginBottom: 12, fontSize: 12.5, lineHeight: 1.5 }}>
            <div style={{ fontWeight: 800, color: '#fbbf24', marginBottom: 8 }}>{t.planTitle}</div>
            <div style={{ color: '#cbd5e1', marginBottom: 8, padding: '7px 9px', borderRadius: 9, background: '#070b14' }}>
              • {t.freeDesc}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8, padding: '8px 9px', borderRadius: 9, background: '#070b14', border: '1px solid #1e293b' }}>
              <span style={{ color: '#e2e8f0' }}>{t.persDesc}</span>
              <a href={PAY_PERSONAL_URL} target="_blank" rel="noreferrer" style={{ padding: '7px 12px', borderRadius: 8, background: '#2dd4bf', color: '#041019', fontWeight: 800, fontSize: 12, textDecoration: 'none', flexShrink: 0 }}>
                {t.payBtn} $2.99
              </a>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8, padding: '8px 9px', borderRadius: 9, background: '#070b14', border: '1px solid #f59e0b44' }}>
              <span style={{ color: '#e2e8f0' }}>{t.famDesc}</span>
              <a href={PAY_FAMILY_URL} target="_blank" rel="noreferrer" style={{ padding: '7px 12px', borderRadius: 8, background: '#f59e0b', color: '#041019', fontWeight: 800, fontSize: 12, textDecoration: 'none', flexShrink: 0 }}>
                {t.payBtn} $5.99
              </a>
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#34d399', borderTop: '1px solid rgba(52, 211, 153, 0.25)', paddingTop: 7 }}>
              {t.shieldNote}
            </div>
          </div>
        )}


          {panel === 'key' && (
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 14, padding: 14, marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 4 }}>{t.keyTitle}</div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>{t.keySub}</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Enter key..."
                style={{ flex: 1, padding: '8px 10px', borderRadius: 10, border: '1px solid #334155', background: '#020617', color: '#f8fafc', fontSize: 12 }}
              />
              <button onClick={handleSaveKey} style={{ padding: '8px 14px', borderRadius: 10, border: 'none', background: '#2dd4bf', color: '#042f2e', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                {t.save}
              </button>
              {apiKey && (
                <button onClick={handleResetKey} style={{ padding: '8px 11px', borderRadius: 10, border: '1px solid #ef444455', background: '#ef44441a', color: '#f87171', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                  Reset
                </button>
              )}
            </div>
            
            {isAdmin && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #1e293b' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Settings size={13} /> COMMAND CENTER
                  </span>
                  <button onClick={loadAdmin} disabled={adminBusy} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid #334155', background: '#020617', color: '#cbd5e1', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                    {adminBusy ? '...' : 'Refresh'}
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 10 }}>
                  <div style={{ background: '#020617', border: '1px solid #1e293b', borderRadius: 10, padding: '8px 10px' }}>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>VISITS TODAY</div>
                    <div style={{ fontSize: 16, fontWeight: 900, color: '#2dd4bf' }}>{adminData ? adminData.visits_today : '—'}</div>
                  </div>
                  <div style={{ background: '#020617', border: '1px solid #1e293b', borderRadius: 10, padding: '8px 10px' }}>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>TOTAL VISITS</div>
                    <div style={{ fontSize: 16, fontWeight: 900, color: '#38bdf8' }}>{adminData ? adminData.visits_total : '—'}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                  <select value={sgPlan} onChange={(e) => setSgPlan(e.target.value as 'sg_personal' | 'sg_family')} style={{ padding: '7px', borderRadius: 8, border: '1px solid #334155', background: '#020617', color: '#f8fafc', fontSize: 11 }}>
                    <option value="sg_personal">Personal ($2.99)</option>
                    <option value="sg_family">Family ($5.99)</option>
                  </select>
                  <input value={sgLabel} onChange={(e) => setSgLabel(e.target.value)} placeholder="client@email" style={{ flex: 1, minWidth: 0, padding: '7px 8px', borderRadius: 8, border: '1px solid #334155', background: '#020617', color: '#f8fafc', fontSize: 11 }} />
                  <button onClick={handleIssueKey} disabled={adminBusy} style={{ padding: '7px 11px', borderRadius: 8, border: 'none', background: '#fbbf24', color: '#1e1b04', fontWeight: 800, fontSize: 11, cursor: 'pointer' }}>
                    {adminBusy ? '...' : 'Issue'}
                  </button>
                </div>
                {issuedKey && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 8, padding: '6px 8px', background: '#020617', borderRadius: 8, fontSize: 11, color: '#34d399', wordBreak: 'break-all' }}>
                    <span>{issuedKey}</span>
                    <button onClick={() => copyText(issuedKey)} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #334155', background: '#0f172a', color: '#f8fafc', fontSize: 10, cursor: 'pointer', flexShrink: 0 }}>
                      {copied ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                )}
                {adminData && adminData.keys.length > 0 && (
                  <div style={{ maxHeight: 170, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {adminData.keys.map((k) => (
                      <div key={k.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '6px 8px', background: '#020617', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11 }}>
                        <span style={{ color: k.revoked ? '#64748b' : '#e2e8f0', textDecoration: k.revoked ? 'line-through' : 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k.name}</span>
                        <button onClick={() => handleToggleKey(k.name, !k.revoked)} disabled={adminBusy} style={{ padding: '3px 8px', borderRadius: 6, border: 'none', background: k.revoked ? '#10b981' : '#ef4444', color: '#fff', fontWeight: 800, fontSize: 10, cursor: 'pointer', flexShrink: 0 }}>
                          {k.revoked ? 'Unblock' : 'Block'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, marginBottom: 12 }}>
          {CAT_ORDER.map((c, idx) => (
            <button
              key={c}
              onClick={() => { setCat(c); setResult(null); setError(''); }}

              style={{
                gridColumn: idx < 3 ? 'span 2' : 'span 3',
                padding: '8px 4px', borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: 'pointer', textAlign: 'center',
                border: cat === c ? '1px solid #2dd4bf' : '1px solid #1e293b',
                background: cat === c ? '#2dd4bf22' : '#0f172a',
                color: cat === c ? '#2dd4bf' : '#94a3b8'
              }}
            >
              {t.cats[c]}
            </button>
          ))}
        </div>

        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 16, padding: 12, marginBottom: 14 }}>
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.placeholder}
            style={{
              width: '100%', boxSizing: 'border-box', background: '#070b14', color: '#f8fafc',
              border: '1px solid #1e293b', borderRadius: 11, padding: 10, fontSize: 14, lineHeight: 1.45, resize: 'vertical'
            }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
            <button
              onClick={() => { setText(t.sampleScam); handleScan(t.sampleScam); }}
              style={{
                padding: '10px 10px',
                borderRadius: 12,
                border: '1px solid rgba(251, 113, 133, 0.55)',
                background: 'linear-gradient(180deg, rgba(136, 19, 55, 0.95) 0%, rgba(76, 5, 25, 0.98) 100%)',
                boxShadow: 'inset 0 1px 0 rgba(254, 205, 211, 0.28), 0 4px 0 #4c0519, 0 6px 14px rgba(244, 63, 94, 0.28)',
                color: '#fecdd3',
                fontSize: 12.5,
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              {t.testScam}
            </button>
            <button
              onClick={() => { setText(t.sampleSafe); handleScan(t.sampleSafe); }}
              style={{
                padding: '10px 10px',
                borderRadius: 12,
                border: '1px solid rgba(52, 211, 153, 0.55)',
                background: 'linear-gradient(180deg, rgba(6, 95, 70, 0.95) 0%, rgba(2, 44, 34, 0.98) 100%)',
                boxShadow: 'inset 0 1px 0 rgba(167, 243, 208, 0.28), 0 4px 0 #022c22, 0 6px 14px rgba(16, 185, 129, 0.28)',
                color: '#a7f3d0',
                fontSize: 12.5,
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              {t.testSafe}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button
              onClick={handlePaste}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: '10px 12px', borderRadius: 12,
                border: '1px solid rgba(56, 189, 248, 0.5)',
                background: 'linear-gradient(180deg, rgba(12, 74, 110, 0.95) 0%, rgba(8, 47, 73, 0.98) 100%)',
                boxShadow: 'inset 0 1px 0 rgba(186, 230, 253, 0.25), 0 4px 0 #082f49, 0 6px 14px rgba(14, 165, 233, 0.25)',
                color: '#e0f2fe', fontSize: 13, fontWeight: 800, cursor: 'pointer'
              }}
            >
              <ClipboardPaste size={15} /> {t.paste}
            </button>
            {text && (
              <button
                onClick={() => { setText(''); setResult(null); setError(''); }}
                aria-label={t.clear}
                style={{
                  padding: '10px 12px', borderRadius: 12,
                  border: '1px solid rgba(148, 163, 184, 0.45)',
                  background: 'linear-gradient(180deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.98) 100%)',
                  boxShadow: 'inset 0 1px 0 rgba(226, 232, 240, 0.2), 0 4px 0 #090d16',
                  color: '#cbd5e1', cursor: 'pointer'
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>

          <button
            onClick={() => handleScan()}
            disabled={loading || !text.trim()}
            style={{
              width: '100%', marginTop: 12, padding: '12px 16px', borderRadius: 12,
              border: loading || !text.trim() ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid rgba(110, 231, 183, 0.7)',
              background: loading || !text.trim()
                ? 'linear-gradient(180deg, rgba(12, 74, 110, 0.85) 0%, rgba(8, 47, 73, 0.95) 100%)'
                : 'linear-gradient(180deg, rgba(16, 185, 129, 0.98) 0%, rgba(5, 150, 105, 0.99) 100%)',
              boxShadow: loading || !text.trim()
                ? 'inset 0 1px 0 rgba(186, 230, 253, 0.22), 0 4px 0 #082f49, 0 6px 14px rgba(2, 6, 23, 0.45)'
                : 'inset 0 1px 0 rgba(209, 250, 229, 0.4), 0 4px 0 #064e3b, 0 6px 18px rgba(16, 185, 129, 0.38)',
              color: loading || !text.trim() ? '#7dd3fc' : '#ffffff',
              fontSize: 15, fontWeight: 800,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              cursor: loading || !text.trim() ? 'not-allowed' : 'pointer'
            }}
          >
            <Sparkles size={17} /> {loading ? t.scanning : t.scanBtn}
          </button>

        </div>

        {error && (
          <div style={{ background: '#ef44441f', border: '1px solid #ef444466', color: '#fecaca', borderRadius: 12, padding: 12, fontSize: 13, marginBottom: 14 }}>
            {error}
          </div>
        )}

        {result && (
          <div style={{ background: '#0f172a', border: `1px solid ${riskColor}66`, borderRadius: 16, padding: 14, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {result.risk_level === 'DANGEROUS' ? <ShieldX size={24} color={riskColor} />
                                
                  : result.risk_level === 'SUSPICIOUS' ? <ShieldAlert size={24} color={riskColor} />
                  : <CheckCircle2 size={24} color={riskColor} />}
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: riskColor }}>{riskLabel}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{result.scam_type}</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: riskColor }}>{result.scam_score}%</div>
                <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{t.riskScore}</div>
              </div>
            </div>

            <div style={{ height: 7, borderRadius: 99, background: '#1e293b', overflow: 'hidden', marginBottom: 12 }}>
              <div style={{ width: `${Math.min(100, Math.max(4, result.scam_score))}%`, height: '100%', background: riskColor, transition: 'width 0.3s ease' }} />
            </div>

            {result.red_flags?.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertTriangle size={13} color={riskColor} /> {t.redFlags}
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.5, color: '#e2e8f0' }}>
                  {result.red_flags.map((f, idx) => <li key={idx} style={{ marginBottom: 3 }}>{f}</li>)}
                </ul>
              </div>
            )}

           <div style={{ background: '#070b14', border: '1px solid #1e293b', borderRadius: 10, padding: 10 }}>
           <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 4 }}>{t.advice}</div>
           <div style={{ fontSize: 13.5, color: '#e2e8f0', lineHeight: 1.45 }}>{result.advice}</div>
           <div style={{ fontSize: 11, color: '#64748b', marginTop: 8, paddingTop: 6, borderTop: '1px solid #1e293b' }}>
             AI-assisted analysis — always verify critical links or transactions independently.
           </div>
         </div>
            

            {result.links && result.links.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Link2 size={13} /> {t.linkXray} ({result.links.length})
                </div>
                {result.links.map((lk, i) => (
                  <div key={i} style={{ background: '#070b14', border: '1px solid #1e293b', borderRadius: 10, padding: 9, marginBottom: 6, fontSize: 12 }}>
                    <div style={{ fontWeight: 700, color: lk.risk === 'HIGH' ? '#f87171' : lk.risk === 'MEDIUM' ? '#fbbf24' : '#34d399', wordBreak: 'break-all' }}>
                      {lk.domain || lk.raw}
                    </div>
                    {lk.flags?.length > 0 && <div style={{ color: '#94a3b8', marginTop: 3 }}>{lk.flags.join(' · ')}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {history.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <History size={13} /> {t.history}
            </div>
            {history.slice(0, 5).map((h) => (
              <button
                key={h.id}
                onClick={() => { setText(h.fullText); setCat(h.category); setResult(h.result); }}
                
                style={{
                  width: '100%', textAlign: 'left', background: '#0f172a', border: '1px solid #1e293b',
                  borderRadius: 11, padding: '9px 11px', marginBottom: 6, color: '#cbd5e1', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8
                }}
              >
                <span style={{ fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.snippet}</span>
                <span style={{
                  fontSize: 11, fontWeight: 800, flexShrink: 0,
                  color: h.result.risk_level === 'DANGEROUS' ? '#ef4444' : h.result.risk_level === 'SUSPICIOUS' ? '#f59e0b' : '#10b981'
                
                }}>
                  {h.result.scam_score}%
                </span>
              </button>
            ))}
          </div>
        )}

        <footer style={{ marginTop: 22, paddingTop: 14, borderTop: '1px solid #1e293b', textAlign: 'center', fontSize: 11.5, color: '#94a3b8' }}>
       {!isTwa && (
            <a
              href={'https://' + 'agentaos.ai'}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 14px',
                border: '1px solid #1e293b', borderRadius: 10, background: '#0f172a',
                color: '#cbd5e1', fontSize: 12, textDecoration: 'none', marginBottom: 12
              }}
            >
              <span>Secure checkout by <b style={{ color: '#f8fafc' }}>AgentaOS</b></span>
              <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#eb001b', display: 'inline-block' }} />
                <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#f79e1b', display: 'inline-block', marginLeft: -4 }} />
              </span>
              <span style={{ color: '#38bdf8', fontWeight: 900, fontStyle: 'italic', fontSize: 11 }}>VISA</span>
            </a>
          )}

          

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
            <button onClick={() => setLegal(legal === 'terms' ? 'none' : 'terms')} style={{ background: 'none', border: 'none', color: '#cbd5e1', textDecoration: 'underline', cursor: 'pointer', fontSize: 11.5 }}>Terms of Service</button>
            <span>·</span>
            <button onClick={() => setLegal(legal === 'privacy' ? 'none' : 'privacy')} style={{ background: 'none', border: 'none', color: '#cbd5e1', textDecoration: 'underline', cursor: 'pointer', fontSize: 11.5 }}>Privacy Policy</button>
            <span>·</span>
            <button onClick={() => setLegal(legal === 'refund' ? 'none' : 'refund')} style={{ background: 'none', border: 'none', color: '#cbd5e1', textDecoration: 'underline', cursor: 'pointer', fontSize: 11.5 }}>Refund Policy</button>
          </div>

          {legal !== 'none' && (
            <div style={{ textAlign: 'left', background: '#0f172a', border: '1px solid #334155', borderRadius: 12, padding: 11, marginBottom: 10, color: '#cbd5e1', lineHeight: 1.5 }}>
            {legal === 'terms' && (isTwa
                ? 'ATOL Scam & Link Guard Terms: Free tier includes 5 checks/day. Personal (500 checks/mo, up to 2 devices) and Family (2,000 checks/mo, up to 5 devices) are personal-use subscriptions activated via Access Key. Automated scraping or key sharing outside tier limits is prohibited.'
                : 'ATOL Scam & Link Guard Terms: Free tier includes 5 checks/day. Personal ($2.99/mo, 500 checks, up to 2 devices) and Family ($5.99/mo, 2,000 checks, up to 5 devices) are personal-use subscriptions. Automated scraping or key sharing outside tier limits is prohibited.')}
              {legal === 'privacy' && 'Privacy Policy: Submitted text and URLs are transmitted over HTTPS to ATOL servers and AI analysis models solely to generate your real-time verdict. Recent check history is kept only in temporary session memory (RAM) while the app is open and is automatically cleared when you close or refresh the page.'}

              
              
              {legal === 'refund' && 'ATOL Scam & Link Guard Refund Policy: Digital access keys are delivered immediately upon payment. Full refunds are issued within 48 hours if the service is technically unavailable via support@atolshield.online.'}
            </div>
          )}

          <div>© 2026 Oleh Pohudin (ATOL by ATLAS+OLEG)</div>
        </footer>
      </div>
      {!apiKey && !isAdmin && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 40,
          background: 'rgba(15,23,42,0.96)', borderTop: '1px solid #1e293b',
          padding: '8px 14px', display: 'flex', justifyContent: 'center'
        }}>
          <div style={{ width: '100%', maxWidth: 560, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 11.5, color: '#94a3b8' }}>Free Tier (5/day) • <b style={{ color: '#cbd5e1' }}>ATOL Network</b></span>
            <button
              onClick={() => {
                setPanel(isTwa ? 'key' : 'plans');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              style={{ padding: '5px 11px', borderRadius: 8, border: 'none', background: '#10b981', color: '#042f2e', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' }}
            >
              {isTwa ? 'Access Key' : 'Upgrade ($2.99)'}
            </button>
            
          </div>
        </div>
            )}
    </div>
    </AtolHumanGate>
  );
}
      

