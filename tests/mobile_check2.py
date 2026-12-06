"""Teste de usabilidade mobile v2 (Playwright, iPhone 13).

Uso:
  BASE_URL=http://localhost:3000 python3 tests/mobile_check2.py
"""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3000")
RESULTS = []
LOGS = []


def check(nome, fn):
    try:
        fn()
        RESULTS.append((True, nome, ""))
        print(f"OK   {nome}", flush=True)
    except Exception as exc:  # noqa: BLE001
        msg = str(exc).splitlines()[0][:200]
        RESULTS.append((False, nome, msg))
        print(f"FAIL {nome}: {msg}", flush=True)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
        ctx = browser.new_context(**p.devices["iPhone 13"])
        page = ctx.new_page()
        page.set_default_timeout(8000)
        page.on("console", lambda m: LOGS.append(f"[{m.type}] {m.text}"))
        page.on("pageerror", lambda e: LOGS.append(f"[pageerror] {e}"))

        page.goto(f"{BASE}/login", wait_until="domcontentloaded")
        page.fill('input[type="text"]', "gustavo")
        page.fill('input[type="password"]', "gustavo25@")
        page.click('form button[type="submit"]')
        page.wait_for_url("**/dashboard**", timeout=25000)
        print("Login OK", flush=True)

        page.goto(f"{BASE}/produtos", wait_until="domcontentloaded")
        page.wait_for_timeout(1500)

        def abrir_edicao():
            page.locator('button[aria-label^="Editar"]:visible').first.click()
            page.wait_for_selector('[role="dialog"]')

        check("Abrir modal de edição de produto", abrir_edicao)

        def editar_preco():
            dialog = page.locator('[role="dialog"]')
            inputs = dialog.locator('input[type="number"]')
            primeiro = inputs.first
            primeiro.fill("99.9")
            assert primeiro.input_value() == "99.9", primeiro.input_value()

        check("Editar valor no modal de produto", editar_preco)

        def trocar_aba_ficha():
            page.locator('[role="dialog"]').get_by_role("tab", name="Ficha Técnica").click()
            page.wait_for_timeout(300)

        check("Trocar para aba Ficha Técnica", trocar_aba_ficha)

        def ingrediente():
            page.locator('[role="dialog"]').get_by_role("button", name="Adicionar Ingrediente").click()
            page.get_by_text("Novo Ingrediente").first.wait_for()
            page.locator('[role="dialog"]').filter(has_text="Novo Ingrediente").get_by_role(
                "button", name="Cancelar", exact=True
            ).first.click()
            page.get_by_text("Novo Ingrediente").first.wait_for(state="detached")

        check("Modal de ingrediente abre e fecha", ingrediente)

        def fechar_x():
            page.locator('[role="dialog"] button[aria-label="Fechar modal"]').first.click()
            page.wait_for_selector('[role="dialog"]', state="detached")

        check("Fechar modal pelo botão X", fechar_x)

        def fechar_backdrop():
            page.locator('button[aria-label^="Editar"]:visible').first.click()
            page.wait_for_selector('[role="dialog"]')
            page.mouse.click(5, 5)
            page.wait_for_selector('[role="dialog"]', state="detached")

        check("Fechar modal tocando no fundo escuro", fechar_backdrop)

        page.goto(f"{BASE}/despesas", wait_until="domcontentloaded")
        page.wait_for_timeout(1500)

        def abrir_importar():
            page.get_by_role("button", name="Importar Nota Fiscal").first.click()
            page.wait_for_selector('[role="dialog"]')
            page.get_by_text("Enviar Nota Fiscal").first.wait_for()

        check("Abrir modal Importar Nota Fiscal", abrir_importar)

        def seletor_arquivos():
            with page.expect_file_chooser(timeout=6000) as fc:
                page.locator('label[for="nota-upload"]').click()
            fc.value.set_files({
                "name": "nota-teste.xml",
                "mimeType": "application/xml",
                "buffer": b'<?xml version="1.0"?><nfeProc><NFe><infNFe Id="NFe123"><ide><nNF>123</nNF></ide></infNFe></NFe></nfeProc>',
            })

        check("Toque em Selecionar arquivos abre o seletor", seletor_arquivos)

        def arquivo_listado():
            page.get_by_text("nota-teste.xml").first.wait_for()

        check("Arquivo aparece na lista", arquivo_listado)

        def aba_camera():
            page.locator('[role="dialog"]').get_by_role("tab", name="Tirar Foto").click()
            page.locator('label[for="nota-camera"]').wait_for()

        check("Aba Tirar Foto exibe botão da câmera", aba_camera)

        def camera_input():
            inp = page.locator("#nota-camera")
            assert inp.count() == 1
            assert inp.get_attribute("capture") == "environment"

        check("Input de câmera nativa configurado", camera_input)

        def processar():
            page.get_by_role("tab", name="Enviar Arquivo").click()
            page.locator('[role="dialog"] button:has-text("Processar Todos")').first.click()
            page.locator('[role="dialog"]').get_by_text("Processado", exact=True).first.wait_for(timeout=40000)
            page.locator('[role="dialog"]').get_by_role("button", name="Concluir").click()
            page.wait_for_selector('[role="dialog"]', state="detached")

        check("Processar XML com sucesso", processar)

        page.screenshot(path="/home/ubuntu/mobile-final.png", full_page=True)

        def menu():
            page.locator('button[aria-label="Abrir menu"]').first.click()
            page.wait_for_timeout(600)
            page.get_by_role("link", name="Produtos e Serviços").click()
            page.wait_for_url("**/produtos")

        check("Abrir menu lateral no celular", menu)

        ctx.close()
        browser.close()

    falhas = [r for r in RESULTS if not r[0]]
    print(f"\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações passaram")
    if LOGS:
        print("\n== console (últimas linhas) ==")
        print("\n".join(LOGS[-15:]))
    sys.exit(1 if falhas else 0)


if __name__ == "__main__":
    main()
