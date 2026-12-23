# Teste de tela do app da Val com Firebase e agenda de mentira. Uso: python3 tests/telas.py http://localhost:5210 /tmp/telas-val
import re, sys, json, os, random, datetime
from playwright.sync_api import sync_playwright, expect

URL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
AQUI = os.path.dirname(os.path.abspath(__file__))
hoje = datetime.date.today()
def iso(d, h, m=0):
    return datetime.datetime(d.year, d.month, d.day, h, m).astimezone(datetime.timezone.utc).isoformat().replace("+00:00", "Z")
def ev(uid, d, h1, m1, h2, m2, titulo):
    return {"id": uid, "status": "confirmed", "summary": titulo, "start": {"dateTime": iso(d, h1, m1)}, "end": {"dateTime": iso(d, h2, m2)}}
am, dp = hoje + datetime.timedelta(days=1), hoje + datetime.timedelta(days=2)
ATUAIS = [
    ev("t1", hoje, 9, 0, 10, 0, "Jaque manutenção"), ev("t2", hoje, 14, 0, 15, 0, "Lu banho"),
    ev("a1", am, 8, 0, 10, 0, "Ana alongamento e pé"), ev("a2", am, 9, 30, 10, 30, "Bia manutenção"),
    ev("a3", am, 13, 0, 14, 30, "Carla mão e pé 30 pg"), ev("a4", am, 14, 30, 15, 30, "Duda blindagem"), ev("a5", am, 17, 0, 18, 0, "Dentista"),
    ev("d1", dp, 10, 0, 11, 0, "Tainara pé"), ev("d2", dp, 11, 0, 12, 0, "Isa banho com"),
]
# Histórico do ano: clientes fictícias com frequências diferentes
random.seed(7)
NOMES = ["Jaque", "Ana", "Bia", "Carla", "Duda", "Tainara", "Isa", "Lu", "Rafa", "Mel", "Nati", "Dani", "Paula", "Sofia", "Lia", "Cris", "Fê", "Gabi", "Helo", "Ivone", "Júlia", "Kelly", "Lara", "Mari", "Nina", "Gi", "Jaqueline"]
SERVS = ["manutenção", "alongamento", "mão e pé", "pé", "banho", "blindagem", "alongamento e pé", "mão", "banho com", "manutenção e pé"]
HIST = []
ini_ano = datetime.date(hoje.year, 1, 1)
for i, nome in enumerate(NOMES):
    vezes = max(1, int(26 / (1 + i * 0.35)) + random.randint(-2, 2))
    serv = random.choice(SERVS)
    for v in range(vezes):
        d = ini_ano + datetime.timedelta(days=random.randint(0, max(1, (hoje - ini_ano).days - 1)))
        h = random.choice([8, 9, 10, 13, 14, 15, 16])
        HIST.append(ev(f"h{i}_{v}", d, h, 0, h + 1, 0, f"{nome} {serv if random.random() < .8 else random.choice(SERVS)}"))
HIST += [ev("hx1", hoje - datetime.timedelta(days=40), 15, 0, 16, 0, "Dentista"), ev("hx2", hoje - datetime.timedelta(days=12), 12, 0, 13, 0, "Almoço mãe")]
ATEND = [
    {"id": 1, "data": (hoje - datetime.timedelta(days=5)).isoformat(), "servicoId": "man_30", "servicoNome": "Manutenção (até 30 dias)", "valor": 130, "cliente": "Jaque", "obs": "", "categoria": "Alongamento", "formaPagamento": "PIX"},
    {"id": 2, "data": (hoje - datetime.timedelta(days=5)).isoformat(), "servicoId": "emg_pe", "servicoNome": "Esmaltação em gel – pé", "valor": 70, "cliente": "Jaque", "obs": "", "categoria": "Esmaltação", "formaPagamento": "PIX"},
    {"id": 3, "data": (hoje - datetime.timedelta(days=2)).isoformat(), "servicoId": "alo_sem", "servicoNome": "Alongamento em gel", "valor": 200, "cliente": "Ana", "obs": "", "categoria": "Alongamento", "formaPagamento": "Cartão"},
]
BANCO = {
    "atendimentos": {"lista": ATEND},
    "config": {"meta": 9000, "agendaId": "lbhome20@gmail.com", "ignorar": ["dança", "notas fiscais"], "icsUrl": "https://calendar.google.com/calendar/ical/teste%40gmail.com/private-000/basic.ics"},
    "clientes": {"lista": [{"k": "ana", "nome": "Ana", "tel": "5551999990001"}, {"k": "carla", "nome": "Carla", "tel": "5551999990002"}, {"k": "tainara", "nome": "Tainara", "tel": "5551999990003"}], "lembretes": {}, "msg": ""},
}
VCF = "\r\n".join(sum([["BEGIN:VCARD", "VERSION:3.0", f"FN:{n}", f"TEL;type=CELL:{t}", "END:VCARD"] for n, t in [
    ("Bia Manicure Cliente", "+55 51 98888-1001"), ("Duda Oliveira", "(51) 98888-1002"), ("Jaque Souza", "51988881003"), ("Jaqueline Prima", "51988881004"),
    ("Isa Unhas", "51988881005"), ("Lu Vizinha", "51988881006"), ("Luciana Trabalho", "51988881007"), ("Pedro Encanador", "51988881008"), ("GKSD cliente unha", "51988881009")]], []))
open(f"{OUT}/contatos.vcf", "w").write(VCF)
pedidos = []
# Google Agenda de mentira para a conexão direta (marcar, remarcar, desmarcar)
ESTADO = {"direta": False, "falhar": 0, "cal": {}}
def dt(s): return datetime.datetime.fromisoformat(s.replace("Z", "+00:00"))
def res(e): return {"id": e["id"], "titulo": e["summary"], "inicio": e["start"]["dateTime"], "fim": e["end"]["dateTime"], "etag": e.get("etag")}
def vivos(): return [e for e in ESTADO["cal"].values() if e["status"] != "cancelled"]
def direta(route, corpo):
    def resp(st, j): route.fulfill(status=st, content_type="application/json", body=json.dumps(j))
    if not ESTADO["direta"]: return resp(501, {"erro": "sem-conexao-direta"})
    acao, cal = corpo.get("acao") or "listar", ESTADO["cal"]
    if acao == "listar":
        de = dt(corpo["de"]).astimezone()
        itens = HIST if (de.month == 1 and de.day == 1) else sorted(vivos(), key=lambda e: e["start"]["dateTime"])
        return resp(200, {"items": itens, "fonte": "google", "escrita": True})
    if ESTADO["falhar"] > 0:
        ESTADO["falhar"] -= 1
        return resp(502, {"erro": "nao-gravou"})
    if acao in ("criar", "mover"):
        ini, fim = dt(corpo["inicio"]), dt(corpo["fim"])
        oc = [e for e in vivos() if e["id"] != corpo["id"] and dt(e["start"]["dateTime"]) < fim and ini < dt(e["end"]["dateTime"])]
        if acao == "criar" and corpo["id"] in cal and cal[corpo["id"]]["status"] != "cancelled": return resp(200, {"ok": True, "evento": res(cal[corpo["id"]]), "repetido": True})
        if oc and not corpo.get("forcar"): return resp(409, {"erro": "ocupado", "com": [res(e) for e in oc]})
        if acao == "criar": cal[corpo["id"]] = {"id": corpo["id"], "status": "confirmed", "etag": '"1"', "summary": corpo["titulo"], "start": {"dateTime": corpo["inicio"]}, "end": {"dateTime": corpo["fim"]}}
        else:
            e = cal.get(corpo["id"])
            if not e or e["status"] == "cancelled": return resp(404, {"erro": "nao-existe"})
            if corpo.get("etag") and corpo["etag"] != e["etag"]: return resp(409, {"erro": "mudou"})
            e.update({"start": {"dateTime": corpo["inicio"]}, "end": {"dateTime": corpo["fim"]}, "etag": '"%d"' % (int(e["etag"].strip('"')) + 1)})
            if corpo.get("titulo"): e["summary"] = corpo["titulo"]
        return resp(200, {"ok": True, "evento": res(cal[corpo["id"]])})
    if acao == "apagar":
        e = cal.get(corpo["id"])
        if not e or e["status"] == "cancelled": return resp(404, {"erro": "nao-existe"})
        e["status"] = "cancelled"
        return resp(200, {"ok": True, "removido": res(e)})
    return resp(400, {"erro": "pedido"})
def agenda(route):
    corpo = json.loads(route.request.post_data)
    if corpo.get("direta") or (corpo.get("acao") or "listar") != "listar": return direta(route, corpo)
    pedidos.append(corpo["de"][:10])
    de = datetime.datetime.fromisoformat(corpo["de"].replace("Z", "+00:00")).astimezone()
    historico = de.month == 1 and de.day == 1
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"items": HIST if historico else ATUAIS}))
def gstatic(route):
    if "firebase-app-compat" in route.request.url: route.fulfill(status=200, content_type="application/javascript", path=f"{AQUI}/firebase-falso.js")
    else: route.fulfill(status=200, content_type="application/javascript", body="")
def foto(page, nome): page.screenshot(path=f"{OUT}/{nome}.png")

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="pt-BR", timezone_id="America/Sao_Paulo")
    ctx.add_init_script(f"window.__db = {json.dumps(BANCO)};")
    ctx.route("**/api/agenda", agenda)
    ctx.route("https://www.gstatic.com/**", gstatic)
    ctx.route("https://wa.me/**", lambda r: r.fulfill(status=200, content_type="text/html", body="ok"))
    whats = []
    ctx.on("page", lambda pg: whats.append(pg.url) or pg.close()) if False else None
    page = ctx.new_page()
    erros = []
    page.on("pageerror", lambda e: erros.append(str(e)))
    page.goto(URL)

    # ── Chave desligada (como vai estar no celular da Val): nada novo aparece ──
    expect(page.get_by_text("Registrar atendimento", exact=True)).to_be_visible(timeout=15000)
    page.wait_for_timeout(1500)
    ini = page.locator("main").inner_text()
    for novo in ["Lembretes", "Clientes\n", "horários batendo", "Histórico, telefones"]:
        assert novo not in ini, f"'{novo}' apareceu com a chave desligada"
    foto(page, "0-inicio-desligado")
    page.get_by_role("button", name="Agenda", exact=True).click()
    am = hoje + datetime.timedelta(days=1)
    page.locator("button", has_text=re.compile(rf"^\s*(seg|ter|qua|qui|sex|s[áa]b|dom)\s*{am.day}\s*$", re.I)).first.click()
    expect(page.get_by_label("Clientes do dia")).to_contain_text("Bia")
    page.wait_for_timeout(500)
    ag = page.locator("main").inner_text()
    assert "Horários batendo" not in ag and "Livre até" not in ag, ag[:400]
    assert page.locator(".time i").count() == 0
    foto(page, "0-agenda-desligado")
    assert "clientes" not in page.evaluate("window.__gravacoes"), "com a chave desligada o app não grava nada de clientes"
    # liga a chave em Ajustes (só neste aparelho)
    page.get_by_role("button", name="Início").click()
    page.get_by_role("button", name="Ajustes").click()
    chave = page.get_by_role("switch", name="Novidades em teste")
    chave.scroll_into_view_if_needed()
    assert chave.get_attribute("aria-checked") == "false"
    foto(page, "0-ajustes-chave")
    chave.click()
    assert chave.get_attribute("aria-checked") == "true"
    assert page.evaluate("localStorage.getItem('vp_novidades')") == "true"
    page.goto(URL)

    # ── Início: conflito, atalho Clientes e lembretes ──
    expect(page.get_by_role("heading", name="Lembretes")).to_be_visible(timeout=15000)
    alerta = page.get_by_role("alert").first
    expect(alerta).to_contain_text("Ana (08:00–10:00) e Bia (09:30)")
    page.get_by_role("heading", name="Lembretes").scroll_into_view_if_needed()
    page.evaluate("window.scrollBy(0, -330)")
    foto(page, "1-inicio")
    cartao = page.get_by_label("Lembretes de WhatsApp")
    linha_ana = cartao.locator(".row", has_text="Ana")
    href = linha_ana.get_by_role("link", name="Lembrar").get_attribute("href")
    assert href.startswith("https://wa.me/5551999990001?text=") and "amanh%C3%A3" in href and "08%3A00" in href, href
    with ctx.expect_page() as nova:
        linha_ana.get_by_role("link", name="Lembrar").click()
    nova.value.close()
    expect(linha_ana).to_contain_text("Lembrete enviado")
    assert "Dentista" not in cartao.inner_text()
    expect(cartao.locator(".row", has_text="Bia").get_by_role("button", name="Pôr telefone")).to_be_visible()
    cartao.get_by_role("tab", name="Depois de amanhã").click()
    expect(cartao.locator(".row", has_text="Tainara")).to_be_visible()
    cartao.get_by_role("tab", name="Amanhã · 4").click()

    # ── Agenda no dia do conflito: aviso + horário livre ──
    alerta.get_by_role("button", name="Ver dia").click()
    expect(page.get_by_text("Horários batendo:")).to_be_visible()
    expect(page.locator(".row.livre").first).to_contain_text("Livre até 13:00")
    foto(page, "2-agenda-conflito")

    # ── Clientes: ranking do ano ──
    page.get_by_role("button", name="Início").click()
    page.get_by_role("button", name="Clientes Histórico").click()
    expect(page.get_by_label("Lista de clientes").locator(".row").first).to_be_visible(timeout=10000)
    page.wait_for_timeout(400)
    txt = page.locator("main").inner_text()
    assert "Dentista" not in txt and "Almoço" not in txt, "compromisso pessoal não pode virar cliente"
    assert f"{hoje.year}-01-01" in pedidos, pedidos
    foto(page, "3-clientes")
    page.get_by_role("tab", name="Mais gastaram").click()
    page.get_by_label("Buscar cliente").fill("jaq")
    expect(page.get_by_label("Lista de clientes").locator(".row")).to_have_count(2)   # Jaque e Jaqueline (ainda separadas)
    page.get_by_label("Buscar cliente").fill("")
    page.get_by_role("tab", name="Mais vieram").click()

    # ── Importar contatos ──
    page.get_by_role("button", name="Telefones das clientes").click()
    foto(page, "4-importar-instrucoes")
    page.get_by_label("Arquivos de contatos").set_input_files(f"{OUT}/contatos.vcf")
    expect(page.get_by_text("9 contatos lidos de 1 arquivo")).to_be_visible()
    assert page.get_by_role("combobox", name="Contato de Bia", exact=True).input_value() == "5551988881001"      # único parecido: já vem marcado
    assert page.get_by_role("combobox", name="Contato de Duda", exact=True).input_value() == "5551988881002"
    assert page.get_by_role("combobox", name="Contato de Jaque", exact=True).input_value() == "5551988881003"    # "Jaque Souza" ganha de "Jaqueline"
    assert page.get_by_role("combobox", name="Contato de Lu", exact=True).input_value() == "5551988881006"
    assert page.get_by_role("combobox", name="Contato de Ana", exact=True).count() == 0                           # já tinha telefone
    foto(page, "5-importar-conferir")
    # "Jaqueline" (outro nome da Jaque na agenda) veio marcada com a prima: a Val desmarca
    assert page.get_by_role("combobox", name="Contato de Jaqueline", exact=True).input_value() == "5551988881004"
    page.get_by_role("combobox", name="Contato de Jaqueline", exact=True).select_option("")
    # "Gi" na agenda está salva no celular como "GKSD cliente unha": nenhum parecido, então procura
    assert page.get_by_role("combobox", name="Contato de Gi", exact=True).count() == 0
    page.get_by_role("button", name="Procurar contato de Gi", exact=True).click()
    expect(page.get_by_role("heading", name="Contato de Gi")).to_be_visible()
    page.get_by_label("Procurar contato").fill("unha")
    expect(page.get_by_label("Contatos encontrados").locator(".row")).to_have_count(2)   # "Isa Unhas" e "GKSD cliente unha"
    page.get_by_label("Procurar contato").fill("1009")                                       # também acha por um pedaço do número
    expect(page.get_by_label("Contatos encontrados").locator(".row")).to_have_count(1)
    page.get_by_label("Procurar contato").fill("gksd")
    foto(page, "9-procurar-contato")
    page.get_by_label("Contatos encontrados").locator(".row").click()
    assert page.get_by_role("combobox", name="Contato de Gi", exact=True).input_value() == "5551988881009"
    assert page.get_by_role("combobox", name="Contato de Bia", exact=True).input_value() == "5551988881001"            # as outras escolhas continuam
    page.get_by_role("button", name="Salvar 6 telefones").click()
    expect(page.get_by_role("status")).to_contain_text("6 telefones salvos")
    banco = page.evaluate("window.__db")
    assert len(banco["clientes"]["lista"]) == 9 and banco["clientes"]["lembretes"].get("a1"), banco["clientes"]
    assert [c for c in banco["clientes"]["lista"] if c["k"] == "gi"][0]["tel"] == "5551988881009"
    assert not [c for c in banco["clientes"]["lista"] if c["k"] == "jaqueline"]

    # ── Ficha ──
    linha_jaque = page.get_by_label("Lista de clientes").locator(".row", has=page.locator("b", has_text=re.compile("^Jaque$")))
    linha_jaqueline = page.get_by_label("Lista de clientes").locator(".row", has=page.locator("b", has_text=re.compile("^Jaqueline$")))
    num = lambda loc: int(re.search(r"(\d+) visita", loc.inner_text()).group(1))
    v_jaque, v_jaqueline = num(linha_jaque), num(linha_jaqueline)
    linha_jaque.click()
    expect(page.get_by_role("heading", name="Jaque", exact=True)).to_be_visible()
    ficha = page.locator("main").inner_text()
    assert "(51) 98888-1003" in ficha and "Próximos horários" in ficha and "pela agenda" in ficha, ficha[:600]
    page.wait_for_timeout(4300)  # espera o aviso sumir para a foto
    foto(page, "6-ficha")
    page.evaluate("window.scrollTo(0, 600)")
    foto(page, "7-ficha-historico")
    page.get_by_label("Anotações").fill("Prefere de manhã")
    page.get_by_role("heading", name="Jaque", exact=True).click()
    expect(page.get_by_role("status")).to_contain_text("Anotação salva")
    # ── Juntar nomes: "Jaqueline" na agenda é a mesma Jaque ──
    page.wait_for_timeout(4300)  # espera o aviso sumir para a foto
    page.get_by_role("button", name="Juntar com outro nome").click()
    page.get_by_label("Buscar nome").fill("jaquel")
    expect(page.get_by_label("Outros nomes").locator(".row")).to_have_count(1)
    foto(page, "10-juntar-nomes")
    page.get_by_label("Outros nomes").locator(".row").click()
    expect(page.get_by_role("status")).to_contain_text("Jaqueline agora conta junto com Jaque")
    kpi = page.locator(".kpi", has_text="Visitas em").locator("b").inner_text()
    assert v_jaque < int(kpi) <= v_jaque + v_jaqueline, (kpi, v_jaque, v_jaqueline)
    banco = page.evaluate("window.__db")
    assert banco["clientes"]["juntar"] == {"jaqueline": "jaque"}, banco["clientes"].get("juntar")
    assert [c for c in banco["clientes"]["lista"] if c["k"] == "jaque"][0]["tel"] == "5551988881003"
    page.wait_for_timeout(4300)
    page.get_by_label("Nomes na agenda").scroll_into_view_if_needed()
    foto(page, "11-ficha-nomes")
    page.get_by_role("button", name="Separar Jaqueline").click()
    assert page.evaluate("window.__db")["clientes"]["juntar"] == {}
    assert int(page.locator(".kpi", has_text="Visitas em").locator("b").inner_text()) == v_jaque
    page.get_by_role("button", name="Juntar com outro nome").click()
    page.get_by_label("Buscar nome").fill("jaquel")
    page.get_by_label("Outros nomes").locator(".row").click()
    page.get_by_role("button", name="Voltar").click()
    expect(linha_jaqueline).to_have_count(0)     # some da lista: agora é a Jaque
    expect(linha_jaque).to_contain_text(f"{kpi} visita")
    # telefone digitado à mão numa cliente sem contato
    page.get_by_label("Lista de clientes").locator(".row", has_text="Rafa").click()
    page.get_by_label("Telefone (WhatsApp)").fill("99777-6655")
    page.get_by_role("button", name="Salvar telefone").click()
    expect(page.get_by_text("(51) 99777-6655")).to_be_visible()

    banco = page.evaluate("window.__db")
    assert banco["atendimentos"]["lista"] == ATEND, "os atendimentos não podem mudar"
    assert "atendimentos" not in page.evaluate("window.__gravacoes"), page.evaluate("window.__gravacoes")
    rafa = [c for c in banco["clientes"]["lista"] if c["k"] == "rafa"][0]
    assert rafa["tel"] == "5551997776655"
    assert [c for c in banco["clientes"]["lista"] if c["k"] == "jaque"][0]["obs"] == "Prefere de manhã"

    # ── Tema escuro (conferir contraste das telas novas) ──
    page.evaluate("localStorage.setItem('vp_tema','dark')"); page.reload()
    expect(page.get_by_role("heading", name="Lembretes")).to_be_visible(timeout=15000)
    page.get_by_role("button", name="Clientes Histórico").click()
    expect(page.get_by_label("Lista de clientes").locator(".row").first).to_be_visible(timeout=10000)
    foto(page, "8-clientes-escuro")
    # ══ Marcar, remarcar e desmarcar pelo app (conexão direta com o Google de mentira) ══
    ESTADO["direta"] = True
    ESTADO["cal"] = {e["id"]: {**e, "etag": '"1"'} for e in ATUAIS + [ev("p1", am, 15, 30, 16, 30, "Dança")]}
    page.evaluate("localStorage.setItem('vp_tema','light')"); page.reload()
    expect(page.get_by_role("heading", name="Lembretes")).to_be_visible(timeout=15000)
    page.get_by_role("button", name="Agenda", exact=True).click()
    page.locator("button", has_text=re.compile(rf"^\s*(seg|ter|qua|qui|sex|s[áa]b|dom)\s*{am.day}\s*$", re.I)).first.click()
    dia = page.get_by_label("Clientes do dia")
    expect(dia).to_contain_text("Compromisso (não é cliente)")          # a Dança ocupa horário, então aparece
    expect(dia.locator(".row.livre").first).to_contain_text("Livre até 13:00")
    expect(dia.locator(".row.livre").first).to_contain_text("Sugestão de almoço: 12:00 às 13:00")
    assert "Livre até 17:00" in dia.inner_text() and "16:30" in dia.inner_text()   # depois da Dança, não depois da Duda
    foto(page, "12-agenda-marcar")
    n0 = len(vivos())
    # 1) marcar num horário livre; a primeira tentativa falha no Google, a segunda grava
    page.get_by_role("button", name="Marcar às 10:30").click()
    page.get_by_label("Cliente", exact=True).fill("Ra")
    page.get_by_label("Clientes", exact=True).get_by_role("button", name="Rafa").click()
    page.get_by_label("O que vai fazer").fill("manutenção e pé")
    expect(page.get_by_text("O app lê:")).to_contain_text("Manutenção")
    page.get_by_role("radio", name="1h30").click()
    expect(page.get_by_text("10:30 às 12:00")).to_be_visible()
    page.mouse.move(5, 5); page.wait_for_timeout(400)
    foto(page, "13-marcar-form")
    ESTADO["falhar"] = 1
    page.get_by_role("button", name="Marcar na agenda").click()
    expect(page.get_by_role("dialog").get_by_role("alert")).to_contain_text("NÃO foi marcado")
    assert len(vivos()) == n0, "falhou no Google: nada pode ter sido gravado"
    foto(page, "14-nao-marcado")
    page.get_by_role("button", name="Tentar de novo").click()
    expect(page.get_by_text("Marcado no Google Agenda.")).to_be_visible()
    foto(page, "15-marcado")
    novo = [e for e in vivos() if e["summary"] == "Rafa manutenção e pé"]
    assert len(novo) == 1 and len(vivos()) == n0 + 1, [e["summary"] for e in vivos()]
    assert dt(novo[0]["start"]["dateTime"]).astimezone().strftime("%d %H:%M") == f"{am.day:02d} 10:30" and dt(novo[0]["end"]["dateTime"]).astimezone().strftime("%H:%M") == "12:00"
    assert re.fullmatch(r"[a-v0-9]{5,64}", novo[0]["id"])
    page.get_by_text("Fechar", exact=True).click()
    expect(dia).to_contain_text("Rafa")
    expect(dia.locator(".row.livre").first).to_contain_text("Livre até 13:00 · 1h")
    # 2) horário ocupado: o app avisa antes e o Google (servidor) barra
    page.get_by_role("button", name="Marcar às 12:00").click()
    page.get_by_label("Cliente", exact=True).fill("Mel")
    page.get_by_label("O que vai fazer").fill("banho")
    page.get_by_label("Começa às").fill("13:30")
    expect(page.get_by_role("dialog").get_by_role("alert")).to_contain_text("Bate com Carla")
    page.get_by_role("button", name="Marcar na agenda").click()
    expect(page.get_by_role("heading", name="Horário ocupado")).to_be_visible()
    expect(page.get_by_label("Quem está no horário")).to_contain_text("Carla mão e pé 30 pg")
    foto(page, "16-ocupado")
    assert len(vivos()) == n0 + 1
    page.get_by_role("button", name="Mudar horário").click()
    page.get_by_label("Começa às").fill("12:00")
    expect(page.get_by_text("pega o almoço")).to_be_visible()                  # lembrete, não impede
    page.get_by_label("Fechar").click()
    # 3) remarcar a Rafa para 16:30, meia hora
    page.get_by_role("button", name="Remarcar ou desmarcar Rafa").click()
    page.get_by_role("button", name="Remarcar", exact=True).click()
    page.get_by_label("Começa às").fill("16:30")
    page.get_by_role("radio", name="30 min").click()
    page.get_by_role("button", name="Remarcar na agenda").click()
    expect(page.get_by_text("Remarcado no Google Agenda.")).to_be_visible()
    r = [e for e in vivos() if e["summary"] == "Rafa manutenção e pé"][0]
    assert dt(r["start"]["dateTime"]).astimezone().strftime("%H:%M") == "16:30" and dt(r["end"]["dateTime"]).astimezone().strftime("%H:%M") == "17:00"
    page.get_by_text("Fechar", exact=True).click()
    # 4) desmarcar a Duda e desfazer pelo histórico
    page.get_by_role("button", name="Remarcar ou desmarcar Duda").click()
    page.get_by_role("button", name="Desmarcar", exact=True).click()
    page.get_by_role("alertdialog").get_by_role("button", name="Desmarcar").click()
    expect(page.get_by_role("status")).to_contain_text("Desmarcado no Google Agenda")
    assert ESTADO["cal"]["a4"]["status"] == "cancelled"
    expect(dia).not_to_contain_text("Duda")
    page.wait_for_timeout(4300)
    page.get_by_role("button", name="Alterações recentes").click()
    alt = page.get_by_label("Alterações", exact=True)
    expect(alt.locator(".row")).to_have_count(3)
    foto(page, "17-alteracoes")
    alt.get_by_role("button", name="Desfazer").click()
    expect(page.get_by_role("status")).to_contain_text("Horário marcado de novo")
    assert len([e for e in vivos() if e["summary"] == "Duda blindagem"]) == 1
    banco = page.evaluate("window.__db")
    assert banco["atendimentos"]["lista"] == ATEND and "atendimentos" not in page.evaluate("window.__gravacoes")
    assert len(banco["clientes"]["agendaLog"]) == 4 and banco["clientes"]["lista"], banco["clientes"].get("agendaLog")
    # ══ Pagamento dividido (vale para todo mundo, não depende da chave) ══
    page.get_by_label("Fechar").click()
    page.wait_for_timeout(4300)
    page.get_by_role("button", name="Registrar atendimento").click()
    page.get_by_label("Categorias").locator("xpath=following::button[contains(@class,'row')][1]").click()
    page.locator("#reg-valor").fill("130")
    page.get_by_role("button", name="Dividir (parte em cada forma)").click()
    page.get_by_label("PIX", exact=True).fill("50")
    page.get_by_role("button", name=re.compile("^Salvar")).last.click()
    expect(page.get_by_role("dialog").get_by_role("alert")).to_contain_text("pelo menos duas formas")
    assert len(page.evaluate("window.__db")["atendimentos"]["lista"]) == len(ATEND), "divisão errada não pode salvar"
    page.get_by_label("Dinheiro", exact=True).fill("70")
    expect(page.get_by_text("faltam R$ 10")).to_be_visible()
    page.get_by_label("Dinheiro", exact=True).fill("")
    page.get_by_role("button", name="Pôr o resto em Dinheiro").click()
    assert page.get_by_label("Dinheiro", exact=True).input_value() == "80"
    expect(page.get_by_text("Fechou R$ 130.")).to_be_visible()
    page.get_by_role("group", name="Dividir o pagamento").scroll_into_view_if_needed()
    foto(page, "18-pagamento-dividido")
    page.get_by_role("button", name=re.compile("^Salvar")).last.click()
    page.wait_for_timeout(600)
    lista = page.evaluate("window.__db")["atendimentos"]["lista"]
    assert lista[:len(ATEND)] == ATEND or all(a in lista for a in ATEND), "os atendimentos antigos têm que continuar iguais"
    novo = [a for a in lista if a not in ATEND]
    assert len(novo) == 1 and novo[0]["valor"] == 130 and novo[0]["formaPagamento"] == "Dividido", novo
    assert novo[0]["pagamentos"] == [{"forma": "PIX", "valor": 50}, {"forma": "Dinheiro", "valor": 80}], novo[0]["pagamentos"]
    page.get_by_role("button", name="Início").click()
    expect(page.locator("main")).to_contain_text("PIX R$ 50 + Dinheiro R$ 80")
    page.wait_for_timeout(4300)
    page.locator(".row", has_text="PIX R$ 50 + Dinheiro R$ 80").first.scroll_into_view_if_needed()
    foto(page, "19-inicio-dividido")
    # relatório: o dividido entra nas duas formas e o total fecha
    page.get_by_role("button", name="Relatórios").click()
    rel = page.get_by_label("Por forma de pagamento")
    rel.scroll_into_view_if_needed()
    txt = rel.inner_text()
    assert "Dinheiro" in txt and "R$ 80" in txt and "Dividido" not in txt, txt
    foto(page, "20-relatorio-formas")
    # editar: trocar o dividido por cartão limpa a divisão
    page.get_by_role("button", name="Início").click()
    page.locator(".row", has_text="PIX R$ 50 + Dinheiro R$ 80").first.click()
    expect(page.get_by_role("heading", name="Editar atendimento")).to_be_visible()
    assert page.get_by_label("PIX", exact=True).input_value() == "50" and page.get_by_label("Dinheiro", exact=True).input_value() == "80"
    page.get_by_role("button", name="Cartão", exact=True).click()
    page.get_by_role("button", name="Salvar alterações").click()
    page.wait_for_timeout(500)
    ed = [a for a in page.evaluate("window.__db")["atendimentos"]["lista"] if a not in ATEND][0]
    assert ed["formaPagamento"] == "Cartão" and ed["pagamentos"] == [] and ed["valor"] == 130, ed
    assert all(a in page.evaluate("window.__db")["atendimentos"]["lista"] for a in ATEND)
    assert not erros, erros
    print("OK: todas as verificações passaram")
    b.close()
