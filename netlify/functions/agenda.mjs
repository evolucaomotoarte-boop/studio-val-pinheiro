// Lê a agenda da Val pelo "endereço secreto no formato iCal" do Google Agenda.
// Assim o app não precisa pedir permissão ao Google a cada hora.
// Só responde para quem estiver logado no app com uma conta permitida.
import ical from "node-ical";
import { createRemoteJWKSet, jwtVerify, SignJWT, importPKCS8 } from "jose";

const PROJETO = "studio-val-pinheiro";
const CHAVES_FIREBASE = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
const PERMITIDOS = (process.env.AGENDA_EMAILS || "marlonvalquiria20@gmail.com,lbhome20@gmail.com")
  .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);

const responder = (status, corpo) => new Response(JSON.stringify(corpo), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

const texto = (v) => (v && typeof v === "object" && "val" in v ? String(v.val) : String(v ?? ""));
const compacto = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// Converte o .ics no mesmo formato que a API do Google devolve ({ id, summary, start:{dateTime|date}, end })
export function eventosDoIcs(ics, de, ate) {
  const dados = ical.sync.parseICS(ics);
  const itens = [];
  for (const ev of Object.values(dados)) {
    if (!ev || ev.type !== "VEVENT" || ev.recurrenceid) continue; // alterações de repetição entram pela série
    if (String(ev.status || "").toUpperCase() === "CANCELLED") continue;
    let ocorrencias;
    try { ocorrencias = ical.expandRecurringEvent(ev, { from: de, to: ate }); } catch { continue; }
    const base = String(ev.uid || "").replace(/@google\.com$/, "");
    for (const o of ocorrencias) {
      if (o.event && String(o.event.status || "").toUpperCase() === "CANCELLED") continue;
      itens.push({
        id: ev.rrule ? `${base}_${compacto(o.start)}` : base,
        status: "confirmed",
        summary: texto(o.summary ?? ev.summary),
        start: o.isFullDay ? { date: o.start.toISOString().slice(0, 10) } : { dateTime: o.start.toISOString() },
        ...(!o.isFullDay && o.end ? { end: { dateTime: o.end.toISOString() } } : {}),
      });
    }
  }
  return itens.sort((a, b) => String(a.start.dateTime || a.start.date).localeCompare(String(b.start.dateTime || b.start.date)));
}

// ══════════════════════════════════════════════════════════════════════════════
// CONEXÃO DIRETA COM O GOOGLE AGENDA (ler na hora, marcar, remarcar e desmarcar)
// Usa uma conta de serviço: a Val compartilha a agenda dela com o e-mail dessa conta.
// A chave fica só na variável GOOGLE_SA_KEY do Netlify, nunca no repositório.
// Regra de ouro: só responde "ok" depois de ler de volta no Google o que foi gravado.
// ══════════════════════════════════════════════════════════════════════════════
const FUSO = "America/Sao_Paulo";
const AGENDAS = (process.env.AGENDA_IDS || "lbhome20@gmail.com").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
const API = "https://www.googleapis.com/calendar/v3/calendars/";
let acessoGoogle = null; // { token, ate }

function contaDeServico() {
  const bruto = (process.env.GOOGLE_SA_KEY || "").trim();
  if (!bruto) return null;
  try {
    const j = JSON.parse(bruto.startsWith("{") ? bruto : Buffer.from(bruto, "base64").toString("utf8"));
    return j.client_email && j.private_key ? j : null;
  } catch { return null; }
}
async function tokenGoogle(conta) {
  if (acessoGoogle && acessoGoogle.ate > Date.now() + 60000) return acessoGoogle.token;
  const agora = Math.floor(Date.now() / 1000);
  const chave = await importPKCS8(conta.private_key, "RS256");
  const jwt = await new SignJWT({ scope: "https://www.googleapis.com/auth/calendar.events" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" }).setIssuer(conta.client_email).setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(agora).setExpirationTime(agora + 3000).sign(chave);
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.access_token) throw new Error("token");
  acessoGoogle = { token: j.access_token, ate: Date.now() + (Number(j.expires_in) || 3000) * 1000 };
  return acessoGoogle.token;
}
// api(metodo, caminho, corpo, cabecalhos) → { status, json }
function apiGoogle(conta, agendaId) {
  return async (metodo, caminho, corpo, cabecalhos) => {
    const token = await tokenGoogle(conta);
    const r = await fetch(API + encodeURIComponent(agendaId) + caminho, {
      method: metodo, headers: { Authorization: `Bearer ${token}`, ...(corpo ? { "Content-Type": "application/json" } : {}), ...(cabecalhos || {}) },
      body: corpo ? JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(12000),
    });
    let json = null; try { json = await r.json(); } catch {}
    return { status: r.status, json };
  };
}

const enc = encodeURIComponent;
const resumo = (e) => ({ id: e.id, titulo: e.summary || "(sem título)", inicio: e.start && e.start.dateTime, fim: e.end && e.end.dateTime, etag: e.etag });
const idValido = (id) => typeof id === "string" && /^[a-v0-9]{5,64}$/.test(id);   // formato que o Google aceita para id escolhido por nós
const podeEscrever = (papel) => papel === "writer" || papel === "owner";

// Quem já ocupa o intervalo (eventos com hora, não cancelados e marcados como "ocupado")
async function ocupados(api, ini, fim, ignorarId) {
  const r = await api("GET", `/events?singleEvents=true&orderBy=startTime&maxResults=50&timeMin=${enc(ini.toISOString())}&timeMax=${enc(fim.toISOString())}`);
  if (r.status !== 200 || !r.json) throw new Error("leitura");
  return (r.json.items || []).filter(e => e.status !== "cancelled" && e.transparency !== "transparent" && e.id !== ignorarId
    && e.start && e.start.dateTime && e.end && e.end.dateTime && new Date(e.start.dateTime) < fim && ini < new Date(e.end.dateTime));
}
function intervalo(corpo) {
  const ini = new Date(corpo.inicio), fim = new Date(corpo.fim);
  if (isNaN(ini) || isNaN(fim) || fim <= ini || fim - ini > 12 * 36e5 || fim - ini < 10 * 60000) return null;
  if (Math.abs(ini - Date.now()) > 400 * 864e5) return null;
  return [ini, fim];
}
const horario = (ini, fim) => ({ start: { dateTime: ini.toISOString(), timeZone: FUSO }, end: { dateTime: fim.toISOString(), timeZone: FUSO } });
const mesmoInstante = (a, b) => a && b && new Date(a).getTime() === new Date(b).getTime();

// Toda a lógica, sem rede: recebe a "api" pronta (a de verdade ou uma de teste)
export async function agendaDireta(corpo, api) {
  const acao = corpo.acao || "listar";
  try {
    if (acao === "status") {
      const r = await api("GET", `/events?maxResults=1&singleEvents=true&timeMin=${enc(new Date().toISOString())}`);
      if (r.status === 404 || r.status === 403) return [404, { erro: "agenda-nao-compartilhada" }];
      if (r.status !== 200) return [502, { erro: "google-indisponivel" }];
      return [200, { ok: true, escrita: podeEscrever(r.json.accessRole) }];
    }
    if (acao === "listar") {
      const de = new Date(corpo.de), ate = new Date(corpo.ate);
      if (isNaN(de) || isNaN(ate) || ate - de > 400 * 864e5) return [400, { erro: "periodo" }];
      const items = []; let pagina = "", papel = "";
      for (let i = 0; i < 10; i++) {
        const r = await api("GET", `/events?singleEvents=true&orderBy=startTime&maxResults=2500&timeMin=${enc(de.toISOString())}&timeMax=${enc(ate.toISOString())}${pagina ? "&pageToken=" + enc(pagina) : ""}`);
        if (r.status === 404 || r.status === 403) return [404, { erro: "agenda-nao-compartilhada" }];
        if (r.status !== 200 || !r.json) return [502, { erro: "google-indisponivel" }];
        papel = r.json.accessRole || papel;
        for (const e of r.json.items || []) if (e.status !== "cancelled") items.push({ id: e.id, status: e.status, summary: e.summary || "", start: e.start, end: e.end, etag: e.etag });
        pagina = r.json.nextPageToken || ""; if (!pagina) break;
      }
      return [200, { items, fonte: "google", escrita: podeEscrever(papel), lidoEm: new Date().toISOString() }];
    }
    if (acao === "criar") {
      const titulo = String(corpo.titulo || "").replace(/\s+/g, " ").trim();
      const iv = intervalo(corpo);
      if (!titulo || titulo.length > 200 || !iv || !idValido(corpo.id)) return [400, { erro: "pedido" }];
      const [ini, fim] = iv;
      // Repetição do mesmo pedido (ex.: a internet caiu na volta): se já foi gravado, só confirma. Nunca duplica.
      const ja = await api("GET", `/events/${enc(corpo.id)}`);
      if (ja.status === 200 && ja.json && ja.json.status !== "cancelled") return [200, { ok: true, evento: resumo(ja.json), repetido: true }];
      if (!corpo.forcar) {
        const oc = await ocupados(api, ini, fim);
        if (oc.length) return [409, { erro: "ocupado", com: oc.map(resumo) }];
      }
      const g = await api("POST", "/events", { id: corpo.id, summary: titulo, ...horario(ini, fim) });
      if (g.status !== 200 && g.status !== 409) return [502, { erro: "nao-gravou" }];
      const v = await api("GET", `/events/${enc(corpo.id)}`);
      if (v.status !== 200 || !v.json || v.json.status === "cancelled" || v.json.summary !== titulo || !mesmoInstante(v.json.start && v.json.start.dateTime, ini)) return [502, { erro: "nao-confirmado" }];
      return [200, { ok: true, evento: resumo(v.json) }];
    }
    if (acao === "mover") {
      const iv = intervalo(corpo);
      const titulo = corpo.titulo == null ? null : String(corpo.titulo).replace(/\s+/g, " ").trim();
      if (!iv || !corpo.id || (titulo !== null && (!titulo || titulo.length > 200))) return [400, { erro: "pedido" }];
      const [ini, fim] = iv;
      if (!corpo.forcar) {
        const oc = await ocupados(api, ini, fim, corpo.id);
        if (oc.length) return [409, { erro: "ocupado", com: oc.map(resumo) }];
      }
      const g = await api("PATCH", `/events/${enc(corpo.id)}`, { ...(titulo ? { summary: titulo } : {}), ...horario(ini, fim) }, corpo.etag ? { "If-Match": corpo.etag } : null);
      if (g.status === 412) return [409, { erro: "mudou" }];           // alguém alterou esse horário no Google depois da última leitura
      if (g.status === 404 || g.status === 410) return [404, { erro: "nao-existe" }];
      if (g.status !== 200) return [502, { erro: "nao-gravou" }];
      const v = await api("GET", `/events/${enc(corpo.id)}`);
      if (v.status !== 200 || !v.json || !mesmoInstante(v.json.start && v.json.start.dateTime, ini) || !mesmoInstante(v.json.end && v.json.end.dateTime, fim)) return [502, { erro: "nao-confirmado" }];
      return [200, { ok: true, evento: resumo(v.json) }];
    }
    if (acao === "apagar") {
      if (!corpo.id) return [400, { erro: "pedido" }];
      const antes = await api("GET", `/events/${enc(corpo.id)}`);
      if (antes.status === 404 || antes.status === 410 || (antes.status === 200 && antes.json.status === "cancelled")) return [404, { erro: "nao-existe" }];
      if (antes.status !== 200) return [502, { erro: "google-indisponivel" }];
      const g = await api("DELETE", `/events/${enc(corpo.id)}`);
      if (g.status !== 204 && g.status !== 200 && g.status !== 410) return [502, { erro: "nao-gravou" }];
      const v = await api("GET", `/events/${enc(corpo.id)}`);
      const sumiu = v.status === 404 || v.status === 410 || (v.status === 200 && v.json && v.json.status === "cancelled");
      if (!sumiu) return [502, { erro: "nao-confirmado" }];
      return [200, { ok: true, removido: resumo(antes.json) }];
    }
    return [400, { erro: "pedido" }];
  } catch {
    return [502, { erro: "google-indisponivel" }];
  }
}

export default async (req) => {
  if (req.method !== "POST") return responder(405, { erro: "metodo" });

  // 1. Confere o login do app (token do Firebase)
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  let email = "";
  try {
    const { payload } = await jwtVerify(token, CHAVES_FIREBASE, { issuer: `https://securetoken.google.com/${PROJETO}`, audience: PROJETO });
    email = String(payload.email || "").toLowerCase();
    if (!payload.email_verified) return responder(403, { erro: "sem-permissao" });
  } catch {
    return responder(401, { erro: "login" });
  }
  if (!PERMITIDOS.includes(email)) return responder(403, { erro: "sem-permissao" });

  // 2. Só aceita endereços de agenda do próprio Google
  let corpo;
  try { corpo = await req.json(); } catch { return responder(400, { erro: "pedido" }); }

  // 2a. Conexão direta (só quando pedida): ler na hora e gravar no Google Agenda
  if (corpo.direta || (corpo.acao && corpo.acao !== "listar")) {
    const conta = contaDeServico();
    if (!conta) return responder(501, { erro: "sem-conexao-direta" });
    const agendaId = String(corpo.agendaId || AGENDAS[0]).trim().toLowerCase();
    if (!AGENDAS.includes(agendaId)) return responder(403, { erro: "sem-permissao" });
    const [status, resposta] = await agendaDireta(corpo, apiGoogle(conta, agendaId));
    return responder(status, resposta);
  }

  let url;
  try { url = new URL(String(corpo.icsUrl || "").trim()); } catch { return responder(400, { erro: "endereco-invalido" }); }
  if (url.protocol !== "https:" || url.hostname !== "calendar.google.com" || !url.pathname.startsWith("/calendar/ical/") || !url.pathname.endsWith(".ics")) {
    return responder(400, { erro: "endereco-invalido" });
  }
  const de = new Date(corpo.de), ate = new Date(corpo.ate);
  if (isNaN(de) || isNaN(ate) || ate - de > 400 * 864e5) return responder(400, { erro: "periodo" });

  // 3. Busca e converte
  let r;
  try { r = await fetch(url, { headers: { "User-Agent": "StudioVal/2.0" } }); } catch { return responder(502, { erro: "google-indisponivel" }); }
  if (r.status === 404 || r.status === 403) return responder(404, { erro: "nao-encontrada" });
  if (!r.ok) return responder(502, { erro: "google-indisponivel" });
  const ics = await r.text();
  if (!ics.includes("BEGIN:VCALENDAR")) return responder(404, { erro: "nao-encontrada" });
  try {
    return responder(200, { items: eventosDoIcs(ics, de, ate) });
  } catch {
    return responder(500, { erro: "leitura" });
  }
};

export const config = { path: "/api/agenda" };
