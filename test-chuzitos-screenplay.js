/**
 * Writes a Spanish screenplay about "Chuzitos Gourmet" in the local editor.
 * Run: node test-chuzitos-screenplay.js
 * Requires: app running on localhost:3000
 */
const { chromium } = require('playwright');

const TYPING_DELAY = 8;
const BLOCK_PAUSE_MS = 90;

const SCENES = [
  'EXT. CHUZITOS GOURMET - NOCHE',
  'INT. COCINA DE CHUZITOS GOURMET - NOCHE',
  'INT. SALON PRINCIPAL - NOCHE',
  'INT. BODEGA DEL RESTAURANTE - NOCHE',
  'EXT. CALLE FRENTE AL RESTAURANTE - NOCHE',
  'INT. COCINA DE CHUZITOS GOURMET - MADRUGADA',
  'INT. SALON PRINCIPAL - MADRUGADA',
  'EXT. TERRAZA DE CHUZITOS GOURMET - AMANECER',
];

const ACTIONS = [
  'El letrero de CHUZITOS GOURMET parpadea sobre la lluvia fina. El ultimo turno apenas empieza.',
  'Parrillas encendidas. Cucharones golpeando ollas. El aire huele a comino, cilantro y carbon.',
  'Mesas llenas de familias. Risas. Vasos chocan. Un violin suena desde un parlante antiguo.',
  'MARTA revisa una libreta con pedidos atrasados y respira hondo para no perder el control.',
  'DIEGO afila cuchillos con calma. Cada gesto suyo parece una coreografia aprendida en guerra.',
  'Un repartidor deja una caja sin remitente. Nadie en cocina reconoce el sello rojo en la tapa.',
  'El extractor se apaga por un segundo. Silencio total. Luego vuelve con un rugido metalico.',
  'La tormenta corta la luz en la cuadra, pero el restaurante se mantiene vivo con planta electrica.',
  'Un cliente misterioso ocupa la mesa del fondo y nunca se quita el abrigo negro.',
  'En la pared, una foto del fundador recuerda: "Aqui se cocina con fuego y con palabra".',
];

const CHARACTERS = ['MARTA', 'DIEGO', 'LUCIA', 'TOMAS', 'CLIENTE MISTERIOSO', 'DON ELISEO'];

const DIALOGUE = {
  MARTA: [
    'Esta casa no se cae hoy. Ni con lluvia, ni con deudas, ni con fantasmas.',
    'Si la mesa doce no recibe su pedido en tres minutos, nos hundimos todos.',
    'Chuzitos Gourmet no es solo comida. Es el apellido de mi familia.',
    'No quiero excusas, quiero soluciones servidas calientes.',
  ],
  DIEGO: [
    'La cocina obedece al fuego, no al miedo.',
    'Dame siete minutos y te saco un plato que haga llorar a cualquiera.',
    'Ese sello rojo no me gusta. Huele a problema viejo.',
    'Si alguien viene por el recetario, tendra que pasar por mi.',
  ],
  LUCIA: [
    'Mesa ocho pregunta por el chef y por la salsa secreta.',
    'No entiendo por que ese cliente mira la cocina como si buscara algo.',
    'Acaba de llegar una inspeccion sin aviso.',
    'Si sobrevivimos esta noche, invito la primera ronda de cafe.',
  ],
  TOMAS: [
    'El generador aguanta, pero solo tenemos combustible para una hora.',
    'Hay una camioneta gris afuera desde hace veinte minutos.',
    'Traigo la caja que dejaron en la puerta. Nadie quiere tocarla.',
    'Ya llame al tecnico, pero la lluvia lo tiene atrapado.',
  ],
  'CLIENTE MISTERIOSO': [
    'Vengo por la receta del adobo de la casa.',
    'No vine a cenar. Vine a cerrar una cuenta pendiente.',
    'Su restaurante crecio sobre una promesa rota.',
    'Sirvan el ultimo plato y tal vez me vaya en paz.',
  ],
  'DON ELISEO': [
    'Ese recetario se protege con la vida, como hizo tu abuelo.',
    'Cuando la noche se ponga fea, cocinen mas fuerte.',
    'Nadie roba el sabor de una familia unida.',
    'El secreto no esta en la salsa. Esta en quien la sirve.',
  ],
};

function pick(arr, index) {
  return arr[index % arr.length];
}

async function launchBrowser(preferChrome) {
  if (preferChrome) {
    try {
      return await chromium.launch({ headless: false, channel: 'chrome' });
    } catch (err) {
      console.warn(`Chrome channel unavailable, using bundled Chromium: ${err.message}`);
      return chromium.launch({ headless: false });
    }
  }
  return chromium.launch({ headless: false });
}

async function clickFormat(page, formatType) {
  const button = page.locator(`[data-format="${formatType}"]`).first();
  if (await button.isVisible({ timeout: 1200 }).catch(() => false)) {
    await button.click();
    await page.waitForTimeout(150);
    return true;
  }
  return false;
}

async function typeBlock(page, editor, text) {
  await editor.type(text, { delay: TYPING_DELAY });
  await page.waitForTimeout(BLOCK_PAUSE_MS);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(BLOCK_PAUSE_MS);
}

async function ensureEditor(page, projectTitle) {
  const guestBtn = page.locator('text=/CONTINUE AS GUEST/i');
  if (await guestBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
    await guestBtn.click();
    await page.waitForTimeout(1200);
  }

  const newProjectBtn = page.locator('button:has-text("+ NEW PROJECT")').first();
  if (await newProjectBtn.isVisible({ timeout: 3500 }).catch(() => false)) {
    await newProjectBtn.click();
    await page.waitForTimeout(400);
    await page.locator('input[type="text"]').first().fill(projectTitle);
    await page.locator('button:has-text("Create")').first().click();
    await page.waitForTimeout(2200);
  }

  const editorTab = page.locator('text=/^editor$/i, [class*="editor"]').first();
  if (await editorTab.isVisible({ timeout: 5000 }).catch(() => false)) {
    await editorTab.click();
    await page.waitForTimeout(1300);
  }

  const expandBtn = page.locator('button[title="Expand Format Panel"]').first();
  if (await expandBtn.isVisible({ timeout: 1200 }).catch(() => false)) {
    await expandBtn.click();
    await page.waitForTimeout(250);
  }

  const formatTab = page.locator('button:has-text("format"), button:has-text("Format")').first();
  if (await formatTab.isVisible({ timeout: 1200 }).catch(() => false)) {
    await formatTab.click();
    await page.waitForTimeout(250);
  }

  const editor = page.locator('.screenplay-editor, .ProseMirror, [contenteditable="true"]').first();
  await editor.waitFor({ state: 'visible', timeout: 12000 });
  await editor.click();
  await page.keyboard.press('Meta+A');
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(400);
  return editor;
}

async function writeScreenplay(page, editor) {
  let lines = 0;
  const sceneCount = 12; // ~2-3 pages in this editor.

  for (let sceneIndex = 0; sceneIndex < sceneCount; sceneIndex++) {
    await clickFormat(page, 'SCENE_HEADING');
    await typeBlock(page, editor, pick(SCENES, sceneIndex));
    lines++;

    await clickFormat(page, 'ACTION');
    await typeBlock(page, editor, pick(ACTIONS, sceneIndex));
    lines++;

    await clickFormat(page, 'ACTION');
    await typeBlock(page, editor, pick(ACTIONS, sceneIndex + 3));
    lines++;

    const charA = pick(CHARACTERS, sceneIndex);
    const charB = pick(CHARACTERS, sceneIndex + 2);

    await clickFormat(page, 'CHARACTER');
    await typeBlock(page, editor, charA);
    lines++;

    await clickFormat(page, 'DIALOGUE');
    await typeBlock(page, editor, pick(DIALOGUE[charA], sceneIndex));
    lines++;

    await clickFormat(page, 'CHARACTER');
    await typeBlock(page, editor, charB);
    lines++;

    await clickFormat(page, 'DIALOGUE');
    await typeBlock(page, editor, pick(DIALOGUE[charB], sceneIndex + 1));
    lines++;

    await clickFormat(page, 'ACTION');
    await typeBlock(
      page,
      editor,
      'En la cocina, una campana suena tres veces. El servicio continua mientras la tension sube.'
    );
    lines++;
  }

  return lines;
}

async function reopenProjectIfNeeded(page, projectTitle) {
  const editor = page.locator('.screenplay-editor, .ProseMirror, [contenteditable="true"]').first();
  if (await editor.isVisible({ timeout: 1500 }).catch(() => false)) {
    return;
  }

  const guestBtn = page.locator('text=/CONTINUE AS GUEST/i');
  if (await guestBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await guestBtn.click();
    await page.waitForTimeout(1200);
  }

  const projectByName = page.locator(`text=/${projectTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/i`).first();
  if (await projectByName.isVisible({ timeout: 6000 }).catch(() => false)) {
    await projectByName.click();
    await page.waitForTimeout(2000);
  }

  const editorTab = page.locator('text=/^editor$/i, [class*="editor"]').first();
  if (await editorTab.isVisible({ timeout: 4000 }).catch(() => false)) {
    await editorTab.click();
    await page.waitForTimeout(1200);
  }
}

async function verifyPersistence(page, projectTitle) {
  const signatureText = 'CHUZITOS GOURMET';
  const beforeReloadCount = await page.locator(`text=/${signatureText}/i`).count();
  await page.waitForTimeout(5500);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await reopenProjectIfNeeded(page, projectTitle);
  await page.waitForTimeout(1200);
  const afterReloadCount = await page.locator(`text=/${signatureText}/i`).count();
  return { beforeReloadCount, afterReloadCount };
}

async function runSession(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const projectTitle = `Chuzitos Gourmet - Guion ${Date.now()}`;

  try {
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    const editor = await ensureEditor(page, projectTitle);
    const totalLines = await writeScreenplay(page, editor);
    const verification = await verifyPersistence(page, projectTitle);

    console.log(`Done. Wrote ${totalLines} screenplay lines in Spanish.`);
    console.log(`Occurrences before reload: ${verification.beforeReloadCount}`);
    console.log(`Occurrences after reload: ${verification.afterReloadCount}`);

    if (verification.afterReloadCount < 1) {
      throw new Error('Persistence check failed: screenplay not found after reload.');
    }
    return true;
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return false;
  } finally {
    if (!page.isClosed()) {
      await page.waitForTimeout(1200).catch(() => {});
    }
    await context.close().catch(() => {});
  }
}

async function main() {
  console.log('Opening browser and writing screenplay for Chuzitos Gourmet...\n');
  let browser = await launchBrowser(true);
  let ok = await runSession(browser);

  if (!ok) {
    console.log('Retrying with bundled Chromium for stability...');
    await browser.close().catch(() => {});
    browser = await launchBrowser(false);
    ok = await runSession(browser);
  }

  if (!ok) {
    process.exitCode = 1;
  }

  if (browser) {
    await browser.close();
  }
}

main();
