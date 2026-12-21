// Lê a agenda da Val pelo "endereço secreto no formato iCal" do Google Agenda.
// Assim o app não precisa pedir permissão ao Google a cada hora.
// Só responde para quem estiver logado no app com uma conta permitida.
import ical from "node-ical";
import { createRemoteJWKSet, jwtVerify } from "jose";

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
