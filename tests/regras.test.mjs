import { test } from "node:test";
import assert from "node:assert/strict";
import { carregar } from "./extrair.mjs";
const m = await carregar();
const { lerTituloEvento: ler, registroDoEvento: reg } = m;
const SERV = [["alo_sem", 180], ["alo_com", 220], ["man_30", 130], ["emg_pe", 70], ["emg_mao", 70], ["bli_sem", 100], ["bli_com", 140], ["bdg_sem", 120]].map(([id, preco]) => ({ id, nome: id, preco }));
const ev = (id, titulo, inicio, fim) => m.eventoParaItem({ id, summary: titulo, start: { dateTime: inicio }, end: fim ? { dateTime: fim } : undefined }, SERV);
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return m.isoLocal(d); };

test("títulos da agenda: pé soma, mão não soma, regras antigas", () => {
  assert.deepEqual(ler("Carla alongamento e pé").ids, ["alo_sem", "emg_pe"]);
  assert.deepEqual(ler("Dani blindagem e pé").ids, ["bli_sem", "emg_pe"]);
  assert.deepEqual(ler("Bia mão e pé").ids, ["emg_mao", "emg_pe"]);
  assert.deepEqual(ler("Rafa mão blindagem").ids, ["bli_com"]);
  assert.deepEqual(ler("Isa manutenção alongamento").ids, ["man_30"]);
  assert.equal(ler("Nati banho grátis").gratis, true);
  const s1 = ler("Tainara pé 30 pg"); assert.deepEqual([s1.ids[0], s1.sinal, s1.nome], ["emg_pe", 30, "Tainara"]);
});

test("dois eventos da mesma cliente no dia não se escondem", () => {
  const e1 = { id: "e1", data: "2026-12-16", nome: "Jaque", servicos: [{ id: "man_30" }] };
  const e2 = { id: "e2", data: "2026-12-16", nome: "Jaque", servicos: [{ id: "emg_pe" }] };
  const at = [{ id: 1, data: "2026-12-16", cliente: "Jaque", servicoId: "man_30", valor: 100, agendaEventoId: "e1" }];
  assert.ok(reg(e1, at)); assert.equal(reg(e2, at), null);
});

test("conflitos e horários livres", () => {
  const d = dia(1);
  const lista = [ev("a", "Ana alongamento", `${d}T08:00:00`, `${d}T10:00:00`), ev("b", "Bia pé", `${d}T09:30:00`, `${d}T10:30:00`), ev("c", "Carla mão", `${d}T12:00:00`, `${d}T13:00:00`), ev("d", "Duda pé", `${d}T13:00:00`)];
  const r = m.analisarDia(lista);
  assert.equal(r.conflitos.length, 1);
  assert.deepEqual(r.conflitos[0].map(x => x.nome), ["Ana", "Bia"]);
  assert.deepEqual(r.livres.map(l => [l.de, l.ate, l.antesDe]), [[630, 720, "c"]]);   // livre 10:30–12:00
  assert.equal(lista[3].fim, "14:00");                                                // sem fim = 1 hora
  assert.equal(m.analisarDia([lista[2], lista[3]]).conflitos.length, 0);              // colados não é conflito
});

test("telefones", () => {
  assert.equal(m.limparTelefone("(51) 99999-8888"), "5551999998888");
  assert.equal(m.limparTelefone("99999-8888"), "5551999998888");
  assert.equal(m.limparTelefone("+55 51 99999 8888"), "5551999998888");
  assert.equal(m.limparTelefone("051 3564-1234"), "555135641234");
  assert.equal(m.limparTelefone("+1 415 555 2671"), "14155552671");
  assert.equal(m.mostrarTelefone("5551999998888"), "(51) 99999-8888");
});

test("leitura de contatos: vCard do iPhone/Google, vCard antigo e CSV do Google", () => {
  const vcf = ["BEGIN:VCARD", "VERSION:3.0", "N:Souza;Jaque;;;", "FN:Jaque Souza", "item1.TEL;type=CELL;type=pref:+55 51 99999-1111", "END:VCARD",
    "BEGIN:VCARD", "VERSION:2.1", "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;=4A=C3=BA=6C=69=61;;;", "TEL;CELL:51988882222", "END:VCARD",
    "BEGIN:VCARD", "VERSION:3.0", "FN:Sem Telefone", "END:VCARD"].join("\r\n");
  assert.deepEqual(m.lerContatos(vcf), [{ nome: "Jaque Souza", tel: "5551999991111" }, { nome: "Júlia", tel: "5551988882222" }]);
  const csv = 'Name,First Name,Last Name,Phone 1 - Label,Phone 1 - Value\n"Ana Paula, cliente",Ana,Paula,Mobile,(51) 97777-3333 ::: 51 3564-0000\n';
  assert.deepEqual(m.lerContatos(csv).map(c => c.tel), ["5551977773333", "555135640000"]);
});

test("sugestão de contato pelo nome da agenda", () => {
  const contatos = [{ nome: "Jaque Souza", tel: "1" }, { nome: "Jaqueline Cliente", tel: "2" }, { nome: "Ana Paula Unhas", tel: "3" }, { nome: "Ana Maria", tel: "4" }, { nome: "Pedro", tel: "5" }];
  assert.equal(m.sugerirContatos("Jaque", contatos)[0].tel, "1");
  assert.deepEqual(m.sugerirContatos("Ana P", contatos).map(c => c.tel), ["3", "4"]);
  assert.equal(m.sugerirContatos("Carla", contatos).length, 0);
});

test("clientes: junta registros e agenda sem contar duas vezes", () => {
  const ano = m.today().slice(0, 4);
  const d1 = dia(-10), d2 = dia(-3), fut = dia(2);
  if (!d1.startsWith(ano) || !fut.startsWith(ano)) return; // virada de ano: datas caem em anos diferentes
  const atend = [{ id: 1, data: d2, cliente: "Jaque", servicoId: "man_30", servicoNome: "Manutenção", valor: 130, agendaEventoId: "h2" }];
  const hist = [ev("h1", "Jaque alongamento e pé", `${d1}T09:00:00`, `${d1}T11:00:00`), ev("h2", "Jaque manutenção", `${d2}T09:00:00`, `${d2}T10:00:00`),
    ev("h3", "Dentista", `${d1}T15:00:00`, `${d1}T16:00:00`), ev("h4", "Bia mão cortesia", `${d1}T16:00:00`, `${d1}T17:00:00`)];
  const fut1 = [ev("f1", "Jaque pé", `${fut}T10:00:00`, `${fut}T11:00:00`)];
  const cs = m.montarClientes({ atendimentos: atend, itensHist: hist, itensFuturos: fut1, ano });
  const jaque = cs.find(c => c.nome === "Jaque");
  assert.equal(jaque.visitas, 2);
  assert.equal(jaque.gasto, 130 + 180 + 70);     // registro real + estimativa da agenda (alongamento + pé)
  assert.equal(jaque.proximos.length, 1);
  assert.equal(jaque.dias.find(d => d.data === d1).estimado, true);
  assert.equal(cs.some(c => c.nome === "Dentista"), false);   // sem serviço no título não vira cliente
  const bia = cs.find(c => c.nome === "Bia"); assert.equal(bia.visitas, 1); assert.equal(bia.gasto, 0);
});

test("nomes juntados contam como a mesma cliente (e dá para separar)", () => {
  const ano = m.today().slice(0, 4);
  const d1 = dia(-3), d2 = dia(-10);
  if (!d1.startsWith(ano) || !d2.startsWith(ano)) return;
  const ev = (nome, data, i) => ({ id: "j" + i, nome, data, hora: "10:00", servicos: [{ id: "x", nome: "Manutenção", valor: 130 }], valor: 130, semServico: false, gratis: false, titulo: nome });
  const hist = [ev("Jaque", d1, 1), ev("Jaqueline Souza", d2, 2)];
  const separado = m.montarClientes({ atendimentos: [], itensHist: hist, itensFuturos: [], ano });
  assert.equal(separado.length, 2);
  const junto = m.montarClientes({ atendimentos: [], itensHist: hist, itensFuturos: [], ano, juntar: { "jaqueline souza": "jaque" }, nomes: { jaque: "Jaque" } });
  assert.equal(junto.length, 1);
  assert.equal(junto[0].nome, "Jaque"); assert.equal(junto[0].k, "jaque");
  assert.equal(junto[0].visitas, 2); assert.equal(junto[0].gasto, 260);
  // só o nome juntado apareceu no ano: ainda assim mostra o nome principal
  const so = m.montarClientes({ atendimentos: [], itensHist: [hist[1]], itensFuturos: [], ano, juntar: { "jaqueline souza": "jaque" }, nomes: { jaque: "Jaque" } });
  assert.equal(so[0].nome, "Jaque");
});

test("texto do lembrete", () => {
  const e = { nome: "Ana Paula", data: dia(1), hora: "14:00" };
  assert.equal(m.textoLembrete("Oi, {nome}! {dia} às {hora}.", e, 1), "Oi, Ana! amanhã às 14:00.");
});

test("pagamento dividido: confere a soma, reparte entre serviços e soma certo no relatório", () => {
  const lista = m.listaPartes({ PIX: "50", "Cartão": "", Dinheiro: "80,50" });
  assert.deepEqual(lista, [{ forma: "PIX", valor: 50 }, { forma: "Dinheiro", valor: 80.5 }]);
  assert.equal(m.somaPartes(lista), 130.5);
  assert.equal(m.erroDivisao(lista, 130.5), "");
  assert.match(m.erroDivisao(lista, 150), /Faltam/);
  assert.match(m.erroDivisao(lista, 100), /Passou/);
  assert.match(m.erroDivisao(m.listaPartes({ PIX: "130" }), 130), /duas formas/);
  // dois serviços (130 + 90 = 220) pagos com 100 no Pix e 120 em dinheiro
  const itens = [{ valor: 130 }, { valor: 90 }];
  const rep = m.repartirPagamento(itens, [{ forma: "PIX", valor: 100 }, { forma: "Dinheiro", valor: 120 }]);
  const tot = (f) => rep.flat().filter(p => p.forma === f).reduce((s, p) => s + Math.round(p.valor * 100), 0) / 100;
  assert.equal(tot("PIX"), 100); assert.equal(tot("Dinheiro"), 120);                    // nenhum centavo se perde
  rep.forEach((ps, i) => assert.equal(Math.round(ps.reduce((s, p) => s + p.valor, 0) * 100), itens[i].valor * 100));
  // relatório: registro antigo (uma forma só) continua igual; dividido soma sempre o valor inteiro
  assert.deepEqual(m.partesPagamento({ valor: 130, formaPagamento: "PIX" }), [{ forma: "PIX", valor: 130 }]);
  assert.deepEqual(m.partesPagamento({ valor: 130 }), [{ forma: "Não informado", valor: 130 }]);
  const div = m.partesPagamento({ valor: 130, formaPagamento: "Dividido", pagamentos: [{ forma: "PIX", valor: 50 }, { forma: "Dinheiro", valor: 80 }] });
  assert.equal(div.reduce((s, p) => s + p.valor, 0), 130);
  // com sinal de 30 já pago: dividiu só os 100 restantes, mas o relatório conta os 130
  const comSinal = m.partesPagamento({ valor: 130, sinal: 30, formaPagamento: "Dividido", pagamentos: [{ forma: "PIX", valor: 40 }, { forma: "Cartão", valor: 60 }] });
  assert.ok(Math.abs(comSinal.reduce((s, p) => s + p.valor, 0) - 130) < 1e-9);
  assert.equal(m.partesPagamento({ valor: 130, formaPagamento: "Cartão", pagamentos: [] })[0].forma, "Cartão");   // deixou de ser dividido
  assert.match(m.textoPagamento({ formaPagamento: "Dividido", pagamentos: [{ forma: "PIX", valor: 50 }, { forma: "Dinheiro", valor: 80 }] }), /PIX.*50.*\+.*Dinheiro.*80/);
  assert.equal(m.textoPagamento({ formaPagamento: "PIX" }), "PIX");
});

test("pé só cutícula e lixar (sem esmaltação) é a cutilagem do pé, não a esmaltação", () => {
  const ler = (t) => m.lerTituloEvento(t).ids;
  // o caso da Suelen, 28/12
  assert.deepEqual(ler("Suelen mão blindagem e pé só cutícula e lixar sem esmaltação"), ["bli_com", "cut_pe"]);
  assert.equal(m.lerTituloEvento("Suelen mão blindagem e pé só cutícula e lixar sem esmaltação").nome, "Suelen");
  assert.deepEqual(ler("Suelen mão, blindagem e pé só cutícula e lixar sem esmaltação"), ["bli_com", "cut_pe"]);
  assert.deepEqual(ler("Ana pé só cutícula"), ["cut_pe"]);
  assert.deepEqual(ler("Ana pé cutícula e lixamento"), ["cut_pe"]);
  assert.deepEqual(ler("Ana pé sem esmaltação"), ["cut_pe"]);
  assert.deepEqual(ler("Ana mão e pé sem esmaltação"), ["emg_mao", "cut_pe"]);
  assert.deepEqual(ler("Ana cutícula pé"), ["cut_pe"]);
  assert.deepEqual(ler("Ana cut pé"), ["cut_pe"]);
  assert.deepEqual(ler("Ana cutícula mão"), ["cut_mao"]);
  assert.deepEqual(ler("Ana mão só cutícula"), ["cut_mao"]);
  assert.deepEqual(ler("Ana cutícula"), ["cut_mao"]);
  // "sem esmaltação" não vira "com"
  assert.deepEqual(ler("Bia blindagem sem esmaltação"), ["bli_sem"]);
  assert.deepEqual(ler("Bia banho sem esm"), ["bdg_sem"]);
  assert.deepEqual(ler("Bia blindagem com esmaltação"), ["bli_com"]);
  // o que já funcionava continua igual
  assert.deepEqual(ler("Jaque manutenção e pé"), ["man_30", "emg_pe"]);
  assert.deepEqual(ler("Lu mão e pé"), ["emg_mao", "emg_pe"]);
  assert.deepEqual(ler("Isa mão blindagem"), ["bli_com"]);
  assert.deepEqual(ler("Duda blindagem e pé"), ["bli_sem", "emg_pe"]);
  assert.deepEqual(ler("Ana alongamento e pé"), ["alo_sem", "emg_pe"]);
  assert.deepEqual(ler("Luiza banho"), ["bdg_sem"]);
});
