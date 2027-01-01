import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles, ClipboardPaste, Trash2, KeyRound, History, AlertTriangle,
  CheckCircle2, HelpCircle, CreditCard, Settings, Copy, Check, ShieldCheck, Code2,
  Upload, Download, Share2
} from 'lucide-react';
import {
  CodeCategory, CodeFixResult, HistoryItem, WhoAmI, AdminOverview,
  repairCode, getSavedKey, setSavedKey, fetchWhoAmI, adminIssueSgKey,
  recordVisit, adminGetOverview, adminSetKeyRevoked
} from './api';
import { COPY, LANGUAGES, LangCode, detectLang, getDemoExplanation } from './i18n';

import { AtolHumanGate } from './components/AtolHumanGate';

const CAT_ORDER: CodeCategory[] = ['auto', 'python', 'javascript', 'sql', 'security'];

const AGENTA_BASE = 'https://' + 'app.agentaos' + '.ai/pay/';
const PAY_PRO_URL = AGENTA_BASE + 'x4mhjJw0R9ZTikRfa78Cjg';
const PAY_STUDIO_URL = AGENTA_BASE + 'hNkFx_EJon7s4pHYgWh-LA';

export default function App() {
  const [lang, setLang] = useState<LangCode>(detectLang);
  const [cat, setCat] = useState<CodeCategory>('auto');
  const [text, setText] = useState('');
  const [errNote, setErrNote] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(false);
  
  const [error, setError] = useState('');
  const [result, setResult] = useState<CodeFixResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [apiKey, setApiKey] = useState(getSavedKey);
  const [keyInput, setKeyInput] = useState(getSavedKey);
  const [who, setWho] = useState<WhoAmI | null>(null);
  const [panel, setPanel] = useState<'none' | 'key' | 'guide' | 'plans' | 'admin'>('none');
  const [legal, setLegal] = useState<'none' | 'terms' | 'privacy' | 'refund'>('none');
  const [cfPlan, setCfPlan] = useState<'cf_pro' | 'cf_studio'>('cf_pro');
  const [cfLabel, setCfLabel] = useState('');
  const [issuedKey, setIssuedKey] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminData, setAdminData] = useState<AdminOverview | null>(null);
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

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
    try { localStorage.setItem('atol_code_fixer_lang', next); } catch {}
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) { setText(clip); setError(''); }
    } catch {
      setError('Clipboard blocked — paste manually.');
    }
  };
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('File exceeds 5 MB limit.');
      e.target.value = '';
      return;
    }
    try {
      const content = await file.slice(0, 60000).text();
      
      setText(content);
      setUploadedFileName(file.name);
      setResult(null);
      setError('');
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (ext === 'py') setCat('python');
      else if (['js', 'ts', 'tsx', 'jsx'].includes(ext)) setCat('javascript');
      else if (ext === 'sql') setCat('sql');
    } catch {
      setError('Could not read file.');
    } finally {
      e.target.value = '';
    }
  };

  const getFixedFileName = () => {
    const extMap: Record<string, string> = { python: 'py', javascript: 'js', typescript: 'ts', sql: 'sql', html: 'html', css: 'css', json: 'json', bash: 'sh', go: 'go', rust: 'rs', java: 'java', cpp: 'cpp', csharp: 'cs', php: 'php', ruby: 'rb' };
    if (uploadedFileName && uploadedFileName.includes('.')) {
      const idx = uploadedFileName.lastIndexOf('.');
      return `${uploadedFileName.slice(0, idx)}_fixed${uploadedFileName.slice(idx)}`;
    }
    const langKey = (result?.language || '').toLowerCase();
    return `fixed_code.${extMap[langKey] || 'txt'}`;
  };

  const handleDownloadFixed = () => {
    if (!result?.fixed_code) return;
    const fileName = getFixedFileName();
    const blob = new Blob([result.fixed_code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    
  };

  const handleShareFixed = async () => {
    if (!result?.fixed_code) return;
    const fileName = getFixedFileName();
    const safeShareName = fileName.replace(/\./g, '_') + '.txt';
    try {
      const file = new File([result.fixed_code], safeShareName, { type: 'text/plain' });
      await navigator.share({ files: [file], title: fileName });
      return;
    } catch {
      // fallback to text share
    }
    try {
      if (navigator.share) {
        await navigator.share({ title: fileName, text: result.fixed_code });
      }
    } catch {
      // user cancelled
    }
  };


  


  const handleRepair = async (overrideText?: string, overrideCat?: CodeCategory) => {
    const payload = (overrideText ?? text).trim();
    const activeCat = overrideCat ?? cat;
    if (!payload || loading) return;
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const langHint = lang !== 'en' ? `[Reply in language: ${lang}]` : '';
      const combinedNote = [errNote.trim(), langHint].filter(Boolean).join(' ');
      const res = await repairCode(payload, activeCat, combinedNote);
      if (payload === t.sampleScam && lang !== 'en') {
        const demo = getDemoExplanation(lang);
        res.root_cause = demo.rootCause;
        res.alternatives_compared = demo.alternatives;
      }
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
      setError(e instanceof Error ? e.message : 'Code repair failed');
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
    const low = clean.toLowerCase();
    if (low.startsWith('sg_') || low.startsWith('ds_') || low.startsWith('atol_lite_')) {
      setError('This key is for another ATOL app. Use a Code Fixer or Ecosystem Bundle key.');
      return;
    }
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
      const k = await adminIssueSgKey(cfPlan, cfLabel);
      setIssuedKey(k);
      setCfLabel('');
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

  const copyText = async (val: string, isCode = false) => {
    try {
      await navigator.clipboard.writeText(val);
      if (isCode) { setCodeCopied(true); setTimeout(() => setCodeCopied(false), 2000); }
      else { setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  };
  const badgeLabel = who?.role || (apiKey ? 'KEY' : 'FREE');
  const isAdmin = Boolean(who?.admin);

  return (
    <AtolHumanGate isTwa={isTwa} productName="ATOL CODE FIXER">
    <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at 50% 0%, #0f1f3a 0%, #060b19 55%)', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <style>{`@keyframes atolPulse { 0%, 100% { opacity: 1; transform: scale(1); box-shadow: 0 0 8px #34d399; } 50% { opacity: 0.35; transform: scale(0.82); box-shadow: 0 0 2px #10b981; } }`}</style>
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '14px 12px 76px' }}>
          <div style={{ marginBottom: 12, borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(52, 211, 153, 0.45)', boxShadow: '0 10px 28px rgba(2, 6, 23, 0.65), 0 0 24px rgba(16, 185, 129, 0.18)', background: '#071324' }}>
            <img
              src="/banner-code-fixer.jpg"
              alt="ATOL Code Fixer"
              style={{ width: '100%', height: 'auto', display: 'block' }}
              
            />
          </div>
          <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flexWrap: 'wrap' }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#34d399', display: 'inline-block', animation: 'atolPulse 2s ease-in-out infinite', flexShrink: 0 }} />
              <span style={{ fontSize: 13.5, fontWeight: 900, color: '#34d399', letterSpacing: '0.04em', textShadow: '0 1px 0 #064e3b, 0 2px 6px rgba(16, 185, 129, 0.4)' }}>
                FIXER ACTIVE
              </span>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.04em' }}>
                • PLAN: {badgeLabel}
              </span>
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
              color: isAdmin ? '#fef08a' : apiKey ? '#a7f3d0' : '#e0f2fe',
              fontSize: 12, fontWeight: 800, cursor: 'pointer'
            }}
          >
            <KeyRound size={14} /> {badgeLabel}
          </button>
        </header>
        <div style={{ marginBottom: 10, padding: '9px 12px', borderRadius: 12, border: '1px solid rgba(52, 211, 153, 0.35)', background: 'rgba(6, 78, 59, 0.28)' }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#34d399', marginBottom: 4 }}>
            {lang === 'uk' ? '⚡ Швидкий старт (3 кроки)' : lang === 'ru' ? '⚡ Быстрый старт (3 шага)' : lang === 'pl' ? '⚡ Szybki start (3 kroki)' : lang === 'de' ? '⚡ Schnellstart (3 Schritte)' : lang === 'fr' ? '⚡ Démarrage rapide (3 étapes)' : lang === 'es' ? '⚡ Inicio rápido (3 pasos)' : lang === 'it' ? '⚡ Avvio rapido (3 passaggi)' : lang === 'ja' ? '⚡ クイックスタート（3ステップ）' : lang === 'zh' ? '⚡ 快速开始（3步）' : lang === 'ko' ? '⚡ 빠른 시작 (3단계)' : lang === 'th' ? '⚡ เริ่มต้นใช้งานด่วน (3 ขั้นตอน)' : '⚡ Quick Start (3 Steps)'}
          </div>
          <div style={{ fontSize: 11.5, lineHeight: 1.45, color: '#e2e8f0' }}>
            {lang === 'uk'
              ? '1. Оберіть мову коду або режим нижче → 2. Вставте фрагмент коду чи лог помилки → 3. Натисніть Repair Code, щоб отримати чисте виправлення.'
              : lang === 'ru'
              ? '1. Выберите язык кода или режим ниже → 2. Вставьте фрагмент кода или лог ошибки → 3. Нажмите Repair Code для мгновенного исправления.'
              : lang === 'pl'
              ? '1. Wybierz język kodu lub tryb poniżej → 2. Wklej kod lub log błędu → 3. Kliknij Repair Code, aby uzyskać gotową poprawkę.'
              : lang === 'de'
              ? '1. Wählen Sie unten Sprache oder Modus → 2. Code oder Fehlerlog einfügen → 3. Auf Repair Code tippen für sofortige Korrektur.'
              : lang === 'fr'
              ? '1. Choisissez le langage ou le mode ci-dessous → 2. Collez votre code ou erreur → 3. Appuyez sur Repair Code pour corriger.'
              : lang === 'es'
              ? '1. Elige el lenguaje o modo abajo → 2. Pega tu código o error → 3. Pulsa Repair Code para obtener la solución.'
              : lang === 'it'
              ? '1. Scegli linguaggio o modalità sotto → 2. Incolla il codice o l’errore → 3. Tocca Repair Code per la correzione.'
              : lang === 'ja'
              ? '1. 下で言語またはモードを選択 → 2. コードやエラーログを貼り付け → 3. Repair Code を押して即座に修正。'
              : lang === 'zh'
              ? '1. 在下方选择代码语言或模式 → 2. 粘贴代码或报错日志 → 3. 点击 Repair Code 获取修复结果。'
              : lang === 'ko'
              ? '1. 아래에서 코드 언어 또는 모드 선택 → 2. 코드나 오류 로그 붙여넣기 → 3. Repair Code를 눌러 즉시 수정.'
              : lang === 'th'
              ? '1. เลือกภาษาโค้ดหรือโหมดด้านล่าง → 2. วางโค้ดหรือบันทึกข้อผิดพลาด → 3. กด Repair Code เพื่อรับโค้ดที่แก้ไขแล้ว'
              : '1. Choose code language or mode below → 2. Paste broken code or error log → 3. Tap Repair Code for instant AI fix.'}
          </div>
        </div>


        <div style={{
          textAlign: 'center', padding: '7px 10px', borderRadius: 11, marginBottom: 10,
          border: '1px solid rgba(251, 191, 36, 0.45)',
          background: 'linear-gradient(180deg, rgba(120, 53, 15, 0.28) 0%, rgba(69, 26, 3, 0.45) 100%)',
          fontSize: 11.5, fontWeight: 800, color: '#fbbf24', letterSpacing: '0.02em'
        }}>
          {t.mission}
        </div>

        <div style={{ marginBottom: 10, padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(45, 212, 191, 0.35)', background: 'rgba(13, 28, 36, 0.72)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, letterSpacing: '0.04em', color: '#5eead4', marginBottom: 4 }}>
            <span>🛡️</span>
            <span>{lang === 'uk' ? 'ВАША АНОНІМНІСТЬ В ECOSYSTEM ATOL ГАРАНТОВАНА' : lang === 'ru' ? 'ВАША АНОНИМНОСТЬ В ECOSYSTEM ATOL ГАРАНТИРОВАНА' : 'YOUR ANONYMITY IN ECOSYSTEM ATOL IS GUARANTEED'}</span>
          </div>
          <div style={{ fontSize: 11.5, lineHeight: 1.45, color: '#fde68a' }}>
            {lang === 'uk'
              ? 'Нам не потрібні персональні дані чи акаунти. Усі API-ключі та паролі у вашому коді автоматично вирізаються до відправки в ШІ, а сам код не зберігається на сервері.'
              : lang === 'ru'
                ? 'Нам не нужны персональные данные или аккаунты. Все API-ключи и пароли в вашем коде автоматически вырезаются до отправки в ИИ, а сам код не сохраняется на сервере.'
                : 'No personal data or accounts required. All API keys and secrets in your code are automatically scrubbed before AI processing, and your code is never stored on disk.'}
          </div>
        </div>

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
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px', borderRadius: 12,
              border: '1px solid rgba(56, 189, 248, 0.5)',
              background: 'linear-gradient(180deg, rgba(12, 74, 110, 0.95) 0%, rgba(8, 47, 73, 0.98) 100%)',
              color: '#e0f2fe', fontSize: 12.5, fontWeight: 800, cursor: 'pointer'
            }}
          >
            <HelpCircle size={14} /> {t.howBtn}
          </button>
          {!isTwa && (
            <button
              onClick={() => setPanel(panel === 'plans' ? 'none' : 'plans')}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px', borderRadius: 12,
                border: '1px solid rgba(251, 191, 36, 0.55)',
                background: 'linear-gradient(180deg, rgba(120, 53, 15, 0.95) 0%, rgba(69, 26, 3, 0.98) 100%)',
                color: '#fef08a', fontSize: 12.5, fontWeight: 800, cursor: 'pointer'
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
            <div style={{ color: '#cbd5e1', marginBottom: 8, padding: '7px 9px', borderRadius: 9, background: '#070b14' }}>• {t.freeDesc}</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8, padding: '8px 9px', borderRadius: 9, background: '#070b14', border: '1px solid #1e293b' }}>
              <span style={{ color: '#e2e8f0' }}>{t.persDesc}</span>
              <a href={PAY_PRO_URL} target="_blank" rel="noreferrer" style={{ padding: '7px 12px', borderRadius: 8, background: '#2dd4bf', color: '#041019', fontWeight: 800, fontSize: 12, textDecoration: 'none', flexShrink: 0 }}>
                {t.payBtn} $9.99
              </a>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8, padding: '8px 9px', borderRadius: 9, background: '#070b14', border: '1px solid #f59e0b44' }}>
              <span style={{ color: '#e2e8f0' }}>{t.famDesc}</span>
              <a href={PAY_STUDIO_URL} target="_blank" rel="noreferrer" style={{ padding: '7px 12px', borderRadius: 8, background: '#f59e0b', color: '#041019', fontWeight: 800, fontSize: 12, textDecoration: 'none', flexShrink: 0 }}>
                {t.payBtn} $19.99
              </a>
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#34d399', borderTop: '1px solid rgba(52, 211, 153, 0.25)', paddingTop: 7 }}>{t.shieldNote}</div>
          </div>
        )}
        {panel === 'key' && (
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 14, padding: 14, marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 4 }}>{t.proKey}</div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>{t.proHint}</div>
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
              {(apiKey || keyInput.trim()) && (
          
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
                  <select value={cfPlan} onChange={(e) => setCfPlan(e.target.value as 'cf_pro' | 'cf_studio')} style={{ padding: '7px', borderRadius: 8, border: '1px solid #334155', background: '#020617', color: '#f8fafc', fontSize: 11 }}>
                    <option value="cf_pro">PRO ($9.99)</option>
                    <option value="cf_studio">Studio ($19.99)</option>
                  </select>
                  <input value={cfLabel} onChange={(e) => setCfLabel(e.target.value)} placeholder="client@email" style={{ flex: 1, minWidth: 0, padding: '7px 8px', borderRadius: 8, border: '1px solid #334155', background: '#020617', color: '#f8fafc', fontSize: 11 }} />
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
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.placeholder}
            style={{
              width: '100%', boxSizing: 'border-box', background: '#070b14', color: '#f8fafc',
              border: '1px solid #1e293b', borderRadius: 11, padding: 10, fontSize: 13, lineHeight: 1.45,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', resize: 'vertical'
            }}
          />
          <input
            type="text"
            value={errNote}
            onChange={(e) => setErrNote(e.target.value)}
            placeholder="Optional: paste error message or stack trace..."
            style={{
              width: '100%', boxSizing: 'border-box', marginTop: 8, background: '#070b14', color: '#cbd5e1',
              border: '1px solid #1e293b', borderRadius: 10, padding: '8px 10px', fontSize: 12
            }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
            <button
              onClick={() => { setText(t.sampleScam); handleRepair(t.sampleScam); }}
              style={{
                padding: '10px', borderRadius: 12, border: '1px solid rgba(251, 113, 133, 0.55)',
                background: 'linear-gradient(180deg, rgba(136, 19, 55, 0.95) 0%, rgba(76, 5, 25, 0.98) 100%)',
                color: '#fecdd3', fontSize: 12.5, fontWeight: 800, cursor: 'pointer'
              }}
            >
              {t.testScam}
            </button>
            <button
              onClick={() => { setText(t.sampleSafe); handleRepair(t.sampleSafe); }}
              style={{
                padding: '10px', borderRadius: 12, border: '1px solid rgba(52, 211, 153, 0.55)',
                background: 'linear-gradient(180deg, rgba(6, 95, 70, 0.95) 0%, rgba(2, 44, 34, 0.98) 100%)',
                color: '#a7f3d0', fontSize: 12.5, fontWeight: 800, cursor: 'pointer'
              }}
            >
              {t.testSafe}
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".py,.js,.ts,.tsx,.jsx,.sql,.json,.html,.css,.sh,.yaml,.yml,.md,.txt,.go,.rs,.java,.cpp,.c,.cs,.php,.rb,.kt,.swift"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(52, 211, 153, 0.55)', background: 'linear-gradient(180deg, rgba(6, 95, 70, 0.95) 0%, rgba(2, 44, 34, 0.98) 100%)', color: '#a7f3d0', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
            >
              <Upload size={15} /> {uploadedFileName ? uploadedFileName.slice(0, 14) : 'Upload File'}
            </button>
            <button
              onClick={handlePaste}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(56, 189, 248, 0.5)', background: 'linear-gradient(180deg, rgba(12, 74, 110, 0.95) 0%, rgba(8, 47, 73, 0.98) 100%)', color: '#e0f2fe', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
            >
              <ClipboardPaste size={15} /> {t.paste}
            </button>
            {text && (
              <button
                onClick={() => { setText(''); setErrNote(''); setUploadedFileName(''); setResult(null); setError(''); }}
                aria-label={t.clear}
                style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(148, 163, 184, 0.45)', background: '#1e293b', color: '#cbd5e1', cursor: 'pointer' }}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>


          <button
            onClick={() => handleRepair()}
            disabled={loading || !text.trim()}
            style={{
              width: '100%', marginTop: 12, padding: '12px 16px', borderRadius: 12,
              border: loading || !text.trim() ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid rgba(110, 231, 183, 0.7)',
              background: loading || !text.trim()
                ? 'linear-gradient(180deg, rgba(12, 74, 110, 0.85) 0%, rgba(8, 47, 73, 0.95) 100%)'
                : 'linear-gradient(180deg, rgba(16, 185, 129, 0.98) 0%, rgba(5, 150, 105, 0.99) 100%)',
              color: loading || !text.trim() ? '#7dd3fc' : '#ffffff',
              fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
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
          <div style={{ background: '#0f172a', border: '1px solid rgba(52, 211, 153, 0.5)', borderRadius: 16, padding: 14, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={24} color="#34d399" />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14.5, color: '#34d399' }}>{result.syntax_verified ? t.safe : t.suspicious}</div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                    {result.language.toUpperCase()}{(result.duration_ms || result.latency_ms) ? ` · ${result.duration_ms || result.latency_ms} ms` : ''}{result.free_remaining !== null && result.free_remaining !== undefined ? (result.free_remaining < 0 ? ' · ∞ Unlimited' : ` · Left: ${result.free_remaining}/${result.free_limit || 5}`) : ''}
                  </div>
                  
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 19, fontWeight: 900, color: '#34d399' }}>{result.confidence}%</div>
                <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{t.riskScore}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {result.syntax_verified && (
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 7, background: '#10b98122', color: '#34d399', border: '1px solid #10b98155' }}>
                  ✓ {result.syntax_note || 'AST Verified'}
                </span>
              )}
              {result.secrets_scrubbed > 0 && (
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 7, background: '#f59e0b22', color: '#fbbf24', border: '1px solid #f59e0b55' }}>
                  <ShieldCheck size={11} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 }} />
                  {result.secrets_scrubbed} secret(s) scrubbed
                </span>
              )}
            </div>

            <div style={{ background: '#070b14', border: '1px solid #1e293b', borderRadius: 11, padding: 10, marginBottom: 10 }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 11.5, fontWeight: 800, color: '#5eead4', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Code2 size={13} /> FIXED CODE
                </span>
              </div>


              <pre style={{ margin: 0, overflowX: 'auto', fontSize: 12.5, lineHeight: 1.45, color: '#a7f3d0', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                {result.fixed_code}
              </pre>
            </div>

            {result.root_cause && (
              <div style={{ marginBottom: 8, fontSize: 12.5, color: '#e2e8f0', lineHeight: 1.45 }}>
                <span style={{ fontWeight: 800, color: '#fbbf24' }}>{t.redFlags}: </span>{result.root_cause}
              </div>
            )}
            {result.alternatives_compared && (
              <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.45 }}>
                <span style={{ fontWeight: 800, color: '#38bdf8' }}>{t.linkXray}: </span>{result.alternatives_compared}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 12 }}>
              <button
                onClick={() => copyText(result.fixed_code, true)}
                style={{ padding: '9px 8px', borderRadius: 10, border: '1px solid #334155', background: '#070b14', color: '#e2e8f0', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                {codeCopied ? '✓ Copied' : 'Copy Code'}
              </button>
              <button
                onClick={handleDownloadFixed}
                style={{ padding: '9px 8px', borderRadius: 10, border: '1px solid #0284c766', background: '#0c4a6e66', color: '#bae6fd', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                Download
              </button>
              <button
                onClick={handleShareFixed}
                style={{ padding: '9px 8px', borderRadius: 10, border: '1px solid #10b98166', background: '#065f4666', color: '#a7f3d0', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                Share
              </button>
            </div>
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
                <span style={{ fontSize: 12, fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.snippet}</span>
                <span style={{ fontSize: 11, fontWeight: 800, flexShrink: 0, color: '#34d399' }}>{h.result.confidence}%</span>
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
                ? 'ATOL Code Fixer Terms: Free tier includes 5 repairs/24h (up to 5,000 chars). PRO (150 repairs/mo) and Studio & API (350 repairs/mo) are activated via Access Key.'
                : 'ATOL Code Fixer Terms: Free tier includes 5 repairs/24h (up to 5,000 chars). PRO ($9.99/mo, 150 repairs/mo) and Studio & API ($19.99/mo, 350 repairs/mo) are personal/team subscriptions.')}
              
              {legal === 'privacy' && 'Privacy Policy: Submitted code is scrubbed of secrets automatically and transmitted over HTTPS solely for real-time repair and AST verification. Code is never stored on disk.'}
              {legal === 'refund' && 'ATOL Code Fixer Refund Policy: Digital access keys are delivered immediately upon payment. Full refunds are issued within 48 hours if the service is technically unavailable via support@atolshield.online.'}
            </div>
          )}

          <div>© 2026 Oleh Pohudin (ATOL by ATLAS+OLEG)</div>
        </footer>
      

      {!apiKey && !isAdmin && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 40,
          background: 'rgba(15,23,42,0.96)', borderTop: '1px solid #1e293b',
          padding: '8px 14px', display: 'flex', justifyContent: 'center'
        }}>
            <div style={{ width: '100%', maxWidth: 860, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  
            <span style={{ fontSize: 11.5, color: '#94a3b8' }}>Free Tier (5/day) • <b style={{ color: '#cbd5e1' }}>ATOL Network</b></span>
            <button
              
              onClick={() => { setPanel(isTwa ? 'key' : 'plans'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              style={{ padding: '5px 11px', borderRadius: 8, border: 'none', background: '#10b981', color: '#042f2e', fontWeight: 800, fontSize: 11.5, cursor: 'pointer' }}
            >
              {isTwa ? 'Access Key' : 'Upgrade ($9.99)'}
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
  </AtolHumanGate>
  
  );
}

            
                              
