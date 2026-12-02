import { useState, useEffect, useCallback, useRef, createContext, useContext } from "react";
import "./styles.css";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBgjUXCdX54VhFPzhPaxqYiQTeOs2npYRk",
  authDomain: "studio-val-pinheiro.firebaseapp.com",
  projectId: "studio-val-pinheiro",
  storageBucket: "studio-val-pinheiro.firebasestorage.app",
  messagingSenderId: "446821665199",
  appId: "1:446821665199:web:a2da6cabec1c8cbb4e075a",
};

// Versão da tabela de preços. Ao trocar este valor, os preços padrão são aplicados
// uma única vez; depois disso as edições feitas no app são mantidas.
const TABELA_VERSAO = "2027";

const SERVICOS_PADRAO = [
  // Básicos — Tabela 2027
  { id:"emg_mao", nome:"Esmaltação em Gel – Mão", preco:80,  categoria:"Básicos" },
  { id:"emg_pe",  nome:"Esmaltação em Gel – Pé",  preco:90,  categoria:"Básicos" },
  { id:"bdg_sem", nome:"Banho de Gel SEM esmaltação", preco:110, categoria:"Básicos" },
  { id:"bdg_com", nome:"Banho de Gel COM esmaltação", preco:150, categoria:"Básicos" },
  { id:"bli_sem", nome:"Blindagem SEM Esmaltação", preco:90,  categoria:"Básicos" },
  { id:"bli_com", nome:"Blindagem COM Esmaltação", preco:130, categoria:"Básicos" },
  // Alongamento em Gel — Tabela 2027
  { id:"alo_sem",     nome:"Alongamento SEM esmaltação",    preco:180, categoria:"Alongamento em Gel" },
  { id:"alo_com",     nome:"Alongamento COM esmaltação",    preco:215, categoria:"Alongamento em Gel" },
  { id:"man_30",      nome:"Manutenção até 30 dias",        preco:130, categoria:"Alongamento em Gel" },
  { id:"man_pos_sem", nome:"Manutenção após 30d SEM esm.", preco:180, categoria:"Alongamento em Gel" },
  { id:"man_pos_com", nome:"Manutenção após 30d COM esm.", preco:215, categoria:"Alongamento em Gel" },
  { id:"rem_alo",     nome:"Remoção de alongamento",        preco:50,  categoria:"Alongamento em Gel" },
  // Extras — Tabela 2027
  { id:"dec_par", nome:"Decoração (par de unhas)",    preco:10, categoria:"Extras" },
  { id:"dec_fra", nome:"Decoração Francesinha",        preco:10, categoria:"Extras" },
  { id:"rem_esm", nome:"Remoção de esmaltação",       preco:20, categoria:"Extras" },
  { id:"poc_cro", nome:"Pó cromado (10 unhas)",       preco:10, categoria:"Extras" },
  { id:"rec_unh", nome:"Reconstrução de unha (un.)",  preco:20, categoria:"Extras" },
  { id:"cut_mao", nome:"Cutilagem com lixamento mão", preco:30, categoria:"Extras" },
  { id:"cut_pe",  nome:"Cutilagem com lixamento pé",  preco:40, categoria:"Extras" },
  // Cursos
  { id:"cur_nail", nome:"Curso Nail Designer Profissional", preco:2499, categoria:"Cursos", precoEditavel:true },
  { id:"cur_man",  nome:"Curso Manicure Profissional",      preco:1799, categoria:"Cursos", precoEditavel:true },
  { id:"cur_esm",  nome:"Curso Esmaltação em Gel",          preco:999,  categoria:"Cursos", precoEditavel:true },
  { id:"cur_mol",  nome:"Curso Alongamento Molde F1",       preco:1499, categoria:"Cursos", precoEditavel:true },
  { id:"cur_bli",  nome:"Curso Blindagem",                  preco:999,  categoria:"Cursos", precoEditavel:true },
  { id:"cur_cut",  nome:"Curso Cutilagem Combinada",        preco:599,  categoria:"Cursos", precoEditavel:true },
  { id:"outro", nome:"Outro / Avulso", preco:0, categoria:"Outros", precoLivre:true },
];

const FORMAS_PAGAMENTO = ["PIX","Cartão","Dinheiro"];

// ── PALAVRA DO DIA ────────────────────────────────────────────────────────────
const PALAVRAS = [
  { texto:"\"Porque Dele, por Ele e para Ele são todas as coisas. A Ele seja a glória para sempre.\"", ref:"Romanos 11:36" },
  { texto:"\"O Senhor é o meu pastor e nada me faltará.\"", ref:"Salmos 23:1" },
  { texto:"\"Tudo posso naquele que me fortalece.\"", ref:"Filipenses 4:13" },
  { texto:"\"Entrega o teu caminho ao Senhor, confia nele, e ele tudo fará.\"", ref:"Salmos 37:5" },
  { texto:"\"Porque sou eu que conheço os planos que tenho para vocês — planos de fazê-los prosperar e não de causar dano, planos de dar a vocês esperança e um futuro.\"", ref:"Jeremias 29:11" },
  { texto:"\"Sede fortes e corajosos. Não temais nem vos assusteis, porque o Senhor, vosso Deus, vai com vocês; nunca os abandonará.\"", ref:"Deuteronômio 31:6" },
  { texto:"\"O amor é paciente, o amor é bondoso. Não inveja, não se vangloria, não se orgulha.\"", ref:"1 Coríntios 13:4" },
  { texto:"\"Buscai primeiro o Reino de Deus e a sua justiça, e todas estas coisas vos serão acrescentadas.\"", ref:"Mateus 6:33" },
  { texto:"\"Não se preocupe com nada, mas em tudo, pela oração e súplicas com ação de graças, apresentai as vossas petições a Deus.\"", ref:"Filipenses 4:6" },
  { texto:"\"Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará.\"", ref:"Salmos 91:1" },
  { texto:"\"A fé é a certeza daquilo que esperamos e a prova das coisas que não vemos.\"", ref:"Hebreus 11:1" },
  { texto:"\"Confie no Senhor com todo o seu coração e não se apoie em seu próprio entendimento.\"", ref:"Provérbios 3:5" },
  { texto:"\"Deus é o nosso refúgio e força, socorro bem presente nas tribulações.\"", ref:"Salmos 46:1" },
  { texto:"\"O Senhor está perto de todos os que o invocam, de todos os que o invocam em verdade.\"", ref:"Salmos 145:18" },
  { texto:"\"Alegrai-vos sempre no Senhor. Novamente digo: alegrai-vos!\"", ref:"Filipenses 4:4" },
  { texto:"\"Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus.\"", ref:"Isaías 41:10" },
  { texto:"\"O dom de Deus é a vida eterna em Cristo Jesus, nosso Senhor.\"", ref:"Romanos 6:23" },
  { texto:"\"Sejam fortes na fé, sabendo que os mesmos sofrimentos são impostos a seus irmãos em todo o mundo.\"", ref:"1 Pedro 5:9" },
  { texto:"\"Pois eu sei que para os que amam a Deus todas as coisas cooperam para o bem.\"", ref:"Romanos 8:28" },
  { texto:"\"Deleita-te no Senhor, e Ele te concederá o que deseja o teu coração.\"", ref:"Salmos 37:4" },
  { texto:"\"Vinde a mim, todos os que estais cansados e sobrecarregados, e eu vos aliviarei.\"", ref:"Mateus 11:28" },
  { texto:"\"A misericórdia do Senhor dura para sempre e a sua fidelidade por todas as gerações.\"", ref:"Salmos 100:5" },
  { texto:"\"Que o Deus da esperança os encha de toda alegria e paz, por sua confiança nele.\"", ref:"Romanos 15:13" },
  { texto:"\"Porque Deus tanto amou o mundo que deu o seu Filho Unigênito.\"", ref:"João 3:16" },
  { texto:"\"O Senhor te abençoe e te guarde; o Senhor faça resplandecer o seu rosto sobre ti.\"", ref:"Números 6:24-25" },
  { texto:"\"Sê fiel até à morte, e eu te darei a coroa da vida.\"", ref:"Apocalipse 2:10" },
  { texto:"\"Aquele que começou boa obra em você há de completá-la até o dia de Cristo Jesus.\"", ref:"Filipenses 1:6" },
  { texto:"\"Porque onde dois ou três estão reunidos em meu nome, ali estou no meio deles.\"", ref:"Mateus 18:20" },
  { texto:"\"O Senhor lutará por vocês; vocês só precisam ficar quietos.\"", ref:"Êxodo 14:14" },
  { texto:"\"Lançai sobre ele toda a vossa ansiedade, porque ele tem cuidado de vós.\"", ref:"1 Pedro 5:7" },
  { texto:"\"Eu vim para que tenham vida, e a tenham em abundância.\"", ref:"João 10:10" },
];

function palavraDoDia() {
  const idx = new Date().getDate() % PALAVRAS.length;
  return PALAVRAS[idx];
}

// ── FORMATAÇÃO E DATAS ───────────────────────────────────────────────────────
const fmt = (v) => `R$ ${Number(v).toLocaleString("pt-BR",{minimumFractionDigits:2})}`;
const fmtCompact = (v) => `R$ ${Number(v).toLocaleString("pt-BR",{minimumFractionDigits:0,maximumFractionDigits:0})}`;
const fmtV = (v) => Number.isInteger(Number(v)) ? fmtCompact(v) : fmt(v);
const fmtK = (v) => v >= 1000 ? `${(v/1000).toLocaleString("pt-BR",{maximumFractionDigits:1})}k` : String(Math.round(v));
const lerValor = (s) => parseFloat(String(s).replace(",", "."));

// Data local (sem conversão UTC, para não virar o dia no fuso de Brasília)
function isoLocal(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function today() { return isoLocal(new Date()); }

const MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const MESES_CURTOS = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const DIAS_LONGOS = ["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
const DIAS_LETRA = ["D","S","T","Q","Q","S","S"];

function diaLabel(s) {
  const [y,m,d] = s.split("-").map(Number);
  const dt = new Date(y, m-1, d);
  return `${DIAS_LONGOS[dt.getDay()]}, ${d} de ${MESES_CURTOS[m-1]}`;
}
function diaCurto(s) {
  const [, m, d] = s.split("-").map(Number);
  return `${d} de ${MESES_CURTOS[m-1]}`;
}
function inicioDaSemana(base = new Date()) {
  const d = new Date(base); const day = d.getDay();
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  return d;
}
function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function useLocalStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : initial; } catch { return initial; }
  });
  const save = useCallback((v) => { setVal(v); try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }, [key]);
  return [val, save];
}

// ── ÍCONES ───────────────────────────────────────────────────────────────────
const ICONS = {
  home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  cal:'<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  chart:'<path d="M5 20V11M12 20V5M19 20v-6"/>',
  gear:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  down:'<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
  up:'<path d="M12 20V8M6 14l6-6 6 6M4 4h16"/>',
  alert:'<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
  wifioff:'<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.3M19 12.5a10 10 0 0 0-3.2-2M2 8.8A15 15 0 0 1 6 6.6M22 8.8a15 15 0 0 0-9-3.6M12 20h.01"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  chev:'<path d="M9 6l6 6-6 6"/>',
  back:'<path d="M15 6l-6 6 6 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cloud:'<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/><path d="M9.5 13.5l2 2 3.5-3.5"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3"/><path d="M4 4v4h4M20 20v-4h-4"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  card:'<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
  cash:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v.01M18 14.5v.01"/>',
  book:'<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
  cart:'<path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  shield:'<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  logout:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
};
function Icon({ n, className = "i", style }) {
  return <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[n] || "" }} />;
}

function Money({ v, cents = true, className = "", style }) {
  const [int, dec] = (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits:2, maximumFractionDigits:2 }).split(",");
  return <span className={"num " + className} style={style}><span className="cur">R$</span>{int}{cents && <span className="cents">,{dec}</span>}</span>;
}

const PAG = {
  PIX:      { ic:"bolt", cls:"ic-ok",   cor:"var(--success)" },
  "Cartão": { ic:"card", cls:"ic-pri",  cor:"var(--primary)" },
  Dinheiro: { ic:"cash", cls:"ic-warn", cor:"var(--warning)" },
};
const pagInfo = (f) => PAG[f] || { ic:"list", cls:"", cor:"var(--text-3)" };

// ── CONTEXTO DE INTERFACE (avisos e confirmações dentro do app) ─────────────
const UI = createContext({ toast: () => {}, confirmar: async () => false });
const useUI = () => useContext(UI);

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
      <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
    </svg>
  );
}

// ── PAINEL QUE SOBE DE BAIXO ─────────────────────────────────────────────────
function Sheet({ onClose, title, sub, children, footer, tall, steps }) {
  const fechar = useRef(onClose);
  fechar.current = onClose;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const k = (e) => { if (e.key === "Escape") fechar.current(); };
    window.addEventListener("keydown", k);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", k); };
  }, []);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className={"sheet" + (tall ? " tall" : "")} role="dialog" aria-modal="true" aria-label={title}>
        <div className="grab" />
        <div className="sheet-h">
          <div style={{ minWidth:0 }}><h3>{title}</h3>{sub && <p>{sub}</p>}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar"><Icon n="x" /></button>
        </div>
        {steps}
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </>
  );
}

function ConfirmSheet({ titulo, texto, ok = "Confirmar", cancelar = "Cancelar", perigo, icone, obrigatorio, onResposta }) {
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape" && !obrigatorio) onResposta(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onResposta, obrigatorio]);
  return (
    <>
      <div className="scrim" style={{ zIndex:50 }} onClick={() => { if (!obrigatorio) onResposta(false); }} />
      <div className="sheet" style={{ zIndex:51 }} role="alertdialog" aria-modal="true" aria-label={titulo}>
        <div className="grab" />
        <div className="sheet-body" style={{ paddingTop:8, alignItems:"center", textAlign:"center" }}>
          <div className={"ic-box " + (perigo ? "ic-err" : "ic-pri")} style={{ width:56, height:56, borderRadius:18 }}><Icon n={icone || (perigo ? "trash" : "alert")} className="i i-lg" /></div>
          <h3 style={{ fontSize:20, fontWeight:800 }}>{titulo}</h3>
          {texto && <p style={{ color:"var(--text-2)", fontSize:15, whiteSpace:"pre-line", maxWidth:"34ch" }}>{texto}</p>}
        </div>
        <div className="sheet-foot" style={{ flexDirection:"column", borderTop:0 }}>
          <button className={"btn btn-lg btn-block " + (perigo ? "btn-danger" : "btn-primary")} onClick={() => onResposta(true)} autoFocus>{ok}</button>
          <button className="btn btn-lg btn-block btn-secondary" onClick={() => onResposta(false)}>{cancelar}</button>
        </div>
      </div>
    </>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// LOGIN
// ══════════════════════════════════════════════════════════════════════════════
function TelaLogin({ onLogin, firebaseReady, firebaseError }) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const palavra = palavraDoDia();

  async function entrarComGoogle() {
    if (!firebaseReady) { setErro("Não foi possível conectar. Verifique a internet e tente de novo."); return; }
    setLoading(true); setErro("");
    try { await onLogin(); } catch(e) { setErro("Não deu para entrar: " + e.message); } finally { setLoading(false); }
  }

  return (
    <main className="login">
      <div style={{ display:"grid", gap:16, justifyItems:"start" }}>
        <div className="mark">VP</div>
        <div>
          <h1 style={{ fontSize:30, fontWeight:800 }}>Studio Val Pinheiro</h1>
          <p style={{ color:"var(--text-2)", fontSize:16, marginTop:6 }}>Faturamento do studio, simples e seguro na nuvem.</p>
        </div>
      </div>
      <div className="palavra">
        <small><Icon n="book" className="i i-sm" />Palavra do dia</small>
        <p>{palavra.texto}</p>
        <cite>{palavra.ref}</cite>
      </div>
      <div style={{ display:"grid", gap:12 }}>
        {firebaseError && <div className="banner bn-warn"><Icon n="wifioff" /><span>{firebaseError}</span></div>}
        <button className="btn btn-secondary btn-lg btn-block" style={{ boxShadow:"var(--shadow-sm)" }} onClick={entrarComGoogle} disabled={loading} aria-busy={loading}>
          {loading ? <><span className="spin" />Entrando…</> : <><GoogleIcon />Entrar com Google</>}
        </button>
        {erro && <p className="help err" style={{ justifyContent:"center" }}><Icon n="alert" className="i i-sm" />{erro}</p>}
        <p style={{ textAlign:"center", fontSize:13, color:"var(--text-3)" }}>Seus dados ficam salvos na sua conta Google.</p>
      </div>
    </main>
  );
}

function TelaCarregando() {
  return (
    <div className="app">
      <div className="page" aria-busy="true" aria-label="Carregando">
        <div className="page-head"><div className="ph-main" style={{ display:"grid", gap:8 }}><div className="skel" style={{ height:26, width:170 }} /><div className="skel" style={{ height:14, width:120 }} /></div></div>
        <div className="skel" style={{ height:190, borderRadius:24 }} />
        <div className="skel" style={{ height:56, borderRadius:16 }} />
        <div className="card" style={{ padding:16, display:"grid", gap:16 }}>
          {[70, 55, 62].map((w, i) => (
            <div key={i} style={{ display:"flex", gap:12, alignItems:"center" }}>
              <div className="skel" style={{ width:40, height:40, borderRadius:12 }} />
              <div style={{ flex:1, display:"grid", gap:6 }}><div className="skel" style={{ height:14, width:w + "%" }} /><div className="skel" style={{ height:12, width:"40%" }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// REGISTRAR ATENDIMENTO (hoje ou dia passado) — com lista para salvar vários
// ══════════════════════════════════════════════════════════════════════════════
function RegistrarSheet({ servicos, data, onClose, onSalvar }) {
  const { confirmar } = useUI();
  const ehHoje = data === today();
  const cats = [...new Set(servicos.map(s => s.categoria))];
  const [etapa, setEtapa] = useState(1);
  const [cat, setCat] = useState(cats[0] || "Básicos");
  const [sel, setSel] = useState(null);
  const [valor, setValor] = useState("");
  const [pag, setPag] = useState("PIX");
  const [cliente, setCliente] = useState("");
  const [obs, setObs] = useState("");
  const [erro, setErro] = useState("");
  const [carrinho, setCarrinho] = useState([]);
  const valorRef = useRef(null);

  const totalCarrinho = carrinho.reduce((s, i) => s + i.valor, 0);
  const valorAtual = lerValor(valor) || 0;

  function escolher(sv) {
    setSel(sv); setValor(sv.preco > 0 ? String(sv.preco) : ""); setErro(""); setEtapa(2);
  }
  function montarItem() {
    const v = lerValor(valor);
    if (!v || v <= 0) { setErro("Informe um valor maior que zero"); valorRef.current && valorRef.current.focus(); return null; }
    return { tempId: Date.now() + Math.random(), servicoId: sel.id, servicoNome: sel.nome, valor: v, cliente: cliente.trim(), obs: obs.trim(), categoria: sel.categoria, formaPagamento: pag };
  }
  function limpar() { setEtapa(1); setSel(null); setValor(""); setObs(""); setCliente(""); setPag("PIX"); setErro(""); }
  function adicionarOutro() { const it = montarItem(); if (!it) return; setCarrinho(c => [...c, it]); limpar(); }
  function salvarTudo(incluirAtual) {
    const itens = [...carrinho];
    if (incluirAtual) { const it = montarItem(); if (!it) return; itens.push(it); }
    if (!itens.length) return;
    onSalvar(itens.map(({ tempId, ...resto }) => resto));
  }
  async function fechar() {
    const pendentes = carrinho.length + (etapa === 2 ? 1 : 0);
    if (carrinho.length > 0) {
      const ok = await confirmar({ titulo:"Descartar sem salvar?", texto:`${pendentes} atendimento${pendentes > 1 ? "s" : ""} ainda não ${pendentes > 1 ? "foram salvos" : "foi salvo"}.`, ok:"Descartar", perigo:true });
      if (!ok) return;
    }
    onClose();
  }

  const titulo = ehHoje ? "Novo atendimento" : `Lançar em ${diaCurto(data)}`;
  const sub = etapa === 1 ? "Passo 1 de 2 · Escolha o serviço" : "Passo 2 de 2 · Valor e pagamento";

  const footer = etapa === 1
    ? (carrinho.length > 0 && (
        <button className="btn btn-primary btn-lg btn-block" onClick={() => salvarTudo(false)}>
          <Icon n="check" />Salvar {carrinho.length} · {fmtV(totalCarrinho)}
        </button>
      ))
    : (
      <>
        <button className="btn btn-secondary" style={{ minHeight:56, padding:"0 16px" }} onClick={adicionarOutro} aria-label="Adicionar à lista e escolher outro serviço">
          <Icon n="plus" /><Icon n="cart" />
        </button>
        <button className="btn btn-primary btn-lg" style={{ flex:1 }} onClick={() => salvarTudo(true)}>
          <Icon n="check" />Salvar{carrinho.length ? ` ${carrinho.length + 1}` : ""} · {fmtV(totalCarrinho + valorAtual)}
        </button>
      </>
    );

  return (
    <Sheet onClose={fechar} title={titulo} sub={sub} tall footer={footer}
      steps={<div className="steps"><span className="on" /><span className={etapa === 2 ? "on" : ""} /></div>}>
      {carrinho.length > 0 && (
        <div className="card" style={{ borderColor:"var(--primary)" }}>
          <div className="card-h"><h3>Para salvar ({carrinho.length})</h3><span className="num" style={{ fontSize:17 }}>{fmtV(totalCarrinho)}</span></div>
          {carrinho.map(it => (
            <div className="row" key={it.tempId} style={{ minHeight:56 }}>
              <div className="r-main"><b>{it.servicoNome}</b><small>{it.formaPagamento}{it.cliente ? ` · ${it.cliente}` : ""}</small></div>
              <div className="r-val">{fmtV(it.valor)}</div>
              <button className="icon-btn" style={{ background:"transparent", color:"var(--danger)" }} onClick={() => setCarrinho(c => c.filter(x => x.tempId !== it.tempId))} aria-label={`Tirar ${it.servicoNome} da lista`}><Icon n="trash" /></button>
            </div>
          ))}
        </div>
      )}

      {etapa === 1 && (
        <>
          <div className="chips" role="tablist" aria-label="Categorias">
            {cats.map(c => <button key={c} role="tab" aria-selected={cat === c} className={"chip" + (cat === c ? " on" : "")} onClick={() => setCat(c)}>{c}</button>)}
          </div>
          <div className="card">
            {servicos.filter(s => s.categoria === cat).map(sv => (
              <button className="row" key={sv.id} onClick={() => escolher(sv)}>
                <div className="r-main"><b>{sv.nome}</b>{sv.precoEditavel && <small>Valor ajustável</small>}</div>
                <div className="r-val" style={sv.precoLivre ? { color:"var(--text-3)", fontWeight:600, fontSize:14 } : undefined}>{sv.precoLivre ? "você define" : fmtV(sv.preco)}</div>
                <Icon n="chev" className="i chev" />
              </button>
            ))}
          </div>
        </>
      )}

      {etapa === 2 && sel && (
        <>
          <div className="row sel" style={{ borderRadius:14, border:0, minHeight:56 }}>
            <div className="r-main"><b>{sel.nome}</b><small>{sel.categoria}</small></div>
            <button className="link" onClick={() => { setEtapa(1); setErro(""); }}>Trocar</button>
          </div>
          <div className="field">
            <label htmlFor="reg-valor">Valor</label>
            <div className={"input money-input" + (erro ? " error" : "")} onClick={() => valorRef.current && valorRef.current.focus()}>
              <span>R$</span>
              <input id="reg-valor" ref={valorRef} value={valor} onChange={e => { setValor(e.target.value); setErro(""); }} inputMode="decimal" placeholder="0" autoComplete="off" />
            </div>
            {erro ? <span className="help err"><Icon n="alert" className="i i-sm" />{erro}</span>
                  : sel.preco > 0 && <span className="help">Preço da tabela. Toque para alterar.</span>}
          </div>
          <div className="field">
            <span className="lbl">Forma de pagamento</span>
            <div className="pay">
              {FORMAS_PAGAMENTO.map(f => (
                <button key={f} className={pag === f ? "on" : ""} aria-pressed={pag === f} onClick={() => setPag(f)}><Icon n={pagInfo(f).ic} />{f}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="reg-cliente">Cliente (opcional)</label>
            <input id="reg-cliente" className="input" value={cliente} onChange={e => setCliente(e.target.value)} placeholder="Nome da cliente ou aluna" autoComplete="off" />
          </div>
          <div className="field">
            <label htmlFor="reg-obs">Observação (opcional)</label>
            <input id="reg-obs" className="input" value={obs} onChange={e => setObs(e.target.value)} placeholder="Ex.: parcelado em 12x, nail art extra" autoComplete="off" />
          </div>
          <p className="help" style={{ justifyContent:"center", textAlign:"center" }}><Icon n="cart" className="i i-sm" />Atendeu mais de um serviço? Toque no carrinho para juntar antes de salvar.</p>
        </>
      )}
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// EDITAR ATENDIMENTO
// ══════════════════════════════════════════════════════════════════════════════
function EditarSheet({ a, comData, comServico, onClose, onSalvar, onExcluir }) {
  const [f, setF] = useState({
    servicoNome: a.servicoNome, valor: String(a.valor).replace(".", ","),
    formaPagamento: a.formaPagamento || "PIX", cliente: a.cliente || "", obs: a.obs || "", data: a.data,
  });
  const [erro, setErro] = useState("");
  const set = (k, v) => { setF(prev => ({ ...prev, [k]: v })); setErro(""); };

  function salvar() {
    const valor = lerValor(f.valor);
    if (!valor || valor <= 0) { setErro("valor"); return; }
    if (comData && !f.data) { setErro("data"); return; }
    const mud = { valor, formaPagamento: f.formaPagamento, cliente: f.cliente.trim(), obs: f.obs.trim() };
    if (comServico && f.servicoNome.trim()) mud.servicoNome = f.servicoNome.trim();
    if (comData) mud.data = f.data;
    onSalvar(mud);
  }

  return (
    <Sheet onClose={onClose} title="Editar atendimento" sub={`${diaLabel(a.data)}${a.cliente ? " · " + a.cliente : ""}`}
      footer={<>
        <button className="btn btn-danger-soft" style={{ minHeight:56 }} onClick={onExcluir} aria-label="Excluir atendimento"><Icon n="trash" /></button>
        <button className="btn btn-primary btn-lg" style={{ flex:1 }} onClick={salvar}><Icon n="check" />Salvar alterações</button>
      </>}>
      {comServico
        ? <div className="field"><label htmlFor="ed-serv">Serviço</label><input id="ed-serv" className="input" value={f.servicoNome} onChange={e => set("servicoNome", e.target.value)} /></div>
        : <div className="row sel" style={{ borderRadius:14, border:0, minHeight:56 }}><div className="r-main"><b>{a.servicoNome}</b><small>{a.categoria}</small></div></div>}
      <div className="field">
        <label htmlFor="ed-valor">Valor</label>
        <div className={"input money-input" + (erro === "valor" ? " error" : "")}>
          <span>R$</span><input id="ed-valor" value={f.valor} onChange={e => set("valor", e.target.value)} inputMode="decimal" autoComplete="off" />
        </div>
        {erro === "valor" && <span className="help err"><Icon n="alert" className="i i-sm" />Informe um valor maior que zero</span>}
      </div>
      <div className="field">
        <span className="lbl">Forma de pagamento</span>
        <div className="pay">
          {FORMAS_PAGAMENTO.map(p => <button key={p} className={f.formaPagamento === p ? "on" : ""} aria-pressed={f.formaPagamento === p} onClick={() => set("formaPagamento", p)}><Icon n={pagInfo(p).ic} />{p}</button>)}
        </div>
      </div>
      <div className="field"><label htmlFor="ed-cli">Cliente</label><input id="ed-cli" className="input" value={f.cliente} onChange={e => set("cliente", e.target.value)} placeholder="Nome da cliente ou aluna" /></div>
      <div className="field"><label htmlFor="ed-obs">Observação</label><input id="ed-obs" className="input" value={f.obs} onChange={e => set("obs", e.target.value)} /></div>
      {comData && (
        <div className="field">
          <label htmlFor="ed-data">Data do atendimento</label>
          <input id="ed-data" className={"input" + (erro === "data" ? " error" : "")} type="date" value={f.data} max={today()} onChange={e => set("data", e.target.value)} />
          {erro === "data" && <span className="help err"><Icon n="alert" className="i i-sm" />Escolha a data</span>}
        </div>
      )}
    </Sheet>
  );
}

// Linha de atendimento reaproveitada nas listas
function LinhaAtendimento({ a, onClick, mostrarData }) {
  const p = pagInfo(a.formaPagamento);
  const detalhes = [a.cliente, a.formaPagamento, mostrarData ? diaCurto(a.data) : null].filter(Boolean).join(" · ");
  return (
    <button className="row" onClick={onClick}>
      <div className={"ic-box " + p.cls}><Icon n={p.ic} /></div>
      <div className="r-main"><b>{a.servicoNome}</b>{detalhes && <small>{detalhes}</small>}</div>
      <div className="r-val">{fmtV(a.valor)}</div>
    </button>
  );
}

function SyncTag({ status, usuario }) {
  const map = {
    syncing: ["busy", "Salvando…"],
    synced:  ["ok", "Sincronizado"],
    error:   ["err", "Não sincronizou"],
  };
  const [cls, txt] = map[status] || (usuario ? ["ok", "Online"] : ["off", "Só neste celular"]);
  return <span className={"sync " + cls} role="status">{txt}</span>;
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA INÍCIO
// ══════════════════════════════════════════════════════════════════════════════
function AbaInicio({ atendimentos, usuario, syncStatus, onRegistrar, onEditar, onTentarSync }) {
  const [aberto, setAberto] = useState(null);
  const hj = today();
  const atendHoje = atendimentos.filter(a => a.data === hj);
  const totalHoje = atendHoje.reduce((s, a) => s + a.valor, 0);
  const iniSemana = isoLocal(inicioDaSemana());
  const totalSemana = atendimentos.filter(a => a.data >= iniSemana && a.data <= hj).reduce((s, a) => s + a.valor, 0);
  const palavra = palavraDoDia();

  const diasAnteriores = [1, 2, 3].map(i => {
    const d = new Date(); d.setDate(d.getDate() - i);
    const s = isoLocal(d);
    const lista = atendimentos.filter(a => a.data === s);
    return { data: s, lista, total: lista.reduce((x, a) => x + a.valor, 0) };
  }).filter(d => d.lista.length > 0);

  return (
    <div className="page">
      <header className="page-head">
        <div className="ph-main">
          <h1>{saudacao()}, Val</h1>
          <small>{diaLabel(hj)} · <SyncTag status={syncStatus} usuario={usuario} /></small>
        </div>
      </header>

      {syncStatus === "error" && (
        <div className="banner bn-err" style={{ alignItems:"center" }}>
          <Icon n="cloud" /><span style={{ flex:1 }}><b>Não deu para sincronizar.</b> Os dados estão guardados no celular.</span>
          <button className="btn btn-sm" style={{ color:"var(--danger)" }} onClick={onTentarSync}>Tentar</button>
        </div>
      )}
      {!usuario && (
        <div className="banner bn-warn"><Icon n="wifioff" /><span><b>Sem conexão com a nuvem.</b> Os registros ficam neste celular até a conexão voltar.</span></div>
      )}

      <section className="hero" aria-label="Faturamento de hoje">
        <div className="h-lab">Faturado hoje{atendHoje.length > 0 && <span className="pill">{atendHoje.length} atendimento{atendHoje.length > 1 ? "s" : ""}</span>}</div>
        <Money v={totalHoje} className="h-val" />
        <div className="h-row">
          <div><small>Atendimentos</small><b>{atendHoje.length}</b></div>
          <div><small>Ticket médio</small><b>{atendHoje.length ? fmtCompact(totalHoje / atendHoje.length) : "–"}</b></div>
          <div><small>Na semana</small><b>{fmtCompact(totalSemana)}</b></div>
        </div>
      </section>

      <button className="btn btn-primary btn-lg btn-block" onClick={onRegistrar}><Icon n="plus" />Registrar atendimento</button>

      <section className="card" aria-label="Atendimentos de hoje">
        <div className="card-h"><h3>Hoje</h3>{atendHoje.length > 0 && <span className="badge b-ok">{fmtV(totalHoje)}</span>}</div>
        {atendHoje.length === 0
          ? <div className="empty" style={{ paddingTop:12 }}>
              <div className="e-ic"><Icon n="clock" /></div>
              <h3>Nenhum atendimento hoje ainda</h3>
              <p>Quando terminar a primeira cliente, toque em Registrar atendimento.</p>
            </div>
          : atendHoje.map(a => <LinhaAtendimento key={a.id} a={a} onClick={() => onEditar(a)} />)}
      </section>

      {diasAnteriores.length > 0 && (
        <section className="card" aria-label="Últimos dias">
          <div className="card-h"><h3>Últimos dias</h3></div>
          {diasAnteriores.map(d => (
            <div key={d.data}>
              <button className="row" onClick={() => setAberto(aberto === d.data ? null : d.data)} aria-expanded={aberto === d.data}>
                <div className="r-main"><b>{diaLabel(d.data)}</b><small>{d.lista.length} atendimento{d.lista.length > 1 ? "s" : ""}</small></div>
                <div className="r-val">{fmtV(d.total)}</div>
                <Icon n="chev" className="i chev" style={{ transform: aberto === d.data ? "rotate(90deg)" : "none", transition:"transform .2s" }} />
              </button>
              {aberto === d.data && (
                <div style={{ background:"var(--surface-2)" }}>
                  {d.lista.map(a => <LinhaAtendimento key={a.id} a={a} onClick={() => onEditar(a)} />)}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <aside className="palavra">
        <small><Icon n="book" className="i i-sm" />Palavra do dia</small>
        <p>{palavra.texto}</p>
        <cite>{palavra.ref}</cite>
      </aside>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA AGENDA (calendário) — lançar em dia passado + editar data
// ══════════════════════════════════════════════════════════════════════════════
function AbaAgenda({ atendimentos, onEditar, onLancar }) {
  const [mesAtual, setMesAtual] = useState(() => today().slice(0, 7));
  const [diaSel, setDiaSel] = useState(today);
  const hj = today();

  const [ano, mes] = mesAtual.split("-").map(Number);
  const primeiroDia = new Date(ano, mes - 1, 1).getDay();
  const diasNoMes = new Date(ano, mes, 0).getDate();

  const porDia = {};
  atendimentos.forEach(a => { if (a.data.startsWith(mesAtual)) porDia[a.data] = (porDia[a.data] || 0) + a.valor; });
  const maxDia = Math.max(1, ...Object.values(porDia));
  const totalMes = Object.values(porDia).reduce((s, v) => s + v, 0);
  const qtdMes = atendimentos.filter(a => a.data.startsWith(mesAtual)).length;

  const atendDiaSel = atendimentos.filter(a => a.data === diaSel);
  const totalDiaSel = atendDiaSel.reduce((s, a) => s + a.valor, 0);
  const pagDia = {};
  atendDiaSel.forEach(a => { const f = a.formaPagamento || "—"; pagDia[f] = (pagDia[f] || 0) + a.valor; });
  const isFuturo = diaSel > hj;

  function navMes(delta) {
    const d = new Date(ano, mes - 1 + delta, 1);
    const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    setMesAtual(v);
    setDiaSel(v === hj.slice(0, 7) ? hj : v + "-01");
  }
  function irHoje() { setMesAtual(hj.slice(0, 7)); setDiaSel(hj); }

  return (
    <div className="page">
      <header className="page-head">
        <div className="ph-main">
          <h1>{MESES[mes - 1]} {ano}</h1>
          <small>{fmtCompact(totalMes)} em {qtdMes} atendimento{qtdMes === 1 ? "" : "s"}</small>
        </div>
        <button className="icon-btn" onClick={() => navMes(-1)} aria-label="Mês anterior"><Icon n="back" /></button>
        <button className="icon-btn" onClick={() => navMes(1)} aria-label="Próximo mês"><Icon n="chev" /></button>
      </header>

      {diaSel !== hj && <button className="btn btn-ghost btn-sm" style={{ alignSelf:"flex-start", marginTop:-8 }} onClick={irHoje}><Icon n="cal" className="i i-sm" />Voltar para hoje</button>}

      <section className="card" style={{ padding:12 }} aria-label="Calendário">
        <div className="month">
          {DIAS_LETRA.map((d, i) => <span key={i} className="wd">{d}</span>)}
          {Array.from({ length: primeiroDia }).map((_, i) => <span key={"e" + i} />)}
          {Array.from({ length: diasNoMes }, (_, i) => {
            const dia = i + 1;
            const dStr = `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
            const total = porDia[dStr] || 0;
            const r = total / maxDia;
            const nivel = total > 0 ? (r < .34 ? " l1" : r < .67 ? " l2" : " l3") : "";
            const cls = "d" + (dStr === diaSel ? " on" : nivel) + (dStr === hj ? " today" : "") + (dStr > hj ? " fut" : "");
            return (
              <button key={dia} className={cls} onClick={() => setDiaSel(dStr)} aria-pressed={dStr === diaSel} aria-label={`${diaLabel(dStr)}${total ? ", " + fmtV(total) : ""}`}>
                {dia}{total > 0 && <small>{fmtK(total)}</small>}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card" aria-label="Dia selecionado">
        <div className="card-h">
          <h3>{diaSel === hj ? "Hoje, " + diaCurto(diaSel) : diaLabel(diaSel)}</h3>
          {atendDiaSel.length > 0 && <Money v={totalDiaSel} cents={false} style={{ fontSize:18 }} />}
        </div>
        {atendDiaSel.length > 0 && (
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", padding:"0 16px 10px" }}>
            {Object.entries(pagDia).map(([f, v]) => (
              <span key={f} className="badge b-neutral"><i style={{ width:8, height:8, borderRadius:2, background:pagInfo(f).cor, display:"inline-block" }} />{f} {fmtV(v)}</span>
            ))}
          </div>
        )}
        {atendDiaSel.length === 0
          ? <p style={{ padding:"4px 16px 8px", color:"var(--text-3)", fontSize:14 }}>{isFuturo ? "Dia que ainda não chegou." : "Nenhum atendimento neste dia."}</p>
          : atendDiaSel.map(a => <LinhaAtendimento key={a.id} a={a} onClick={() => onEditar(a, { comData:true, comServico:true, onSalvo: (m) => { if (m.data && m.data !== diaSel) { setDiaSel(m.data); setMesAtual(m.data.slice(0, 7)); } } })} />)}
        {!isFuturo && (
          <div className="card-b" style={{ paddingTop:10 }}>
            <button className="btn btn-soft btn-block" onClick={() => onLancar(diaSel)}><Icon n="plus" />{diaSel === hj ? "Registrar atendimento hoje" : "Lançar atendimento neste dia"}</button>
          </div>
        )}
      </section>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA RELATÓRIOS
// ══════════════════════════════════════════════════════════════════════════════
function AbaRelatorios({ atendimentos, onRegistrar }) {
  const [periodo, setPeriodo] = useState("mes");
  const [mesSel, setMesSel] = useState(today().slice(0, 7));
  const [anoSel, setAnoSel] = useState(String(new Date().getFullYear()));

  function filtrar(inicio, fim) { return atendimentos.filter(a => a.data >= inicio && a.data <= fim); }

  let dados = [], label = "";
  if (periodo === "semana") {
    const mon = inicioDaSemana();
    const fim = new Date(mon); fim.setDate(mon.getDate() + 6);
    const i = isoLocal(mon), f = isoLocal(fim);
    dados = filtrar(i, f); label = `${diaCurto(i)} a ${diaCurto(f)}`;
  } else if (periodo === "mes") {
    const [a, m] = mesSel.split("-");
    const inicio = `${mesSel}-01`, fim = `${mesSel}-${new Date(Number(a), Number(m), 0).getDate().toString().padStart(2, "0")}`;
    dados = filtrar(inicio, fim); label = `${MESES[Number(m) - 1]} de ${a}`;
  } else {
    dados = atendimentos.filter(a => a.data.startsWith(anoSel)); label = anoSel;
  }

  const total = dados.reduce((s, a) => s + a.valor, 0);
  const count = dados.length;
  const ticket = count ? total / count : 0;

  const porPag = {};
  dados.forEach(a => { const f = a.formaPagamento || "Não informado"; porPag[f] = (porPag[f] || 0) + a.valor; });
  const pagOrdenado = Object.entries(porPag).sort((a, b) => b[1] - a[1]);

  const servicoCount = {};
  dados.forEach(a => { servicoCount[a.servicoNome] = (servicoCount[a.servicoNome] || 0) + 1; });
  const rankServicos = Object.entries(servicoCount).sort((x, y) => y[1] - x[1]).slice(0, 5);

  const porDia = {};
  dados.forEach(a => { porDia[a.data] = (porDia[a.data] || 0) + a.valor; });
  const melhorDia = Object.entries(porDia).sort((x, y) => y[1] - x[1])[0];
  const diasTrabalhados = Object.keys(porDia).length;

  const porMes = {};
  atendimentos.filter(a => a.data.startsWith(anoSel)).forEach(a => { const m = a.data.slice(0, 7); porMes[m] = (porMes[m] || 0) + a.valor; });
  const melhorMes = Object.entries(porMes).sort((x, y) => y[1] - x[1])[0];
  const mesesAno = Array.from({ length: 12 }, (_, i) => `${anoSel}-${String(i + 1).padStart(2, "0")}`);
  const maxMes = Math.max(...mesesAno.map(m => porMes[m] || 0), 1);

  const anos = [...new Set(atendimentos.map(a => a.data.slice(0, 4)))].sort().reverse();
  if (!anos.includes(String(new Date().getFullYear()))) anos.unshift(String(new Date().getFullYear()));

  const porCat = {};
  dados.forEach(a => { const c = a.categoria || "Outros"; porCat[c] = (porCat[c] || 0) + a.valor; });
  const rankCat = Object.entries(porCat).sort((x, y) => y[1] - x[1]);

  return (
    <div className="page">
      <header className="page-head"><div className="ph-main"><h1>Relatórios</h1><small>{label}</small></div></header>

      <div className="seg" role="tablist" aria-label="Período">
        {[["semana", "Semana"], ["mes", "Mês"], ["ano", "Ano"]].map(([p, t]) => (
          <button key={p} role="tab" aria-selected={periodo === p} className={periodo === p ? "on" : ""} onClick={() => setPeriodo(p)}>{t}</button>
        ))}
      </div>
      {periodo === "mes" && (
        <select className="input" aria-label="Mês" value={mesSel} onChange={e => setMesSel(e.target.value)}>
          {Array.from({ length: 36 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); const v = isoLocal(d).slice(0, 7); return <option key={v} value={v}>{MESES[d.getMonth()]} de {d.getFullYear()}</option>; })}
        </select>
      )}
      {periodo === "ano" && (
        <select className="input" aria-label="Ano" value={anoSel} onChange={e => setAnoSel(e.target.value)}>
          {anos.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      )}

      <section className="hero" aria-label="Resumo do período">
        <div className="h-lab">Faturamento · {label}</div>
        <Money v={total} className="h-val" />
        <div className="h-row">
          <div><small>Atendimentos</small><b>{count}</b></div>
          <div><small>Ticket médio</small><b>{count ? fmtCompact(ticket) : "–"}</b></div>
          <div><small>Dias</small><b>{diasTrabalhados}</b></div>
        </div>
      </section>

      {count === 0 ? (
        <div className="card">
          <div className="empty">
            <div className="e-ic"><Icon n="chart" /></div>
            <h3>Nenhum atendimento neste período</h3>
            <p>Escolha outro período ou registre um atendimento para ver os gráficos.</p>
            <button className="btn btn-primary" style={{ marginTop:8 }} onClick={onRegistrar}><Icon n="plus" />Registrar atendimento</button>
          </div>
        </div>
      ) : (
        <>
          <div className="kpis">
            {melhorDia && <div className="kpi"><small>Melhor dia</small><b className="num">{fmtV(melhorDia[1])}</b><span>{diaLabel(melhorDia[0])}</span></div>}
            {periodo === "ano" && melhorMes
              ? <div className="kpi"><small>Melhor mês</small><b className="num">{fmtCompact(melhorMes[1])}</b><span>{MESES[Number(melhorMes[0].split("-")[1]) - 1]}</span></div>
              : <div className="kpi"><small>Média por dia</small><b className="num">{fmtCompact(diasTrabalhados ? total / diasTrabalhados : 0)}</b><span>nos dias com atendimento</span></div>}
          </div>

          <section className="card" aria-label="Por forma de pagamento">
            <div className="card-h"><h3>Por forma de pagamento</h3></div>
            <div className="card-b">
              <div className="stack">{pagOrdenado.map(([f, v]) => <i key={f} style={{ width: `${(v / total) * 100}%`, background: pagInfo(f).cor }} />)}</div>
              <div className="legend">
                {pagOrdenado.map(([f, v]) => (
                  <div key={f}><i style={{ background: pagInfo(f).cor }} />{f}<em>{Math.round((v / total) * 100)}%</em><span>{fmtV(v)}</span></div>
                ))}
              </div>
            </div>
          </section>

          {periodo === "ano" && (
            <section className="card" aria-label="Faturamento mensal">
              <div className="card-h"><h3>Faturamento mensal</h3><span style={{ fontSize:12, color:"var(--text-3)" }}>R$</span></div>
              <div className="card-b">
                <div className="bars">
                  {mesesAno.map((m, i) => {
                    const v = porMes[m] || 0;
                    const h = v > 0 ? Math.max((v / maxMes) * 110, 6) : 3;
                    return (
                      <div key={m} className={"b" + (v === 0 ? " zero" : melhorMes && melhorMes[0] === m ? " top" : "")}>
                        {v > 0 && <em>{fmtK(v)}</em>}
                        <i style={{ height: h }} />
                        <small>{MESES_CURTOS[i]}</small>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {rankServicos.length > 0 && (
            <section className="card" aria-label="Serviços mais feitos">
              <div className="card-h"><h3>Serviços mais feitos</h3></div>
              <div className="card-b rank">
                {rankServicos.map(([nome, qtd]) => (
                  <div className="rank-it" key={nome}>
                    <div><span>{nome}</span><b>{qtd}×</b></div>
                    <div className="track"><i style={{ width: `${(qtd / rankServicos[0][1]) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {rankCat.length > 0 && (
            <section className="card" aria-label="Por categoria">
              <div className="card-h"><h3>Por categoria</h3></div>
              {rankCat.map(([c, v]) => (
                <div className="row" key={c} style={{ minHeight:56 }}>
                  <div className="r-main"><b>{c}</b><small>{Math.round((v / total) * 100)}% do faturamento</small></div>
                  <div className="r-val">{fmtV(v)}</div>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA AJUSTES
// ══════════════════════════════════════════════════════════════════════════════
function AbaAjustes({ servicos, salvarServicos, atendimentos, salvarAtendimentos, onLogout, usuario, syncStatus, ultimoBackup, tema, setTema, onEditar }) {
  const { toast, confirmar } = useUI();
  const [sub, setSub] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editPreco, setEditPreco] = useState("");
  const [busca, setBusca] = useState("");
  const [msgImport, setMsgImport] = useState(null);
  const inputImportRef = useRef(null);

  useEffect(() => { window.scrollTo(0, 0); }, [sub]);

  function salvarPreco(id) {
    const v = lerValor(editPreco);
    if (!v || v < 0) return;
    salvarServicos(servicos.map(s => s.id === id ? { ...s, preco: v } : s));
    setEditId(null);
    toast("Preço atualizado");
  }

  function exportarCSV() {
    const header = "Data,Serviço,Categoria,Forma de Pagamento,Cliente,Valor,Obs";
    const rows = atendimentos.map(a => `${a.data},"${a.servicoNome}","${a.categoria || ""}","${a.formaPagamento || ""}","${a.cliente || ""}",${a.valor},"${a.obs || ""}"`);
    const csv = [header, ...rows].join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = `studio-val-pinheiro-${today()}.csv`; link.click();
  }

  // Backup completo: todos os atendimentos e serviços, exatamente como estão salvos
  async function exportarJSON() {
    const dados = {
      app: "Studio Val Pinheiro", tipo: "backup-completo", versao: 1,
      exportadoEm: new Date().toISOString(), conta: usuario ? usuario.email : null,
      totalAtendimentos: atendimentos.length, atendimentos, servicos,
    };
    const nome = `studio-val-pinheiro-backup-${today()}.json`;
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    try {
      const arquivo = new File([blob], nome, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: nome });
        return;
      }
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = nome;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // Restaurar: só ADICIONA o que não existe. Nunca apaga nem altera registros atuais.
  function importarJSON(e) {
    const arquivo = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = async () => {
      try {
        const dados = JSON.parse(leitor.result);
        const lista = Array.isArray(dados) ? dados : dados.atendimentos;
        if (!Array.isArray(lista)) throw new Error("formato");
        const validos = lista.filter(a => a && a.id != null && typeof a.data === "string" && typeof a.valor === "number");
        const existentes = new Set(atendimentos.map(a => String(a.id)));
        const novos = validos.filter(a => !existentes.has(String(a.id)));
        if (novos.length === 0) {
          setMsgImport({ ok: true, txt: `Nada novo para adicionar: os ${validos.length} atendimentos do arquivo já estão no app.` });
          return;
        }
        const ok = await confirmar({ titulo: `Adicionar ${novos.length} atendimento${novos.length > 1 ? "s" : ""}?`, texto: "Nenhum registro atual será apagado ou alterado.", ok: "Adicionar", icone: "up" });
        if (!ok) return;
        salvarAtendimentos([...atendimentos, ...novos]);
        if (!Array.isArray(dados) && Array.isArray(dados.servicos)) {
          const ids = new Set(servicos.map(s => s.id));
          const extras = dados.servicos.filter(s => s && s.id && !ids.has(s.id));
          if (extras.length) salvarServicos([...servicos, ...extras]);
        }
        setMsgImport({ ok: true, txt: `${novos.length} atendimento${novos.length > 1 ? "s" : ""} adicionado${novos.length > 1 ? "s" : ""}. Total agora: ${atendimentos.length + novos.length}.` });
      } catch {
        setMsgImport({ ok: false, txt: "Não consegui ler este arquivo. Escolha o backup .json salvo pelo próprio app." });
      }
    };
    leitor.readAsText(arquivo);
  }

  const voltar = (titulo) => (
    <header className="page-head">
      <button className="icon-btn" onClick={() => { setSub(null); setEditId(null); }} aria-label="Voltar"><Icon n="back" /></button>
      <div className="ph-main"><h1>{titulo}</h1></div>
    </header>
  );

  // ── Tabela de preços ──
  if (sub === "precos") {
    const cats = [...new Set(servicos.filter(s => !s.precoLivre).map(s => s.categoria))];
    return (
      <div className="page">
        {voltar("Tabela de preços")}
        <p style={{ color:"var(--text-2)", fontSize:14, marginTop:-8 }}>Toque num serviço para mudar o preço. Vale para os próximos atendimentos.</p>
        {cats.map(c => (
          <section className="card" key={c} aria-label={c}>
            <div className="card-h"><h3>{c}</h3></div>
            {servicos.filter(s => s.categoria === c && !s.precoLivre).map(sv => editId === sv.id ? (
              <div className="row sel" key={sv.id} style={{ flexWrap:"wrap" }}>
                <div className="r-main" style={{ flexBasis:"100%" }}><b>{sv.nome}</b></div>
                <div className="input money-input" style={{ flex:1, minHeight:52 }}>
                  <span>R$</span><input value={editPreco} onChange={e => setEditPreco(e.target.value)} inputMode="decimal" autoFocus aria-label={`Novo preço de ${sv.nome}`} style={{ fontSize:22 }} onKeyDown={e => { if (e.key === "Enter") salvarPreco(sv.id); }} />
                </div>
                <button className="icon-btn" onClick={() => setEditId(null)} aria-label="Cancelar"><Icon n="x" /></button>
                <button className="btn btn-primary" onClick={() => salvarPreco(sv.id)}><Icon n="check" />Salvar</button>
              </div>
            ) : (
              <button className="row" key={sv.id} onClick={() => { setEditId(sv.id); setEditPreco(String(sv.preco).replace(".", ",")); }}>
                <div className="r-main"><b>{sv.nome}</b></div>
                <div className="r-val">{fmtV(sv.preco)}</div>
                <Icon n="edit" className="i chev" />
              </button>
            ))}
          </section>
        ))}
      </div>
    );
  }

  // ── Histórico ──
  if (sub === "historico") {
    const q = busca.toLowerCase();
    const lista = busca
      ? atendimentos.filter(a => a.servicoNome.toLowerCase().includes(q) || a.data.includes(busca) || (a.cliente || "").toLowerCase().includes(q))
      : atendimentos;
    return (
      <div className="page">
        {voltar("Histórico")}
        <div className="input" style={{ display:"flex", alignItems:"center", gap:8 }}>
          <Icon n="search" style={{ color:"var(--text-3)" }} />
          <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar serviço, cliente ou data" aria-label="Buscar" style={{ border:0, outline:0, background:"transparent", flex:1, minWidth:0, fontSize:16 }} />
          {busca && <button className="icon-btn" style={{ width:36, height:36, background:"transparent" }} onClick={() => setBusca("")} aria-label="Limpar busca"><Icon n="x" className="i i-sm" /></button>}
        </div>
        <p style={{ fontSize:13, color:"var(--text-3)" }}>{lista.length} de {atendimentos.length} atendimentos{lista.length > 500 ? " · mostrando os 500 primeiros" : ""}</p>
        <section className="card">
          {lista.length === 0
            ? <div className="empty"><div className="e-ic"><Icon n="search" /></div><h3>Nada encontrado</h3><p>Tente outro nome de cliente ou serviço.</p></div>
            : lista.slice(0, 500).map(a => <LinhaAtendimento key={a.id} a={a} mostrarData onClick={() => onEditar(a, { comServico:true })} />)}
        </section>
      </div>
    );
  }

  // ── Backup ──
  if (sub === "backup") {
    return (
      <div className="page">
        {voltar("Backup e dados")}
        <section className="card">
          <div className="setting"><div className="ic-box ic-pri"><Icon n="list" /></div><div className="s-main"><b>{atendimentos.length} atendimentos</b><small>Total geral {fmt(atendimentos.reduce((s, a) => s + a.valor, 0))}</small></div></div>
          <div className="setting"><div className="ic-box ic-ok"><Icon n="shield" /></div><div className="s-main"><b>Cópia automática na nuvem</b><small>{ultimoBackup ? `Última: ${ultimoBackup.split("-").reverse().join("/")}` : "Feita ao abrir o app"}</small></div></div>
          <div className="setting"><div className="ic-box"><Icon n="cloud" /></div><div className="s-main"><b>{usuario ? "Sincronizado com o Google" : "Salvo só neste celular"}</b><small>{usuario ? usuario.email : "Entre com Google para guardar na nuvem"}</small></div></div>
        </section>
        <button className="btn btn-primary btn-lg btn-block" onClick={exportarJSON}><Icon n="down" />Salvar backup completo (.json)</button>
        <button className="btn btn-secondary btn-block" onClick={exportarCSV}><Icon n="down" />Exportar planilha (.csv)</button>
        <button className="btn btn-secondary btn-block" onClick={() => inputImportRef.current && inputImportRef.current.click()}><Icon n="up" />Restaurar backup (.json)</button>
        <input ref={inputImportRef} type="file" accept=".json,application/json" onChange={importarJSON} style={{ display:"none" }} />
        {msgImport && <div className={"banner " + (msgImport.ok ? "bn-ok" : "bn-err")} role="status"><Icon n={msgImport.ok ? "check" : "alert"} /><span>{msgImport.txt}</span></div>}
        <p className="help" style={{ alignItems:"flex-start" }}><Icon n="shield" className="i i-sm" style={{ marginTop:2 }} />O backup .json guarda tudo e serve para levar os dados para outra conta. Restaurar só adiciona o que falta: nada que já está no app é apagado.</p>
      </div>
    );
  }

  // ── Tela principal ──
  const inicial = ((usuario && usuario.displayName) || "Val").trim().charAt(0).toUpperCase();
  return (
    <div className="page">
      <header className="page-head"><div className="ph-main"><h1>Ajustes</h1></div></header>

      <section className="card">
        <div className="setting">
          <div className="avatar">{usuario && usuario.photoURL ? <img src={usuario.photoURL} alt="" referrerPolicy="no-referrer" /> : inicial}</div>
          <div className="s-main">
            <b>{usuario ? (usuario.displayName || "Conta Google") : "Sem conta conectada"}</b>
            <small>{usuario ? usuario.email : "Dados salvos só neste celular"}</small>
            <SyncTag status={syncStatus} usuario={usuario} />
          </div>
        </div>
      </section>

      <section className="card" aria-label="Aparência">
        <div className="card-h"><h3>Aparência</h3></div>
        <div className="card-b">
          <div className="seg" role="radiogroup" aria-label="Tema">
            <button role="radio" aria-checked={tema === "light"} className={tema === "light" ? "on" : ""} onClick={() => setTema("light")}><Icon n="sun" className="i i-sm" />Claro</button>
            <button role="radio" aria-checked={tema === "dark"} className={tema === "dark" ? "on" : ""} onClick={() => setTema("dark")}><Icon n="moon" className="i i-sm" />Escuro</button>
          </div>
        </div>
      </section>

      <section className="card" aria-label="Studio">
        <div className="card-h"><h3>Studio</h3></div>
        <button className="setting" onClick={() => setSub("precos")}><div className="ic-box"><Icon n="tag" /></div><div className="s-main"><b>Tabela de preços</b><small>Tabela {TABELA_VERSAO} · {servicos.filter(s => !s.precoLivre).length} serviços</small></div><Icon n="chev" className="i chev" /></button>
        <button className="setting" onClick={() => setSub("historico")}><div className="ic-box"><Icon n="clock" /></div><div className="s-main"><b>Histórico completo</b><small>{atendimentos.length} atendimentos</small></div><Icon n="chev" className="i chev" /></button>
        <button className="setting" onClick={() => setSub("backup")}><div className="ic-box"><Icon n="shield" /></div><div className="s-main"><b>Backup e dados</b><small>{ultimoBackup ? `Cópia na nuvem de ${ultimoBackup.split("-").reverse().join("/")}` : "Salvar, exportar e restaurar"}</small></div><Icon n="chev" className="i chev" /></button>
      </section>

      {usuario && (
        <section className="card">
          <button className="setting danger" onClick={onLogout}><div className="ic-box ic-err"><Icon n="logout" /></div><div className="s-main"><b>Sair da conta</b><small>Seus dados continuam salvos na nuvem</small></div></button>
        </section>
      )}
      <p style={{ textAlign:"center", fontSize:12, color:"var(--text-3)" }}>Studio Val 2.0</p>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// APP PRINCIPAL
// ══════════════════════════════════════════════════════════════════════════════
function temaInicial() {
  try {
    const s = localStorage.getItem("vp_tema");
    if (s === "light" || s === "dark") return s;
  } catch {}
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function App() {
  const [aba, setAba] = useState("inicio");
  const [usuario, setUsuario] = useState(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [firebaseError, setFirebaseError] = useState("");
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [syncStatus, setSyncStatus] = useState("local");
  const [tema, setTemaState] = useState(temaInicial);

  const [atendimentos, setAtendimentos] = useLocalStorage("vp_atendimentos", []);
  const [servicos, setServicos] = useLocalStorage("vp_servicos", SERVICOS_PADRAO);

  const [registrar, setRegistrar] = useState(null);   // { data }
  const [edicao, setEdicao] = useState(null);         // { a, comData, comServico, onSalvo }
  const [toastState, setToastState] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const toastTimer = useRef(null);

  const firebaseRef = useRef(null);
  const dbRef = useRef(null);
  const backupDiaRef = useRef(null);
  const atendRef = useRef(atendimentos);
  const servRef = useRef(servicos);
  const usuarioRef = useRef(null);
  const [ultimoBackup, setUltimoBackup] = useState(() => {
    try { return localStorage.getItem("vp_ultimo_backup_nuvem") || ""; } catch { return ""; }
  });

  useEffect(() => { atendRef.current = atendimentos; }, [atendimentos]);
  useEffect(() => { servRef.current = servicos; }, [servicos]);
  useEffect(() => { usuarioRef.current = usuario; }, [usuario]);

  // ── Tema ──
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", tema);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", tema === "dark" ? "#0E0C13" : "#F6F5F9");
  }, [tema]);
  function setTema(t) { setTemaState(t); try { localStorage.setItem("vp_tema", t); } catch {} }

  // ── Avisos e confirmações ──
  const toast = useCallback((msg, opts = {}) => {
    clearTimeout(toastTimer.current);
    setToastState({ msg, ...opts, k: Date.now() });
    toastTimer.current = setTimeout(() => setToastState(null), opts.dur || 4000);
  }, []);
  const confirmar = useCallback((opts) => new Promise(res => setConfirmState({ ...opts, res })), []);
  const responderConfirm = useCallback((v) => {
    setConfirmState(cur => { if (cur) cur.res(v); return null; });
  }, []);

  // Cópia de segurança diária na nuvem (documento separado, nunca sobrescreve os dados principais).
  async function garantirBackupDoDia(uid, listaAtend, listaServ) {
    if (!dbRef.current || !uid || !Array.isArray(listaAtend) || listaAtend.length === 0) return;
    const hoje = today();
    if (backupDiaRef.current === hoje || backupDiaRef.current === "andamento") return;
    backupDiaRef.current = "andamento";
    try {
      const ref = dbRef.current.collection("usuarios").doc(uid).collection("dados").doc(`backup_${hoje}`);
      const snap = await ref.get();
      if (!snap.exists) {
        await ref.set({
          tipo: "backup-automatico",
          criadoEm: new Date().toISOString(),
          totalAtendimentos: listaAtend.length,
          atendimentos: listaAtend,
          servicos: listaServ || [],
        });
      }
      backupDiaRef.current = hoje;
      setUltimoBackup(hoje);
      try { localStorage.setItem("vp_ultimo_backup_nuvem", hoje); } catch {}
    } catch (e) {
      backupDiaRef.current = null; // tenta de novo no próximo salvamento; não atrapalha o uso
    }
  }

  useEffect(() => {
    const scripts = [
      "https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js",
      "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js",
      "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js",
    ];
    let loaded = 0;
    let falhou = false;
    // Carrega em ordem: auth e firestore dependem do app
    function carregar(i) {
      if (i >= scripts.length) { initFirebase(); return; }
      const s = document.createElement("script");
      s.src = scripts[i];
      s.onload = () => { loaded++; carregar(i + 1); };
      s.onerror = () => { if (falhou) return; falhou = true; setFirebaseError("Sem conexão com a nuvem agora. Os dados deste celular continuam disponíveis."); setLoadingAuth(false); };
      document.head.appendChild(s);
    }
    carregar(0);
    function initFirebase() {
      try {
        if (!window.firebase.apps.length) window.firebase.initializeApp(FIREBASE_CONFIG);
        firebaseRef.current = window.firebase;
        dbRef.current = window.firebase.firestore();
        setFirebaseReady(true);
        window.firebase.auth().onAuthStateChanged(user => {
          setUsuario(user);
          setLoadingAuth(false);
          if (user) carregarDadosNuvem(user);
        });
      } catch (e) {
        setFirebaseError("Erro ao conectar com a nuvem: " + e.message);
        setLoadingAuth(false);
      }
    }
  }, []);

  async function carregarDadosNuvem(user) {
    const uid = user.uid;
    if (!dbRef.current) return;
    setSyncStatus("syncing");
    try {
      const docAt = await dbRef.current.collection("usuarios").doc(uid).collection("dados").doc("atendimentos").get();
      const docSv = await dbRef.current.collection("usuarios").doc(uid).collection("dados").doc("servicos").get();
      const listaNuvem = docAt.exists ? (docAt.data().lista || []) : null;
      if (listaNuvem) { setAtendimentos(listaNuvem); atendRef.current = listaNuvem; }
      const servNuvem = docSv.exists ? (docSv.data().lista || []) : [];
      if (listaNuvem) garantirBackupDoDia(uid, listaNuvem, servNuvem);
      if (docSv.exists) {
        const d = docSv.data();
        const salvos = d.lista || SERVICOS_PADRAO;
        const padraoPorId = Object.fromEntries(SERVICOS_PADRAO.map(s => [s.id, s]));
        // A tabela nova é aplicada uma única vez. Depois disso, valem os preços editados no app.
        const tabelaJaAplicada = d.tabela === TABELA_VERSAO;
        const mesclados = [
          ...SERVICOS_PADRAO.map(padrao => {
            const salvo = salvos.find(s => s.id === padrao.id);
            if (!salvo) return padrao;
            return tabelaJaAplicada ? salvo : { ...salvo, preco: padrao.preco, nome: padrao.nome };
          }),
          // Mantém serviços personalizados que não existem na tabela padrão
          ...salvos.filter(s => !padraoPorId[s.id]),
        ];
        setServicos(mesclados); servRef.current = mesclados;
        if (!tabelaJaAplicada || mesclados.length !== salvos.length) salvarNaNuvem(uid, "servicos", mesclados);
      }
      setSyncStatus("synced");
      if (listaNuvem) {
        try { localStorage.setItem("vp_conta_dados", user.email || uid); } catch {}
      } else if ((atendRef.current || []).length > 0) {
        // Conta sem dados na nuvem, mas o celular tem atendimentos: oferece trazer
        oferecerMigracao(user, docSv.exists);
      }
    } catch (e) { setSyncStatus("error"); }
  }

  // Troca de conta: leva a cópia deste celular para a conta nova, com um toque.
  // A conta anterior continua com todos os dados dela na nuvem.
  async function oferecerMigracao(user, temServicos) {
    const uid = user.uid, email = user.email || "";
    let origem = null;
    try { origem = localStorage.getItem("vp_conta_dados"); } catch {}
    const local = atendRef.current || [];
    const total = local.reduce((s, a) => s + (Number(a.valor) || 0), 0);
    const ok = await confirmar({
      titulo: "Trazer seus atendimentos para esta conta?",
      texto: `A conta ${email} ainda não tem atendimentos na nuvem.\n\nNeste celular estão ${local.length} atendimentos (${fmtV(total)})${origem && origem !== email ? ` da conta ${origem}` : ""}.\n\nA conta anterior continua com tudo salvo.`,
      ok: `Trazer ${local.length} atendimentos`,
      cancelar: "Começar com a conta vazia",
      icone: "up",
      obrigatorio: true,
    });
    const lista = atendRef.current || [];
    if (ok) {
      await salvarNaNuvem(uid, "atendimentos", lista);
      if (!temServicos) await salvarNaNuvem(uid, "servicos", servRef.current);
      try { localStorage.setItem("vp_conta_dados", email || uid); } catch {}
      garantirBackupDoDia(uid, lista, servRef.current);
      toast(`${lista.length} atendimentos trazidos para esta conta`);
    } else {
      // Guarda uma cópia local antes de limpar a tela, por segurança
      try { localStorage.setItem("vp_copia_antes_troca_" + today(), JSON.stringify(lista)); localStorage.setItem("vp_conta_dados", email || uid); } catch {}
      atendRef.current = [];
      setAtendimentos([]);
      toast("Conta nova começando vazia", { icone: "check" });
    }
  }

  async function salvarNaNuvem(uid, campo, dados) {
    if (!dbRef.current || !uid) return;
    setSyncStatus("syncing");
    try {
      const doc = campo === "servicos" ? { lista: dados, tabela: TABELA_VERSAO } : { lista: dados };
      await dbRef.current.collection("usuarios").doc(uid).collection("dados").doc(campo).set(doc);
      setSyncStatus("synced");
    } catch (e) { setSyncStatus("error"); }
  }

  function salvarAtendimentos(lista) {
    // Antes da primeira alteração do dia, guarda uma cópia do estado anterior
    const u = usuarioRef.current;
    if (u) garantirBackupDoDia(u.uid, atendRef.current, servRef.current);
    atendRef.current = lista;
    setAtendimentos(lista);
    if (u) salvarNaNuvem(u.uid, "atendimentos", lista);
  }

  function salvarServicos(lista) {
    servRef.current = lista;
    setServicos(lista);
    const u = usuarioRef.current;
    if (u) salvarNaNuvem(u.uid, "servicos", lista);
  }

  function tentarSync() {
    const u = usuarioRef.current;
    if (!u) return;
    salvarNaNuvem(u.uid, "atendimentos", atendRef.current);
    salvarNaNuvem(u.uid, "servicos", servRef.current);
  }

  // ── Ações de atendimento ──
  function registrarItens(itens, data) {
    const base = Date.now();
    const novos = itens.map((item, i) => ({ id: base + i, data, ...item }));
    salvarAtendimentos([...novos, ...atendRef.current]);
    setRegistrar(null);
    const total = novos.reduce((s, a) => s + a.valor, 0);
    const ids = new Set(novos.map(n => n.id));
    const quem = novos.length === 1 ? (novos[0].cliente || novos[0].servicoNome) : `${novos.length} atendimentos`;
    toast(`${quem} · ${fmtV(total)} registrado${novos.length > 1 ? "s" : ""}`, {
      acao: { label: "Desfazer", fn: () => { salvarAtendimentos(atendRef.current.filter(a => !ids.has(a.id))); toast("Registro desfeito", { icone: "refresh" }); } },
    });
  }

  function abrirEdicao(a, opts = {}) { setEdicao({ a, ...opts }); }

  function salvarEdicao(mud) {
    const { a, onSalvo } = edicao;
    salvarAtendimentos(atendRef.current.map(x => x.id === a.id ? { ...x, ...mud } : x));
    setEdicao(null);
    if (onSalvo) onSalvo(mud);
    toast("Atendimento atualizado");
  }

  async function excluirEdicao() {
    const { a } = edicao;
    const ok = await confirmar({ titulo: "Excluir atendimento?", texto: `${a.servicoNome} · ${fmtV(a.valor)}${a.cliente ? " · " + a.cliente : ""}\nO valor sai do faturamento de ${diaCurto(a.data)}.`, ok: "Excluir", perigo: true });
    if (!ok) return;
    const idx = atendRef.current.findIndex(x => x.id === a.id);
    const removido = atendRef.current[idx];
    salvarAtendimentos(atendRef.current.filter(x => x.id !== a.id));
    setEdicao(null);
    toast("Atendimento excluído", {
      icone: "trash",
      acao: { label: "Desfazer", fn: () => {
        if (!removido || atendRef.current.some(x => x.id === removido.id)) return;
        const lista = [...atendRef.current];
        lista.splice(Math.min(idx, lista.length), 0, removido);
        salvarAtendimentos(lista);
        toast("Atendimento restaurado");
      } },
    });
  }

  async function login() {
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" }); // sempre pergunta qual conta usar
    await window.firebase.auth().signInWithPopup(provider);
  }

  async function logout() {
    const ok = await confirmar({ titulo: "Sair da conta?", texto: "Seus dados continuam salvos na nuvem. Para voltar, é só entrar com Google de novo.", ok: "Sair", icone: "logout" });
    if (!ok) return;
    await window.firebase.auth().signOut();
    setUsuario(null);
    setAba("inicio");
  }

  function irPara(id) { setAba(id); window.scrollTo(0, 0); }

  const ui = { toast, confirmar };

  let conteudo;
  if (loadingAuth) conteudo = <TelaCarregando />;
  else if (firebaseReady && !usuario) conteudo = <TelaLogin onLogin={login} firebaseReady={firebaseReady} firebaseError={firebaseError} />;
  else conteudo = (
    <div className="app">
      <main>
        {aba === "inicio" && <AbaInicio atendimentos={atendimentos} usuario={usuario} syncStatus={syncStatus} onRegistrar={() => setRegistrar({ data: today() })} onEditar={abrirEdicao} onTentarSync={tentarSync} />}
        {aba === "agenda" && <AbaAgenda atendimentos={atendimentos} onEditar={abrirEdicao} onLancar={(data) => setRegistrar({ data })} />}
        {aba === "relatorios" && <AbaRelatorios atendimentos={atendimentos} onRegistrar={() => setRegistrar({ data: today() })} />}
        {aba === "ajustes" && <AbaAjustes servicos={servicos} salvarServicos={salvarServicos} atendimentos={atendimentos} salvarAtendimentos={salvarAtendimentos} onLogout={logout} usuario={usuario} syncStatus={syncStatus} ultimoBackup={ultimoBackup} tema={tema} setTema={setTema} onEditar={abrirEdicao} />}
      </main>

      <nav className="tabbar" aria-label="Menu">
        <button className={"tab" + (aba === "inicio" ? " on" : "")} aria-current={aba === "inicio" ? "page" : undefined} onClick={() => irPara("inicio")}><Icon n="home" />Início</button>
        <button className={"tab" + (aba === "agenda" ? " on" : "")} aria-current={aba === "agenda" ? "page" : undefined} onClick={() => irPara("agenda")}><Icon n="cal" />Agenda</button>
        <button className="tab-plus" onClick={() => setRegistrar({ data: today() })} aria-label="Registrar atendimento"><span><Icon n="plus" /></span></button>
        <button className={"tab" + (aba === "relatorios" ? " on" : "")} aria-current={aba === "relatorios" ? "page" : undefined} onClick={() => irPara("relatorios")}><Icon n="chart" />Relatórios</button>
        <button className={"tab" + (aba === "ajustes" ? " on" : "")} aria-current={aba === "ajustes" ? "page" : undefined} onClick={() => irPara("ajustes")}><Icon n="gear" />Ajustes</button>
      </nav>

      {registrar && <RegistrarSheet servicos={servicos} data={registrar.data} onClose={() => setRegistrar(null)} onSalvar={(itens) => registrarItens(itens, registrar.data)} />}
      {edicao && <EditarSheet a={edicao.a} comData={edicao.comData} comServico={edicao.comServico} onClose={() => setEdicao(null)} onSalvar={salvarEdicao} onExcluir={excluirEdicao} />}
    </div>
  );

  return (
    <UI.Provider value={ui}>
      {conteudo}
      {toastState && (
        <div className="toast" key={toastState.k} role="status" aria-live="polite">
          <span className="t-ic"><Icon n={toastState.icone || "check"} className="i i-sm" style={{ strokeWidth:3 }} /></span>
          <span className="t-msg">{toastState.msg}</span>
          {toastState.acao && <button onClick={() => { const fn = toastState.acao.fn; setToastState(null); fn(); }}>{toastState.acao.label}</button>}
        </div>
      )}
      {confirmState && <ConfirmSheet {...confirmState} onResposta={responderConfirm} />}
    </UI.Provider>
  );
}
