// Marcar, remarcar e desmarcar: a função só pode dizer "ok" depois de conferir no Google.
import test from "node:test";
import assert from "node:assert/strict";
import { agendaDireta } from "../netlify/functions/agenda.mjs";
import { googleFalso } from "./google-falso.mjs";

const amanha = (h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(h, m, 0, 0); return d.toISOString(); };
const ev = (id, nome, h1, h2) => ({ id, summary: nome, start: { dateTime: amanha(h1) }, end: { dateTime: amanha(h2) } });
const vivos = (g) => [...g.banco.values()].filter(e => e.status !== "cancelled");

test("marca num horário livre e confere lendo de volta", async () => {
  const g = googleFalso({ eventos: [ev("aaaaa1", "Ana alongamento", 8, 10)] });
  const [st, r] = await agendaDireta({ acao: "criar", id: "sv0001a", titulo: "Jaque manutenção e pé", inicio: amanha(10), fim: amanha(11, 30) }, g.api);
  assert.equal(st, 200); assert.equal(r.ok, true); assert.equal(r.evento.titulo, "Jaque manutenção e pé");
  assert.equal(vivos(g).length, 2);
  assert.equal(g.chamadas.at(-1), "GET /events/sv0001a");   // a última coisa é a conferência
});

test("horário ocupado: não grava e diz com quem bate", async () => {
  const g = googleFalso({ eventos: [ev("aaaaa1", "Ana alongamento", 8, 10)] });
  const [st, r] = await agendaDireta({ acao: "criar", id: "sv0002a", titulo: "Bia mão", inicio: amanha(9, 30), fim: amanha(10, 30) }, g.api);
  assert.equal(st, 409); assert.equal(r.erro, "ocupado"); assert.equal(r.com[0].titulo, "Ana alongamento");
  assert.equal(vivos(g).length, 1);
  assert.ok(!g.chamadas.includes("POST /events"));
  // encostado (termina quando a outra começa) não é conflito
  const [st2] = await agendaDireta({ acao: "criar", id: "sv0003a", titulo: "Bia mão", inicio: amanha(10), fim: amanha(11) }, g.api);
  assert.equal(st2, 200);
  // a Val pode insistir de propósito
  const [st3] = await agendaDireta({ acao: "criar", id: "sv0004a", titulo: "Encaixe", inicio: amanha(9), fim: amanha(9, 30), forcar: true }, g.api);
  assert.equal(st3, 200);
});

test("repetir o mesmo pedido nunca duplica", async () => {
  const g = googleFalso();
  const pedido = { acao: "criar", id: "sv0005a", titulo: "Duda blindagem", inicio: amanha(14), fim: amanha(15) };
  await agendaDireta(pedido, g.api);
  const [st, r] = await agendaDireta(pedido, g.api);
  assert.equal(st, 200); assert.equal(r.repetido, true);
  assert.equal(vivos(g).length, 1);
});

test("se o Google falhar, nunca responde ok", async () => {
  const g = googleFalso();
  const pedido = { acao: "criar", id: "sv0006a", titulo: "Lu banho", inicio: amanha(14), fim: amanha(15) };
  g.falharQuando((m) => (m === "POST" ? 500 : null));
  let [st, r] = await agendaDireta(pedido, g.api);
  assert.equal(st, 502); assert.equal(r.erro, "nao-gravou"); assert.equal(vivos(g).length, 0);
  g.falharQuando(() => "erro");                                   // sem rede até o Google
  [st, r] = await agendaDireta(pedido, g.api);
  assert.equal(st, 502); assert.notEqual(r.ok, true);
  // gravou mas a conferência falhou: avisa que não confirmou (o app manda conferir a agenda)
  let posts = 0;
  g.falharQuando((m, c) => { if (m === "POST") posts++; return m === "GET" && c.startsWith("/events/") && posts > 0 ? 500 : null; });
  [st, r] = await agendaDireta(pedido, g.api);
  assert.equal(st, 502); assert.equal(r.erro, "nao-confirmado");
  g.falharQuando(null);
  [st, r] = await agendaDireta(pedido, g.api);                     // tentar de novo: acha o que já foi gravado, sem duplicar
  assert.equal(st, 200); assert.equal(vivos(g).length, 1);
});

test("pedidos inválidos são recusados", async () => {
  const g = googleFalso();
  for (const p of [
    { acao: "criar", id: "sv0007a", titulo: "", inicio: amanha(14), fim: amanha(15) },
    { acao: "criar", id: "sv0007a", titulo: "X", inicio: amanha(15), fim: amanha(14) },
    { acao: "criar", id: "ID RUIM", titulo: "X", inicio: amanha(14), fim: amanha(15) },
    { acao: "criar", id: "sv0007a", titulo: "X", inicio: "ontem", fim: amanha(15) },
  ]) { const [st] = await agendaDireta(p, g.api); assert.equal(st, 400); }
  assert.equal(vivos(g).length, 0);
});

test("remarcar: confere conflito, não bate nela mesma e respeita mudança feita no Google", async () => {
  const g = googleFalso({ eventos: [ev("aaaaa1", "Ana alongamento", 8, 10), ev("bbbbb1", "Bia mão", 10, 11)] });
  let [st, r] = await agendaDireta({ acao: "mover", id: "bbbbb1", inicio: amanha(9), fim: amanha(10) }, g.api);
  assert.equal(st, 409); assert.equal(r.erro, "ocupado");
  [st, r] = await agendaDireta({ acao: "mover", id: "bbbbb1", inicio: amanha(10, 30), fim: amanha(11, 30), etag: '"1"' }, g.api);   // sobrepõe só o próprio horário antigo
  assert.equal(st, 200); assert.equal(new Date(r.evento.inicio).getTime(), new Date(amanha(10, 30)).getTime());
  [st, r] = await agendaDireta({ acao: "mover", id: "bbbbb1", inicio: amanha(13), fim: amanha(14), etag: '"1"' }, g.api);            // etag velho: mudou no Google
  assert.equal(st, 409); assert.equal(r.erro, "mudou");
  [st, r] = await agendaDireta({ acao: "mover", id: "naoexiste", inicio: amanha(13), fim: amanha(14) }, g.api);
  assert.equal(st, 404);
});

test("desmarcar: devolve o que foi removido (para desfazer) e confere que sumiu", async () => {
  const g = googleFalso({ eventos: [ev("aaaaa1", "Ana alongamento", 8, 10)] });
  let [st, r] = await agendaDireta({ acao: "apagar", id: "aaaaa1" }, g.api);
  assert.equal(st, 200); assert.equal(r.removido.titulo, "Ana alongamento"); assert.equal(vivos(g).length, 0);
  [st, r] = await agendaDireta({ acao: "apagar", id: "aaaaa1" }, g.api);
  assert.equal(st, 404); assert.equal(r.erro, "nao-existe");
  const g2 = googleFalso({ eventos: [ev("ccccc1", "Carla pé", 13, 14)] });
  g2.falharQuando((m) => (m === "DELETE" ? 500 : null));
  [st, r] = await agendaDireta({ acao: "apagar", id: "ccccc1" }, g2.api);
  assert.equal(st, 502); assert.equal(vivos(g2).length, 1);
});

test("listar e status dizem se dá para escrever", async () => {
  const g = googleFalso({ papel: "reader", eventos: [ev("aaaaa1", "Ana", 8, 10)] });
  let [st, r] = await agendaDireta({ acao: "listar", de: amanha(0), ate: amanha(23) }, g.api);
  assert.equal(st, 200); assert.equal(r.items.length, 1); assert.equal(r.escrita, false); assert.equal(r.fonte, "google");
  [st, r] = await agendaDireta({ acao: "status" }, googleFalso({ papel: "writer" }).api);
  assert.equal(r.escrita, true);
  const fora = googleFalso(); fora.falharQuando(() => 404);
  [st, r] = await agendaDireta({ acao: "status" }, fora.api);
  assert.equal(r.erro, "agenda-nao-compartilhada");
});
