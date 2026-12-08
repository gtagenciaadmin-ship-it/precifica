import { chromium, devices } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const context = await browser.newContext({ ...devices['iPhone 13'] });
const page = await context.newPage();

const logs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));

const step = (msg) => console.log(`\n== ${msg}`);

try {
  step('login');
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.fill('#usuário', 'gustavo');
  await page.fill('#senha', 'gustavo25@');
  await page.click('button:has-text("Entrar")');
  await page.waitForURL('**/dashboard', { timeout: 15000 });
  console.log('URL:', page.url());

  step('produtos: abrir edicao');
  await page.goto(`${BASE}/produtos`, { waitUntil: 'networkidle' });
  await page.locator('button[aria-label="Editar"], button:has(svg.lucide-pencil), button:has(svg.lucide-edit-2)').first().click();
  await page.waitForSelector('[role="dialog"]');
  const preco = page.locator('[role="dialog"] input[type="number"]').nth(1);
  await preco.fill('47');
  console.log('valor digitado:', await preco.inputValue());

  step('produtos: navegar secoes do wizard');
  await page.click('[role="dialog"] button[role="tab"]:has-text("Ficha Técnica")');
  await page.waitForTimeout(300);
  console.log('aba ingredientes visivel:', await page.locator('[role="dialog"] >> text=Ficha Técnica / Ingredientes').isVisible());
  await page.click('[role="dialog"] button:has-text("Adicionar Ingrediente")');
  await page.waitForTimeout(300);
  const ingModal = page.locator('text=Novo Ingrediente');
  console.log('modal ingrediente aberto:', await ingModal.isVisible());
  await page.screenshot({ path: '/home/ubuntu/mobile-ingrediente.png' });
  await page.locator('text=Novo Ingrediente').locator('xpath=ancestor::div[contains(@class,"fixed")]').locator('button:has-text("Cancelar")').click();
  await page.waitForTimeout(300);
  console.log('modal ingrediente fechou:', !(await ingModal.isVisible().catch(() => false)));

  step('produtos: salvar');
  await page.click('[role="dialog"] button:has-text("Atualizar Produto/Serviço")');
  await page.waitForTimeout(800);
  console.log('modal fechou:', (await page.locator('[role="dialog"]').count()) === 0);
  const tabela = await page.locator('table').first().innerText();
  console.log('tabela contem 47:', tabela.includes('47'));

  step('despesas: abrir modal de importacao');
  await page.goto(`${BASE}/despesas`, { waitUntil: 'networkidle' });
  await page.click('button:has-text("Importar Nota Fiscal")');
  await page.waitForTimeout(500);
  console.log('dialogo aberto:', await page.locator('[role="dialog"]').isVisible());

  step('despesas: seletor de arquivo');
  const chooser = page.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null);
  await page.click('[role="dialog"] button:has-text("Selecionar Arquivos")');
  const fc = await chooser;
  console.log('file chooser abriu:', !!fc);
  if (fc) await fc.setFiles({ name: 'nota.xml', mimeType: 'application/xml', buffer: Buffer.from('<?xml version="1.0"?><nfeProc></nfeProc>') });
  await page.waitForTimeout(600);
  console.log('arquivo listado:', await page.locator('[role="dialog"] >> text=nota.xml').count());

  step('despesas: aba camera');
  await page.click('[role="dialog"] button[role="tab"]:has-text("Tirar Foto")');
  await page.waitForTimeout(1500);
  const dialogText = await page.locator('[role="dialog"]').innerText();
  console.log('texto camera:', dialogText.replace(/\s+/g, ' ').slice(0, 300));
  await page.screenshot({ path: '/home/ubuntu/mobile-camera.png' });

  step('despesas: fechar modal tocando no fundo');
  await page.mouse.click(5, 300);
  await page.waitForTimeout(500);
  console.log('modal fechou pelo fundo:', (await page.locator('[role="dialog"]').count()) === 0);

  step('despesas: abrir de novo e fechar no X');
  await page.click('button:has-text("Importar Nota Fiscal")');
  await page.waitForTimeout(400);
  await page.click('[role="dialog"] button[aria-label="Fechar modal"]');
  await page.waitForTimeout(400);
  console.log('modal fechou no X:', (await page.locator('[role="dialog"]').count()) === 0);

  step('tema');
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  await page.click('button:has-text("Escuro")');
  await page.waitForTimeout(300);
  console.log('classe dark:', await page.evaluate(() => document.documentElement.classList.contains('dark')));
  await page.click('button:has-text("Claro")');
  await page.waitForTimeout(300);
  console.log('classe dark depois de claro:', await page.evaluate(() => document.documentElement.classList.contains('dark')));
  await page.screenshot({ path: '/home/ubuntu/mobile-dashboard.png', fullPage: false });

  step('menu mobile');
  await page.click('button[aria-label="Abrir menu"]');
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/home/ubuntu/mobile-menu.png' });
  await page.mouse.click(360, 400);
  await page.waitForTimeout(400);
  console.log('menu fechou pelo overlay:', await page.locator('button[aria-label="Abrir menu"]').isVisible());
} catch (err) {
  console.log('ERRO NO TESTE:', err.message);
  await page.screenshot({ path: '/home/ubuntu/mobile-erro.png' });
} finally {
  console.log('\n== console/page errors ==');
  console.log(logs.slice(-25).join('\n'));
  await browser.close();
}
