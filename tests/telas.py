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
def agenda(route):
    corpo = json.loads(route.request.post_data)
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
    assert not erros, erros
    print("OK: todas as verificações passaram")
    b.close()
