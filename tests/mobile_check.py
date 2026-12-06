import os
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3000")
logs = []


def step(msg):
    print(f"\n== {msg}", flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    ctx = browser.new_context(**p.devices["iPhone 13"])
    page = ctx.new_page()
    page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
    page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))

    try:
        step("login")
        page.goto(f"{BASE}/login", wait_until="networkidle")
        page.fill("#usuário", "gustavo")
        page.fill("#senha", "gustavo25@")
        page.click('form button[type="submit"]')
        page.wait_for_url("**/dashboard", timeout=15000)
        print("URL:", page.url)

        step("produtos: abrir edicao")
        page.goto(f"{BASE}/produtos", wait_until="networkidle")
        page.locator('button[aria-label="Editar"]:visible').first.click()
        page.wait_for_selector('[role="dialog"]')
        inputs = page.locator('[role="dialog"] input[type="number"]')
        print("campos numericos:", inputs.count())
        preco = inputs.nth(1)
        preco.fill("47")
        print("valor digitado:", preco.input_value())

        step("produtos: wizard")
        page.click('[role="dialog"] button[role="tab"]:has-text("Ficha Técnica")')
        page.wait_for_timeout(300)
        print("secao ingredientes:", page.get_by_text("Ficha Técnica / Ingredientes").is_visible())
        page.click('[role="dialog"] button:has-text("Adicionar Ingrediente")')
        page.wait_for_timeout(300)
        print("modal ingrediente:", page.get_by_text("Novo Ingrediente").is_visible())
        page.screenshot(path="/home/ubuntu/mobile-ingrediente.png")
        page.locator('button:has-text("Cancelar")').last.click()
        page.wait_for_timeout(300)
        print("modal ingrediente fechou:", page.get_by_text("Novo Ingrediente").count() == 0)

        step("produtos: salvar")
        page.click('[role="dialog"] button:has-text("Atualizar Produto/Serviço")')
        page.wait_for_timeout(800)
        print("modal fechou:", page.locator('[role="dialog"]').count() == 0)
        print("tabela contem 47:", "47" in page.locator("body").inner_text())

        step("despesas: modal importacao")
        page.goto(f"{BASE}/despesas", wait_until="networkidle")
        page.click('button:has-text("Importar Nota Fiscal")')
        page.wait_for_timeout(600)
        print("dialogo aberto:", page.locator('[role="dialog"]').is_visible())
        page.screenshot(path="/home/ubuntu/mobile-despesas-modal.png")

        step("despesas: seletor de arquivo")
        chooser_holder = {}
        def on_chooser(fc):
            chooser_holder["fc"] = fc
        page.on("filechooser", on_chooser)
        page.click('[role="dialog"] button:has-text("Selecionar Arquivos")')
        page.wait_for_timeout(1500)
        fc = chooser_holder.get("fc")
        print("file chooser abriu:", bool(fc))
        if fc:
            fc.set_files(files=[{"name": "nota.xml", "mimeType": "application/xml", "buffer": b'<?xml version="1.0"?><nfeProc></nfeProc>'}])
        page.wait_for_timeout(700)
        print("arquivo listado:", page.get_by_text("nota.xml").count())

        step("despesas: aba camera")
        page.click('[role="dialog"] button[role="tab"]:has-text("Tirar Foto")')
        page.wait_for_timeout(2000)
        txt = page.locator('[role="dialog"]').inner_text().replace("\n", " | ")
        print("texto camera:", txt[:400])
        page.screenshot(path="/home/ubuntu/mobile-camera.png")

        step("despesas: fechar pelo fundo")
        page.mouse.click(5, 300)
        page.wait_for_timeout(500)
        print("modal fechou pelo fundo:", page.locator('[role="dialog"]').count() == 0)

        step("despesas: abrir e fechar no X")
        page.click('button:has-text("Importar Nota Fiscal")')
        page.wait_for_timeout(400)
        page.click('[role="dialog"] button[aria-label="Fechar modal"]')
        page.wait_for_timeout(400)
        print("modal fechou no X:", page.locator('[role="dialog"]').count() == 0)

        step("tema")
        page.goto(f"{BASE}/dashboard", wait_until="networkidle")
        page.click('button:has-text("Escuro")')
        page.wait_for_timeout(300)
        print("dark:", page.evaluate("document.documentElement.classList.contains('dark')"))
        page.click('button:has-text("Claro")')
        page.wait_for_timeout(300)
        print("dark apos claro:", page.evaluate("document.documentElement.classList.contains('dark')"))
        page.screenshot(path="/home/ubuntu/mobile-dashboard.png")

        step("menu mobile")
        page.click('button[aria-label="Abrir menu"]')
        page.wait_for_timeout(400)
        page.screenshot(path="/home/ubuntu/mobile-menu.png")
        page.mouse.click(370, 400)
        page.wait_for_timeout(400)
        print("menu fechou pelo overlay:", page.locator('button[aria-label="Abrir menu"]').is_visible())

    except Exception as e:
        print("ERRO NO TESTE:", e)
        page.screenshot(path="/home/ubuntu/mobile-erro.png")
    finally:
        print("\n== console/page errors ==")
        print("\n".join(logs[-25:]))
        browser.close()
