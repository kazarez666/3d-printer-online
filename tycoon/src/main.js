import '@fontsource/inter/cyrillic-400.css'
import '@fontsource/inter/cyrillic-500.css'
import '@fontsource/inter/cyrillic-600.css'
import '@fontsource/inter/cyrillic-700.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './style.css'
import { ECONOMY, finishFor } from './economy.js'
import { INTRO_ORDERS, initialState, migrate, tick, act, offline, printProgress, resumeAfterPause, isUnlocked, getRoomOffer } from './sim.js'
import { createScene } from './scene.js'
import { createPlatform } from './platform.js'
import { createAudio } from './audio.js'
import { icon, escape, thumbnail, navEntries, sectionCopy, actionError } from './ui.js'
import { quickCatalogue, fullCatalogue, materialShop, printerShop, printPanel, sceneHud, stageFor, productFor, productName } from './dashboard.js'
import { renderManagement, renderProductionTop, showProductionScene, handleManagementClick, handleManagementChange, handleManagementDrag, productionBlockLabel } from './management.js'
import { LOCAL_SAVE_KEY as saveKey, LEGACY_SAVE_KEY, parseProgress } from './progress.js'
import { version } from '../package.json'

const validLocale = value => value === 'ru' ? 'ru' : 'en'
const browserLocale = navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en'
const dom = document.querySelector('#app')
const audio = createAudio()
let screen = 'print'
let panel = ''
let filter = 'all'
let inspection = null
let pauseStarted = null
let previousInterstitial = Date.now()
let adPending = false
let platformReady = false
let saveEnabled = true
let toastTimeout
let sceneFailed = false
let report
let scene
let pointerActiveUntil = 0
let pendingDraw = false
let lastDraw = 0
let progressLockHeld = false
let focusBeforePanel
const rendered = new Map()

function readLocal(key) {
  try { return localStorage.getItem(key) } catch { return null }
}

function loadLocal(primary) {
  for (const raw of [primary, readLocal(saveKey + ':backup'), readLocal(LEGACY_SAVE_KEY), readLocal(LEGACY_SAVE_KEY + ':backup')]) {
    const saved = parseProgress(raw)
    if (saved) return saved
  }
  return null
}

let observedLocal = readLocal(saveKey)
const saved = loadLocal(observedLocal)
let state = saved ? migrate(saved, Date.now()) : initialState(Date.now())
if (!state.settings.locale) state.settings.locale = browserLocale

const platform = createPlatform({
  onPause() {
    pauseStarted ??= Date.now()
    audio.pause()
    refreshFrame()
  },
  onResume() {
    if (pauseStarted !== null) resumeAfterPause(state, Date.now() - pauseStarted, Date.now())
    pauseStarted = null
    audio.resume()
    refreshFrame()
  }
})
let waitingForProgress = platform.expectsSDK
if (saved && !waitingForProgress) report = offline(state, Date.now())

const locale = () => validLocale(state.settings.locale)
const t = (ru, en) => locale() === 'ru' ? ru : en
const formats = Object.fromEntries(['ru', 'en'].map((lang) => [lang, new Intl.NumberFormat(lang, { maximumFractionDigits: 1 })]))
const fmt = value => formats[locale()].format(Number(value) || 0)
const money = value => '$' + fmt(value)
const stageTitle = () => state.stage === 0 ? t('Домашняя мастерская', 'Home workshop') : t(stageFor(state).ru, stageFor(state).en)
const helpers = { t, fmt, money, icon, thumbnail, now: Date.now(), navigate, inspect }

function syncLocal() {
  const raw = readLocal(saveKey)
  if (raw === observedLocal) return false
  observedLocal = raw
  const latest = parseProgress(raw)
  if (!latest) return false
  const now = Date.now()
  state = migrate(latest, now)
  if (!state.settings.locale) state.settings.locale = browserLocale
  if (pauseStarted !== null) pauseStarted = now
  if (panel === 'inspect') {
    inspection = state.collection.find(item => item.id === inspection?.id)
    if (!inspection) panel = ''
  }
  if (state.stage < 1 && ['factory', 'staff'].includes(screen) || state.stage < 2 && screen === 'research') screen = 'print'
  audio.configure(state.settings)
  draw()
  return true
}

function commitSave(cloud) {
  // Read under the lock so a competing tab cannot replace a newer snapshot.
  if (syncLocal()) return
  const record = { ...state, savedAt: Date.now() }
  try {
    if (parseProgress(observedLocal)) localStorage.setItem(saveKey + ':backup', observedLocal)
    const snapshot = JSON.stringify(record)
    localStorage.setItem(saveKey, snapshot)
    observedLocal = snapshot
    saveEnabled = true
  } catch { saveEnabled = false }
  if (cloud && platformReady) platform.save(record)
}

function withProgressLock(work) {
  if (progressLockHeld || !navigator.locks?.request) {
    work()
    return
  }
  let acquired = false
  navigator.locks.request(saveKey, () => {
    acquired = true
    progressLockHeld = true
    try { work() } finally { progressLockHeld = false }
  }).catch(error => {
    if (!acquired) work()
    else queueMicrotask(() => { throw error })
  })
}

function save(cloud = false) {
  if (!waitingForProgress) withProgressLock(() => commitSave(cloud))
}

function toast(text, error = false) {
  const host = document.querySelector('#toast')
  if (!host) return
  window.clearTimeout(toastTimeout)
  host.innerHTML = `<div class="toast-message ${error ? 'is-error' : ''}">${icon(error ? 'info' : 'check', 18)} <span>${escape(text)}</span></div>`
  toastTimeout = window.setTimeout(() => { host.innerHTML = '' }, 3800)
}

const soundFor = {
  buyPrinter: 'unlock', buyMaterial: 'buy', print: 'start', sell: 'sell', take: 'collect', collect: 'collect',
  shipOrder: 'order', upgradeRoom: 'unlock', hire: 'buy', build: 'buy', research: 'unlock', claimAchievement: 'rare',
  createLine: 'line', launchWorkshopBatch: 'line', launchQuickBatch: 'line', launchOrderBatch: 'line', launchOrderPrint: 'start',
  toggleLine: 'line', reward: 'rare'
}

function actionSuccess(type, result, payload) {
  if (type === 'buyPrinter') return t('Принтер куплен', 'Printer purchased')
  if (type === 'buyMaterial') return payload.grams == null
    ? t('Катушка на складе', 'Spool in stock')
    : t(`Добавлено ${fmt(result.grams)} г пластика`, `Added ${fmt(result.grams)} g of filament`)
  if (type === 'sell' && result.firstSaleBonus && state.orders.some(order => order.id === INTRO_ORDERS.first.id)) {
    return t('Изделие продано. Появился первый заказ!', 'Print sold. Your first order is available!')
  }
  if (type === 'sell') return t('Изделие продано', 'Print sold')
  if (type === 'collect' && result.setReward) return t(`Набор собран. Награда ${money(result.setReward)}`, `Set complete. Reward ${money(result.setReward)}`)
  if (type === 'collect') return t('Изделие на полке', 'Print added to the shelf')
  if (type === 'take') return t('Изделие на складе', 'Print moved to storage')
  if (type === 'shipOrder') return t('Заказ отправлен', 'Order shipped')
  if (type === 'launchWorkshopBatch') return t('Первая партия запущена', 'First batch started')
  if (type === 'launchQuickBatch') return t(`Партия запущена · ${fmt(result.qty)} шт.`, `Batch started · ${fmt(result.qty)} items`)
  if (type === 'launchOrderBatch') return t('Партия для заказа запущена', 'Order batch started')
  if (type === 'launchOrderPrint') return t('Печать для заказа запущена', 'Print for order started')
  if (type === 'upgradeRoom') return t('Пора осваивать новое помещение!', 'Your new workspace is open!')
  if (type === 'reward') return t('Бонус получен', 'Bonus received')
  if (type === 'selectModel' || type === 'selectBlueprint') return state.tier ? t('Чертёж выбран', 'Blueprint selected') : ''
  return ''
}

function run(type, payload = {}) {
  if (waitingForProgress || adPending && type !== 'reward') return { ok: false }
  if (syncLocal()) {
    toast(t('Прогресс обновлён из другой вкладки. Повторите действие.', 'Progress updated from another tab. Try the action again.'))
    return { ok: false }
  }
  const now = pauseStarted ?? Date.now()
  const result = act(state, type, payload, now)
  if (!result.ok) {
    if (type === 'launchOrderBatch' || type === 'launchOrderPrint' || type === 'launchQuickBatch') draw()
    audio.play('error')
    toast(actionError(result.code, t), true)
    return result
  }
  if (type === 'settings') {
    audio.configure(state.settings)
    if (payload.locale) state.settings.localeManual = true
  }
  save(true)
  audio.play(soundFor[type] || 'click')
  if ((type === 'buyPrinter' || type === 'usePrinter') && screen === 'printers') navigate('print')
  if (type === 'launchOrderPrint') navigate('print')
  if (type === 'take' && payload.returnToOrders === 'true') navigate('orders')
  if (type === 'upgradeRoom') navigate(result.stage === 1 ? 'factory' : 'print')
  draw()
  const feedback = actionSuccess(type, result, payload)
  if (feedback) toast(feedback)
  if (type === 'upgradeRoom') void maybeInterstitial()
  return result
}

function navigate(next) {
  if (!navEntries.some(([id]) => id === next)) return
  if (next === 'factory' && state.stage < 1 || next === 'staff' && state.stage < 1 || next === 'research' && state.stage < 2) return
  dom.classList.remove('nav-open')
  if (screen !== next) {
    audio.play('click')
    window.scrollTo(0, 0)
  }
  screen = next
  document.querySelector('.workspace-content')?.scrollTo(0, 0)
  draw()
}

function inspect(item) {
  if (!item) return
  inspection = item
  setPanel('inspect')
}

function sectionButton(id) {
  const entry = navEntries.find(row => row[0] === id)
  if (!entry) return ''
  const [, glyph, ru, en] = entry
  const count = id === 'collection' ? state.collection.length : id === 'warehouse' ? state.inventory.length : 0
  return `<button class="nav-button ${screen === id ? 'current' : ''}" data-nav="${id}" ${screen === id ? 'aria-current="page"' : ''} type="button">
    ${icon(glyph, 20)} <span>${t(ru, en)}</span>${count ? `<b class="nav-count">${count}</b>` : screen === id ? `<i></i>` : ''}
  </button>`
}

function shortcutSettings() {
  return `<div class="header-tools">
      <button type="button" class="icon-button" data-ui="sound" aria-label="${t('Переключить звук','Toggle sound')}" title="${t('Звук','Sound')}">${icon(state.settings.sound === false ? 'muted' : 'sound', 21)}</button>
      <button type="button" class="icon-button" data-ui="settings" aria-label="${t('Настройки','Settings')}" title="${t('Настройки','Settings')}">${icon('settings', 21)}</button>
    </div>`
}

function roomCard() {
  if (state.stage >= 4) {
    return `<div class="upgrade-card"><div class="upgrade-title">${icon('trophy', 22)}<div><strong>${t('Корпорация','Corporation')}</strong><small>${t('Высший уровень','Highest stage')}</small></div></div><button type="button" class="quiet upgrade-button" data-nav="achievements">${t('Статистика','Statistics')} ${icon('chevron',15)}</button></div>`
  }
  const offer = getRoomOffer(state)
  const next = offer?.next || offer?.stageData || offer
  const cost = next?.cost ?? 0
  const can = offer?.ok ?? offer?.ready ?? offer?.available ?? (state.money >= cost && state.tier >= 2)
  const progress = cost > 0 ? Math.min(1, state.money / cost) : 0
  const name = next?.ru ? t(next.ru, next.en) : t('Новая мастерская', 'Next workshop')
  const title = state.stage === 0 ? t('До мастерской','Next workshop') : name
  return `<div class="upgrade-card">
    <div class="upgrade-title"><span class="upgrade-icon">${icon('building', 22)}</span><div><strong>${escape(title)}</strong><small>${t('Следующий этап','Next stage')}</small></div></div>
    <div class="upgrade-values"><span>${money(Math.min(state.money, cost))}</span><span>${money(cost)}</span></div>
    <div class="upgrade-track"><i style="width:${progress * 100}%"></i></div>
    <button type="button" class="quiet upgrade-button" ${can ? 'data-action="upgradeRoom"' : 'data-ui="expansion"'}>${t('Расширение','Expansion')} ${icon('chevron', 15)}</button>
  </div>`
}

function sidebar() {
  const workshop = ['print','catalog','collection','orders','warehouse']
  const business = ['printers','materials']
  if (state.stage >= 1) business.push('factory','staff')
  if (state.stage >= 2) business.push('research')
  if (state.stats.printed || state.tier) business.push('achievements')
  return `<div class="side-scroll">
    <div class="side-label">${t('Мастерская','Workshop')}</div>
    <nav class="nav-list" aria-label="${t('Мастерская', 'Workshop')}">${workshop.map(sectionButton).join('')}</nav>
    <div class="side-label business-label">${t('Развитие','Business')}</div>
    <nav class="nav-list" aria-label="${t('Развитие','Business')}">${business.map(sectionButton).join('')}</nav>
  </div>
  ${roomCard()}`
}

function heading() {
  if (screen === 'print') return `<div><div class="workshop-location"><span></span> ${t('Моя студия','My studio')}</div>
    <h1>${escape(stageTitle())}</h1></div>
    <div class="stage-badge">${icon('building', 16)} ${t('Этап', 'Stage')} ${state.stage + 1} / 5</div>`
  const copy = sectionCopy[screen]
  return `<div><div class="workshop-location"><span></span> ${escape(stageTitle())}</div><h1>${t(copy[0], copy[1])}</h1><p class="heading-sub">${t(copy[2], copy[3])}</p></div><button type="button" class="quiet back-to-print" data-nav="print">${icon('printer', 18)} ${t('К принтеру','To printer')}</button>`
}

function mainSceneMode() {
  if (panel === 'inspect' && inspection || screen === 'collection') return 'collection'
  if (screen === 'factory') return 'factory'
  return 'printer'
}

function renderModal() {
  const root = document.querySelector('#dialog-layer')
  if (!panel) {
    root.hidden = true
    renderInto('dialog-layer', '')
    dom.classList.remove('inspecting')
    return
  }
  dom.classList.toggle('inspecting', panel === 'inspect')
  const close = `<button type="button" class="icon-button close-modal" data-ui="close" aria-label="${t('Закрыть','Close')}">${icon('close',22)}</button>`
  let title
  let content
  if (panel === 'settings') {
    title = t('Настройки','Settings')
    content = `<div class="settings-fields">
      <label>${t('Язык','Language')}<select id="language"><option value="ru" ${locale() === 'ru' ? 'selected' : ''}>Русский</option><option value="en" ${locale() === 'en' ? 'selected' : ''}>English</option></select></label>
      <label>${t('Звуковые эффекты','Sound effects')}<input id="sound-toggle" type="checkbox" ${state.settings.sound !== false ? 'checked' : ''}></label>
      <label>${t('Громкость эффектов','Effects volume')}<input id="sound-volume" type="range" min="0" max="100" value="${Math.round((state.settings.soundVolume ?? 0.7) * 100)}"></label>
      <label>${t('Музыка','Music')}<input id="music-toggle" type="checkbox" ${state.settings.music ? 'checked' : ''}></label>
      <label>${t('Громкость музыки','Music volume')}<input id="music-volume" type="range" min="0" max="100" value="${Math.round((state.settings.musicVolume ?? 0.4) * 100)}"></label>
      <label>${t('Графика','Graphics')}<select id="quality-select">${[['auto','Авто','Auto'],['low','Низкая','Low'],['high','Высокая','High']].map(([id, ru, en]) => `<option value="${id}" ${(state.settings.quality || 'auto') === id ? 'selected' : ''}>${t(ru,en)}</option>`).join('')}</select></label>
    </div>`
  } else if (panel === 'expansion') {
    const offer = getRoomOffer(state)
    const next = offer?.next || offer?.stageData || offer
    title = t('Расширение бизнеса','Expand your business')
    content = `<div class="modal-expansion"><span class="upgrade-icon">${icon('building', 26)}</span><h3>${escape(next?.ru ? t(next.ru, next.en) : t('Мастерская','Workshop'))}</h3>
      <p>${t('Условия для переезда','Move requirements')}</p><dl><dt>${t('Бюджет','Budget')}</dt><dd>${money(next?.cost)}</dd><dt>${t('Уровень принтера','Printer tier')}</dt><dd>${next?.minTier || 1}</dd><dt>${t('Репутация','Reputation')}</dt><dd>${next?.minRep || 0}</dd></dl>
      <button type="button" class="primary" data-action="upgradeRoom">${icon('building',18)} <span>${t('Открыть помещение','Open new workspace')}</span></button></div>`
  } else if (panel === 'offline') {
    title = t('Пока вас не было','While you were away')
    const reasons = report.blocked.map(code => escape(productionBlockLabel(code, helpers)))
    content = `<div class="modal-expansion">
      <span class="upgrade-icon">${icon('bolt', 25)}</span><h3>${money(report.earned)}</h3><p>${t('Заработали производственные линии','Earned by your production lines')}</p>
      <dl>
        <dt>${t('Изготовлено','Produced')}</dt><dd>${fmt(report.produced)}</dd>
        <dt>${t('Отправлено изделий','Items shipped')}</dt><dd>${fmt(report.shipped)}</dd>
        <dt>${t('Выполнено заказов','Orders fulfilled')}</dt><dd>${fmt(report.orders)}</dd>
        <dt>${t('Израсходовано пластика','Filament used')}</dt><dd>${fmt(report.materialUsed)} ${t('г','g')}</dd>
      </dl>
      ${reasons.length ? `<div class="offline-blocks"><strong>${t('Что остановило линии','Why lines stopped')}</strong><ul>${reasons.map(reason => `<li>${reason}</li>`).join('')}</ul></div>` : ''}
      <button type="button" class="primary" data-ui="close">${icon('check',18)} <span>${t('Продолжить','Continue')}</span></button>
    </div>`
  } else if (panel === 'inspect') {
    const finish = finishFor(inspection.finish)
    root.hidden = false
    renderInto('dialog-layer', `<div class="inspection-label">${close}<div>${icon('archive',20)} <strong>${escape(productName(productFor(inspection.model), t))}</strong></div><span>${t('Качество','Quality')} ${inspection.quality ?? 100}% · ${t(finish.ru, finish.en)}</span></div>`)
    return
  } else {
    title = '3D Printer Tycoon'
    content = `<p class="menu-copy">${t('Печатайте изделия слой за слоем и развивайте мастерскую до промышленной фабрики.', 'Print objects layer by layer and grow your workshop into an industrial factory.')}</p>
      <button type="button" class="primary" data-ui="close">${icon('play',20)} <span>${t('Продолжить игру','Continue game')}</span></button>
      <button type="button" class="secondary menu-settings" data-ui="settings">${icon('settings',18)} ${t('Настройки','Settings')}</button>`
  }
  root.hidden = false
  renderInto('dialog-layer', `<div class="dialog-scrim" data-ui="close"></div><section class="dialog" role="dialog" aria-modal="true" aria-label="${escape(title)}"><header><h2>${escape(title)}</h2>${close}</header><div class="dialog-content">${content}</div></section>`)
}

function focusSelector(element) {
  if (!element) return ''
  if (element.id) return '#' + CSS.escape(element.id)
  const keys = ['action', 'nav', 'ui', 'manage', 'id', 'type', 'x', 'y', 'tab', 'tier']
    .filter(key => element.dataset?.[key] !== undefined)
  return keys.map(key => `[data-${key}="${CSS.escape(element.dataset[key])}"]`).join('')
}

function renderInto(id, markup) {
  if (rendered.get(id) === markup) return
  const host = document.getElementById(id)
  const focused = document.activeElement
  const restore = focused && host.contains(focused) ? focusSelector(focused) : ''
  host.innerHTML = markup
  rendered.set(id, markup)
  if (restore) host.querySelector(restore)?.focus({ preventScroll: true })
}

function renderStartup() {
  const blocked = waitingForProgress || Boolean(panel && panel !== 'inspect')
  for (const node of dom.querySelectorAll('#header, .game-body, #mobile-nav, #footer')) node.inert = blocked
  document.getElementById('startup-status').hidden = !waitingForProgress
  renderInto('startup-status', waitingForProgress
    ? `<p>${t('Загружаем сохранение…', 'Loading your save…')}</p>`
    : '')
}

function draw() {
  helpers.now = Date.now()
  lastDraw = helpers.now
  pendingDraw = false
  document.documentElement.lang = locale()
  document.querySelector('#workshop-canvas').setAttribute('aria-label', t('Интерактивная 3D-сцена', 'Interactive 3D scene'))
  renderInto('header', `<button class="brand" type="button" data-ui="menu" aria-label="${t('Главное меню','Main menu')}"><span class="logo-mark">${icon('logo', 28)}</span><span class="logo-copy"><strong>3D PRINTER</strong><b>TYCOON</b></span></button>
    <div class="header-right">
      <div class="wallet"><span class="wallet-icon">${icon('coin', 22)}</span><div><span>${t('Баланс','Balance')}</span><strong data-balance>${money(state.money)}</strong></div></div>
      <div class="reputation"><span class="reputation-icon">${icon('star', 20)}</span><div><span>${t('Репутация','Reputation')}</span><strong>${fmt(state.reputation)}</strong></div></div>
      ${shortcutSettings()}
    </div>`)
  renderInto('side', sidebar())
  renderInto('heading', heading())
  const sceneWrap = document.querySelector('#scene-stage')
  const printView = screen === 'print'
  const factoryView = screen === 'factory'
  const collectionView = screen === 'collection'
  const productionTop = document.querySelector('#production-top')
  productionTop.hidden = !factoryView
  renderInto('production-top', factoryView ? renderProductionTop(state, helpers) : '')
  sceneWrap.hidden = !(printView || collectionView || panel === 'inspect' || factoryView && showProductionScene())
  sceneWrap.classList.toggle('collection-stage', collectionView)
  sceneWrap.classList.toggle('factory-stage', factoryView)
  sceneWrap.classList.toggle('without-3d', sceneFailed)
  sceneWrap.dataset.activeJob = state.job ? 'true' : 'false'
  renderInto('scene-hud', sceneHud(state, helpers, mainSceneMode()))
  if (sceneFailed) {
    const item = panel === 'inspect' ? inspection : printView && state.tier ? state.job || state.completed || state : null
    renderInto('renderer-fallback', `${item ? thumbnail(item.model, '', item.color) : icon('printer', 54)}
      <p>${t('3D недоступно. Играть можно в 2D.', '3D is unavailable. You can keep playing in 2D.')}</p>`)
  }
  document.querySelector('#controls').hidden = !printView
  renderInto('controls', printView ? printPanel(state, helpers) : '')
  renderInto('screen-content', printView ? quickCatalogue(state, helpers) : screen === 'catalog' ? fullCatalogue(state, helpers, filter) :
    screen === 'printers' ? printerShop(state, helpers) : screen === 'materials' ? materialShop(state, helpers) :
    renderManagement(screen, state, helpers) || '')
  document.querySelector('.workspace-content').classList.toggle('print-view', printView)
  renderInto('mobile-nav', `<button type="button" class="mobile-nav-open" data-ui="navigation">${icon('list', 20)} <span>${t('Разделы','Sections')}</span></button>
    ${['print','catalog','collection','orders'].map(sectionButton).join('')}`)
  renderInto('footer', `<div><span class="save-dot ${saveEnabled ? '' : 'save-error'}"></span>${saveEnabled ? t('Прогресс сохраняется','Progress autosaved') : t('Хранилище недоступно','Storage unavailable')}</div>
    <div class="footer-stats">${icon('layers', 14)} ${t('Напечатано','Printed')} <b>${fmt(state.stats.printed)}</b><span></span>${icon('archive', 14)} ${t('В коллекции','Collected')} <b>${state.collection.length}</b></div>
    ${state.tier && platform.rewardedAvailable?.() ? `<button type="button" class="text-button ad-bonus" data-ui="reward">${icon('bolt',14)} ${t(`Видео +${ECONOMY.rewardMaterialGrams} г PLA`, `Video +${ECONOMY.rewardMaterialGrams} g PLA`)}</button>` : `<div class="footer-version">v${version}</div>`}`)
  renderModal()
  renderStartup()
  refreshFrame()
  requestAnimationFrame(() => scene?.resize())
}

function refreshFrame() {
  const now = pauseStarted ?? Date.now()
  const progress = printProgress(state, now)
  const source = panel === 'inspect' && inspection ? inspection : state.job || state.completed || state
  const finish = finishFor(state.job === source ? undefined : source.finish)
  const sceneStage = document.querySelector('#scene-stage')
  if (scene && !sceneStage?.hidden) {
    scene.update({
      tier: state.activeTier || state.tier,
      stage: state.stage,
      progress,
      durationSeconds: state.job ? (state.job.ends - state.job.started) / 1000 : 0,
      collectionModel: inspection?.model,
      inspect: panel === 'inspect',
      printing: Boolean(state.job),
      paused: pauseStarted !== null,
      model: source.model,
      color: source.color,
      material: source.material,
      rarity: finish.premium ? finish.rarity : source.rarity,
      finish: finish.id,
      ready: Boolean(state.completed),
      mode: mainSceneMode(),
      equipment: state.equipment,
      staff: state.staff,
      collection: state.collection,
      lines: state.lines,
      quality: state.settings.quality,
      glow: true
    })
  }
  if (state.job) {
    const percent = Math.max(0, Math.min(100, Math.floor(progress * 100)))
    const number = document.querySelector('[data-progress-number]')
    if (number) {
      number.textContent = `${percent}%`
      const bar = document.querySelector('[data-progress-bar]')
      bar.style.width = `${percent}%`
      bar.parentElement.setAttribute('aria-valuenow', percent)
      const left = Math.max(0, Math.ceil((state.job.ends - now) / 1000))
      document.querySelector('[data-progress-detail]').textContent = t(`Осталось ${left} с`, `${left} s remaining`)
    }
  }
  audio.setPrinting(Boolean(state.job) && pauseStarted === null)
}

function setPanel(next) {
  if (waitingForProgress) return
  if (next && !panel) {
    focusBeforePanel = { element: document.activeElement, selector: focusSelector(document.activeElement) }
  }
  panel = next
  if (next !== 'inspect') inspection = null
  platform.setPlaying(!['menu', 'settings'].includes(panel))
  draw()
  if (next) document.querySelector('.close-modal')?.focus()
  else if (focusBeforePanel) {
    const { element, selector } = focusBeforePanel
    const restored = element?.isConnected ? element : selector && document.querySelector(`${selector}:not([hidden])`)
    restored?.focus?.({ preventScroll: true })
    focusBeforePanel = null
  }
}

async function maybeInterstitial() {
  if (!platform.available() || state.job || state.completed || Date.now() - previousInterstitial < 10 * 60_000) return
  previousInterstitial = Date.now()
  try { await platform.interstitial() } catch { /* An ad failure leaves gameplay available. */ }
}

async function rewarded() {
  if (adPending || !platform.rewardedAvailable() || state.job) {
    if (state.job) toast(t('Бонус доступен после печати', 'The bonus is available after printing'), true)
    return
  }
  adPending = true
  const id = window.crypto?.randomUUID?.() ?? `ad-${Date.now()}`
  let shown = false
  try { shown = await platform.rewarded() } finally { adPending = false }
  if (shown) withProgressLock(() => run('reward', { id, kind: 'material' }))
  else toast(t('Видео недоступно', 'Video unavailable'), true)
}

function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
  else if (dom.requestFullscreen) dom.requestFullscreen().catch(() => {})
  else toast(t('Полноэкранный режим недоступен', 'Fullscreen is unavailable'), true)
}

function dispatch(event) {
  if (waitingForProgress) return
  if (handleManagementClick(event, run, state, draw)) return
  const button = event.target.closest('button,[data-ui]')
  if (!button || button.disabled) return
  const { nav, action, ui } = button.dataset
  if (nav) {
    navigate(nav)
    return
  }
  if (action) {
    const payload = { ...button.dataset }
    delete payload.action
    for (const key of ['tier','x','y','slot','grams','color','qty','volume']) if (payload[key] !== undefined) payload[key] = Number(payload[key])
    for (const key of ['repeat','autoBuy','autoSell']) if (payload[key] !== undefined) payload[key] = payload[key] === 'true'
    const result = run(action, payload)
    if (action === 'upgradeRoom' && result.ok && panel) setPanel('')
    return
  }
  if (ui === 'choose-model') {
    const product = productFor(button.dataset.id)
    if (!isUnlocked(state, product)) {
      toast(t(`Нужен чертёж и принтер ур. ${product.tier}`, `Requires blueprint and tier ${product.tier} printer`), true)
      return
    }
    const result = run('selectBlueprint', { id: product.id })
    if (result.ok && screen === 'catalog') navigate('print')
  } else if (ui === 'settings' || ui === 'menu' || ui === 'expansion') setPanel(ui)
  else if (ui === 'close') setPanel('')
  else if (ui === 'sound') run('settings', { sound: state.settings.sound === false })
  else if (ui === 'fullscreen') fullscreen()
  else if (ui === 'reset-camera') scene?.resetCamera()
  else if (ui === 'zoom-out') scene?.setZoom(-1)
  else if (ui === 'zoom-in') scene?.setZoom(1)
  else if (ui === 'reward') void rewarded()
  else if (ui === 'navigation') dom.classList.toggle('nav-open')
}

function change(event) {
  if (handleManagementChange(event, run, state, draw)) return
  const { id, value, checked } = event.target
  if (id === 'material-select') run('selectMaterial', { id: value })
  else if (id === 'catalogue-filter') { filter = value; draw() }
  else if (id === 'language') run('settings', { locale: value })
  else if (id === 'sound-toggle') run('settings', { sound: checked })
  else if (id === 'music-toggle') run('settings', { music: checked })
  else if (id === 'quality-select') run('settings', { quality: value })
  else if (id === 'sound-volume' || id === 'music-volume') {
    const key = id === 'sound-volume' ? 'soundVolume' : 'musicVolume'
    run('settings', { [key]: Number(value) / 100 })
  }
}

dom.innerHTML = `
  <header id="header" class="topbar"></header>
  <div class="game-body">
    <aside id="side" class="side-panel"></aside>
    <main class="workspace-content">
      <div id="heading" class="workspace-heading"></div>
      <div class="work-grid">
        <div id="production-top" class="production-top" hidden></div>
        <section id="scene-stage" class="scene-stage" aria-label="3D" >
          <canvas id="workshop-canvas" tabindex="0"></canvas>
          <div id="scene-hud" class="scene-hud"></div>
          <div class="renderer-fallback" id="renderer-fallback" hidden></div>
        </section>
        <aside id="controls" class="controls-panel"></aside>
        <div id="screen-content" class="screen-content"></div>
      </div>
    </main>
  </div>
  <nav class="mobile-nav" id="mobile-nav"></nav>
  <footer class="footer" id="footer"></footer>
  <div id="startup-status" class="startup-status" role="status" hidden></div>
  <div id="dialog-layer" class="dialog-layer" hidden></div>
  <div id="toast" class="toast-region" aria-live="polite"></div>
`

const canvas = document.querySelector('#workshop-canvas')
try {
  scene = createScene(canvas, { onSelectEquipment(id) {
    const entry = document.querySelector(`[data-manage="tile"][data-id="${CSS.escape(String(id))}"]`)
    if (!entry) return
    entry.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    entry.click()
  } })
} catch (error) {
  sceneFailed = true
  canvas.hidden = true
  document.querySelector('#renderer-fallback').hidden = false
}

dom.addEventListener('click', event => {
  if (waitingForProgress) return
  const command = event.target.closest('[data-action], [data-manage], [data-ui="choose-model"], [data-ui="sound"]')
  if (command) withProgressLock(() => dispatch(event))
  else dispatch(event)
})
dom.addEventListener('change', event => {
  if (!waitingForProgress) withProgressLock(() => change(event))
})
dom.addEventListener('pointerdown', () => { pointerActiveUntil = Date.now() + 300 }, { passive: true })
for (const type of ['dragstart', 'dragover', 'drop', 'dragend']) {
  dom.addEventListener(type, event => handleManagementDrag(event, run, state, draw, withProgressLock))
}
document.addEventListener('keydown', event => {
  if (waitingForProgress) return
  if (event.key === 'Escape') {
    if (panel) setPanel('')
    else if (dom.classList.contains('nav-open')) dom.classList.remove('nav-open')
    else setPanel('menu')
  }
  if (['INPUT','SELECT','TEXTAREA','BUTTON'].includes(event.target.tagName)) return
  if (event.code === 'Space' && screen === 'print' && state.tier && !panel && !state.job && !state.completed) {
    event.preventDefault()
    withProgressLock(() => run('print'))
  }
  if (event.key.toLowerCase() === 'r') scene?.resetCamera()
})
window.addEventListener('resize', () => scene?.resize())
window.addEventListener('storage', event => { if (event.key === saveKey) syncLocal() })
document.addEventListener('visibilitychange', () => { if (document.hidden) save(true) })
window.addEventListener('pagehide', () => save())
window.setInterval(() => {
  if (waitingForProgress || pauseStarted !== null) return
  const now = Date.now()
  const jobBefore = state.job
  if (tick(state, now)) {
    pendingDraw = true
    if (jobBefore && state.completed) {
      const rarity = finishFor(state.completed.finish).rarity
      audio.play(['rare','epic','legendary'].includes(rarity) ? 'rare' : 'finish')
      save(true)
      draw()
    }
  }
  const editing = document.activeElement?.matches('input, select, textarea') || document.querySelector('.mg-floor-grid[data-dragging]')
  if (pendingDraw && !editing && pointerActiveUntil <= now && now - lastDraw >= 900) {
    save()
    draw()
  }
  refreshFrame()
}, 120)
window.setInterval(() => { if (!document.hidden) save(true) }, 10_000)

function hasOfflineReport(report) {
  return report && (report.earned || report.produced || report.shipped || report.materialUsed ||
    (report.elapsed >= 60_000 && report.blocked.length))
}

if (hasOfflineReport(report)) panel = 'offline'
audio.configure(state.settings)
draw()
const atlas = new Image()
atlas.onload = () => {
  document.documentElement.style.setProperty('--product-atlas', `url("${atlas.src}")`)
  document.documentElement.classList.add('has-atlas')
}
atlas.src = import.meta.env.BASE_URL + 'product-atlas.webp'

function finishStartup({ locale: platformLocale, cloudState } = {}) {
  syncLocal()
  if (waitingForProgress) {
    const local = parseProgress(observedLocal) ?? saved
    const localTime = local?.savedAt ?? local?.lastSeen ?? 0
    const cloudTime = cloudState?.savedAt ?? cloudState?.lastSeen ?? 0
    const localHasPrinter = local?.tier > 0
    const cloudHasPrinter = cloudState?.tier > 0
    const preferCloud = Number.isFinite(cloudState?.money)
      && (!local || (localHasPrinter === cloudHasPrinter ? cloudTime > localTime : cloudHasPrinter))
    const snapshot = preferCloud ? cloudState : local
    if (snapshot) {
      const now = Date.now()
      state = migrate(snapshot, now)
      report = offline(state, now)
      if (pauseStarted !== null) pauseStarted = now
    }
    panel = hasOfflineReport(report) ? 'offline' : ''
    waitingForProgress = false
  }
  if (!state.settings.locale) state.settings.locale = browserLocale
  if (!state.settings.localeManual && platformLocale) state.settings.locale = validLocale(platformLocale)
  audio.configure(state.settings)
  platformReady = true
  platform.ready()
  platform.setPlaying(!['menu', 'settings'].includes(panel))
  draw()
  if (panel === 'offline') document.querySelector('.close-modal')?.focus()
  save(true)
}

platform.init().then(finishStartup, () => finishStartup())
