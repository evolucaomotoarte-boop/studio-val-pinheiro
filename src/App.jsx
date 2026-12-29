import { useState, useEffect, useCallback, useRef, useMemo, createContext, useContext, Fragment } from "react";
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
  trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  phone:'<path d="M5 3.5h4l1.5 5-2.2 1.6a12 12 0 0 0 5.6 5.6l1.6-2.2 5 1.5v4a1.5 1.5 0 0 1-1.6 1.5A17.5 17.5 0 0 1 3.5 5.1 1.5 1.5 0 0 1 5 3.5z"/>',
  chat:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-5 4v-4.2A1.5 1.5 0 0 1 4 14.5z"/>',
  gift:'<rect x="3.5" y="8.5" width="17" height="4"/><path d="M5 12.5V20h14v-7.5M12 8.5V20M12 8.5C10.5 8.5 7.5 8 7.5 5.8S10.8 3.6 12 8.5zM12 8.5c1.5 0 4.5-.5 4.5-2.7S13.2 3.6 12 8.5z"/>',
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

// ── Pagamento dividido (parte no Pix, parte em dinheiro...) ──
// O atendimento fica com formaPagamento "Dividido" e pagamentos: [{ forma, valor }]. Registros antigos não mudam.
const FORMA_DIVIDIDO = "Dividido";
const centavos = (v) => Math.round((Number(v) || 0) * 100);
const partesVazias = () => Object.fromEntries(FORMAS_PAGAMENTO.map(f => [f, ""]));
const listaPartes = (partes) => FORMAS_PAGAMENTO.map(f => ({ forma: f, valor: centavos(lerValor(String(partes[f] ?? "")) || 0) / 100 })).filter(p => p.valor > 0);
const somaPartes = (lista) => lista.reduce((s, p) => s + centavos(p.valor), 0) / 100;
// Confere a divisão: pelo menos duas formas e a soma tem que fechar com o total
function erroDivisao(lista, total) {
  if (lista.length < 2) return "Preencha o valor de pelo menos duas formas.";
  const dif = centavos(total) - centavos(somaPartes(lista));
  if (dif > 0) return `Faltam ${fmtV(dif / 100)} para fechar ${fmtV(total)}.`;
  if (dif < 0) return `Passou ${fmtV(-dif / 100)} de ${fmtV(total)}.`;
  return "";
}
// Um pagamento dividido que cobre vários serviços: reparte cada forma na proporção do valor de cada serviço (centavos exatos)
function repartirPagamento(itens, lista) {
  const total = itens.reduce((s, i) => s + centavos(i.valor), 0);
  const res = itens.map(() => []);
  lista.forEach(p => {
    let resto = centavos(p.valor);
    itens.forEach((it, i) => {
      const q = i === itens.length - 1 ? resto : Math.min(resto, total ? Math.round(centavos(p.valor) * centavos(it.valor) / total) : 0);
      resto -= q;
      if (q > 0) res[i].push({ forma: p.forma, valor: q / 100 });
    });
  });
  return res;
}
// Para os relatórios: quanto entrou em cada forma. A soma é sempre o valor inteiro do atendimento.
function partesPagamento(a) {
  const ps = Array.isArray(a.pagamentos) ? a.pagamentos.filter(p => p && p.valor > 0 && p.forma) : [];
  const soma = somaPartes(ps);
  if (ps.length < 2 || soma <= 0) return [{ forma: a.formaPagamento || "Não informado", valor: a.valor }];
  return ps.map(p => ({ forma: p.forma, valor: a.valor * p.valor / soma }));
}
const textoPagamento = (a) => (Array.isArray(a.pagamentos) && a.pagamentos.length > 1 ? a.pagamentos.map(p => `${p.forma} ${fmtV(p.valor)}`).join(" + ") : a.formaPagamento);

function DividirPagamento({ total, partes, setPartes, erro, id }) {
  const lista = listaPartes(partes);
  const falta = (centavos(total) - centavos(somaPartes(lista))) / 100;
  return (
    <div className="dividir" role="group" aria-label="Dividir o pagamento">
      {FORMAS_PAGAMENTO.map(f => (
        <div className="dividir-linha" key={f}>
          <label htmlFor={`${id}-${f}`}><Icon n={pagInfo(f).ic} />{f}</label>
          <div className="input"><span>R$</span><input id={`${id}-${f}`} inputMode="decimal" autoComplete="off" placeholder="0" value={partes[f] ?? ""} onChange={e => setPartes({ ...partes, [f]: e.target.value })} /></div>
          <button className="link" disabled={falta <= 0 || !!String(partes[f] ?? "").trim()} onClick={() => setPartes({ ...partes, [f]: String(falta.toFixed(2)).replace(".", ",").replace(/,00$/, "") })} aria-label={`Pôr o resto em ${f}`}>o resto</button>
        </div>
      ))}
      <p className={"help" + (erro ? " err" : "")} role={erro ? "alert" : undefined} aria-live="polite">
        {erro ? <><Icon n="alert" className="i i-sm" />{erro}</> : falta === 0 && lista.length >= 2 ? <><Icon n="check" className="i i-sm" />Fechou {fmtV(total)}.</> : falta > 0 ? `Total ${fmtV(total)} · faltam ${fmtV(falta)}` : `Passou ${fmtV(-falta)} de ${fmtV(total)}`}
      </p>
    </div>
  );
}

// ── GOOGLE AGENDA ────────────────────────────────────────────────────────────
const GCAL_SCOPE = "https://www.googleapis.com/auth/calendar.readonly";
const AGENDA_PADRAO = "lbhome20@gmail.com";
const semAcento = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Palavras que a Val escreve no título do evento → serviço da tabela
const PALAVRAS_SERVICO = [
  { chaves:["mao","maos"], id:"emg_mao", exemplo:"mão" },
  { chaves:["pe","pes","pezinho"], id:"emg_pe", exemplo:"pé" },
  // Na dúvida, sempre o MENOR valor (sem esmaltação). "com" ou "esm" no título → versão com esmaltação.
  { chaves:["banho","bdg"], id:"bdg_sem", com:"bdg_com", exemplo:"banho" },
  { chaves:["bli","blind","blindagem"], id:"bli_sem", com:"bli_com", exemplo:"bli" },
  { chaves:["alo","along","alongamento"], id:"alo_sem", com:"alo_com", exemplo:"alo" },
  { chaves:["man","manut","manutencao"], id:"man_30", exemplo:"manut" },
  { chaves:["cut","cutilagem","cuticula","cuticulas","cuticulagem","lixar","lixamento","lixa"], id:"cut_mao", pe:"cut_pe", exemplo:"cut" },
  { chaves:["fran","francesinha"], id:"dec_fra", exemplo:"francesinha" },
  { chaves:["dec","decoracao"], id:"dec_par", exemplo:"dec" },
  { chaves:["cromado","cromo"], id:"poc_cro", exemplo:"cromado" },
  { chaves:["remocao","rem"], id:"rem_esm", alo:"rem_alo", exemplo:"remoção" },
];
const PALAVRAS_SINAL = ["pg","pago","paga","pagou","sinal"];
const PALAVRAS_GRATIS = ["gratis","gratuito","gratuita","cortesia"];
// Quando o título tem mais de um serviço de MÃO, vale só o principal (nunca soma).
// O "pé" soma, porque é outra parte do corpo: "mão e pé", "alongamento e pé", "blindagem e pé".
const PRIORIDADE_SERVICO = ["alo_sem","alo_com","man_30","man_pos_sem","man_pos_com","rem_alo","bdg_sem","bdg_com","bli_sem","bli_com","emg_mao","emg_pe","cut_mao","cut_pe","dec_fra","dec_par","poc_cro","rem_esm"];

// "Tainara pé 30 pg" → { nome:"Tainara", ids:["emg_pe"], sinal:30 }
function lerTituloEvento(titulo) {
  const palavras = String(titulo || "").trim().split(/\s+/).filter(Boolean);
  // vírgula e ponto só valem dentro de número ("30,50"); no fim da palavra ("mão,") são pontuação
  const toks = palavras.map(p => semAcento(p).replace(/[^a-z0-9.,]/g, "").replace(/^[.,]+|[.,]+$/g, ""));
  // "mão" junto de banho, bli ou alo quer dizer que tem esmaltação em gel → versão COM.
  // "pé" é outro serviço (esmaltação nos pés), então NÃO muda o serviço de mão: na dúvida, menor valor.
  const temMao = toks.some(t => t === "mao" || t === "maos");
  // "sem esmaltação" não conta como "com": só vale a palavra de esmaltação que NÃO vem depois de "sem"
  const ehEsm = (t) => t === "esm" || t.startsWith("esmalt");
  const temCom = temMao || toks.some((t, i) => t === "com" || t === "c" || (ehEsm(t) && toks[i - 1] !== "sem"));
  const ehPe = (t) => t === "pe" || t === "pes" || t === "pezinho";
  const ehMao = (t) => t === "mao" || t === "maos";
  const ENCHE = ["so", "somente", "apenas", "e", "de", "do", "da", "no", "na", "nos", "nas", "o", "a", "os", "as"];
  const SEM_ESM = { emg_pe: "cut_pe", emg_mao: "cut_mao", bli_com: "bli_sem", bdg_com: "bdg_sem", alo_com: "alo_sem", man_pos_com: "man_pos_sem" };
  const porTok = {};      // qual serviço cada palavra do título gerou
  let ultimo = null;      // último serviço lido (para o "sem esmaltação" que vem depois)
  const tirar = (id) => { const k = ids.indexOf(id); if (k >= 0) ids.splice(k, 1); };
  let gratis = false;
  const ids = [];
  const usados = new Set();
  let sinal = 0;
  let fimNome = palavras.length;
  for (let i = 0; i < toks.length; i++) {
    if (usados.has(i)) continue;
    const t = toks[i], prox = toks[i + 1] || "";
    const num = t.match(/^(\d+(?:[.,]\d+)?)(pg|pago|paga|pagou|sinal)?$/);
    if (num) {
      fimNome = Math.min(fimNome, i);
      const n = parseFloat(num[1].replace(",", "."));
      if (num[2]) sinal += n;
      else if (PALAVRAS_SINAL.includes(prox)) { sinal += n; usados.add(i + 1); }
      continue;
    }
    if (PALAVRAS_GRATIS.includes(t)) { gratis = true; fimNome = Math.min(fimNome, i); continue; }
    if (t === "sinal" && /^\d/.test(prox)) { sinal += parseFloat(prox.replace(",", ".")); usados.add(i + 1); fimNome = Math.min(fimNome, i); continue; }
    // "pé sem esmaltação" = só cutícula e lixamento; "blindagem sem esmaltação" = versão sem. Vale para o serviço que veio antes.
    if (t === "sem" && ehEsm(prox)) {
      usados.add(i + 1);
      if (ultimo && SEM_ESM[ultimo]) { const novo = SEM_ESM[ultimo]; tirar(ultimo); if (!ids.includes(novo)) ids.push(novo); Object.keys(porTok).forEach(k => { if (porTok[k] === ultimo) porTok[k] = novo; }); ultimo = novo; }
      continue;
    }
    const regra = PALAVRAS_SERVICO.find(r => r.chaves.includes(t));
    if (regra) {
      fimNome = Math.min(fimNome, i);
      let id = regra.id;
      if (regra.pe && ehPe(prox)) { id = regra.pe; usados.add(i + 1); }
      else if (regra.pe && ehMao(prox)) { usados.add(i + 1); }     // "cutícula mão": é a cutilagem da mão, não soma esmaltação
      else if (regra.pe) {
        // "pé só cutícula e lixar": a cutícula é do pé (ou da mão) que veio logo antes, e troca a esmaltação por ela
        for (let j = i - 1; j >= 0 && j >= i - 4; j--) {
          if (ENCHE.includes(toks[j])) continue;
          if (porTok[j] === "cut_pe" || porTok[j] === "cut_mao") id = porTok[j];
          else if (ehPe(toks[j]) && porTok[j] === "emg_pe") { id = "cut_pe"; tirar("emg_pe"); porTok[j] = "cut_pe"; }
          else if (ehMao(toks[j]) && porTok[j] === "emg_mao") { id = "cut_mao"; tirar("emg_mao"); porTok[j] = "cut_mao"; }
          break;
        }
      }
      else if (regra.alo && ["alo","along","alongamento"].includes(prox)) { id = regra.alo; usados.add(i + 1); }
      else if (regra.com && temCom) id = regra.com;
      // "manutenção após 30 dias" → manutenção após (menor valor, a menos que tenha "com")
      if (id === "man_30" && toks.some(x => x === "apos" || x === "depois")) id = temCom ? "man_pos_com" : "man_pos_sem";
      if (!ids.includes(id)) ids.push(id);
      porTok[i] = id; ultimo = id;
    }
  }
  // "manutenção (do) alongamento" é um serviço só: a manutenção
  if (ids.some(x => x.startsWith("man_"))) {
    for (const alo of ["alo_sem", "alo_com"]) { const k = ids.indexOf(alo); if (k >= 0) ids.splice(k, 1); }
  }
  // Nunca soma serviços de MÃO entre si: fica só o principal ("mão blindagem" = blindagem com esmaltação).
  // O "pé" é a única soma, porque é outra parte do corpo: "alongamento e pé", "mão e pé", "blindagem e pé".
  if (ids.length > 1) {
    const ordem = (x) => { const k = PRIORIDADE_SERVICO.indexOf(x); return k < 0 ? 99 : k; };
    const pes = ids.filter(x => x === "emg_pe" || x === "cut_pe");
    const maos = ids.filter(x => x !== "emg_pe" && x !== "cut_pe");
    const principalMao = maos.length ? [...maos].sort((a, b) => ordem(a) - ordem(b))[0] : null;
    const principalPe = pes.length ? [...pes].sort((a, b) => ordem(a) - ordem(b))[0] : null;
    ids.splice(0, ids.length, ...[principalMao, principalPe].filter(Boolean));
  }
  let nome = palavras.slice(0, fimNome).join(" ").replace(/[-–:,;/]+$/, "").trim();
  if (!nome) {
    // Título começa com sinal ou serviço ("Sinal 20 Bia mão"): usa as palavras que sobraram
    const ignorar = new Set(["e","sem","com","de","da","do","+","-",...PALAVRAS_SINAL,...PALAVRAS_GRATIS]);
    nome = palavras.filter((p, i) => {
      const t = toks[i];
      return t && !usados.has(i) && !ignorar.has(t) && !/^\d/.test(t) && !PALAVRAS_SERVICO.some(r => r.chaves.includes(t));
    }).join(" ") || palavras.join(" ");
  }
  return { nome, ids, sinal, gratis };
}

const minParaHora = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
function duracaoTexto(min) { const h = Math.floor(min / 60), m = min % 60; return h ? (m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`) : `${m} min`; }
// Conflitos (dois horários que se sobrepõem) e horários livres entre as clientes de um dia
function analisarDia(evDia) {
  const ord = [...evDia].sort((a, b) => a.iniMin - b.iniMin);
  const conflitos = [], livres = [];
  let fimMax = null, dono = null;
  for (const ev of ord) {
    if (fimMax != null) {
      if (ev.iniMin < fimMax) conflitos.push([dono, ev]);
      else if (ev.iniMin - fimMax >= 30) livres.push({ de: fimMax, ate: ev.iniMin, antesDe: ev.id });
    }
    if (fimMax == null || ev.fimMin > fimMax) { fimMax = ev.fimMin; dono = ev; }
  }
  return { conflitos, livres };
}

// Evento do Google → item da agenda do app
function eventoParaItem(ev, servicos) {
  const ini = ev.start || {};
  if (!ini.dateTime) return null; // ignora eventos de dia inteiro (não são clientes)
  const d = new Date(ini.dateTime);
  const p = lerTituloEvento(ev.summary || "");
  const svs = p.ids.map(id => servicos.find(s => s.id === id)).filter(Boolean);
  // Minutos desde a meia-noite. Sem hora de fim (ou passando da meia-noite), assume 1 hora.
  const iniMin = d.getHours() * 60 + d.getMinutes();
  const f = ev.end && ev.end.dateTime ? new Date(ev.end.dateTime) : null;
  const dur = f && isoLocal(f) === isoLocal(d) && f > d ? Math.round((f - d) / 60000) : 60;
  const fimMin = Math.min(iniMin + dur, 24 * 60);
  return {
    id: ev.id, titulo: ev.summary || "(sem título)",
    iniMin, fimMin, fim: minParaHora(fimMin),
    data: isoLocal(d), hora: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
    nome: p.nome, servicos: svs, sinal: p.gratis ? 0 : p.sinal, gratis: p.gratis,
    valor: p.gratis ? 0 : svs.reduce((x, sv) => x + (Number(sv.preco) || 0), 0),
    semServico: !p.gratis && svs.length === 0,
  };
}
// Atendimentos já registrados para um evento (pelo vínculo ou pelo nome da cliente no mesmo dia)
function registroDoEvento(ev, atendimentos) {
  // 1º pelo vínculo direto com ESTE evento (registrado pelo botão do evento)
  let itens = atendimentos.filter(a => a.agendaEventoId === ev.id);
  if (!itens.length) {
    // 2º pelo nome no mesmo dia, mas só atendimento SEM vínculo com outro evento
    // e do mesmo serviço — assim "Jaque manutenção" registrado não esconde o evento "Jaque pé".
    const nome = semAcento(ev.nome).trim();
    const idsEv = (ev.servicos || []).map(sv => sv.id);
    itens = nome ? atendimentos.filter(a =>
      !a.agendaEventoId && a.data === ev.data && a.cliente && semAcento(a.cliente).trim() === nome
      && (idsEv.length === 0 || idsEv.includes(a.servicoId))
    ) : [];
  }
  return itens.length ? { itens, total: itens.reduce((x, a) => x + a.valor, 0) } : null;
}
// Compromissos que não são clientes (ex.: "Dança", "Notas fiscais")
const IGNORAR_PADRAO = ["dança", "notas fiscais"];
const normFrase = (s) => semAcento(s).replace(/[^a-z0-9]+/g, " ").trim();
function ehCompromissoIgnorado(titulo, lista) {
  const t = " " + normFrase(titulo) + " ";
  return (lista || []).some(w => { const x = normFrase(w); return x && t.includes(" " + x + " "); });
}
function lerTokenAgenda() {
  try {
    const t = JSON.parse(localStorage.getItem("vp_gcal") || "null");
    return t && t.token && t.exp > Date.now() ? t.token : null;
  } catch { return null; }
}
function agendaFoiConectada() { try { return localStorage.getItem("vp_gcal_conectada") === "1"; } catch { return false; } }
// Período buscado: do início da semana/mês até o fim do mês (ou 3 semanas à frente)
function janelaAgenda() {
  const hj = new Date();
  const ini = new Date(Math.min(inicioDaSemana(hj).getTime(), new Date(hj.getFullYear(), hj.getMonth(), 1).getTime(), hj.getTime() - 7 * 864e5));
  const fimSemana = new Date(inicioDaSemana(hj)); fimSemana.setDate(fimSemana.getDate() + 6);
  const fim = new Date(Math.max(new Date(hj.getFullYear(), hj.getMonth() + 2, 0).getTime(), fimSemana.getTime(), hj.getTime() + 21 * 864e5));
  return [isoLocal(ini), isoLocal(fim)];
}
async function buscarEventosGoogle(token, agendaId) {
  const [ini, fim] = janelaAgenda();
  const params = new URLSearchParams({
    timeMin: new Date(ini + "T00:00:00").toISOString(),
    timeMax: new Date(fim + "T23:59:59").toISOString(),
    singleEvents: "true", orderBy: "startTime", maxResults: "2500",
  });
  const r = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(agendaId)}/events?${params}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) {
    const e = new Error("agenda"); e.status = r.status;
    try { e.detalhe = (await r.json()).error.message; } catch {}
    throw e;
  }
  const j = await r.json();
  return (j.items || []).filter(ev => ev.status !== "cancelled");
}
// Conexão permanente: a função do Netlify lê o "endereço secreto no formato iCal" (não expira)
const ICS_PREFIXO = "https://calendar.google.com/calendar/ical/";
const icsValido = (u) => { const t = String(u || "").trim(); return t.startsWith(ICS_PREFIXO) && /\.ics(\?.*)?$/.test(t); };
async function buscarEventosPermanente(icsUrl, periodo) {
  const u = window.firebase && window.firebase.auth && window.firebase.auth().currentUser;
  if (!u) { const e = new Error("login"); e.codigo = "login"; throw e; }
  const idToken = await u.getIdToken();
  const [ini, fim] = periodo || janelaAgenda();
  const r = await fetch("/api/agenda", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ icsUrl, de: new Date(ini + "T00:00:00").toISOString(), ate: new Date(fim + "T23:59:59").toISOString() }),
  });
  let j = null;
  try { j = await r.json(); } catch {}
  if (!r.ok || !j || !Array.isArray(j.items)) { const e = new Error("agenda"); e.codigo = (j && j.erro) || (r.ok ? "servico" : "http" + r.status); throw e; }
  return j.items;
}
function mensagemErroPermanente(codigo) {
  return {
    "endereco-invalido": "Esse não é o endereço secreto da agenda. Copie o \"Endereço secreto no formato iCal\" nas configurações do Google Agenda.",
    "nao-encontrada": "O Google não encontrou essa agenda. O endereço secreto pode ter sido redefinido: copie o novo em Ajustes.",
    "sem-permissao": "Esta conta não tem permissão para ler a agenda pelo app.",
    "login": "Entre de novo no app com sua conta Google.",
    "servico": "A leitura da agenda está sendo publicada. Tente de novo em alguns minutos.",
  }[codigo] || "Não deu para ler a agenda agora. Verifique a internet e tente de novo.";
}

function mensagemErroAgenda(e, agendaId) {
  if (e.status === 404) return `Não encontrei a agenda ${agendaId}. Confira se ela foi compartilhada com esta conta.`;
  if (e.status === 403) return /not been used|disabled/i.test(e.detalhe || "") ? "A leitura de agenda ainda não foi ativada no projeto do Google." : "O Google recusou o acesso a esta agenda. Confira o compartilhamento.";
  return "Não deu para ler a agenda agora. Verifique a internet e tente de novo.";
}

// ── CONTEXTO DE INTERFACE (avisos e confirmações dentro do app) ─────────────
const UI = createContext({ toast: () => {}, confirmar: async () => false });
const useUI = () => useContext(UI);
// Novidades em teste (Clientes, lembretes, avisos de horário): só aparecem no aparelho em que a chave foi ligada em Ajustes
const Novidades = createContext(false);
const useNovidades = () => useContext(Novidades);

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
function RegistrarSheet({ servicos, data, pre, onClose, onSalvar }) {
  const { confirmar } = useUI();
  const p = pre || {};
  const ehHoje = data === today();
  const cats = [...new Set(servicos.map(s => s.categoria))];
  const [etapa, setEtapa] = useState(p.servico ? 2 : 1);
  const [cat, setCat] = useState(cats[0] || "Básicos");
  const [sel, setSel] = useState(p.servico || null);
  const [valor, setValor] = useState(p.servico && p.servico.preco > 0 ? String(p.servico.preco) : "");
  const [pag, setPag] = useState("PIX");
  const [partes, setPartes] = useState(partesVazias);
  const [erroPag, setErroPag] = useState("");
  const [cliente, setCliente] = useState(p.cliente || "");
  const [obs, setObs] = useState(p.obs || "");
  const [erro, setErro] = useState("");
  const vinculo = p.eventoId ? { agendaEventoId: p.eventoId } : {};
  // Serviços extras lidos do título (ex.: "mão e pé") já entram na lista; herdam a forma de pagamento escolhida
  const [carrinho, setCarrinho] = useState(() => (p.extras || []).map((sv, i) => ({
    tempId: Date.now() + i + Math.random(), servicoId: sv.id, servicoNome: sv.nome, valor: Number(sv.preco) || 0,
    cliente: p.cliente || "", obs: "", categoria: sv.categoria, formaPagamento: "PIX", herdaPag: true, ...vinculo,
  })));
  const [sinalUsado, setSinalUsado] = useState(false);
  const sinal = !sinalUsado && p.sinal > 0 ? p.sinal : 0;
  const valorRef = useRef(null);

  const totalCarrinho = carrinho.reduce((s, i) => s + i.valor, 0);
  const valorAtual = lerValor(valor) || 0;
  // O pagamento dividido cobre este serviço e os que estão na lista esperando a forma de pagamento; o sinal já pago fica de fora
  const totalDividir = Math.max(0, centavos(valorAtual) + carrinho.filter(i => i.herdaPag).reduce((s, i) => s + centavos(i.valor), 0) - centavos(sinal)) / 100;

  function escolher(sv) {
    setSel(sv); setValor(sv.preco > 0 ? String(sv.preco) : ""); setErro(""); setEtapa(2);
  }
  function montarItem() {
    const v = lerValor(valor);
    if (!v || v <= 0) { setErro("Informe um valor maior que zero"); valorRef.current && valorRef.current.focus(); return null; }
    const it = { tempId: Date.now() + Math.random(), servicoId: sel.id, servicoNome: sel.nome, valor: v, cliente: cliente.trim(), obs: obs.trim(), categoria: sel.categoria, formaPagamento: pag, ...vinculo };
    if (sinal > 0) it.sinal = sinal; // o sinal fica registrado junto do atendimento
    return it;
  }
  function limpar() { setEtapa(1); setSel(null); setValor(""); setObs(""); setCliente(p.cliente || ""); setPag("PIX"); setPartes(partesVazias()); setErroPag(""); setErro(""); }
  function adicionarOutro() {
    const it = montarItem(); if (!it) return;
    if (it.sinal) setSinalUsado(true);
    // Com "Dividir" escolhido, a divisão é feita no fim, sobre o total: este serviço espera a forma de pagamento
    setCarrinho(c => [...c, pag === FORMA_DIVIDIDO ? { ...it, formaPagamento: "PIX", herdaPag: true } : it]); limpar();
  }
  function salvarTudo(incluirAtual) {
    let itens = [...carrinho];
    if (incluirAtual) {
      const it = montarItem(); if (!it) return;
      if (pag === FORMA_DIVIDIDO) {
        const lista = listaPartes(partes);
        const e = erroDivisao(lista, totalDividir);
        if (e) { setErroPag(e); return; }
        const cobertos = [...itens.filter(x => x.herdaPag), it];
        const rep = repartirPagamento(cobertos, lista);
        const pronto = new Map(cobertos.map((x, i) => [x.tempId, rep[i].length > 1 ? { ...x, formaPagamento: FORMA_DIVIDIDO, pagamentos: rep[i] } : { ...x, formaPagamento: (rep[i][0] && rep[i][0].forma) || lista[0].forma }]));
        itens = [...itens.map(x => pronto.get(x.tempId) || x), pronto.get(it.tempId)];
      } else {
        itens = itens.map(x => x.herdaPag ? { ...x, formaPagamento: pag } : x);
        itens.push(it);
      }
    }
    if (!itens.length) return;
    onSalvar(itens.map(({ tempId, herdaPag, ...resto }) => resto));
  }
  async function fechar() {
    const pendentes = carrinho.length + (etapa === 2 ? 1 : 0);
    if (carrinho.length > 0) {
      const ok = await confirmar({ titulo:"Descartar sem salvar?", texto:`${pendentes} atendimento${pendentes > 1 ? "s" : ""} ainda não ${pendentes > 1 ? "foram salvos" : "foi salvo"}.`, ok:"Descartar", perigo:true });
      if (!ok) return;
    }
    onClose();
  }

  const titulo = p.eventoId ? `${p.cliente || "Cliente"} · ${p.hora || diaCurto(data)}` : ehHoje ? "Novo atendimento" : `Lançar em ${diaCurto(data)}`;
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
              <div className="r-main"><b>{it.servicoNome}</b><small>{it.herdaPag ? "pagamento no fim" : it.formaPagamento}{it.cliente ? ` · ${it.cliente}` : ""}</small></div>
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
            <div className="r-main"><b>{sel.nome}</b><small>{p.eventoId && p.servico && sel.id === p.servico.id ? `Lido da agenda: "${p.titulo}"` : sel.categoria}</small></div>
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
          {sinal > 0 && (
            <div className="banner bn-warn" style={{ alignItems:"center" }}>
              <Icon n="bolt" /><span style={{ flex:1 }}><b>Sinal de {fmtV(sinal)} já pago.</b> Cobrar agora: <b>{fmtV(Math.max(0, totalCarrinho + valorAtual - sinal))}</b></span>
            </div>
          )}
          <div className="field">
            <span className="lbl">{sinal > 0 ? "Como pagou o restante?" : "Forma de pagamento"}</span>
            <div className="pay">
              {FORMAS_PAGAMENTO.map(f => (
                <button key={f} className={pag === f ? "on" : ""} aria-pressed={pag === f} onClick={() => { setPag(f); setErroPag(""); }}><Icon n={pagInfo(f).ic} />{f}</button>
              ))}
              <button className={"wide" + (pag === FORMA_DIVIDIDO ? " on" : "")} aria-pressed={pag === FORMA_DIVIDIDO} onClick={() => { setPag(FORMA_DIVIDIDO); setErroPag(""); }}><Icon n="list" />Dividir (parte em cada forma)</button>
            </div>
            {pag === FORMA_DIVIDIDO && <DividirPagamento id="reg-div" total={totalDividir} partes={partes} setPartes={(v) => { setPartes(v); setErroPag(""); }} erro={erroPag} />}
          </div>
          <div className="field">
            <label htmlFor="reg-cliente">Cliente (opcional)</label>
            <input id="reg-cliente" className="input" style={p.cliente && cliente === p.cliente ? { borderColor:"var(--primary)", background:"var(--primary-soft)" } : undefined} value={cliente} onChange={e => setCliente(e.target.value)} placeholder="Nome da cliente ou aluna" autoComplete="off" />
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
function EditarSheet({ a, comData, comServico, sugestoes, onClose, onSalvar, onExcluir }) {
  const [f, setF] = useState({
    servicoNome: a.servicoNome, valor: String(a.valor).replace(".", ","),
    formaPagamento: a.formaPagamento || "PIX", cliente: a.cliente || "", obs: a.obs || "", data: a.data, eventoId: null,
  });
  const dividido0 = Array.isArray(a.pagamentos) && a.pagamentos.length > 1;
  const [partes, setPartes] = useState(() => ({ ...partesVazias(), ...(dividido0 ? Object.fromEntries(a.pagamentos.map(p => [p.forma, String(p.valor).replace(".", ",")])) : {}) }));
  const [erroPag, setErroPag] = useState("");
  const totalDividir = Math.max(0, centavos(lerValor(f.valor) || 0) - centavos(a.sinal || 0)) / 100;
  const [erro, setErro] = useState("");
  const set = (k, v) => { setF(prev => ({ ...prev, [k]: v })); setErro(""); };

  function salvar() {
    const valor = lerValor(f.valor);
    if (!valor || valor <= 0) { setErro("valor"); return; }
    if (comData && !f.data) { setErro("data"); return; }
    const mud = { valor, formaPagamento: f.formaPagamento, cliente: f.cliente.trim(), obs: f.obs.trim() };
    if (f.formaPagamento === FORMA_DIVIDIDO) {
      const lista = listaPartes(partes);
      const e = erroDivisao(lista, totalDividir);
      if (e) { setErroPag(e); return; }
      mud.pagamentos = lista;
    } else if (dividido0) mud.pagamentos = [];   // deixou de ser dividido
    if (comServico && f.servicoNome.trim()) mud.servicoNome = f.servicoNome.trim();
    if (comData) mud.data = f.data;
    if (f.eventoId) mud.agendaEventoId = f.eventoId;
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
          {FORMAS_PAGAMENTO.map(p => <button key={p} className={f.formaPagamento === p ? "on" : ""} aria-pressed={f.formaPagamento === p} onClick={() => { set("formaPagamento", p); setErroPag(""); }}><Icon n={pagInfo(p).ic} />{p}</button>)}
          <button className={"wide" + (f.formaPagamento === FORMA_DIVIDIDO ? " on" : "")} aria-pressed={f.formaPagamento === FORMA_DIVIDIDO} onClick={() => { set("formaPagamento", FORMA_DIVIDIDO); setErroPag(""); }}><Icon n="list" />Dividir (parte em cada forma)</button>
        </div>
        {f.formaPagamento === FORMA_DIVIDIDO && <DividirPagamento id="ed-div" total={totalDividir} partes={partes} setPartes={(v) => { setPartes(v); setErroPag(""); }} erro={erroPag} />}
      </div>
      <div className="field">
        <label htmlFor="ed-cli">Cliente</label>
        <input id="ed-cli" className="input" value={f.cliente} onChange={e => { set("cliente", e.target.value); set("eventoId", null); }} placeholder="Nome da cliente ou aluna" />
        {sugestoes && sugestoes.length > 0 && (
          <>
            <span className="help">Foi de uma cliente da agenda? Toque para ligar e não contar duas vezes:</span>
            <div className="chips" style={{ marginInline:0, padding:0, flexWrap:"wrap" }}>
              {sugestoes.map(sg => (
                <button key={sg.id} className={"chip" + (f.eventoId === sg.id ? " on" : "")} aria-pressed={f.eventoId === sg.id} onClick={() => { setF(prev => ({ ...prev, cliente: sg.nome, eventoId: prev.eventoId === sg.id ? null : sg.id })); setErro(""); }}>
                  {f.eventoId === sg.id && <Icon n="check" className="i i-sm" />}{sg.hora} {sg.nome}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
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
  const detalhes = [a.cliente, textoPagamento(a), mostrarData ? diaCurto(a.data) : null].filter(Boolean).join(" · ");
  return (
    <button className="row" onClick={onClick}>
      <div className={"ic-box " + p.cls}><Icon n={p.ic} /></div>
      <div className="r-main"><b>{a.servicoNome}</b>{detalhes && <small>{detalhes}</small>}</div>
      <div className="r-val">{fmtV(a.valor)}</div>
    </button>
  );
}

function LinhaEvento({ ev, reg, podeRegistrar, onRegistrar, onAbrir, onIgnorar }) {
  const novas = useNovidades();
  const ag = useAgenda();
  const pendente = !reg;
  const mexer = pendente && ag.pode && ev.data >= today() ? () => ag.mexer(ev) : undefined;
  return (
    <div className={"row" + (reg ? " done" : ev.sinal > 0 ? " sinal" : "")} onClick={reg && onAbrir ? () => onAbrir(reg.itens[0]) : mexer} style={(reg && onAbrir) || mexer ? { cursor:"pointer" } : undefined}
      {...(mexer ? { role: "button", tabIndex: 0, "aria-label": `Remarcar ou desmarcar ${ev.nome || ev.titulo}`, onKeyDown: (e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); mexer(); } } } : {})}>
      <span className="time">{ev.hora}{novas && <i>{ev.fim}</i>}</span>
      <div className="r-main">
        <b>{ev.nome}</b>
        <small>
          {reg ? <><span className="badge b-ok"><Icon n="check" className="i i-sm" />Registrado</span>{fmtV(reg.total)}</>
            : <>
                {ev.gratis && <span className="badge b-ok">Grátis</span>}
                {ev.semServico ? <span className="badge b-err">Sem serviço no título</span> : <span>{ev.gratis ? (ev.servicos.length ? ev.servicos.map(x => x.nome).join(" + ") + " · não conta no faturamento" : "Não conta no faturamento") : ev.servicos.map(x => x.nome).join(" + ")}</span>}
                {ev.semServico && onIgnorar && <button className="link" style={{ minHeight:32, fontSize:13 }} onClick={(e) => { e.stopPropagation(); onIgnorar(ev); }}>Não é cliente</button>}
                {ev.sinal > 0 && <span className="badge b-warn">Sinal {fmtV(ev.sinal)}</span>}
              </>}
        </small>
      </div>
      {pendente && !ev.semServico && !ev.gratis && <div className="r-val" style={{ fontSize:15 }}>{fmtV(ev.valor)}</div>}
      {pendente && podeRegistrar && !ev.gratis && <button className="btn btn-soft btn-sm" onClick={(e) => { e.stopPropagation(); onRegistrar(ev); }}>Registrar</button>}
    </div>
  );
}

// Avisos de conexão da agenda (conectar, expirou, erro)
function AvisoAgenda({ gcal, onConectar, onAtualizar, compacto }) {
  if (gcal.status === "desconectado") {
    if (compacto) return null;
    return (
      <div className="card"><div className="empty">
        <div className="e-ic"><Icon n="cal" /></div>
        <h3>Conecte o Google Agenda</h3>
        <p>As clientes marcadas na agenda aparecem aqui, com serviço e sinal. Registrar vira um toque.</p>
        <button className="btn btn-primary" style={{ marginTop:8 }} onClick={onConectar}><Icon n="link" />Conectar agenda</button>
      </div></div>
    );
  }
  if (gcal.status === "conectando") return <div className="banner bn-info" style={{ alignItems:"center" }}><span className="spin" /><span>Conectando à agenda… confirme na janela do Google.</span></div>;
  if (gcal.status === "expirado") return (
    <div className="banner bn-info" style={{ alignItems:"center" }}>
      <Icon n="refresh" /><span style={{ flex:1 }}>O Google pede confirmação a cada hora. Para não pedir mais, use a conexão permanente em Ajustes → Google Agenda.</span>
      <button className="btn btn-sm btn-primary" onClick={onConectar}>Atualizar</button>
    </div>
  );
  if (gcal.status === "erro") return (
    <div className="banner bn-err" style={{ alignItems:"center" }}>
      <Icon n="alert" /><span style={{ flex:1 }}>{gcal.erro}</span>
      <button className="btn btn-sm" style={{ color:"var(--danger)" }} onClick={onAtualizar}>Tentar</button>
    </div>
  );
  return null;
}

function hhmm(ms) { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }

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
function AbaInicio({ atendimentos, usuario, syncStatus, onRegistrar, onEditar, onTentarSync, onAjustes, eventos, gcal, onConectar, onAtualizarAgenda, onRegistrarEvento, onVerAgenda, onIgnorarEvento, clientesExtra, onSalvarClientesExtra, onClientes, onAbrirCliente, onVerDia }) {
  const ag = useAgenda();
  const novas = useNovidades();
  const [aberto, setAberto] = useState(null);
  const hj = today();
  const atendHoje = atendimentos.filter(a => a.data === hj);
  const totalHoje = atendHoje.reduce((s, a) => s + a.valor, 0);
  const iniSemana = isoLocal(inicioDaSemana());
  const totalSemana = atendimentos.filter(a => a.data >= iniSemana && a.data <= hj).reduce((s, a) => s + a.valor, 0);
  const palavra = palavraDoDia();
  const agendaLigada = gcal.status !== "desconectado";
  const eventosHoje = eventos.filter(e => e.data === hj).sort((a, b) => a.hora.localeCompare(b.hora));
  const pendHoje = eventosHoje.filter(e => !registroDoEvento(e, atendimentos));
  const previstoHoje = totalHoje + pendHoje.reduce((x, e) => x + (e.semServico ? e.sinal : e.valor), 0);
  // Horários batendo nos próximos 14 dias
  const conflitosProximos = useMemo(() => {
    const limite = new Date(); limite.setDate(limite.getDate() + 14);
    const ate = isoLocal(limite), porDia = {};
    (ag.todos.length ? ag.todos : eventos).forEach(e => { if (e.data >= hj && e.data <= ate) (porDia[e.data] = porDia[e.data] || []).push(e); });
    return Object.keys(porDia).sort().flatMap(d => analisarDia(porDia[d]).conflitos.map(par => ({ data: d, par })));
  }, [eventos, ag.todos, hj]);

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
        <button className="avatar" style={{ width:44, height:44, fontSize:15 }} onClick={onAjustes} aria-label="Ajustes">
          {usuario && usuario.photoURL ? <img src={usuario.photoURL} alt="" referrerPolicy="no-referrer" /> : "V"}
        </button>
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
          {agendaLigada && eventosHoje.length > 0
            ? <div><small>Previsto hoje</small><b>{fmtCompact(previstoHoje)}</b></div>
            : <div><small>Na semana</small><b>{fmtCompact(totalSemana)}</b></div>}
        </div>
      </section>

      <button className="btn btn-primary btn-lg btn-block" onClick={onRegistrar}><Icon n="plus" />Registrar atendimento</button>

      {novas && conflitosProximos.slice(0, 3).map(({ data, par }) => (
        <div className="banner bn-err" style={{ alignItems:"center" }} key={data + par[0].id + par[1].id} role="alert">
          <Icon n="alert" /><span style={{ flex:1 }}><b>Dois horários batendo {data === hj ? "hoje" : `em ${diaCurto(data)}`}:</b> {par[0].nome || par[0].titulo} ({par[0].hora}–{par[0].fim}) e {par[1].nome || par[1].titulo} ({par[1].hora}).</span>
          <button className="btn btn-sm" style={{ color:"var(--danger)" }} onClick={() => onVerDia(data)}>Ver dia</button>
        </div>
      ))}

      {novas && <section className="card" aria-label="Clientes">
        <button className="setting" onClick={onClientes}>
          <div className="ic-box ic-pri"><Icon n="users" /></div>
          <div className="s-main"><b>Clientes</b><small>Histórico, telefones e quem mais veio no ano</small></div><Icon n="chev" className="i chev" />
        </button>
      </section>}

      {novas && agendaLigada && gcal.status === "ok" && <CartaoLembretes eventos={eventos} extra={clientesExtra} onSalvarExtra={onSalvarClientesExtra} onAbrirCliente={onAbrirCliente} />}

      {agendaLigada && (
        <section className="card" aria-label="Próximas da agenda">
          <div className="card-h"><h3>Agenda de hoje</h3><button className="link" onClick={onVerAgenda}>Ver agenda</button></div>
          {gcal.status !== "ok" && <div style={{ padding:"0 16px 12px" }}><AvisoAgenda gcal={gcal} onConectar={onConectar} onAtualizar={onAtualizarAgenda} compacto /></div>}
          {gcal.status === "ok" && eventosHoje.length === 0 && <p style={{ padding:"0 16px 14px", color:"var(--text-3)", fontSize:14 }}>Nenhuma cliente marcada para hoje.</p>}
          {gcal.status === "ok" && eventosHoje.length > 0 && pendHoje.length === 0 && <p style={{ padding:"0 16px 14px", color:"var(--success)", fontSize:14, fontWeight:600 }}>Todas as clientes de hoje já foram registradas.</p>}
          {pendHoje.slice(0, 5).map(ev => <LinhaEvento key={ev.id} ev={ev} podeRegistrar onRegistrar={onRegistrarEvento} onIgnorar={onIgnorarEvento} />)}
          {pendHoje.length > 5 && <div className="card-b" style={{ paddingTop:8 }}><button className="link" onClick={onVerAgenda}>Mais {pendHoje.length - 5} na agenda</button></div>}
        </section>
      )}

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
function AbaAgenda({ atendimentos, eventos, gcal, onConectar, onAtualizar, onEditar, onLancar, onRegistrarEvento, onAjustes, onIgnorarEvento, diaInicial }) {
  const [modo, setModo] = useState("dia");
  const hj = today();
  const [diaSel, setDiaSel] = useState(diaInicial || hj);
  const seg = (
    <div className="seg" role="tablist" aria-label="Visualização">
      <button role="tab" aria-selected={modo === "dia"} className={modo === "dia" ? "on" : ""} onClick={() => setModo("dia")}>Dia</button>
      <button role="tab" aria-selected={modo === "mes"} className={modo === "mes" ? "on" : ""} onClick={() => setModo("mes")}>Mês</button>
    </div>
  );
  if (modo === "mes") return <AgendaMes atendimentos={atendimentos} eventos={eventos} gcal={gcal} onConectar={onConectar} onAtualizar={onAtualizar} onEditar={onEditar} onLancar={onLancar} onRegistrarEvento={onRegistrarEvento} onIgnorarEvento={onIgnorarEvento} seg={seg} />;

  const dias = Array.from({ length: 17 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 3 + i); return isoLocal(d); });
  const temEvento = new Set(eventos.map(e => e.data));
  const status = gcal.carregando ? "Atualizando…" : gcal.atualizadoEm ? `Atualizada às ${hhmm(gcal.atualizadoEm)}` : "";

  return (
    <div className="page">
      <header className="page-head">
        <div className="ph-main">
          <h1>Agenda</h1>
          <small>{gcal.status === "ok" ? <span className={"sync " + (gcal.carregando ? "busy" : "ok")}>{status || "Google Agenda"}</span> : gcal.status === "desconectado" ? "Google Agenda não conectado" : <span className="sync off">Agenda desatualizada</span>}</small>
        </div>
        {gcal.status === "ok" && <button className="icon-btn" onClick={onAtualizar} disabled={gcal.carregando} aria-label="Atualizar agenda">{gcal.carregando ? <span className="spin" /> : <Icon n="refresh" />}</button>}
        <button className="icon-btn" onClick={onAjustes} aria-label="Ajustes"><Icon n="gear" /></button>
      </header>
      {seg}
      <AvisoAgenda gcal={gcal} onConectar={onConectar} onAtualizar={onAtualizar} />

      <div className="dayscroll" role="tablist" aria-label="Dias">
        {dias.map(d => {
          const dt = new Date(d + "T12:00:00");
          return (
            <button key={d} role="tab" aria-selected={d === diaSel} className={"day" + (d === diaSel ? " on" : "") + (d === hj ? " hoje" : "")} onClick={() => setDiaSel(d)}>
              <small>{d === hj ? "Hoje" : DIAS_LONGOS[dt.getDay()].slice(0, 3)}</small><b>{dt.getDate()}</b>{temEvento.has(d) ? <i /> : <i style={{ opacity:0 }} />}
            </button>
          );
        })}
      </div>

      <ListaDoDia diaSel={diaSel} atendimentos={atendimentos} eventos={eventos} gcal={gcal} onEditar={onEditar} onLancar={onLancar} onRegistrarEvento={onRegistrarEvento} onIgnorarEvento={onIgnorarEvento} />
    </div>
  );
}


// Clientes da agenda + atendimentos registrados de um dia (usado no Dia e no Mês)
function ListaDoDia({ diaSel, atendimentos, eventos, gcal, onEditar, onLancar, onRegistrarEvento, onIgnorarEvento, onDataMudou }) {
  const novas = useNovidades();
  const hj = today();
  const evDia = eventos.filter(e => e.data === diaSel).sort((a, b) => a.hora.localeCompare(b.hora));
  const linhas = evDia.map(ev => ({ ev, reg: registroDoEvento(ev, atendimentos) }));
  const ligados = new Set(linhas.flatMap(l => l.reg ? l.reg.itens.map(a => a.id) : []));
  const foraAgenda = atendimentos.filter(a => a.data === diaSel && !ligados.has(a.id));
  const recebido = atendimentos.filter(a => a.data === diaSel).reduce((x, a) => x + a.valor, 0);
  const aReceber = linhas.filter(l => !l.reg).reduce((x, l) => x + (l.ev.semServico ? 0 : Math.max(0, l.ev.valor - l.ev.sinal)), 0);
  const isFuturo = diaSel > hj;
  const ag = useAgenda();
  // Para saber o que está livre contam TODOS os compromissos com hora, inclusive os que não são clientes
  const todosDia = novas ? ag.todos.filter(e => e.data === diaSel).sort((a, b) => a.iniMin - b.iniMin) : evDia;
  const pessoais = todosDia.filter(e => e.pessoal);
  const { conflitos, livres } = analisarDia(todosDia);
  const livreAntes = novas && diaSel >= hj ? Object.fromEntries(livres.map(l => [l.antesDe, l])) : {};
  const podeMarcar = ag.pode && diaSel >= hj;
  const temAlmoco = todosDia.some(e => normFrase(e.titulo).includes("almoco"));
  const fimDoDia = todosDia.reduce((m, e) => Math.max(m, e.fimMin), 0);
  const agoraMin = (() => { const d = new Date(); return Math.ceil((d.getHours() * 60 + d.getMinutes()) / 30) * 30; })();
  const inicioSugerido = Math.min(23 * 60, Math.max(fimDoDia || 8 * 60, diaSel === hj ? agoraMin : 0));
  const linhaLivre = (l) => {
    const alm = temAlmoco ? null : sugestaoAlmoco(l.de, l.ate);
    return (
      <div className="row livre">
        <span className="time">{minParaHora(l.de)}</span>
        <div className="r-main"><small>Livre até {minParaHora(l.ate)} · {duracaoTexto(l.ate - l.de)}</small>{alm && <small className="almoco">Sugestão de almoço: {minParaHora(alm.de)} às {minParaHora(alm.ate)}</small>}</div>
        {podeMarcar && <button className="btn btn-sm btn-livre" onClick={() => ag.marcar(diaSel, l.de)} aria-label={`Marcar às ${minParaHora(l.de)}`}><Icon n="plus" />Marcar</button>}
      </div>
    );
  };
  const linhaPessoal = (e) => (
    <div className="row pessoal" key={e.id} {...(ag.pode && e.data >= hj ? { role: "button", tabIndex: 0, style: { cursor: "pointer" }, "aria-label": `Remarcar ou desmarcar ${e.titulo}`, onClick: () => ag.mexer(e), onKeyDown: (k) => { if (k.key === "Enter" || k.key === " ") { k.preventDefault(); ag.mexer(e); } } } : {})}>
      <span className="time">{e.hora}<i>{e.fim}</i></span>
      <div className="r-main"><b>{e.titulo}</b><small>Compromisso (não é cliente)</small></div>
    </div>
  );
  // Clientes e compromissos pessoais na ordem do dia
  const ordem = novas ? [...linhas.map(l => ({ t: l.ev.iniMin, l })), ...pessoais.map(e => ({ t: e.iniMin, e }))].sort((a, b) => a.t - b.t) : linhas.map(l => ({ l }));
  const editar = (a) => onEditar(a, { comData:true, comServico:true, onSalvo: onDataMudou });
  return (
    <>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:8, flexWrap:"wrap" }}>
        <b style={{ font:"700 16px var(--font-display)" }}>{diaSel === hj ? "Hoje" : diaLabel(diaSel)}{evDia.length > 0 ? ` · ${evDia.length} cliente${evDia.length > 1 ? "s" : ""}` : ""}</b>
        {(recebido > 0 || aReceber > 0) && <span style={{ fontSize:13, color:"var(--text-3)" }}>{recebido > 0 ? `${fmtV(recebido)} recebido` : ""}{recebido > 0 && aReceber > 0 ? " · " : ""}{aReceber > 0 ? `${fmtV(aReceber)} ${isFuturo ? "previsto" : "a receber"}` : ""}</span>}
      </div>

      {foraAgenda.some(a => !a.cliente) && linhas.some(l => !l.reg) && (
        <div className="banner bn-warn"><Icon n="alert" /><span><b>Tem atendimento sem nome de cliente neste dia.</b> Se foi de alguém da agenda, toque nele e escolha a cliente. Assim não conta duas vezes na previsão.</span></div>
      )}

      {novas && conflitos.map(([a, b]) => (
        <div className="banner bn-err" key={a.id + b.id} role="alert"><Icon n="alert" /><span><b>Horários batendo:</b> {a.nome || a.titulo} está das {a.hora} às {a.fim} e {b.nome || b.titulo} começa às {b.hora}. Confira na agenda do Google.</span></div>
      ))}

      <section className="card" aria-label="Clientes do dia">
        {ordem.length === 0 && foraAgenda.length === 0 && (
          <p style={{ padding:"16px", color:"var(--text-3)", fontSize:14 }}>{gcal.status === "ok" ? "Nenhuma cliente marcada neste dia." : "Nenhum atendimento neste dia."}</p>
        )}
        {ordem.map(({ l, e }) => e ? (
          <Fragment key={e.id}>{livreAntes[e.id] && linhaLivre(livreAntes[e.id])}{linhaPessoal(e)}</Fragment>
        ) : (
          <Fragment key={l.ev.id}>
            {livreAntes[l.ev.id] && linhaLivre(livreAntes[l.ev.id])}
            <LinhaEvento ev={l.ev} reg={l.reg} podeRegistrar={l.ev.data <= hj} onRegistrar={onRegistrarEvento} onIgnorar={onIgnorarEvento} onAbrir={editar} />
          </Fragment>
        ))}
        {foraAgenda.length > 0 && linhas.length > 0 && <div className="card-h" style={{ borderTop:"1px solid var(--border)" }}><h3 style={{ fontSize:14 }}>Registrados fora da agenda</h3></div>}
        {foraAgenda.map(a => <LinhaAtendimento key={a.id} a={a} onClick={() => editar(a)} />)}
      </section>

      {podeMarcar && <button className="btn btn-primary btn-block" onClick={() => ag.marcar(diaSel, inicioSugerido)}><Icon n="plus" />Marcar horário{fimDoDia && inicioSugerido < 23 * 60 ? ` a partir das ${minParaHora(inicioSugerido)}` : ""}</button>}
      {podeMarcar && todosDia.length > 0 && <p className="help">Toque num horário para remarcar ou desmarcar.</p>}
      {ag.pode && <button className="btn btn-ghost btn-block" onClick={ag.verAlteracoes}><Icon n="clock" />Alterações recentes</button>}
      {novas && ag.todos.length > 0 && !ag.pode && diaSel >= hj && <p className="help">Os horários livres são uma ajuda, pela última leitura da agenda.</p>}
      {!isFuturo && <button className="btn btn-soft btn-block" onClick={() => onLancar(diaSel)}><Icon n="plus" />{linhas.length ? "Registrar fora da agenda" : diaSel === hj ? "Registrar atendimento" : "Lançar atendimento neste dia"}</button>}
    </>
  );
}

function AgendaMes({ atendimentos, eventos, gcal, onConectar, onAtualizar, onEditar, onLancar, onRegistrarEvento, onIgnorarEvento, seg }) {
  const [mesAtual, setMesAtual] = useState(() => today().slice(0, 7));
  const [diaSel, setDiaSel] = useState(today);
  const hj = today();

  const [ano, mes] = mesAtual.split("-").map(Number);
  const primeiroDia = new Date(ano, mes - 1, 1).getDay();
  const diasNoMes = new Date(ano, mes, 0).getDate();

  // Recebido (registrado) por dia
  const real = {};
  atendimentos.forEach(a => { if (a.data.startsWith(mesAtual)) real[a.data] = (real[a.data] || 0) + a.valor; });
  // Previsto pela agenda (hoje em diante, ainda não registrado)
  const prev = {}, qtdEv = {};
  eventos.forEach(e => {
    if (!e.data.startsWith(mesAtual)) return;
    qtdEv[e.data] = (qtdEv[e.data] || 0) + 1;
    if (e.data >= hj && !registroDoEvento(e, atendimentos)) prev[e.data] = (prev[e.data] || 0) + (e.semServico ? e.sinal : e.valor);
  });
  const diasDoMes = Array.from({ length: diasNoMes }, (_, i) => `${mesAtual}-${String(i + 1).padStart(2, "0")}`);
  const totalDia = (d) => (real[d] || 0) + (prev[d] || 0);
  const maxDia = Math.max(1, ...diasDoMes.map(totalDia));
  const totalReal = Object.values(real).reduce((s, v) => s + v, 0);
  const totalPrev = Object.values(prev).reduce((s, v) => s + v, 0);
  const qtdMes = atendimentos.filter(a => a.data.startsWith(mesAtual)).length;

  function navMes(delta) {
    const d = new Date(ano, mes - 1 + delta, 1);
    const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    setMesAtual(v);
    setDiaSel(v === hj.slice(0, 7) ? hj : v + "-01");
  }
  function irHoje() { setMesAtual(hj.slice(0, 7)); setDiaSel(hj); }
  const aoMudarData = (m) => { if (m && m.data && m.data !== diaSel) { setDiaSel(m.data); setMesAtual(m.data.slice(0, 7)); } };

  return (
    <div className="page">
      <header className="page-head">
        <div className="ph-main">
          <h1>{MESES[mes - 1]} {ano}</h1>
          <small>{fmtCompact(totalReal)} em {qtdMes} atendimento{qtdMes === 1 ? "" : "s"}{totalPrev > 0 ? ` · ${fmtCompact(totalPrev)} previstos` : ""}</small>
        </div>
        <button className="icon-btn" onClick={() => navMes(-1)} aria-label="Mês anterior"><Icon n="back" /></button>
        <button className="icon-btn" onClick={() => navMes(1)} aria-label="Próximo mês"><Icon n="chev" /></button>
      </header>
      {seg}
      <AvisoAgenda gcal={gcal} onConectar={onConectar} onAtualizar={onAtualizar} compacto />

      {diaSel !== hj && <button className="btn btn-ghost btn-sm" style={{ alignSelf:"flex-start", marginTop:-8 }} onClick={irHoje}><Icon n="cal" className="i i-sm" />Voltar para hoje</button>}

      <section className="card" style={{ padding:12 }} aria-label="Calendário">
        <div className="month">
          {DIAS_LETRA.map((d, i) => <span key={i} className="wd">{d}</span>)}
          {Array.from({ length: primeiroDia }).map((_, i) => <span key={"e" + i} />)}
          {diasDoMes.map((dStr, i) => {
            const total = totalDia(dStr);
            const soPrevisto = !real[dStr] && prev[dStr] > 0;
            const r = total / maxDia;
            const nivel = total > 0 && !soPrevisto ? (r < .34 ? " l1" : r < .67 ? " l2" : " l3") : "";
            const cls = "d" + (dStr === diaSel ? " on" : nivel + (soPrevisto ? " prev" : "")) + (dStr === hj ? " today" : "") + (dStr > hj && !qtdEv[dStr] ? " fut" : "");
            return (
              <button key={dStr} className={cls} onClick={() => setDiaSel(dStr)} aria-pressed={dStr === diaSel} aria-label={`${diaLabel(dStr)}${real[dStr] ? ", recebido " + fmtV(real[dStr]) : ""}${prev[dStr] ? ", previsto " + fmtV(prev[dStr]) : ""}`}>
                {i + 1}{total > 0 ? <small>{fmtK(total)}</small> : qtdEv[dStr] ? <small>{qtdEv[dStr]} cl.</small> : null}
              </button>
            );
          })}
        </div>
        <div style={{ display:"flex", gap:14, flexWrap:"wrap", padding:"12px 4px 2px", fontSize:12, color:"var(--text-2)" }}>
          <span style={{ display:"flex", gap:6, alignItems:"center" }}><i style={{ width:12, height:12, borderRadius:4, background:"color-mix(in srgb, var(--primary) 26%, transparent)" }} />Recebido</span>
          <span style={{ display:"flex", gap:6, alignItems:"center" }}><i style={{ width:12, height:12, borderRadius:4, border:"1.5px dashed var(--primary)" }} />Previsto pela agenda</span>
        </div>
      </section>

      <ListaDoDia diaSel={diaSel} atendimentos={atendimentos} eventos={eventos} gcal={gcal} onEditar={onEditar} onLancar={onLancar} onRegistrarEvento={onRegistrarEvento} onIgnorarEvento={onIgnorarEvento} onDataMudou={aoMudarData} />
    </div>
  );
}


// ══════════════════════════════════════════════════════════════════════════════
// ABA PREVISÃO — agenda × tabela de preços
// ══════════════════════════════════════════════════════════════════════════════
function BarrasPrevisao({ itens }) {
  const max = Math.max(1, ...itens.map(i => i.real + i.prev));
  const H = 110;
  return (
    <div className="pbars" style={{ gridTemplateColumns: `repeat(${itens.length}, 1fr)` }}>
      {itens.map(i => (
        <div className="pb" key={i.label}>
          <em>{i.real + i.prev > 0 ? fmtK(i.real + i.prev) : "–"}</em>
          <div className="pb-col">
            {i.prev > 0 && <i className="fc" style={{ height: Math.max(4, (i.prev / max) * H) }} />}
            {i.real > 0 && <i className="real" style={{ height: Math.max(4, (i.real / max) * H) }} />}
            {i.real + i.prev === 0 && <i className="zero" />}
          </div>
          <small className={i.destaque ? "on" : ""}>{i.label}</small>
        </div>
      ))}
    </div>
  );
}

function AbaPrevisao({ atendimentos, eventos, gcal, meta, onConectar, onAtualizar, onRegistrarEvento, onAjustes, onMeta, onIgnorarEvento }) {
  const [periodo, setPeriodo] = useState("semana");
  const hj = today();
  const [ano, mes] = hj.split("-").map(Number);
  const iniMes = `${hj.slice(0, 7)}-01`;
  const fimMes = `${hj.slice(0, 7)}-${String(new Date(ano, mes, 0).getDate()).padStart(2, "0")}`;
  let ini, fim, titulo;
  if (periodo === "hoje") { ini = fim = hj; titulo = "Hoje"; }
  else if (periodo === "semana") {
    const m = inicioDaSemana(); const f = new Date(m); f.setDate(m.getDate() + 6);
    ini = isoLocal(m); fim = isoLocal(f); titulo = `${diaCurto(ini)} a ${diaCurto(fim)}`;
  } else { ini = iniMes; fim = fimMes; titulo = MESES[mes - 1]; }

  const realizadoEm = (a, b) => atendimentos.filter(x => x.data >= a && x.data <= b && x.data <= hj).reduce((s, x) => s + x.valor, 0);
  const pendentesEm = (a, b) => eventos.filter(e => e.data >= a && e.data <= b && e.data >= hj && !registroDoEvento(e, atendimentos));
  const valorPendente = (lista) => lista.reduce((s, e) => s + (e.semServico ? e.sinal : e.valor), 0);

  const jaEntrou = realizadoEm(ini, fim);
  const pend = pendentesEm(ini, fim).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  const sinais = pend.reduce((s, e) => s + e.sinal, 0);
  const aReceber = pend.reduce((s, e) => s + (e.semServico ? 0 : Math.max(0, e.valor - e.sinal)), 0);
  const total = jaEntrou + aReceber + sinais;
  const semServico = pend.filter(e => e.semServico);
  const comSinal = pend.filter(e => e.sinal > 0);
  const agendaOk = gcal.status === "ok";

  // Barras: dia a dia na semana, semana a semana no mês
  let barras = [];
  if (periodo === "semana") {
    barras = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(ini + "T12:00:00"); d.setDate(d.getDate() + i); const s = isoLocal(d);
      return { label: DIAS_LONGOS[d.getDay()].slice(0, 3), real: realizadoEm(s, s), prev: valorPendente(pendentesEm(s, s)), destaque: s === hj };
    });
  } else if (periodo === "mes") {
    let cursor = new Date(ini + "T12:00:00"); let n = 1;
    while (isoLocal(cursor) <= fim) {
      const a = isoLocal(cursor);
      const fimSem = new Date(cursor); fimSem.setDate(fimSem.getDate() + (7 - ((cursor.getDay() + 6) % 7)) - 1);
      const b = isoLocal(fimSem) > fim ? fim : isoLocal(fimSem);
      barras.push({ label: `Sem ${n}`, real: realizadoEm(a, b), prev: valorPendente(pendentesEm(a, b)), destaque: hj >= a && hj <= b });
      cursor = new Date(b + "T12:00:00"); cursor.setDate(cursor.getDate() + 1); n++;
    }
  }

  const mesReal = realizadoEm(iniMes, fimMes);
  const mesPrev = valorPendente(pendentesEm(iniMes, fimMes));
  const porDia = {};
  pend.forEach(e => { (porDia[e.data] = porDia[e.data] || []).push(e); });

  return (
    <div className="page">
      <header className="page-head">
        <div className="ph-main"><h1>Previsão</h1><small>{agendaOk ? <span className={"sync " + (gcal.carregando ? "busy" : "ok")}>{gcal.carregando ? "Lendo a agenda…" : gcal.atualizadoEm ? `Agenda lida às ${hhmm(gcal.atualizadoEm)}` : "Google Agenda"}</span> : "Só com o que já foi registrado"}</small></div>
        {agendaOk && <button className="icon-btn" onClick={onAtualizar} disabled={gcal.carregando} aria-label="Atualizar agenda">{gcal.carregando ? <span className="spin" /> : <Icon n="refresh" />}</button>}
        <button className="icon-btn" onClick={onAjustes} aria-label="Ajustes"><Icon n="gear" /></button>
      </header>

      <div className="seg" role="tablist" aria-label="Período">
        {[["hoje", "Hoje"], ["semana", "Semana"], ["mes", "Mês"]].map(([k, t]) => <button key={k} role="tab" aria-selected={periodo === k} className={periodo === k ? "on" : ""} onClick={() => setPeriodo(k)}>{t}</button>)}
      </div>

      <AvisoAgenda gcal={gcal} onConectar={onConectar} onAtualizar={onAtualizar} />

      <section className="hero" aria-label="Previsão do período">
        <div className="h-lab">Previsto · {titulo}{pend.length > 0 && <span className="pill">{pend.length} a atender</span>}</div>
        <Money v={total} cents={false} className="h-val" />
        <div className="h-row">
          <div><small>Já entrou</small><b>{fmtCompact(jaEntrou)}</b></div>
          <div><small>A receber</small><b>{fmtCompact(aReceber)}</b></div>
          <div><small>Em sinais</small><b>{fmtCompact(sinais)}</b></div>
        </div>
      </section>

      {barras.length > 0 && (
        <section className="card" aria-label="Previsão por período">
          <div className="card-h"><h3>{periodo === "semana" ? "Dia a dia" : "Semana a semana"}</h3><span style={{ fontSize:12, color:"var(--text-3)" }}>R$</span></div>
          <div className="card-b">
            <BarrasPrevisao itens={barras} />
            <div style={{ display:"flex", gap:16, marginTop:12, fontSize:13, color:"var(--text-2)", flexWrap:"wrap" }}>
              <span style={{ display:"flex", gap:6, alignItems:"center" }}><i style={{ width:10, height:10, borderRadius:3, background:"var(--success)" }} />Recebido</span>
              <span style={{ display:"flex", gap:6, alignItems:"center" }}><i className="leg-prev" />Previsto pela agenda</span>
            </div>
          </div>
        </section>
      )}

      <section className="card" aria-label="Meta do mês">
        <div className="card-h"><h3>Meta de {MESES[mes - 1].toLowerCase()}</h3>{meta > 0 ? <button className="link" onClick={onMeta}>{fmtCompact(meta)}</button> : <button className="link" onClick={onMeta}>Definir meta</button>}</div>
        <div className="card-b" style={{ display:"grid", gap:10 }}>
          {meta > 0 ? (
            <>
              <div className="meta-bar"><i style={{ width: `${Math.min(100, (mesReal / meta) * 100)}%`, background:"var(--success)" }} /><i className="meta-prev" style={{ width: `${Math.max(0, Math.min(100 - (mesReal / meta) * 100, (mesPrev / meta) * 100))}%` }} /></div>
              <p style={{ fontSize:14, color:"var(--text-2)" }}>
                <b style={{ color:"var(--text)" }}>{fmtCompact(mesReal)}</b> recebidos{agendaOk ? <> e <b style={{ color:"var(--text)" }}>{fmtCompact(mesPrev)}</b> já agendados</> : ""}.{" "}
                {mesReal + mesPrev >= meta ? <b style={{ color:"var(--success)" }}>Meta coberta pela agenda.</b> : <>Faltam <b style={{ color:"var(--text)" }}>{fmtCompact(meta - mesReal - mesPrev)}</b> para a meta.</>}
              </p>
            </>
          ) : <p style={{ fontSize:14, color:"var(--text-2)" }}>Defina quanto quer faturar no mês para acompanhar aqui. Recebido até agora: <b style={{ color:"var(--text)" }}>{fmtCompact(mesReal)}</b>.</p>}
        </div>
      </section>

      {semServico.length > 0 && (
        <div className="banner bn-err"><Icon n="alert" /><span><b>{semServico.length === 1 ? `${semServico[0].nome} (${diaCurto(semServico[0].data)} ${semServico[0].hora})` : `${semServico.length} clientes`}</b> sem serviço no título da agenda. Escreva "mão", "pé", "alo"… no evento para entrar na previsão. Se não for cliente, toque em "Não é cliente" na lista abaixo.</span></div>
      )}

      {comSinal.length > 0 && (
        <section className="card" aria-label="Sinais recebidos">
          <div className="card-h"><h3>Sinais já recebidos</h3><span className="badge b-warn">{fmtV(sinais)}</span></div>
          {comSinal.map(e => (
            <div className="row" key={e.id}>
              <div className="r-main"><b>{e.nome}</b><small>{e.data === hj ? "Hoje" : diaLabel(e.data)} {e.hora}{!e.semServico ? ` · falta ${fmtV(Math.max(0, e.valor - e.sinal))}` : ""}</small></div>
              <div className="r-val" style={{ color:"var(--warning)" }}>{fmtV(e.sinal)}</div>
            </div>
          ))}
        </section>
      )}

      {agendaOk && (
        <section className="card" aria-label="Clientes a atender">
          <div className="card-h"><h3>A atender</h3><span style={{ fontSize:13, color:"var(--text-3)" }}>{pend.length} cliente{pend.length === 1 ? "" : "s"}</span></div>
          {pend.length === 0 && <p style={{ padding:"0 16px 16px", color:"var(--text-3)", fontSize:14 }}>Nenhuma cliente pendente neste período.</p>}
          {Object.entries(porDia).map(([d, lista]) => (
            <div key={d}>
              <div style={{ padding:"10px 16px 4px", font:"700 13px var(--font-body)", color:"var(--text-3)", borderTop:"1px solid var(--border)" }}>{d === hj ? "Hoje" : diaLabel(d)}</div>
              {lista.map(ev => <LinhaEvento key={ev.id} ev={ev} podeRegistrar={ev.data <= hj} onRegistrar={onRegistrarEvento} onIgnorar={onIgnorarEvento} />)}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA RELATÓRIOS
// ══════════════════════════════════════════════════════════════════════════════
function AbaRelatorios({ atendimentos, onRegistrar, onAjustes }) {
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
  dados.forEach(a => partesPagamento(a).forEach(p => { porPag[p.forma] = (porPag[p.forma] || 0) + p.valor; }));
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
      <header className="page-head"><div className="ph-main"><h1>Relatórios</h1><small>{label}</small></div><button className="icon-btn" onClick={onAjustes} aria-label="Ajustes"><Icon n="gear" /></button></header>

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
// MARCAR, REMARCAR E DESMARCAR (grava direto no Google Agenda; só confirma depois de conferido)
// ══════════════════════════════════════════════════════════════════════════════
const AgendaCtx = createContext({ pode: false, todos: [], nomes: [], frases: [], servicos: [], log: [] });
const useAgenda = () => useContext(AgendaCtx);
const horaParaMin = (h) => { const [a, b] = String(h || "").split(":").map(Number); return (a || 0) * 60 + (b || 0); };
const instante = (data, min) => { const d = new Date(data + "T00:00:00"); d.setMinutes(min); return d.toISOString(); };
// Id escolhido pelo app (só 0-9 e a-v, como o Google exige): repetir o pedido nunca cria dois horários
const novoIdEvento = () => "sv" + Array.from(crypto.getRandomValues(new Uint8Array(14)), b => (b % 32).toString(32)).join("");
// Dentro de um intervalo livre perto do meio-dia, sugere 1 hora de almoço (só sugestão)
function sugestaoAlmoco(de, ate) {
  if (ate - de < 60) return null;
  const ini = Math.max(de, Math.min(12 * 60, ate - 60));
  return ini < 11 * 60 || ini > 13 * 60 + 30 ? null : { de: ini, ate: ini + 60 };
}
// O que a Val costuma escrever depois do nome ("manutenção e pé", "banho"), do mais usado para o menos
function frasesUsadas(itens) {
  const cont = new Map();
  for (const ev of itens) {
    if (ev.pessoal || ev.semServico) continue;
    const n = String(ev.nome || "").trim().split(/\s+/).length;
    const resto = String(ev.titulo || "").trim().split(/\s+/).slice(n).join(" ");
    const k = normFrase(resto);
    if (!k || /\d/.test(k)) continue;
    const c = cont.get(k) || { texto: resto.toLowerCase(), n: 0 }; c.n++; cont.set(k, c);
  }
  return [...cont.values()].sort((a, b) => b.n - a.n).slice(0, 8).map(c => c.texto);
}
async function chamarAgenda(corpo) {
  try {
    const u = window.firebase && window.firebase.auth && window.firebase.auth().currentUser;
    if (!u) return { ok: false, j: { erro: "login" } };
    const idToken = await u.getIdToken();
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
    const r = await fetch("/api/agenda", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` }, body: JSON.stringify(corpo), signal: ctl.signal });
    clearTimeout(t);
    let j = null; try { j = await r.json(); } catch {}
    return { ok: r.ok, status: r.status, j: j || {} };
  } catch { return { ok: false, j: { erro: "rede" } }; }
}
async function buscarEventosDireto(agendaId, periodo) {
  const [ini, fim] = periodo || janelaAgenda();
  const r = await chamarAgenda({ direta: true, acao: "listar", agendaId, de: new Date(ini + "T00:00:00").toISOString(), ate: new Date(fim + "T23:59:59").toISOString() });
  if (!r.ok || !Array.isArray(r.j.items)) { const e = new Error("agenda"); e.codigo = r.j.erro || "servico"; throw e; }
  return r.j;
}
const TEXTO_FALHA = {
  mudou: "Esse horário foi alterado no Google depois da última leitura. Atualizei a agenda: confira e tente de novo.",
  "nao-existe": "Esse horário não existe mais no Google Agenda.",
  "nao-confirmado": "O Google não confirmou. Atualizei a agenda: confira antes de tentar de novo.",
  login: "Entre de novo com a conta Google do app.",
};
const textoFalha = (cod) => TEXTO_FALHA[cod] || "Sem confirmação do Google. Pode tentar de novo: o app confere antes e nunca marca em dobro.";
const quandoTexto = (iso, isoFim) => { const d = new Date(iso); return `${diaCurto(isoLocal(d))} · ${hhmm(d.getTime())}${isoFim ? " às " + hhmm(new Date(isoFim).getTime()) : ""}`; };

function SheetMarcar({ pedido, onClose }) {
  const ag = useAgenda();
  const remarcar = pedido.modo === "remarcar", ev = pedido.ev;
  const [nome, setNome] = useState("");
  const [oque, setOque] = useState("");
  const [titulo, setTitulo] = useState(remarcar ? ev.titulo : "");
  const [data, setData] = useState(pedido.data);
  const [hora, setHora] = useState(minParaHora(pedido.iniMin));
  const [dur, setDur] = useState(remarcar ? Math.max(15, ev.fimMin - ev.iniMin) : 60);
  const [fase, setFase] = useState("form");   // form | gravando | ok | ocupado | falha
  const [retorno, setRetorno] = useState(null);
  const idNovo = useRef(novoIdEvento());
  const tituloFinal = (remarcar ? titulo : `${nome} ${oque}`).replace(/\s+/g, " ").trim();
  const iniMin = horaParaMin(hora), fimMin = iniMin + dur;
  const horaOk = /^\d{2}:\d{2}$/.test(hora) && /^\d{4}-\d{2}-\d{2}$/.test(data || "") && fimMin <= 24 * 60;
  const valido = horaOk && !!tituloFinal && (remarcar || !!nome.trim());
  const doDia = ag.todos.filter(e => e.data === data && (!remarcar || e.id !== ev.id));
  const batendo = horaOk ? doDia.filter(e => e.iniMin < fimMin && iniMin < e.fimMin) : [];
  const temAlmoco = doDia.some(e => normFrase(e.titulo).includes("almoco"));
  const pegaAlmoco = horaOk && !temAlmoco && iniMin < 13 * 60 && fimMin > 12 * 60 && !normFrase(tituloFinal).includes("almoco");
  const leitura = tituloFinal && horaOk ? eventoParaItem({ id: "x", summary: tituloFinal, start: { dateTime: instante(data, iniMin) } }, ag.servicos) : null;
  const qn = normFrase(nome);
  const sugNomes = remarcar ? [] : ag.nomes.filter(n => !qn || (normFrase(n).includes(qn) && normFrase(n) !== qn)).slice(0, 6);

  async function gravar(forcar) {
    setFase("gravando");
    const inicio = instante(data, iniMin), fim = instante(data, fimMin);
    const corpo = remarcar
      ? { acao: "mover", id: ev.id, etag: ev.etag, titulo: tituloFinal !== ev.titulo ? tituloFinal : undefined, inicio, fim, forcar: !!forcar }
      : { acao: "criar", id: idNovo.current, titulo: tituloFinal, inicio, fim, forcar: !!forcar };
    const r = await chamarAgenda({ ...corpo, agendaId: ag.agendaId });
    if (r.ok && r.j.ok && r.j.evento) {
      setRetorno(r.j.evento); setFase("ok");
      ag.aposMexer({ tipo: remarcar ? "remarcou" : "marcou", titulo: tituloFinal, inicio, fim, ...(remarcar ? { de: instante(ev.data, ev.iniMin) } : {}) });
    } else if (r.j.erro === "ocupado") { setRetorno(r.j.com || []); setFase("ocupado"); ag.recarregar(); }
    else { setRetorno(r.j.erro || "rede"); setFase("falha"); ag.recarregar(); }
  }

  if (fase === "ok") return (
    <Sheet onClose={onClose} title={remarcar ? "Remarcado" : "Marcado"} footer={<button className="btn btn-primary btn-block" onClick={onClose}>Fechar</button>}>
      <div className="banner bn-ok" role="status"><Icon n="check" /><span><b>{remarcar ? "Remarcado" : "Marcado"} no Google Agenda.</b> {retorno.titulo} · {quandoTexto(retorno.inicio, retorno.fim)}. Conferido no Google às {hhmm(Date.now())}.</span></div>
    </Sheet>
  );
  if (fase === "ocupado") return (
    <Sheet onClose={onClose} title="Horário ocupado" sub="Nada foi marcado."
      footer={<><button className="btn btn-ghost" onClick={() => setFase("form")}>Mudar horário</button><button className="btn btn-danger-soft" style={{ flex:1 }} onClick={() => gravar(true)}>Marcar mesmo assim</button></>}>
      <div className="banner bn-err" role="alert"><Icon n="alert" /><span><b>Já tem horário marcado aí no Google Agenda:</b></span></div>
      <section className="card" aria-label="Quem está no horário">
        {(retorno || []).map(o => <div className="row" key={o.id}><div className="r-main"><b>{o.titulo}</b><small>{quandoTexto(o.inicio, o.fim)}</small></div></div>)}
      </section>
    </Sheet>
  );
  if (fase === "falha") return (
    <Sheet onClose={onClose} title={remarcar ? "Não foi remarcado" : "Não foi marcado"}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Fechar</button><button className="btn btn-primary" style={{ flex:1 }} onClick={() => gravar(false)}><Icon n="refresh" />Tentar de novo</button></>}>
      <div className="banner bn-err" role="alert"><Icon n="alert" /><span><b>{remarcar ? "NÃO foi remarcado." : "NÃO foi marcado."}</b> {textoFalha(retorno)}</span></div>
    </Sheet>
  );
  const gravando = fase === "gravando";
  return (
    <Sheet onClose={gravando ? () => {} : onClose} tall title={remarcar ? "Remarcar horário" : "Marcar horário"} sub={remarcar ? ev.titulo : "Vai direto para o Google Agenda."}
      footer={<button className="btn btn-primary btn-lg btn-block" disabled={!valido || gravando} onClick={() => gravar(false)}>{gravando ? "Gravando no Google…" : <><Icon n="check" />{remarcar ? "Remarcar na agenda" : "Marcar na agenda"}</>}</button>}>
      {remarcar ? (
        <div className="field"><label htmlFor="mk-titulo">Como está escrito na agenda</label>
          <input id="mk-titulo" className="input" autoComplete="off" maxLength={200} value={titulo} onChange={e => setTitulo(e.target.value)} /></div>
      ) : <>
        <div className="field"><label htmlFor="mk-nome">Cliente</label>
          <input id="mk-nome" className="input" autoComplete="off" maxLength={80} placeholder="Nome como você escreve na agenda" value={nome} onChange={e => setNome(e.target.value)} /></div>
        {sugNomes.length > 0 && <div className="chips" aria-label="Clientes">{sugNomes.map(n => <button key={n} className="chip" onClick={() => setNome(n)}>{n}</button>)}</div>}
        <div className="field"><label htmlFor="mk-oque">O que vai fazer</label>
          <input id="mk-oque" className="input" autoComplete="off" maxLength={110} placeholder="Ex.: manutenção e pé" value={oque} onChange={e => setOque(e.target.value)} /></div>
        {ag.frases.length > 0 && <div className="chips" style={{ flexWrap:"wrap" }} aria-label="Serviços que você costuma escrever">{ag.frases.map(f => <button key={f} className={"chip" + (normFrase(oque) === normFrase(f) ? " on" : "")} onClick={() => setOque(f)}>{f}</button>)}</div>}
      </>}
      {leitura && <p style={{ marginTop:-4, fontSize:13, color:"var(--text-3)" }}>{leitura.semServico ? "O app não reconheceu um serviço nesse texto. Pode marcar assim mesmo." : leitura.gratis ? "O app lê: grátis, não conta no faturamento." : <>O app lê: <b>{leitura.servicos.map(x => x.nome).join(" + ")}</b> · {fmtV(leitura.valor)}</>}</p>}
      <div style={{ display:"grid", gridTemplateColumns:"minmax(0,1.3fr) minmax(0,1fr)", gap:10 }}>
        <div className="field"><label htmlFor="mk-data">Dia</label><input id="mk-data" className="input" type="date" min={today()} value={data} onChange={e => setData(e.target.value)} /></div>
        <div className="field"><label htmlFor="mk-hora">Começa às</label><input id="mk-hora" className="input" type="time" step={300} value={hora} onChange={e => setHora(e.target.value)} /></div>
      </div>
      <div className="field"><label id="mk-dur">Quanto tempo</label>
        <div className="chips" style={{ flexWrap:"wrap" }} role="radiogroup" aria-labelledby="mk-dur">
          {[30, 60, 90, 120, 150, 180].map(m => <button key={m} role="radio" aria-checked={dur === m} className={"chip" + (dur === m ? " on" : "")} onClick={() => setDur(m)}>{duracaoTexto(m)}</button>)}
          <button className="chip" onClick={() => setDur(Math.max(15, dur - 15))} aria-label="Tirar 15 minutos">−15</button>
          <button className="chip" onClick={() => setDur(Math.min(720, dur + 15))} aria-label="Pôr mais 15 minutos">+15</button>
        </div>
      </div>
      {horaOk && <p style={{ font:"700 16px var(--font-display)" }} aria-live="polite">{diaLabel(data)} · {hora} às {minParaHora(fimMin)} <span style={{ color:"var(--text-3)", fontWeight:500 }}>({duracaoTexto(dur)})</span></p>}
      {!horaOk && hora && data && fimMin > 24 * 60 && <p className="help err" role="alert"><Icon n="alert" className="i i-sm" />O horário passa da meia-noite. Diminua o tempo.</p>}
      {batendo.length > 0 && <div className="banner bn-err" role="alert"><Icon n="alert" /><span><b>Bate com {batendo.map(e => `${e.nome || e.titulo} (${e.hora}–${e.fim})`).join(" e ")}.</b> O app confere de novo no Google antes de gravar.</span></div>}
      {pegaAlmoco && batendo.length === 0 && <div className="banner bn-info"><Icon n="clock" /><span>Esse horário pega o almoço (12:00 às 13:00). É só um lembrete, pode marcar.</span></div>}
    </Sheet>
  );
}

function SheetEvento({ ev, onClose, onRemarcar }) {
  const ag = useAgenda();
  const { toast, confirmar } = useUI();
  const [ocupado, setOcupado] = useState(false);
  async function desmarcar() {
    if (!await confirmar({ titulo: `Desmarcar ${ev.nome || ev.titulo}?`, texto: `${diaLabel(ev.data)}, ${ev.hora} às ${ev.fim}. O horário sai do Google Agenda. Dá para desfazer em "Alterações recentes".`, ok: "Desmarcar", perigo: true, icone: "cal" })) return;
    setOcupado(true);
    const r = await chamarAgenda({ acao: "apagar", id: ev.id, agendaId: ag.agendaId });
    setOcupado(false);
    if (r.ok && r.j.ok) {
      ag.aposMexer({ tipo: "desmarcou", titulo: ev.titulo, inicio: instante(ev.data, ev.iniMin), fim: instante(ev.data, ev.fimMin) });
      toast("Desmarcado no Google Agenda"); onClose();
    } else { ag.recarregar(); toast(r.j.erro === "nao-existe" ? "Esse horário já não existe no Google" : "NÃO foi desmarcado. Tente de novo.", { icone: "alert", erro: true }); if (r.j.erro === "nao-existe") onClose(); }
  }
  return (
    <Sheet onClose={ocupado ? () => {} : onClose} title={ev.titulo} sub={`${diaLabel(ev.data)} · ${ev.hora} às ${ev.fim}`}
      footer={<><button className="btn btn-danger-soft" disabled={ocupado} onClick={desmarcar}><Icon n="x" />{ocupado ? "Desmarcando…" : "Desmarcar"}</button><button className="btn btn-primary" style={{ flex:1 }} disabled={ocupado} onClick={onRemarcar}><Icon n="cal" />Remarcar</button></>}>
      <p style={{ color:"var(--text-2)", fontSize:14 }}>Remarcar muda o dia ou a hora. Desmarcar tira o horário do Google Agenda.</p>
    </Sheet>
  );
}

function SheetAlteracoes({ onClose }) {
  const ag = useAgenda();
  const { toast } = useUI();
  const [fazendo, setFazendo] = useState(null);
  const ROT = { marcou: "Marcado", remarcou: "Remarcado", desmarcou: "Desmarcado" };
  async function desfazer(l) {
    setFazendo(l.t);
    const r = await chamarAgenda({ acao: "criar", id: novoIdEvento(), titulo: l.titulo, inicio: l.inicio, fim: l.fim, agendaId: ag.agendaId });
    setFazendo(null);
    if (r.ok && r.j.ok) { ag.aposMexer({ tipo: "marcou", titulo: l.titulo, inicio: l.inicio, fim: l.fim }, l.t); toast("Horário marcado de novo no Google Agenda"); }
    else { ag.recarregar(); toast(r.j.erro === "ocupado" ? `Não deu: o horário agora está com ${(r.j.com && r.j.com[0] && r.j.com[0].titulo) || "outra pessoa"}` : "NÃO foi marcado de novo. Tente outra vez.", { icone: "alert", erro: true }); }
  }
  return (
    <Sheet onClose={onClose} tall title="Alterações recentes" sub="Tudo o que foi marcado, remarcado ou desmarcado pelo app.">
      {ag.log.length === 0 && <div className="empty"><div className="e-ic"><Icon n="clock" /></div><h3>Nada ainda</h3><p>As alterações feitas pelo app aparecem aqui.</p></div>}
      {ag.log.length > 0 && (
        <section className="card" aria-label="Alterações">
          {ag.log.map(l => (
            <div className="row" key={l.t}>
              <div className="r-main"><b>{ROT[l.tipo] || l.tipo}: {l.titulo}</b><small>{quandoTexto(l.inicio, l.fim)}{l.de ? ` (antes: ${quandoTexto(l.de)})` : ""} · feito {quandoTexto(l.t)}{l.desfeito ? " · desfeito" : ""}</small></div>
              {l.tipo === "desmarcou" && !l.desfeito && new Date(l.inicio) > new Date() && <button className="btn btn-soft btn-sm" disabled={fazendo === l.t} onClick={() => desfazer(l)}>{fazendo === l.t ? "…" : "Desfazer"}</button>}
            </div>
          ))}
        </section>
      )}
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// CLIENTES (histórico, telefones, ranking do ano e lembretes)
// ══════════════════════════════════════════════════════════════════════════════
const DDD_PADRAO = "51";
const MSG_LEMBRETE_PADRAO = "Oi, {nome}! Tudo bem? Passando para lembrar do seu horário {dia} às {hora}. Posso confirmar?";
const chaveCliente = (nome) => normFrase(nome);
// Nomes juntados pela Val ("Jaqueline" conta junto com "Jaque"): juntar = { chaveDoOutroNome: chaveDaCliente }
const chaveJunta = (nome, juntar) => { const k = chaveCliente(nome); return (juntar && juntar[k]) || k; };

// Guarda só os dígitos, já com 55 + DDD: "51 99999-8888" → "5551999998888"
function limparTelefone(bruto) {
  const txt = String(bruto || "").trim();
  let d = txt.replace(/\D/g, "");
  if (!d) return "";
  if (txt.startsWith("+")) return d;
  d = d.replace(/^0+/, "");
  if (d.startsWith("55") && d.length >= 12) return d;
  if (d.length === 8 || d.length === 9) return "55" + DDD_PADRAO + d;
  if (d.length === 10 || d.length === 11) return "55" + d;
  return d;
}
const telefoneValido = (d) => /^\d{10,15}$/.test(d || "");
function mostrarTelefone(d) {
  if (!d) return "";
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) { const n = d.slice(4); return `(${d.slice(2, 4)}) ${n.slice(0, n.length - 4)}-${n.slice(-4)}`; }
  return "+" + d;
}
const linkWhats = (tel, msg) => `https://wa.me/${tel}${msg ? "?text=" + encodeURIComponent(msg) : ""}`;

// ── Leitura de arquivos de contatos (.vcf do celular/iCloud/Google ou .csv do Google Contatos) ──
function decodQP(v) {
  try { return decodeURIComponent(escape(v.replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))))); } catch { return v; }
}
function lerCsv(t) {
  const linhas = []; let cel = "", linha = [], aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) { if (c === '"') { if (t[i + 1] === '"') { cel += '"'; i++; } else aspas = false; } else cel += c; }
    else if (c === '"') aspas = true;
    else if (c === ",") { linha.push(cel); cel = ""; }
    else if (c === "\n") { linha.push(cel); linhas.push(linha); linha = []; cel = ""; }
    else if (c !== "\r") cel += c;
  }
  if (cel || linha.length) { linha.push(cel); linhas.push(linha); }
  return linhas;
}
function lerContatos(texto) {
  const out = [];
  const add = (nome, telBruto) => { const tel = limparTelefone(telBruto); const n = String(nome || "").replace(/\\([,;])/g, "$1").replace(/\s+/g, " ").trim(); if (n && telefoneValido(tel)) out.push({ nome: n, tel }); };
  if (/BEGIN:VCARD/i.test(texto)) {
    const t = texto.replace(/=\r?\n/g, "").replace(/\r?\n[ \t]/g, "");
    for (const bloco of t.split(/BEGIN:VCARD/i).slice(1)) {
      let fn = "", n = ""; const tels = [];
      for (const linha of bloco.split(/\r?\n/)) {
        const i = linha.indexOf(":"); if (i < 0) continue;
        const campo = linha.slice(0, i).toUpperCase(); let val = linha.slice(i + 1).trim();
        if (campo.includes("QUOTED-PRINTABLE")) val = decodQP(val);
        const base = campo.split(";")[0].split(".").pop();
        if (base === "FN") fn = val;
        else if (base === "N") { const p = val.split(";"); n = [p[1], p[2], p[0]].filter(Boolean).join(" "); }
        else if (base === "TEL") tels.push(val);
      }
      tels.forEach(tl => add(fn || n, tl));
    }
  } else {
    const linhas = lerCsv(texto.replace(/^\uFEFF/, ""));
    const cab = (linhas[0] || []).map(c => c.trim().toLowerCase());
    const col = (nome) => cab.indexOf(nome);
    const iNome = col("name"), iPri = col("first name"), iMeio = col("middle name"), iUlt = col("last name");
    const iTels = cab.map((c, i) => /^phone \d+ - value$/.test(c) || c === "phone" || c === "telefone" ? i : -1).filter(i => i >= 0);
    for (const l of linhas.slice(1)) {
      const nome = (iNome >= 0 && l[iNome]) || [l[iPri], l[iMeio], l[iUlt]].filter(Boolean).join(" ");
      iTels.forEach(i => String(l[i] || "").split(":::").forEach(tl => add(nome, tl)));
    }
  }
  return out;
}
// Contatos parecidos com o nome que a Val escreve na agenda ("Jaque" → "Jaque Souza", "Jaqueline Cliente")
function sugerirContatos(nomeCliente, contatos) {
  const ck = chaveCliente(nomeCliente), ct = ck.split(" ");
  const res = [];
  for (const c of contatos) {
    const nk = normFrase(c.nome); if (!nk) continue;
    const nt = nk.split(" ");
    let p = 0;
    if (nk === ck) p = 100;
    else if (nk.startsWith(ck + " ")) p = 80;
    else if (ct.length > 1 && ct.every(w => nt.some(x => x === w || (w.length === 1 && x.startsWith(w))))) p = 70;
    else if (nt[0] === ct[0]) p = 50;
    else if (ct[0].length >= 4 && nt.includes(ct[0])) p = 40;
    else if (ct[0].length >= 4 && nt[0].startsWith(ct[0])) p = 30;
    if (p) res.push({ ...c, p });
  }
  return res.sort((a, b) => b.p - a.p || a.nome.localeCompare(b.nome)).slice(0, 8);
}

// Junta atendimentos registrados + agenda (passado sem registro = estimado; futuro = próximos horários)
function montarClientes({ atendimentos, itensHist, itensFuturos, ano, juntar, nomes }) {
  const hj = today();
  const mapa = new Map();
  const kDe = (nome) => chaveJunta(nome, juntar);
  const pega = (nome) => {
    const k = kDe(nome); if (!k) return null;
    const proprio = chaveCliente(nome) === k;   // false = nome juntado a outra cliente
    let c = mapa.get(k);
    if (!c) { c = { k, nome: proprio ? String(nome).trim() : ((nomes && nomes[k]) || String(nome).trim()), proprio, dias: new Map(), gasto: 0, proximos: [], cliente: false, estimados: 0 }; mapa.set(k, c); }
    else if (proprio && !c.proprio) { c.nome = String(nome).trim(); c.proprio = true; }
    return c;
  };
  const dia = (c, data) => { let d = c.dias.get(data); if (!d) { d = { data, servicos: [], total: 0, estimado: false }; c.dias.set(data, d); } return d; };

  for (const a of atendimentos) {
    if (!a.cliente || !String(a.data).startsWith(ano)) continue;
    const c = pega(a.cliente); if (!c) continue;
    c.cliente = true;
    const d = dia(c, a.data); d.servicos.push(a.servicoNome); d.total += Number(a.valor) || 0; c.gasto += Number(a.valor) || 0;
  }
  const semServico = [];
  for (const ev of itensHist) {
    if (ev.data >= hj || !ev.data.startsWith(ano)) continue;
    const existente = mapa.get(kDe(ev.nome));
    if (existente && existente.dias.has(ev.data) && !existente.dias.get(ev.data).estimado) continue; // já registrado no app: vale o registro
    if (ev.semServico && !ev.gratis) { semServico.push(ev); continue; }
    const c = pega(ev.nome); if (!c) continue;
    c.cliente = true; c.estimados++;
    const d = dia(c, ev.data); d.estimado = true;
    ev.servicos.forEach(sv => d.servicos.push(sv.nome));
    if (ev.gratis && !ev.servicos.length) d.servicos.push("Cortesia");
    d.total += ev.valor; c.gasto += ev.valor;
  }
  // Evento sem serviço no título só conta como visita de quem já é cliente (o resto pode ser compromisso pessoal)
  for (const ev of semServico) {
    const c = mapa.get(kDe(ev.nome));
    if (!c || !c.cliente || c.dias.has(ev.data)) continue;
    c.estimados++;
    const d = dia(c, ev.data); d.estimado = true; d.servicos.push("Serviço não informado");
  }
  for (const ev of itensFuturos) {
    if (ev.data < hj || registroDoEvento(ev, atendimentos)) continue;
    let c = mapa.get(kDe(ev.nome));
    if (!c) { if (ev.semServico && !ev.gratis) continue; c = pega(ev.nome); if (!c) continue; c.cliente = true; }
    c.proximos.push(ev);
  }
  return [...mapa.values()].filter(c => c.cliente).map(c => {
    const dias = [...c.dias.values()].sort((a, b) => b.data.localeCompare(a.data));
    const cont = {};
    dias.forEach(d => d.servicos.forEach(s => { cont[s] = (cont[s] || 0) + 1; }));
    return {
      k: c.k, nome: c.nome, visitas: dias.length, gasto: c.gasto, ultima: dias[0] ? dias[0].data : "", dias, estimados: c.estimados,
      proximos: c.proximos.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)),
      top: Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, 4),
    };
  });
}

function textoLembrete(modelo, ev, quando) {
  const [, m, d] = ev.data.split("-").map(Number);
  const dt = new Date(ev.data + "T12:00:00");
  const dia = quando === 0 ? "hoje" : quando === 1 ? "amanhã" : `${DIAS_LONGOS[dt.getDay()].toLowerCase()}, dia ${d}/${String(m).padStart(2, "0")}`;
  return (modelo || MSG_LEMBRETE_PADRAO).replace(/\{nome\}/g, ev.nome.split(/\s+/)[0]).replace(/\{dia\}/g, dia).replace(/\{hora\}/g, ev.hora);
}

// Cartão do Início: lembretes de amanhã, um toque para abrir o WhatsApp com a mensagem pronta
function CartaoLembretes({ eventos, extra, onSalvarExtra, onAbrirCliente }) {
  const [quando, setQuando] = useState(1);
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState("");
  const { toast } = useUI();
  const dataDe = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return isoLocal(d); };
  const tels = useMemo(() => Object.fromEntries((extra.lista || []).filter(c => c.tel).map(c => [c.k, c.tel])), [extra.lista]);
  const kEv = (e) => chaveJunta(e.nome, extra.juntar);
  const doDia = (n) => eventos.filter(e => e.data === dataDe(n) && (!e.semServico || tels[kEv(e)])).sort((a, b) => a.hora.localeCompare(b.hora));
  const amanha = doDia(1), depois = doDia(2);
  if (!amanha.length && !depois.length) return null;
  const lista = quando === 1 ? amanha : depois;
  const enviados = extra.lembretes || {};
  const faltam = lista.filter(e => !enviados[e.id] && tels[kEv(e)]).length;

  function marcar(ev) {
    const limite = dataDe(-10);
    const lembretes = Object.fromEntries(Object.entries({ ...enviados, [ev.id]: today() }).filter(([, d]) => d >= limite));
    onSalvarExtra({ ...extra, lembretes });
  }
  return (
    <section className="card" aria-label="Lembretes de WhatsApp">
      <div className="card-h"><h3>Lembretes</h3><button className="link" onClick={() => { setRascunho(extra.msg || MSG_LEMBRETE_PADRAO); setEditando(true); }}>Editar mensagem</button></div>
      <div style={{ padding:"0 16px 10px" }}>
        <div className="seg" role="tablist" aria-label="Dia dos lembretes">
          <button role="tab" aria-selected={quando === 1} className={quando === 1 ? "on" : ""} onClick={() => setQuando(1)}>Amanhã{amanha.length ? ` · ${amanha.length}` : ""}</button>
          <button role="tab" aria-selected={quando === 2} className={quando === 2 ? "on" : ""} onClick={() => setQuando(2)}>Depois de amanhã{depois.length ? ` · ${depois.length}` : ""}</button>
        </div>
      </div>
      {lista.length === 0 && <p style={{ padding:"0 16px 14px", color:"var(--text-3)", fontSize:14 }}>Nenhuma cliente marcada nesse dia.</p>}
      {lista.length > 0 && faltam === 0 && lista.every(e => tels[kEv(e)]) && <p style={{ padding:"0 16px 10px", color:"var(--success)", fontSize:14, fontWeight:600 }}>Todos os lembretes desse dia já foram enviados.</p>}
      {lista.map(ev => {
        const tel = tels[kEv(ev)];
        const enviado = !!enviados[ev.id];
        return (
          <div className={"row" + (enviado ? " done" : "")} key={ev.id}>
            <span className="time">{ev.hora}</span>
            <div className="r-main"><b>{ev.nome}</b><small>{enviado ? <span className="badge b-ok"><Icon n="check" className="i i-sm" />Lembrete enviado</span> : tel ? mostrarTelefone(tel) : "Sem telefone salvo"}</small></div>
            {tel
              ? <a className={"btn btn-sm " + (enviado ? "btn-ghost" : "btn-soft")} href={linkWhats(tel, textoLembrete(extra.msg, ev, quando))} target="_blank" rel="noopener" onClick={() => marcar(ev)}><Icon n="chat" />{enviado ? "De novo" : "Lembrar"}</a>
              : <button className="btn btn-ghost btn-sm" onClick={() => onAbrirCliente(ev.nome)}><Icon n="phone" />Pôr telefone</button>}
          </div>
        );
      })}
      {editando && (
        <Sheet onClose={() => setEditando(false)} title="Mensagem do lembrete" sub="O app troca {nome}, {dia} e {hora} pelos dados de cada cliente."
          footer={<><button className="btn btn-ghost" onClick={() => setRascunho(MSG_LEMBRETE_PADRAO)}>Voltar ao padrão</button><button className="btn btn-primary" style={{ flex:1 }} disabled={!rascunho.trim()} onClick={() => { onSalvarExtra({ ...extra, msg: rascunho.trim() }); setEditando(false); toast("Mensagem salva"); }}><Icon n="check" />Salvar</button></>}>
          <div className="field">
            <label htmlFor="lem-msg">Texto</label>
            <textarea id="lem-msg" className="input" rows={5} style={{ height:"auto", paddingBlock:12, lineHeight:1.45 }} value={rascunho} onChange={e => setRascunho(e.target.value)} maxLength={500} />
          </div>
          <div className="banner bn-info"><Icon n="chat" /><span><b>Como vai ficar:</b> {textoLembrete(rascunho, { nome: "Ana", data: dataDe(1), hora: "14:00" }, 1)}</span></div>
        </Sheet>
      )}
    </section>
  );
}

// Importar contatos: lê os arquivos no próprio celular e só salva os telefones que a Val confirmar
function ImportarContatos({ clientes, extra, onSalvarExtra, onClose }) {
  const { toast } = useUI();
  const ref = useRef(null);
  const [contatos, setContatos] = useState(null);
  const [arquivos, setArquivos] = useState(0);
  const [escolhas, setEscolhas] = useState({});   // { chaveDaCliente: { nome, tel } }
  const [procurando, setProcurando] = useState(null);
  const [q, setQ] = useState("");
  const [erro, setErro] = useState("");
  const telDe = useMemo(() => Object.fromEntries((extra.lista || []).filter(c => c.tel).map(c => [c.k, c.tel])), [extra.lista]);
  const semTel = useMemo(() => clientes.filter(c => !telDe[c.k]), [clientes, telDe]);

  async function escolher(e) {
    const arqs = [...(e.target.files || [])];
    e.target.value = "";
    if (!arqs.length) return;
    setErro("");
    const vistos = new Set((contatos || []).map(c => c.tel + "|" + normFrase(c.nome)));
    const todos = [...(contatos || [])];
    for (const a of arqs) {
      try {
        const txt = await a.text();
        lerContatos(txt).forEach(c => { const k = c.tel + "|" + normFrase(c.nome); if (!vistos.has(k)) { vistos.add(k); todos.push(c); } });
      } catch {}
    }
    if (!todos.length) { setErro("Não achei contatos com telefone nesse arquivo. Envie o arquivo .vcf (ou .csv do Google Contatos)."); return; }
    setArquivos(n => n + arqs.length);
    setContatos(todos);
    // Pré-marca só quando existe um único contato claramente igual
    const pre = { ...escolhas };
    semTel.forEach(c => {
      if (pre[c.k] !== undefined) return;
      const sg = sugerirContatos(c.nome, todos);
      if (sg.length && sg[0].p >= 70 && (sg.length === 1 || sg[1].p < sg[0].p)) pre[c.k] = { nome: sg[0].nome, tel: sg[0].tel };
    });
    setEscolhas(pre);
  }
  // Clientes com contato parecido primeiro; as outras ficam embaixo para a Val procurar o contato pelo nome que ela salvou
  const linhas = useMemo(() => !contatos ? [] : semTel.map(c => ({ c, sug: sugerirContatos(c.nome, contatos) }))
    .sort((a, b) => (b.sug.length ? 1 : 0) - (a.sug.length ? 1 : 0) || b.c.visitas - a.c.visitas), [contatos, semTel]);
  const marcados = semTel.filter(c => escolhas[c.k]).length;
  const cliProc = procurando ? semTel.find(c => c.k === procurando) : null;
  const achados = useMemo(() => {
    if (!contatos || !procurando) return [];
    const qn = normFrase(q), qd = q.replace(/\D/g, "");
    if (!qn && qd.length < 3) return [];
    return contatos.filter(c => (qn && normFrase(c.nome).includes(qn)) || (qd.length >= 3 && c.tel.includes(qd))).slice(0, 40);
  }, [contatos, procurando, q]);

  function salvar() {
    const porK = new Map((extra.lista || []).map(c => [c.k, c]));
    semTel.forEach(c => { const e = escolhas[c.k]; if (e) porK.set(c.k, { ...(porK.get(c.k) || { k: c.k, nome: c.nome }), tel: e.tel }); });
    onSalvarExtra({ ...extra, lista: [...porK.values()] });
    toast(`${marcados} telefone${marcados > 1 ? "s" : ""} salvo${marcados > 1 ? "s" : ""}`);
    onClose();
  }

  // ── Procurar qualquer contato para uma cliente (quando o nome salvo no celular é diferente do nome da agenda) ──
  if (cliProc) {
    return (
      <Sheet onClose={() => setProcurando(null)} tall title={`Contato de ${cliProc.nome}`} sub="Procure pelo nome como está salvo no celular, ou por um pedaço do número."
        footer={<button className="btn btn-ghost btn-block" onClick={() => setProcurando(null)}><Icon n="back" />Voltar para a lista</button>}>
        <div className="field"><label htmlFor="imp-busca" className="sr">Procurar contato</label>
          <input id="imp-busca" className="input" type="search" autoFocus autoComplete="off" placeholder="Nome no celular ou número" value={q} onChange={e => setQ(e.target.value)} /></div>
        {!q.trim() && <p style={{ color:"var(--text-3)", fontSize:14 }}>Digite pelo menos uma parte do nome. O app procura em todos os {contatos.length} contatos lidos.</p>}
        {q.trim() && achados.length === 0 && <p style={{ color:"var(--text-3)", fontSize:14 }}>Nenhum contato com “{q.trim()}”. Se preferir, digite o telefone direto na ficha da cliente.</p>}
        {achados.length > 0 && (
          <section className="card" aria-label="Contatos encontrados">
            {achados.map(a => (
              <button className="row" key={a.tel + a.nome} onClick={() => { setEscolhas({ ...escolhas, [cliProc.k]: { nome: a.nome, tel: a.tel } }); setProcurando(null); }}>
                <div className="r-main"><b>{a.nome}</b><small>{mostrarTelefone(a.tel)}</small></div><Icon n="chev" className="i chev" />
              </button>
            ))}
          </section>
        )}
      </Sheet>
    );
  }
  return (
    <Sheet onClose={onClose} tall title="Importar contatos" sub={contatos ? `${contatos.length} contatos lidos de ${arquivos} arquivo${arquivos > 1 ? "s" : ""}. Confira quem é quem.` : "Traga os telefones do celular e das contas de e-mail."}
      footer={contatos ? <button className="btn btn-primary btn-block" disabled={!marcados} onClick={salvar}><Icon n="check" />Salvar {marcados || ""} telefone{marcados === 1 ? "" : "s"}</button> : null}>
      <input ref={ref} type="file" multiple accept=".vcf,.csv,text/vcard,text/x-vcard,text/csv" onChange={escolher} style={{ display:"none" }} aria-label="Arquivos de contatos" />
      {!contatos && <>
        <div className="banner bn-info"><Icon n="shield" /><span>O arquivo é lido só neste aparelho. O app guarda <b>apenas os telefones das clientes que você confirmar</b>, não a agenda de contatos inteira.</span></div>
        <section className="card"><div className="card-b" style={{ display:"grid", gap:10, fontSize:14 }}>
          <b>No iPhone (pega celular + e-mails de uma vez)</b>
          <ol style={{ paddingLeft:20, display:"grid", gap:4 }}><li>Abra o app <b>Contatos</b> e toque em <b>Listas</b> (canto de cima).</li><li>Segure o dedo em <b>Todos os Contatos</b> e toque em <b>Exportar</b>.</li><li>Escolha <b>Salvar em Arquivos</b>.</li></ol>
          <b>No Google (para cada e-mail)</b>
          <ol style={{ paddingLeft:20, display:"grid", gap:4 }}><li>Abra <b>contacts.google.com</b> com a conta.</li><li>Toque em <b>Exportar</b> e escolha <b>vCard</b>.</li></ol>
          <span style={{ color:"var(--text-2)" }}>Pode escolher vários arquivos de uma vez. O app junta tudo e tira os repetidos.</span>
        </div></section>
        <button className="btn btn-primary btn-lg btn-block" onClick={() => ref.current && ref.current.click()}><Icon n="up" />Escolher arquivos de contatos</button>
        {erro && <p className="help err" role="alert"><Icon n="alert" className="i i-sm" />{erro}</p>}
      </>}
      {contatos && semTel.length === 0 && <div className="empty"><div className="e-ic"><Icon n="users" /></div><h3>Tudo certo</h3><p>Todas as clientes já têm telefone.</p></div>}
      {contatos && semTel.length > 0 && <div className="banner bn-info"><Icon n="search" /><span>O nome no celular é diferente do nome da agenda? Toque em <b>Procurar</b> e escolha o contato certo.</span></div>}
      {contatos && <button className="btn btn-soft btn-block" onClick={() => ref.current && ref.current.click()}><Icon n="plus" />Juntar outro arquivo de contatos</button>}
      {contatos && linhas.length > 0 && (
        <section className="card" aria-label="Clientes e contatos">
          {linhas.map(({ c, sug }) => {
            const e = escolhas[c.k];
            const fora = e && !sug.some(x => x.tel === e.tel);   // escolhido pela busca, fora das sugestões
            return (
              <div className="row" key={c.k} style={{ flexWrap:"wrap", rowGap:8 }}>
                <div className="r-main"><b>{c.nome}</b><small>{c.visitas} visita{c.visitas === 1 ? "" : "s"}{!sug.length && !e ? " · nenhum contato com nome parecido" : ""}</small></div>
                <button className="btn btn-ghost btn-sm" onClick={() => { setQ(""); setProcurando(c.k); }} aria-label={`Procurar contato de ${c.nome}`}><Icon n="search" />Procurar</button>
                {(sug.length > 0 || e) && (
                  <select className="input" aria-label={`Contato de ${c.nome}`} style={{ flex:"1 1 100%", height:48, borderColor: e ? "var(--primary)" : undefined }} value={e ? e.tel : ""}
                    onChange={ev => { const tel = ev.target.value; const esc = tel ? (sug.find(x => x.tel === tel) || e) : null; const prox = { ...escolhas }; if (esc) prox[c.k] = { nome: esc.nome, tel: esc.tel }; else delete prox[c.k]; setEscolhas(prox); }}>
                    <option value="">{sug.length ? "Nenhum destes" : "Sem contato"}</option>
                    {fora && <option value={e.tel}>{e.nome} · {mostrarTelefone(e.tel)}</option>}
                    {sug.map(x => <option key={x.tel + x.nome} value={x.tel}>{x.nome} · {mostrarTelefone(x.tel)}</option>)}
                  </select>
                )}
              </div>
            );
          })}
        </section>
      )}
    </Sheet>
  );
}

function AbaClientes({ atendimentos, eventos, itensHist, histStatus, ano, setAno, extra, onSalvarExtra, onVoltar, clienteInicial, onRecarregarHist }) {
  const { toast } = useUI();
  const juntar = extra.juntar || {};
  const [sel, setSel] = useState(clienteInicial ? chaveJunta(clienteInicial, juntar) : null);
  const [juntando, setJuntando] = useState(false);
  const [buscaJ, setBuscaJ] = useState("");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState("visitas");
  const [importando, setImportando] = useState(false);
  const [telEdit, setTelEdit] = useState(null);
  const anoAtual = today().slice(0, 4);
  const anos = [String(Number(anoAtual) - 1), anoAtual];
  useEffect(() => { window.scrollTo(0, 0); setTelEdit(null); setJuntando(false); }, [sel]);

  const extraDe = useMemo(() => Object.fromEntries((extra.lista || []).map(c => [c.k, c])), [extra.lista]);
  const nomesSalvos = useMemo(() => Object.fromEntries((extra.lista || []).map(c => [c.k, c.nome])), [extra.lista]);
  const clientes = useMemo(() => montarClientes({ atendimentos, itensHist, itensFuturos: eventos, ano, juntar, nomes: nomesSalvos }), [atendimentos, itensHist, eventos, ano, juntar, nomesSalvos]);
  const porVisitas = useMemo(() => [...clientes].sort((a, b) => b.visitas - a.visitas || b.gasto - a.gasto || a.nome.localeCompare(b.nome)), [clientes]);
  const posicao = useMemo(() => Object.fromEntries(porVisitas.map((c, i) => [c.k, i + 1])), [porVisitas]);
  const totalVisitas = clientes.reduce((x, c) => x + c.visitas, 0);
  const temEstimado = clientes.some(c => c.estimados > 0);

  function salvarCampo(c, campo, valor) {
    const porK = new Map((extra.lista || []).map(x => [x.k, x]));
    porK.set(c.k, { ...(porK.get(c.k) || { k: c.k, nome: c.nome }), [campo]: valor });
    onSalvarExtra({ ...extra, lista: [...porK.values()] });
  }

  // Juntar: o outro nome passa a contar como esta cliente (dá para separar depois; nada é apagado)
  function juntarNome(c, outro) {
    const j = { ...juntar };
    Object.keys(j).forEach(k => { if (j[k] === outro.k) j[k] = c.k; });
    j[outro.k] = c.k; delete j[c.k];
    const porK = new Map((extra.lista || []).map(x => [x.k, x]));
    const p = porK.get(c.k) || { k: c.k, nome: c.nome };
    const o = porK.get(outro.k) || { k: outro.k, nome: outro.nome };
    porK.set(outro.k, o);
    porK.set(c.k, { ...p, tel: p.tel || o.tel || "", obs: [p.obs, o.obs].filter(Boolean).join("\n") });
    onSalvarExtra({ ...extra, juntar: j, lista: [...porK.values()] });
    setJuntando(false); setBuscaJ("");
    toast(`${outro.nome} agora conta junto com ${c.nome}`);
  }
  function separarNome(k) {
    const j = { ...juntar }; delete j[k];
    onSalvarExtra({ ...extra, juntar: j });
    toast("Nomes separados");
  }

  // ── Ficha da cliente ──
  if (sel) {
    const c = clientes.find(x => x.k === sel) || { k: sel, nome: clienteInicial || (extraDe[sel] && extraDe[sel].nome) || sel, visitas: 0, gasto: 0, ultima: "", dias: [], proximos: [], top: [], estimados: 0 };
    const ex = extraDe[c.k] || {};
    const apelidos = Object.keys(juntar).filter(k => juntar[k] === c.k).map(k => ({ k, nome: nomesSalvos[k] || k }));
    const qj = normFrase(buscaJ);
    const outras = porVisitas.filter(x => x.k !== c.k && (!qj || x.k.includes(qj)));
    const salvarTel = () => {
      if (telEdit === null) return;
      const tel = limparTelefone(telEdit);
      if (telEdit.trim() && !telefoneValido(tel)) { toast("Confira o número: precisa do DDD + telefone", { icone: "alert", erro: true }); return; }
      salvarCampo(c, "tel", tel); setTelEdit(null); toast(tel ? "Telefone salvo" : "Telefone removido");
    };
    return (
      <div className="page">
        <header className="page-head">
          <button className="icon-btn" onClick={() => (clienteInicial ? onVoltar() : setSel(null))} aria-label="Voltar"><Icon n="back" /></button>
          <div className="ph-main"><h1>{c.nome}</h1><small>{c.visitas > 0 ? `${posicao[c.k]}ª que mais veio em ${ano}` : `Sem visitas em ${ano}`}</small></div>
        </header>

        <section className="card" aria-label="Telefone">
          {ex.tel && telEdit === null ? (
            <div className="card-b" style={{ display:"grid", gap:12 }}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div className="ic-box ic-ok"><Icon n="phone" /></div>
                <div style={{ flex:1, minWidth:0 }}><b style={{ font:"700 18px var(--font-display)", display:"block", whiteSpace:"nowrap" }}>{mostrarTelefone(ex.tel)}</b><small style={{ color:"var(--text-3)", fontSize:13 }}>Telefone salvo</small></div>
                <button className="icon-btn" onClick={() => setTelEdit(mostrarTelefone(ex.tel))} aria-label="Editar telefone"><Icon n="edit" /></button>
              </div>
              <a className="btn btn-soft btn-block" href={linkWhats(ex.tel)} target="_blank" rel="noopener"><Icon n="chat" />Conversar no WhatsApp</a>
            </div>
          ) : (
            <div className="card-b" style={{ display:"grid", gap:10 }}>
              <div className="field"><label htmlFor="cli-tel">Telefone (WhatsApp)</label>
                <input id="cli-tel" className="input" type="tel" inputMode="tel" autoComplete="off" placeholder="(51) 99999-9999" value={telEdit || ""} onChange={e => setTelEdit(e.target.value)} onKeyDown={e => { if (e.key === "Enter") salvarTel(); }} /></div>
              <div style={{ display:"flex", gap:8 }}>
                {ex.tel && <button className="btn btn-ghost" onClick={() => setTelEdit(null)}>Cancelar</button>}
                <button className="btn btn-primary" style={{ flex:1 }} disabled={telEdit === null || (!telEdit.trim() && !ex.tel)} onClick={salvarTel}><Icon n="check" />Salvar telefone</button>
              </div>
            </div>
          )}
        </section>

        <div className="kpis">
          <div className="kpi"><small>Visitas em {ano}</small><b>{c.visitas}</b></div>
          <div className="kpi"><small>Gastou em {ano}</small><b>{fmtCompact(c.gasto)}</b></div>
          <div className="kpi"><small>Média por visita</small><b>{c.visitas ? fmtCompact(c.gasto / c.visitas) : "–"}</b></div>
          <div className="kpi"><small>Última visita</small><b style={{ fontSize:18 }}>{c.ultima ? diaCurto(c.ultima) : "–"}</b></div>
        </div>

        {c.proximos.length > 0 && (
          <section className="card" aria-label="Próximos horários">
            <div className="card-h"><h3>Próximos horários</h3><span className="badge b-pri">{c.proximos.length}</span></div>
            {c.proximos.map(ev => (
              <div className="row" key={ev.id}><span className="time">{ev.hora}</span><div className="r-main"><b>{diaLabel(ev.data)}</b><small>{ev.servicos.map(x => x.nome).join(" + ") || ev.titulo}</small></div>{!ev.semServico && !ev.gratis && <div className="r-val" style={{ fontSize:15 }}>{fmtV(ev.valor)}</div>}</div>
            ))}
          </section>
        )}

        {c.top.length > 0 && (
          <section className="card" aria-label="O que mais faz">
            <div className="card-h"><h3>O que mais faz</h3></div>
            {c.top.map(([nome, n]) => <div className="row" key={nome} style={{ minHeight:48 }}><div className="r-main"><b style={{ fontWeight:500 }}>{nome}</b></div><span className="badge b-neutral">{n}x</span></div>)}
          </section>
        )}

        <section className="card" aria-label="Histórico">
          <div className="card-h"><h3>Histórico de {ano}</h3></div>
          {c.dias.length === 0 && <p style={{ padding:"0 16px 14px", color:"var(--text-3)", fontSize:14 }}>Nenhuma visita neste ano.</p>}
          {c.dias.map(d => (
            <div className="row" key={d.data}>
              <div className="r-main"><b>{diaLabel(d.data)}</b><small>{d.servicos.join(" + ")}{d.estimado && <span className="badge b-neutral">pela agenda</span>}</small></div>
              <div className="r-val" style={{ fontSize:15 }}>{d.total > 0 ? fmtV(d.total) : "–"}</div>
            </div>
          ))}
        </section>

        <section className="card" aria-label="Nomes na agenda">
          <div className="card-h"><h3>Nomes na agenda</h3></div>
          <p style={{ padding:"0 16px 10px", color:"var(--text-2)", fontSize:14 }}>{apelidos.length ? "Estes nomes contam como a mesma cliente:" : "Essa cliente aparece na agenda com outro nome também? Junte os dois para o histórico ficar completo."}</p>
          {apelidos.length > 0 && <div className="row" style={{ minHeight:48 }}><div className="r-main"><b style={{ fontWeight:500 }}>{c.nome}</b></div><span className="badge b-pri">principal</span></div>}
          {apelidos.map(a => <div className="row" key={a.k} style={{ minHeight:48 }}><div className="r-main"><b style={{ fontWeight:500 }}>{a.nome}</b></div><button className="btn btn-ghost btn-sm" onClick={() => separarNome(a.k)} aria-label={`Separar ${a.nome}`}>Separar</button></div>)}
          <div className="card-b" style={{ paddingTop:8 }}><button className="btn btn-soft btn-block" onClick={() => { setBuscaJ(""); setJuntando(true); }}><Icon n="link" />Juntar com outro nome</button></div>
        </section>
        {juntando && (
          <Sheet onClose={() => setJuntando(false)} tall title={`Juntar com ${c.nome}`} sub="Escolha o outro nome que é a mesma pessoa. As visitas e os valores passam a contar juntos. Dá para separar depois.">
            <div className="field"><label htmlFor="cli-juntar" className="sr">Buscar nome</label>
              <input id="cli-juntar" className="input" type="search" autoComplete="off" placeholder="Buscar nome na agenda" value={buscaJ} onChange={e => setBuscaJ(e.target.value)} /></div>
            {outras.length === 0 && <p style={{ color:"var(--text-3)", fontSize:14 }}>Nenhum outro nome encontrado em {ano}.</p>}
            {outras.length > 0 && (
              <section className="card" aria-label="Outros nomes">
                {outras.slice(0, 60).map(o => (
                  <button className="row" key={o.k} onClick={() => juntarNome(c, o)}>
                    <div className="r-main"><b>{o.nome}</b><small>{o.visitas} visita{o.visitas === 1 ? "" : "s"}{o.ultima ? ` · última em ${diaCurto(o.ultima)}` : ""}</small></div><Icon n="chev" className="i chev" />
                  </button>
                ))}
              </section>
            )}
          </Sheet>
        )}

        <div className="field">
          <label htmlFor="cli-obs">Anotações</label>
          <textarea id="cli-obs" className="input" rows={3} style={{ height:"auto", paddingBlock:12, lineHeight:1.45 }} defaultValue={ex.obs || ""} key={c.k} maxLength={600} placeholder="Ex.: prefere de manhã, alergia a acetona, cor favorita" onBlur={e => { const v = e.target.value.trim(); if (v !== (ex.obs || "")) { salvarCampo(c, "obs", v); toast("Anotação salva"); } }} />
        </div>
      </div>
    );
  }

  // ── Lista e ranking ──
  const q = normFrase(busca);
  const lista = (ordem === "gasto" ? [...clientes].sort((a, b) => b.gasto - a.gasto || b.visitas - a.visitas) : ordem === "nome" ? [...clientes].sort((a, b) => a.nome.localeCompare(b.nome)) : porVisitas)
    .filter(c => !q || c.k.includes(q));
  const comTel = clientes.filter(c => extraDe[c.k] && extraDe[c.k].tel).length;
  return (
    <div className="page">
      <header className="page-head">
        <button className="icon-btn" onClick={onVoltar} aria-label="Voltar"><Icon n="back" /></button>
        <div className="ph-main"><h1>Clientes</h1><small>{histStatus === "carregando" ? <span className="sync busy">Lendo a agenda de {ano}…</span> : `${clientes.length} clientes em ${ano} · ${totalVisitas} visitas`}</small></div>
      </header>

      <div className="seg" role="tablist" aria-label="Ano">
        {anos.map(a => <button key={a} role="tab" aria-selected={a === ano} className={a === ano ? "on" : ""} onClick={() => setAno(a)}>{a}</button>)}
      </div>

      {histStatus === "erro" && <div className="banner bn-err" style={{ alignItems:"center" }}><Icon n="alert" /><span style={{ flex:1 }}>Não deu para ler a agenda de {ano}. O ranking está só com o que foi registrado no app.</span><button className="btn btn-sm" style={{ color:"var(--danger)" }} onClick={onRecarregarHist}>Tentar</button></div>}
      {histStatus === "sem-agenda" && <div className="banner bn-info"><Icon n="cal" /><span>Com a conexão permanente da agenda ligada (Ajustes → Google Agenda), o app também conta as visitas de antes dele existir.</span></div>}
      {temEstimado && histStatus === "ok" && <div className="banner bn-info"><Icon n="cal" /><span>Visitas sem registro no app vêm da agenda, com <b>valor estimado</b> pela tabela de hoje.</span></div>}

      <section className="card" aria-label="Telefones">
        <button className="setting" onClick={() => setImportando(true)}>
          <div className="ic-box ic-pri"><Icon n="phone" /></div>
          <div className="s-main"><b>Telefones das clientes</b><small>{comTel} de {clientes.length} com WhatsApp salvo · importar contatos</small></div><Icon n="chev" className="i chev" />
        </button>
      </section>

      <div className="field"><label htmlFor="cli-busca" className="sr">Buscar cliente</label>
        <input id="cli-busca" className="input" type="search" placeholder="Buscar cliente" value={busca} onChange={e => setBusca(e.target.value)} autoComplete="off" /></div>
      <div className="chips" role="tablist" aria-label="Ordem">
        {[["visitas", "Mais vieram"], ["gasto", "Mais gastaram"], ["nome", "A–Z"]].map(([id, rot]) => <button key={id} role="tab" aria-selected={ordem === id} className={"chip" + (ordem === id ? " on" : "")} onClick={() => setOrdem(id)}>{rot}</button>)}
      </div>

      <section className="card" aria-label="Lista de clientes">
        {lista.length === 0 && (
          <div className="empty"><div className="e-ic"><Icon n="users" /></div><h3>{q ? "Nenhuma cliente com esse nome" : `Nenhuma cliente em ${ano} ainda`}</h3><p>{q ? "Confira como o nome está escrito na agenda." : "As clientes aparecem aqui conforme você registra atendimentos com o nome delas."}</p></div>
        )}
        {lista.map((c, i) => (
          <button className="row" key={c.k} onClick={() => setSel(c.k)}>
            {ordem !== "nome" && !q ? <span className={"pos" + (i < 3 ? " top" : "")}>{i + 1}</span> : <span className="pos">{c.nome.charAt(0).toUpperCase()}</span>}
            <div className="r-main"><b>{c.nome}</b><small>{c.visitas} visita{c.visitas === 1 ? "" : "s"}{c.ultima ? ` · última em ${diaCurto(c.ultima)}` : ""}{c.proximos.length ? " · tem horário marcado" : ""}</small></div>
            <div className="r-val" style={{ fontSize:15 }}>{fmtCompact(c.gasto)}</div>
          </button>
        ))}
      </section>
      {importando && <ImportarContatos clientes={porVisitas} extra={extra} onSalvarExtra={onSalvarExtra} onClose={() => setImportando(false)} />}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// ABA AJUSTES
// ══════════════════════════════════════════════════════════════════════════════
function AbaAjustes({ novidades, setNovidades, clientesExtra, onSalvarClientesExtra, servicos, salvarServicos, atendimentos, salvarAtendimentos, onLogout, usuario, syncStatus, ultimoBackup, tema, setTema, onEditar, subInicial, onVoltarInicio, gcal, agendaId, meta, onSalvarConfig, onConectarAgenda, onDesconectarAgenda, ignorar, icsUrl }) {
  const { toast, confirmar } = useUI();
  const [sub, setSub] = useState(subInicial || null);
  const [agendaLocal, setAgendaLocal] = useState(agendaId);
  const [metaLocal, setMetaLocal] = useState(meta ? String(meta) : "");
  const [novoIgnorar, setNovoIgnorar] = useState("");
  const [icsLocal, setIcsLocal] = useState("");
  const [icsErro, setIcsErro] = useState("");
  const [trocarIcs, setTrocarIcs] = useState(false);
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
    const rows = atendimentos.map(a => `${a.data},"${a.servicoNome}","${a.categoria || ""}","${textoPagamento(a) || ""}","${a.cliente || ""}",${a.valor},"${a.obs || ""}"`);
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
      clientes: (clientesExtra && clientesExtra.lista) || [],
      clientesJuntar: (clientesExtra && clientesExtra.juntar) || {},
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
        // Telefones e anotações do backup: só entram os de clientes que ainda não têm ficha (nunca sobrescreve)
        if (!Array.isArray(dados) && Array.isArray(dados.clientes) && clientesExtra && onSalvarClientesExtra) {
          const tem = new Set((clientesExtra.lista || []).map(c => c.k));
          const faltam = dados.clientes.filter(c => c && typeof c.k === "string" && !tem.has(c.k));
          // Nomes juntados do backup: só os que ainda não existem aqui
          const jAtual = clientesExtra.juntar || {};
          const jBackup = dados.clientesJuntar && typeof dados.clientesJuntar === "object" ? dados.clientesJuntar : {};
          const jNovos = Object.fromEntries(Object.entries(jBackup).filter(([k, v]) => typeof v === "string" && !(k in jAtual)));
          if (faltam.length || Object.keys(jNovos).length) onSalvarClientesExtra({ ...clientesExtra, lista: [...(clientesExtra.lista || []), ...faltam], juntar: { ...jNovos, ...jAtual } });
        }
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
      <button className="icon-btn" onClick={() => { if (subInicial && sub === subInicial) { onVoltarInicio(); return; } setSub(null); setEditId(null); }} aria-label="Voltar"><Icon n="back" /></button>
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

  // ── Google Agenda ──
  if (sub === "agenda") {
    const statusTxt = icsUrl
      ? ({ ok: "Conexão permanente ativa", erro: "Com problema" }[gcal.status] || "Conexão permanente")
      : { ok: "Conectada (pede confirmação a cada hora)", conectando: "Conectando…", expirado: "Precisa atualizar (a cada hora)", erro: "Com problema", desconectado: "Não conectada" }[gcal.status];
    const salvarIcs = () => {
      if (!icsValido(icsLocal)) { setIcsErro("Cole o endereço que começa com https://calendar.google.com/calendar/ical/ e termina com .ics"); return; }
      onSalvarConfig({ icsUrl: icsLocal.trim() }); setIcsLocal(""); setIcsErro(""); setTrocarIcs(false);
      toast("Conexão permanente salva. Lendo a agenda…");
    };
    const exemplos = PALAVRAS_SERVICO.map(r => ({ palavra: r.exemplo, sv: servicos.find(x => x.id === r.id) })).filter(x => x.sv);
    return (
      <div className="page">
        {voltar("Google Agenda")}
        <section className="card">
          <div className="setting"><div className={"ic-box " + (gcal.status === "ok" ? "ic-ok" : gcal.status === "erro" ? "ic-err" : "ic-pri")}><Icon n="cal" /></div><div className="s-main"><b>{statusTxt}</b><small>{gcal.atualizadoEm ? `Lida às ${hhmm(gcal.atualizadoEm)}` : "Só leitura: o app nunca cria nem apaga eventos"}</small></div></div>
        </section>
        {gcal.status === "erro" && <div className="banner bn-err"><Icon n="alert" /><span>{gcal.erro}</span></div>}

        <section className="card" aria-label="Conexão permanente">
          <div className="card-h"><h3>Conexão permanente</h3>{icsUrl ? <span className="badge b-ok">Ativa</span> : <span className="badge b-pri">Recomendado</span>}</div>
          {icsUrl && !trocarIcs ? (
            <div className="card-b" style={{ display:"grid", gap:10 }}>
              <p style={{ fontSize:14, color:"var(--text-2)" }}>A agenda é lida pelo endereço secreto. Não pede mais confirmação do Google.</p>
              <div style={{ display:"flex", gap:8 }}>
                <button className="btn btn-secondary" style={{ flex:1 }} onClick={() => setTrocarIcs(true)}>Trocar endereço</button>
                <button className="btn btn-danger-soft" onClick={async () => { if (await confirmar({ titulo: "Remover a conexão permanente?", texto: "A agenda volta a pedir confirmação do Google a cada hora.", ok: "Remover", perigo: true, icone: "cal" })) { onSalvarConfig({ icsUrl: "" }); toast("Conexão permanente removida"); } }}>Remover</button>
              </div>
            </div>
          ) : (
            <div className="card-b" style={{ display:"grid", gap:12 }}>
              <p style={{ fontSize:14, color:"var(--text-2)" }}>Faça uma vez e a agenda nunca mais pede confirmação:</p>
              <ol style={{ paddingLeft:20, display:"grid", gap:6, fontSize:14, color:"var(--text)" }}>
                <li>No navegador, abra <b>calendar.google.com</b> com a conta da agenda (<b>{agendaId}</b>). No iPhone, use "versão para computador".</li>
                <li>Engrenagem → <b>Configurações</b> → em "Configurações das minhas agendas", toque na agenda das clientes.</li>
                <li>Role até <b>Integrar agenda</b> e copie o <b>Endereço secreto no formato iCal</b>.</li>
                <li>Cole aqui embaixo e toque em Salvar.</li>
              </ol>
              <div className="field">
                <label htmlFor="cfg-ics">Endereço secreto no formato iCal</label>
                <input id="cfg-ics" className={"input" + (icsErro ? " error" : "")} value={icsLocal} onChange={e => { setIcsLocal(e.target.value); setIcsErro(""); }} placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" inputMode="url" autoCapitalize="off" autoComplete="off" spellCheck={false} />
                {icsErro ? <span className="help err"><Icon n="alert" className="i i-sm" />{icsErro}</span> : <span className="help"><Icon n="shield" className="i i-sm" />Não compartilhe esse endereço com ninguém. Se precisar, dá para redefinir no mesmo lugar do Google Agenda.</span>}
              </div>
              <div style={{ display:"flex", gap:8 }}>
                {trocarIcs && <button className="btn btn-ghost" onClick={() => { setTrocarIcs(false); setIcsLocal(""); setIcsErro(""); }}>Cancelar</button>}
                <button className="btn btn-primary" style={{ flex:1 }} disabled={!icsLocal.trim() || !usuario} onClick={salvarIcs}><Icon n="check" />Salvar e ler a agenda</button>
              </div>
            </div>
          )}
        </section>

        {!icsUrl && <>
        <div style={{ font:"700 13px var(--font-body)", color:"var(--text-3)", marginTop:4 }}>OU CONEXÃO TEMPORÁRIA (PEDE CONFIRMAÇÃO A CADA HORA)</div>
        <div className="field">
          <label htmlFor="cfg-agenda">Agenda lida pelo app</label>
          <input id="cfg-agenda" className="input" value={agendaLocal} onChange={e => setAgendaLocal(e.target.value.trim())} inputMode="email" autoCapitalize="off" autoComplete="off" />
          <span className="help">E-mail da conta que tem a agenda das clientes. Precisa estar compartilhada com {usuario ? usuario.email : "a conta do app"}.</span>
        </div>
        {agendaLocal && agendaLocal !== agendaId && <button className="btn btn-secondary btn-block" onClick={() => { onSalvarConfig({ agendaId: agendaLocal }); toast("Agenda alterada"); }}><Icon n="check" />Usar esta agenda</button>}
        {gcal.status === "desconectado"
          ? <button className="btn btn-primary btn-lg btn-block" onClick={onConectarAgenda} disabled={!usuario}><Icon n="link" />Conectar agenda</button>
          : <>
              <button className="btn btn-primary btn-block" onClick={onConectarAgenda}><Icon n="refresh" />Atualizar conexão</button>
              <button className="btn btn-danger-soft btn-block" onClick={async () => { if (await confirmar({ titulo: "Desconectar a agenda?", texto: "Os atendimentos registrados continuam salvos. Só deixa de mostrar as clientes da agenda.", ok: "Desconectar", perigo: true, icone: "cal" })) onDesconectarAgenda(); }}>Desconectar</button>
            </>}
        </>}
        <section className="card" aria-label="Não são clientes">
          <div className="card-h"><h3>Não são clientes</h3></div>
          <p style={{ padding:"0 16px 10px", fontSize:14, color:"var(--text-2)" }}>Eventos com estas palavras no título ficam fora da agenda de clientes e da previsão.</p>
          <div className="card-b" style={{ display:"grid", gap:12, paddingTop:0 }}>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {(ignorar || []).length === 0 && <span style={{ fontSize:14, color:"var(--text-3)" }}>Nenhum por enquanto.</span>}
              {(ignorar || []).map(w => (
                <span key={w} className="chip" style={{ paddingRight:6 }}>{w}
                  <button className="icon-btn" style={{ width:32, height:32, background:"transparent" }} aria-label={`Voltar a contar ${w}`} onClick={() => { onSalvarConfig({ ignorar: ignorar.filter(x => x !== w) }); toast(`"${w}" volta a aparecer`); }}><Icon n="x" className="i i-sm" /></button>
                </span>
              ))}
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <input className="input" style={{ flex:1, minWidth:0 }} value={novoIgnorar} onChange={e => setNovoIgnorar(e.target.value)} placeholder="Ex.: academia, médico" aria-label="Palavra para ignorar" onKeyDown={e => { if (e.key === "Enter" && novoIgnorar.trim()) { onSalvarConfig({ ignorar: [...(ignorar || []), novoIgnorar.trim().toLowerCase()] }); setNovoIgnorar(""); } }} />
              <button className="btn btn-secondary" disabled={!novoIgnorar.trim()} onClick={() => { onSalvarConfig({ ignorar: [...(ignorar || []), novoIgnorar.trim().toLowerCase()] }); setNovoIgnorar(""); }}><Icon n="plus" />Adicionar</button>
            </div>
          </div>
        </section>

        <section className="card" aria-label="Como escrever na agenda">
          <div className="card-h"><h3>Como escrever na agenda</h3></div>
          <p style={{ padding:"0 16px 8px", fontSize:14, color:"var(--text-2)" }}>Nome da cliente e o serviço no título, como "Tainara pé 30 pg". Com mais de um serviço de mão, vale o principal: o app não soma. O "pé" é o único que soma, por ser outro serviço ("mão e pé", "alongamento e pé").</p>
          {exemplos.map(x => (
            <div className="row" key={x.palavra} style={{ minHeight:52 }}>
              <span className="badge b-pri" style={{ minWidth:76, justifyContent:"center" }}>{x.palavra}</span>
              <div className="r-main"><b style={{ fontWeight:500, fontSize:14 }}>{x.sv.nome}</b></div>
              <div className="r-val" style={{ fontSize:14 }}>{fmtV(x.sv.preco)}</div>
            </div>
          ))}
          <div className="row" style={{ minHeight:52 }}><span className="badge b-warn" style={{ minWidth:76, justifyContent:"center" }}>30 pg</span><div className="r-main"><b style={{ fontWeight:500, fontSize:14 }}>Sinal de R$ 30 já pago</b></div></div>
          <div className="row" style={{ minHeight:52 }}><span className="badge b-neutral" style={{ minWidth:76, justifyContent:"center" }}>com</span><div className="r-main"><b style={{ fontWeight:500, fontSize:14 }}>Versão com esmaltação (banho com, bli com, alo com). Sem "com", o app usa o menor valor.</b></div></div>
          <div className="row" style={{ minHeight:52 }}><span className="badge b-neutral" style={{ minWidth:76, justifyContent:"center" }}>mão bli</span><div className="r-main"><b style={{ fontWeight:500, fontSize:14 }}>Um serviço só: Blindagem COM esmaltação (vale para banho e alo)</b></div></div>
          <div className="row" style={{ minHeight:52 }}><span className="badge b-ok" style={{ minWidth:76, justifyContent:"center" }}>grátis</span><div className="r-main"><b style={{ fontWeight:500, fontSize:14 }}>Aparece na agenda, mas não conta valor nenhum</b></div></div>
          <div className="row" style={{ minHeight:52 }}><span className="badge b-neutral" style={{ minWidth:76, justifyContent:"center" }}>manut alo</span><div className="r-main"><b style={{ fontWeight:500, fontSize:14 }}>Um serviço só: a manutenção. "manut após" = após 30 dias</b></div></div>
          <div className="row" style={{ minHeight:52 }}><span className="badge b-neutral" style={{ minWidth:76, justifyContent:"center" }}>mão e pé</span><div className="r-main"><b style={{ fontWeight:500, fontSize:14 }}>"Pé" soma: mão e pé, alongamento e pé, blindagem e pé</b></div></div>
        </section>
      </div>
    );
  }

  // ── Meta ──
  if (sub === "meta") {
    const salvarMeta = () => {
      const v = lerValor(metaLocal);
      if (!v || v <= 0) { toast("Informe um valor maior que zero", { icone: "alert", erro: true }); return; }
      onSalvarConfig({ meta: v }); toast("Meta salva");
      if (subInicial === "meta") onVoltarInicio(); else setSub(null);
    };
    return (
      <div className="page">
        {voltar("Meta mensal")}
        <p style={{ color:"var(--text-2)", fontSize:14, marginTop:-8 }}>Quanto você quer faturar por mês. Aparece na Previsão junto com o que já está agendado.</p>
        <div className="field">
          <label htmlFor="cfg-meta">Meta do mês</label>
          <div className="input money-input"><span>R$</span><input id="cfg-meta" value={metaLocal} onChange={e => setMetaLocal(e.target.value)} inputMode="decimal" placeholder="10000" autoComplete="off" onKeyDown={e => { if (e.key === "Enter") salvarMeta(); }} /></div>
        </div>
        <button className="btn btn-primary btn-lg btn-block" onClick={salvarMeta}><Icon n="check" />Salvar meta</button>
        {meta > 0 && <button className="btn btn-ghost btn-block" onClick={() => { onSalvarConfig({ meta: 0 }); setMetaLocal(""); toast("Meta removida"); }}>Remover meta</button>}
      </div>
    );
  }

  // ── Tela principal ──
  const inicial = ((usuario && usuario.displayName) || "Val").trim().charAt(0).toUpperCase();
  return (
    <div className="page">
      <header className="page-head"><button className="icon-btn" onClick={onVoltarInicio} aria-label="Voltar"><Icon n="back" /></button><div className="ph-main"><h1>Ajustes</h1></div></header>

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

      <section className="card" aria-label="Agenda e metas">
        <div className="card-h"><h3>Agenda e metas</h3></div>
        <button className="setting" onClick={() => setSub("agenda")}><div className="ic-box"><Icon n="cal" /></div><div className="s-main"><b>Google Agenda</b><small>{gcal.status === "desconectado" ? "Não conectada" : agendaId}</small></div>{gcal.status === "ok" ? <span className="badge b-ok">Ativa</span> : gcal.status === "desconectado" ? null : <span className="badge b-warn">Atualizar</span>}<Icon n="chev" className="i chev" /></button>
        <button className="setting" onClick={() => setSub("meta")}><div className="ic-box"><Icon n="target" /></div><div className="s-main"><b>Meta mensal</b><small>Usada na Previsão</small></div>{meta > 0 && <span className="num" style={{ fontSize:16 }}>{fmtCompact(meta)}</span>}<Icon n="chev" className="i chev" /></button>
      </section>

      <section className="card" aria-label="Studio">
        <div className="card-h"><h3>Studio</h3></div>
        <button className="setting" onClick={() => setSub("precos")}><div className="ic-box"><Icon n="tag" /></div><div className="s-main"><b>Tabela de preços</b><small>Tabela {TABELA_VERSAO} · {servicos.filter(s => !s.precoLivre).length} serviços</small></div><Icon n="chev" className="i chev" /></button>
        <button className="setting" onClick={() => setSub("historico")}><div className="ic-box"><Icon n="clock" /></div><div className="s-main"><b>Histórico completo</b><small>{atendimentos.length} atendimentos</small></div><Icon n="chev" className="i chev" /></button>
        <button className="setting" onClick={() => setSub("backup")}><div className="ic-box"><Icon n="shield" /></div><div className="s-main"><b>Backup e dados</b><small>{ultimoBackup ? `Cópia na nuvem de ${ultimoBackup.split("-").reverse().join("/")}` : "Salvar, exportar e restaurar"}</small></div><Icon n="chev" className="i chev" /></button>
      </section>

      <section className="card" aria-label="Novidades em teste">
        <button className="setting" role="switch" aria-checked={novidades} onClick={() => { setNovidades(!novidades); toast(novidades ? "Novidades desligadas neste aparelho" : "Novidades ligadas neste aparelho"); }}>
          <div className={"ic-box" + (novidades ? " ic-pri" : "")}><Icon n="gift" /></div>
          <div className="s-main"><b>Novidades em teste</b><small>Clientes, lembretes e avisos de horário. Vale só neste aparelho.</small></div>
          <span className={"badge " + (novidades ? "b-ok" : "b-neutral")}>{novidades ? "Ligado" : "Desligado"}</span>
        </button>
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

  const [registrar, setRegistrar] = useState(null);   // { data, pre }
  const [ajustesSub, setAjustesSub] = useState(null);
  const lerLS = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const [agendaId, setAgendaId] = useState(() => lerLS("vp_agenda_id") || AGENDA_PADRAO);
  const [meta, setMeta] = useState(() => Number(lerLS("vp_meta")) || 0);
  const [ignorar, setIgnorar] = useState(() => { try { const v = JSON.parse(lerLS("vp_ignorar") || "null"); return Array.isArray(v) ? v : IGNORAR_PADRAO; } catch { return IGNORAR_PADRAO; } });
  const [icsUrl, setIcsUrl] = useState(() => lerLS("vp_ics") || "");
  const icsRef = useRef(icsUrl);
  const [gcal, setGcal] = useState(() => ({ status: (lerLS("vp_ics") || lerTokenAgenda()) ? "ok" : agendaFoiConectada() ? "expirado" : "desconectado", eventos: [], atualizadoEm: null, erro: "", carregando: false }));
  const agendaIdRef = useRef(agendaId);
  useEffect(() => { agendaIdRef.current = agendaId; }, [agendaId]);
  const [edicao, setEdicao] = useState(null);         // { a, comData, comServico, onSalvo }
  // Clientes: telefones, anotações, lembretes enviados e a mensagem do lembrete
  const [clientesExtra, setClientesExtraLS] = useLocalStorage("vp_clientes", { lista: [], lembretes: {}, msg: "" });
  const clientesRef = useRef(clientesExtra);
  const [novidades, setNovidades] = useLocalStorage("vp_novidades", false);   // por aparelho: não vai para a nuvem
  const novidadesRef = useRef(!!novidades);
  const diretaRef = useRef(null);            // false = o servidor avisou que a conexão direta não está configurada
  const [pedidoMarcar, setPedidoMarcar] = useState(null);
  const [eventoMexer, setEventoMexer] = useState(null);
  const [verAlteracoes, setVerAlteracoes] = useState(false);
  const [clienteAberto, setClienteAberto] = useState(null);
  const [agendaDia, setAgendaDia] = useState(null);
  const [anoClientes, setAnoClientes] = useState(() => today().slice(0, 4));
  const [historico, setHistorico] = useState({});     // { "2026": { status, eventos } }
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
  useEffect(() => { clientesRef.current = clientesExtra; }, [clientesExtra]);
  useEffect(() => { const mudou = novidadesRef.current !== !!novidades; novidadesRef.current = !!novidades; if (mudou && usuarioRef.current) carregarEventos(); }, [novidades]);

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
          clientes: (clientesRef.current && clientesRef.current.lista) || [],
          clientesJuntar: (clientesRef.current && clientesRef.current.juntar) || {},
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
      // Configurações (meta e agenda) — opcional
      try {
        const docCfg = await dbRef.current.collection("usuarios").doc(uid).collection("dados").doc("config").get();
        if (docCfg.exists) {
          const c = docCfg.data() || {};
          if (typeof c.meta === "number") { setMeta(c.meta); try { localStorage.setItem("vp_meta", String(c.meta)); } catch {} }
          if (c.agendaId) { setAgendaId(c.agendaId); agendaIdRef.current = c.agendaId; try { localStorage.setItem("vp_agenda_id", c.agendaId); } catch {} }
          if (Array.isArray(c.ignorar)) { setIgnorar(c.ignorar); try { localStorage.setItem("vp_ignorar", JSON.stringify(c.ignorar)); } catch {} }
          if (typeof c.icsUrl === "string" && c.icsUrl !== icsRef.current) {
            setIcsUrl(c.icsUrl); icsRef.current = c.icsUrl;
            try { localStorage.setItem("vp_ics", c.icsUrl); } catch {}
            setTimeout(() => carregarEventos(), 0);
          }
        }
      } catch {}
      // Clientes (telefones, anotações, lembretes) — opcional
      try {
        const docCli = await dbRef.current.collection("usuarios").doc(uid).collection("dados").doc("clientes").get();
        if (docCli.exists) {
          const c = docCli.data() || {};
          const nuvem = { lista: Array.isArray(c.lista) ? c.lista : [], lembretes: c.lembretes && typeof c.lembretes === "object" ? c.lembretes : {}, msg: typeof c.msg === "string" ? c.msg : "", juntar: c.juntar && typeof c.juntar === "object" ? c.juntar : {}, agendaLog: Array.isArray(c.agendaLog) ? c.agendaLog : [] };
          setClientesExtraLS(nuvem); clientesRef.current = nuvem;
        } else if ((clientesRef.current.lista || []).length) {
          // Telefones salvos só neste celular: sobe para a nuvem
          dbRef.current.collection("usuarios").doc(uid).collection("dados").doc("clientes").set(clientesRef.current).catch(() => {});
        }
      } catch {}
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

  function salvarClientesExtra(novo) {
    const limpo = { lista: novo.lista || [], lembretes: novo.lembretes || {}, msg: novo.msg || "", juntar: novo.juntar || {}, agendaLog: novo.agendaLog || [] };
    clientesRef.current = limpo;
    setClientesExtraLS(limpo);
    const u = usuarioRef.current;
    if (u && dbRef.current) {
      setSyncStatus("syncing");
      dbRef.current.collection("usuarios").doc(u.uid).collection("dados").doc("clientes").set(limpo).then(() => setSyncStatus("synced")).catch(() => setSyncStatus("error"));
    }
  }

  // Histórico do ano pela agenda (para contar visitas de antes do app). Fica guardado no celular por algumas horas.
  async function carregarHistorico(ano, forcar) {
    const direta = !!gcal.direta;
    if (!icsRef.current && !direta) { setHistorico(h => ({ ...h, [ano]: { status: "sem-agenda", eventos: [] } })); return; }
    const chave = "vp_hist_" + ano;
    const anoAtual = today().slice(0, 4);
    const validade = (ano === anoAtual ? 6 : 24 * 7) * 3600e3;
    if (!forcar) {
      try {
        const c = JSON.parse(localStorage.getItem(chave) || "null");
        if (c && Array.isArray(c.eventos) && Date.now() - c.em < validade) { setHistorico(h => ({ ...h, [ano]: { status: "ok", eventos: c.eventos } })); return; }
      } catch {}
    }
    setHistorico(h => ({ ...h, [ano]: { status: "carregando", eventos: (h[ano] && h[ano].eventos) || [] } }));
    try {
      const fim = ano === anoAtual ? today() : `${ano}-12-31`;
      const eventos = direta ? (await buscarEventosDireto(agendaIdRef.current, [`${ano}-01-01`, fim])).items : await buscarEventosPermanente(icsRef.current, [`${ano}-01-01`, fim]);
      const enxuto = eventos.map(e => ({ id: e.id, summary: e.summary, start: e.start, end: e.end }));
      setHistorico(h => ({ ...h, [ano]: { status: "ok", eventos: enxuto } }));
      try { localStorage.setItem(chave, JSON.stringify({ em: Date.now(), eventos: enxuto })); } catch {}
    } catch {
      setHistorico(h => ({ ...h, [ano]: { status: "erro", eventos: (h[ano] && h[ano].eventos) || [] } }));
    }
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

  // Ao editar um atendimento sem vínculo, sugere as clientes da agenda daquele dia ainda não registradas
  function abrirEdicao(a, opts = {}) {
    const sugestoes = a.agendaEventoId ? [] : eventos.filter(e => e.data === a.data && !registroDoEvento(e, atendRef.current)).map(e => ({ id: e.id, nome: e.nome, hora: e.hora }));
    setEdicao({ a, sugestoes, ...opts });
  }

  // ── Configurações (meta e agenda), salvas no celular e na nuvem ──
  function salvarConfig(parcial) {
    const nova = { meta, agendaId, ignorar, icsUrl, ...parcial };
    if ("icsUrl" in parcial) {
      nova.icsUrl = String(nova.icsUrl || "").trim();
      setIcsUrl(nova.icsUrl); icsRef.current = nova.icsUrl;
      try { nova.icsUrl ? localStorage.setItem("vp_ics", nova.icsUrl) : localStorage.removeItem("vp_ics"); } catch {}
      setGcal(g => ({ ...g, eventos: nova.icsUrl ? g.eventos : g.eventos, status: nova.icsUrl ? "ok" : (lerTokenAgenda() ? "ok" : agendaFoiConectada() ? "expirado" : "desconectado"), erro: "" }));
      setTimeout(() => carregarEventos(), 0);
    }
    if ("ignorar" in parcial) {
      nova.ignorar = [...new Set(nova.ignorar.map(w => String(w).trim()).filter(Boolean))];
      setIgnorar(nova.ignorar); try { localStorage.setItem("vp_ignorar", JSON.stringify(nova.ignorar)); } catch {}
    }
    if ("meta" in parcial) { setMeta(nova.meta); try { localStorage.setItem("vp_meta", String(nova.meta)); } catch {} }
    if ("agendaId" in parcial) {
      setAgendaId(nova.agendaId); agendaIdRef.current = nova.agendaId;
      try { localStorage.setItem("vp_agenda_id", nova.agendaId); } catch {}
      setGcal(g => ({ ...g, eventos: [] }));
      setTimeout(() => carregarEventos(), 0);
    }
    const u = usuarioRef.current;
    if (u && dbRef.current) dbRef.current.collection("usuarios").doc(u.uid).collection("dados").doc("config").set({ meta: nova.meta, agendaId: nova.agendaId, ignorar: nova.ignorar, icsUrl: nova.icsUrl || "" }).catch(() => {});
  }

  // ── Google Agenda (somente leitura) ──
  const carregandoAgenda = useRef(false);
  const carregarEventos = useCallback(async () => {
    // Conexão direta (só com as novidades ligadas): lê do Google na hora e permite marcar pelo app
    if (novidadesRef.current && usuarioRef.current && diretaRef.current !== false) {
      if (carregandoAgenda.current) return;
      carregandoAgenda.current = true;
      setGcal(g => ({ ...g, carregando: true }));
      try {
        const r = await buscarEventosDireto(agendaIdRef.current);
        setGcal({ status: "ok", eventos: r.items, atualizadoEm: Date.now(), erro: "", carregando: false, escrita: !!r.escrita, direta: true });
        carregandoAgenda.current = false;
        return;
      } catch (e) {
        if (e.codigo === "sem-conexao-direta") diretaRef.current = false;
        carregandoAgenda.current = false;   // sem a direta, segue pelo caminho de sempre (só leitura)
      }
    }
    if (icsRef.current) {
      if (carregandoAgenda.current) return;
      carregandoAgenda.current = true;
      setGcal(g => ({ ...g, carregando: true }));
      try {
        const eventos = await buscarEventosPermanente(icsRef.current);
        setGcal({ status: "ok", eventos, atualizadoEm: Date.now(), erro: "", carregando: false });
      } catch (e) {
        setGcal(g => ({ ...g, status: "erro", erro: mensagemErroPermanente(e.codigo), carregando: false }));
      } finally { carregandoAgenda.current = false; }
      return;
    }
    const token = lerTokenAgenda();
    if (!token) { setGcal(g => ({ ...g, status: agendaFoiConectada() ? "expirado" : "desconectado", carregando: false })); return; }
    if (carregandoAgenda.current) return;
    carregandoAgenda.current = true;
    setGcal(g => ({ ...g, carregando: true }));
    try {
      const eventos = await buscarEventosGoogle(token, agendaIdRef.current);
      setGcal({ status: "ok", eventos, atualizadoEm: Date.now(), erro: "", carregando: false });
    } catch (e) {
      if (e.status === 401) {
        try { localStorage.removeItem("vp_gcal"); } catch {}
        setGcal(g => ({ ...g, status: "expirado", carregando: false }));
      } else {
        setGcal(g => ({ ...g, status: "erro", erro: mensagemErroAgenda(e, agendaIdRef.current), carregando: false }));
      }
    } finally { carregandoAgenda.current = false; }
  }, []);

  async function conectarAgenda() {
    const u = window.firebase && window.firebase.auth && window.firebase.auth().currentUser;
    if (!u) { toast("Entre com a conta Google do app primeiro", { icone: "alert", erro: true }); return; }
    const antes = gcal.status;
    setGcal(g => ({ ...g, status: "conectando", erro: "" }));
    try {
      const provider = new window.firebase.auth.GoogleAuthProvider();
      provider.addScope(GCAL_SCOPE);
      provider.setCustomParameters({ login_hint: u.email });
      const res = await u.reauthenticateWithPopup(provider);
      const token = res && res.credential && res.credential.accessToken;
      if (!token) throw new Error("O Google não devolveu a permissão da agenda.");
      try {
        localStorage.setItem("vp_gcal", JSON.stringify({ token, exp: Date.now() + 55 * 60 * 1000 }));
        localStorage.setItem("vp_gcal_conectada", "1");
      } catch {}
      await carregarEventos();
    } catch (e) {
      const cod = e && e.code;
      const msg = cod === "auth/user-mismatch" ? `Na janela do Google, escolha a conta ${u.email}.`
        : cod === "auth/popup-closed-by-user" || cod === "auth/cancelled-popup-request" ? "A janela do Google foi fechada antes de terminar."
        : cod === "auth/popup-blocked" ? "O celular bloqueou a janela do Google. Tente de novo."
        : "Não deu para conectar a agenda: " + ((e && e.message) || "erro desconhecido");
      setGcal(g => ({ ...g, status: lerTokenAgenda() ? "ok" : antes === "conectando" ? "desconectado" : (antes === "erro" ? "erro" : antes), erro: g.erro }));
      toast(msg, { icone: "alert", erro: true, dur: 6000 });
    }
  }

  function desconectarAgenda() {
    try { localStorage.removeItem("vp_gcal"); localStorage.removeItem("vp_gcal_conectada"); } catch {}
    setGcal({ status: "desconectado", eventos: [], atualizadoEm: null, erro: "", carregando: false });
    toast("Agenda desconectada");
  }

  // Lê a agenda ao abrir, ao voltar para o app e a cada 5 minutos
  useEffect(() => {
    if (!usuario) return;
    carregarEventos();
    const vis = () => { if (document.visibilityState === "visible") carregarEventos(); };
    document.addEventListener("visibilitychange", vis);
    const t = setInterval(() => { if (document.visibilityState === "visible") carregarEventos(); }, 5 * 60 * 1000);
    return () => { document.removeEventListener("visibilitychange", vis); clearInterval(t); };
  }, [usuario, carregarEventos]);
  useEffect(() => {
    if (usuario && (aba === "agenda" || aba === "previsao") && (!gcal.atualizadoEm || Date.now() - gcal.atualizadoEm > 2 * 60 * 1000)) carregarEventos();
  }, [aba]); // eslint-disable-line

  const eventos = useMemo(() => gcal.eventos.filter(ev => !ehCompromissoIgnorado(ev.summary, ignorar)).map(ev => { const it = eventoParaItem(ev, servicos); if (it && ev.etag) it.etag = ev.etag; return it; }).filter(Boolean), [gcal.eventos, servicos, ignorar]);
  // Todos os compromissos com hora (clientes + pessoais): é o que decide se um horário está livre
  const todosEventos = useMemo(() => gcal.eventos.map(ev => { const it = eventoParaItem(ev, servicos); if (!it) return null; if (ev.etag) it.etag = ev.etag; if (ehCompromissoIgnorado(ev.summary, ignorar)) it.pessoal = true; return it; }).filter(Boolean), [gcal.eventos, servicos, ignorar]);

  const histAno = historico[anoClientes];
  const itensHist = useMemo(() => ((histAno && histAno.eventos) || []).filter(ev => !ehCompromissoIgnorado(ev.summary, ignorar)).map(ev => eventoParaItem(ev, servicos)).filter(Boolean), [histAno, servicos, ignorar]);
  // ── Marcar / remarcar / desmarcar pelo app ──
  function aposMexerAgenda(entrada, desfezT) {
    const atual = clientesRef.current || {};
    const antigos = (atual.agendaLog || []).map(l => (desfezT && l.t === desfezT ? { ...l, desfeito: true } : l));
    const log = [JSON.parse(JSON.stringify({ t: new Date().toISOString(), ...entrada })), ...antigos].slice(0, 40);
    salvarClientesExtra({ ...atual, agendaLog: log });
    carregarEventos();
  }
  const agendaCtx = useMemo(() => {
    const vistos = new Map();
    [...eventos, ...itensHist].forEach(e => { if (e.nome && !e.semServico) { const k = normFrase(e.nome); const c = vistos.get(k) || { nome: e.nome, n: 0 }; c.n++; vistos.set(k, c); } });
    atendimentos.forEach(a => { if (a.cliente) { const k = normFrase(a.cliente); const c = vistos.get(k) || { nome: a.cliente, n: 0 }; c.n++; vistos.set(k, c); } });
    return {
      pode: !!novidades && !!gcal.escrita && gcal.status === "ok",
      todos: novidades ? todosEventos : [],
      nomes: [...vistos.values()].sort((a, b) => b.n - a.n).map(c => c.nome),
      frases: frasesUsadas([...eventos, ...itensHist]),
      servicos, agendaId, log: clientesExtra.agendaLog || [],
      marcar: (data, iniMin) => setPedidoMarcar({ modo: "novo", data, iniMin }),
      mexer: (ev) => setEventoMexer(ev),
      verAlteracoes: () => setVerAlteracoes(true),
      aposMexer: aposMexerAgenda, recarregar: () => carregarEventos(),
    };
  }, [novidades, gcal.escrita, gcal.status, todosEventos, eventos, itensHist, atendimentos, servicos, agendaId, clientesExtra.agendaLog]);
  useEffect(() => {
    if (aba === "clientes" && usuario && !historico[anoClientes]) carregarHistorico(anoClientes);
  }, [aba, anoClientes, usuario]); // eslint-disable-line
  // Com o marcar ligado, lê o ano atual em segundo plano para sugerir os nomes e serviços que a Val já usa
  useEffect(() => {
    const anoAtual = today().slice(0, 4);
    if (novidades && gcal.escrita && gcal.status === "ok" && usuario && !historico[anoAtual]) carregarHistorico(anoAtual);
  }, [novidades, gcal.escrita, gcal.status, usuario]);
  function abrirClientes(nome) { setClienteAberto(nome || null); setAjustesSub(null); setAba("clientes"); window.scrollTo(0, 0); }
  function verDiaNaAgenda(data) { setAgendaDia(data); setAjustesSub(null); setAba("agenda"); window.scrollTo(0, 0); }

  function ignorarEvento(ev) {
    const antes = ignorar;
    const termo = ev.titulo.trim().toLowerCase();
    salvarConfig({ ignorar: [...ignorar, termo] });
    toast(`"${ev.titulo.trim()}" não conta mais como cliente`, { acao: { label: "Desfazer", fn: () => salvarConfig({ ignorar: antes }) } });
  }

  function registrarEvento(ev) {
    const [principal, ...extras] = ev.servicos;
    setRegistrar({ data: ev.data, pre: { eventoId: ev.id, titulo: ev.titulo, hora: ev.hora, cliente: ev.nome, servico: principal || null, extras, sinal: ev.sinal, obs: ev.sinal > 0 ? `Sinal de ${fmtV(ev.sinal)} pago antes` : "" } });
  }
  function abrirAjustes(subTela) { setAjustesSub(subTela || null); setAba("ajustes"); window.scrollTo(0, 0); }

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

  function irPara(id) { setAba(id); setAjustesSub(null); setAgendaDia(null); window.scrollTo(0, 0); }

  const ui = { toast, confirmar };

  let conteudo;
  if (loadingAuth) conteudo = <TelaCarregando />;
  else if (firebaseReady && !usuario) conteudo = <TelaLogin onLogin={login} firebaseReady={firebaseReady} firebaseError={firebaseError} />;
  else conteudo = (
    <div className="app">
      <main>
        {aba === "inicio" && <AbaInicio atendimentos={atendimentos} usuario={usuario} syncStatus={syncStatus} onRegistrar={() => setRegistrar({ data: today() })} onEditar={abrirEdicao} onTentarSync={tentarSync} onAjustes={() => abrirAjustes()} eventos={eventos} gcal={gcal} onConectar={conectarAgenda} onAtualizarAgenda={carregarEventos} onRegistrarEvento={registrarEvento} onVerAgenda={() => irPara("agenda")} onIgnorarEvento={ignorarEvento} clientesExtra={clientesExtra} onSalvarClientesExtra={salvarClientesExtra} onClientes={() => abrirClientes()} onAbrirCliente={abrirClientes} onVerDia={verDiaNaAgenda} />}
        {aba === "clientes" && novidades && <AbaClientes key={clienteAberto || "lista"} atendimentos={atendimentos} eventos={eventos} itensHist={itensHist} histStatus={(histAno && histAno.status) || "carregando"} ano={anoClientes} setAno={setAnoClientes} extra={clientesExtra} onSalvarExtra={salvarClientesExtra} onVoltar={() => irPara("inicio")} clienteInicial={clienteAberto} onRecarregarHist={() => carregarHistorico(anoClientes, true)} />}
        {aba === "agenda" && <AbaAgenda key={agendaDia || "hoje"} diaInicial={agendaDia} atendimentos={atendimentos} eventos={eventos} gcal={gcal} onConectar={conectarAgenda} onAtualizar={carregarEventos} onEditar={abrirEdicao} onLancar={(data) => setRegistrar({ data })} onRegistrarEvento={registrarEvento} onAjustes={() => abrirAjustes()} onIgnorarEvento={ignorarEvento} />}
        {aba === "previsao" && <AbaPrevisao atendimentos={atendimentos} eventos={eventos} gcal={gcal} meta={meta} onConectar={conectarAgenda} onAtualizar={carregarEventos} onRegistrarEvento={registrarEvento} onAjustes={() => abrirAjustes()} onMeta={() => abrirAjustes("meta")} onIgnorarEvento={ignorarEvento} />}
        {aba === "relatorios" && <AbaRelatorios atendimentos={atendimentos} onRegistrar={() => setRegistrar({ data: today() })} onAjustes={() => abrirAjustes()} />}
        {aba === "ajustes" && <AbaAjustes key={ajustesSub || "main"} novidades={!!novidades} setNovidades={setNovidades} clientesExtra={clientesExtra} onSalvarClientesExtra={salvarClientesExtra} servicos={servicos} salvarServicos={salvarServicos} atendimentos={atendimentos} salvarAtendimentos={salvarAtendimentos} onLogout={logout} usuario={usuario} syncStatus={syncStatus} ultimoBackup={ultimoBackup} tema={tema} setTema={setTema} onEditar={abrirEdicao} subInicial={ajustesSub} onVoltarInicio={() => irPara(ajustesSub === "meta" ? "previsao" : "inicio")} gcal={gcal} agendaId={agendaId} meta={meta} onSalvarConfig={salvarConfig} onConectarAgenda={conectarAgenda} onDesconectarAgenda={desconectarAgenda} ignorar={ignorar} icsUrl={icsUrl} />}
      </main>

      <nav className="tabbar" aria-label="Menu">
        <button className={"tab" + (aba === "inicio" ? " on" : "")} aria-current={aba === "inicio" ? "page" : undefined} onClick={() => irPara("inicio")}><Icon n="home" />Início</button>
        <button className={"tab" + (aba === "agenda" ? " on" : "")} aria-current={aba === "agenda" ? "page" : undefined} onClick={() => irPara("agenda")}><Icon n="cal" />Agenda</button>
        <button className="tab-plus" onClick={() => setRegistrar({ data: today() })} aria-label="Registrar atendimento"><span><Icon n="plus" /></span></button>
        <button className={"tab" + (aba === "previsao" ? " on" : "")} aria-current={aba === "previsao" ? "page" : undefined} onClick={() => irPara("previsao")}><Icon n="trend" />Previsão</button>
        <button className={"tab" + (aba === "relatorios" ? " on" : "")} aria-current={aba === "relatorios" ? "page" : undefined} onClick={() => irPara("relatorios")}><Icon n="chart" />Relatórios</button>
      </nav>

      {pedidoMarcar && <SheetMarcar key={(pedidoMarcar.ev && pedidoMarcar.ev.id) || pedidoMarcar.data + pedidoMarcar.iniMin} pedido={pedidoMarcar} onClose={() => setPedidoMarcar(null)} />}
      {eventoMexer && <SheetEvento ev={eventoMexer} onClose={() => setEventoMexer(null)} onRemarcar={() => { setPedidoMarcar({ modo: "remarcar", ev: eventoMexer, data: eventoMexer.data, iniMin: eventoMexer.iniMin }); setEventoMexer(null); }} />}
      {verAlteracoes && <SheetAlteracoes onClose={() => setVerAlteracoes(false)} />}
      {registrar && <RegistrarSheet servicos={servicos} data={registrar.data} pre={registrar.pre} onClose={() => setRegistrar(null)} onSalvar={(itens) => registrarItens(itens, registrar.data)} />}
      {edicao && <EditarSheet a={edicao.a} comData={edicao.comData} comServico={edicao.comServico} sugestoes={edicao.sugestoes} onClose={() => setEdicao(null)} onSalvar={salvarEdicao} onExcluir={excluirEdicao} />}
    </div>
  );

  return (
    <UI.Provider value={ui}><Novidades.Provider value={!!novidades}><AgendaCtx.Provider value={agendaCtx}>
      {conteudo}
      {toastState && (
        <div className="toast" key={toastState.k} role="status" aria-live="polite">
          <span className={"t-ic" + (toastState.erro ? " err" : "")}><Icon n={toastState.icone || "check"} className="i i-sm" style={{ strokeWidth:3 }} /></span>
          <span className="t-msg">{toastState.msg}</span>
          {toastState.acao && <button onClick={() => { const fn = toastState.acao.fn; setToastState(null); fn(); }}>{toastState.acao.label}</button>}
        </div>
      )}
      {confirmState && <ConfirmSheet {...confirmState} onResposta={responderConfirm} />}
    </AgendaCtx.Provider></Novidades.Provider></UI.Provider>
  );
}
