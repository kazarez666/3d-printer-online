import { PRODUCTS } from './products.js'
import { INTRO_ORDERS, PRINTERS, MATERIALS, STAGES, isUnlocked, estimatePrint, orderEligible } from './sim.js'
import { icon, thumbnail, colorHex, rarityClass, escape } from './ui.js'
import { filamentCost, finishFor, finishOdds, salePrice } from './economy.js'

const rarityName = {
  common: ['Обычный', 'Common'], uncommon: ['Необычный', 'Uncommon'], rare: ['Редкий', 'Rare'],
  epic: ['Эпический', 'Epic'], legendary: ['Легендарный', 'Legendary']
}

export function itemRarity(rarity, t) {
  return t(...(rarityName[rarity] || rarityName.common))
}

export function productFor(id) {
  return PRODUCTS.find(product => product.id === id) || PRODUCTS[0]
}

export function materialFor(id) {
  return MATERIALS.find(material => material.id === id) || MATERIALS[0]
}

export function stageFor(state) {
  return STAGES.find(entry => entry.stage === state.stage) || STAGES[state.stage] || STAGES[0]
}

export function printerFor(tier) {
  return PRINTERS.find(printer => printer.tier === tier) || PRINTERS[0]
}

export function productName(product, t) {
  return t(product.ru, product.en)
}

function card(product, state, h) {
  const { t } = h
  const locked = !isUnlocked(state, product)
  const picked = state.model === product.id
  const switchesPrinter = !locked && product.tier > state.activeTier
  return `<button class="blueprint-card ${picked ? 'selected' : ''} ${locked ? 'locked' : ''} rarity-${rarityClass(product.rarity)}" data-ui="choose-model" data-id="${product.id}" type="button" ${locked ? 'aria-disabled="true"' : ''} ${picked ? 'aria-pressed="true"' : ''}>
    <div class="blueprint-preview">${thumbnail(product.id)}<span class="blueprint-tag">${locked ? icon('lock', 13) : picked ? icon('check', 13) : `<i></i>`}</span></div>
    <span class="blueprint-name">${escape(productName(product, t))}</span>
    <span class="blueprint-meta">${locked || switchesPrinter ? t(`Принтер ур. ${product.tier}`, `Tier ${product.tier} printer`) : `${product.seconds} ${t('с', 's')} <i></i> ${product.grams} ${t('г','g')}`}</span>
  </button>`
}

export function quickCatalogue(state, h) {
  const { t } = h
  const starter = ['cat', 'duck', 'rocket', 'gear'].map(productFor)
  const available = PRODUCTS.filter(product => isUnlocked(state, product) && product.tier === Math.max(1, state.activeTier || state.tier))
  const options = state.tier <= 1 ? starter : [...available.slice(0, 4), ...starter].slice(0, 4)
  if (!options.some(product => product.id === state.model)) options.splice(options.length - 1, 1, productFor(state.model))
  return `<section class="quick-catalogue" aria-label="${t('Чертежи', 'Blueprints')}">
    <header><div class="section-label">${icon('layers', 18)} <h2>${t('Быстрый выбор', 'Quick select')}</h2></div>
    <button class="text-button" type="button" data-nav="catalog">${t('Все чертежи', 'All blueprints')} ${icon('chevron', 15)}</button></header>
    <div class="quick-grid">${options.map(product => card(product, state, h)).join('')}</div>
  </section>`
}

export function fullCatalogue(state, h, filter) {
  const { t } = h
  const available = PRODUCTS.filter(product => isUnlocked(state, product)).length
  const list = filter === 'available' ? PRODUCTS.filter(product => isUnlocked(state, product)) :
    filter !== 'all' ? PRODUCTS.filter(product => product.tier === Number(filter)) : PRODUCTS
  return `<div class="wide-panel">
    <div class="catalogue-toolbar">
      <span>${t('Открыто', 'Unlocked')} <strong>${available} / ${PRODUCTS.length}</strong></span>
      <label class="select-label"><span class="sr-only">${t('Фильтр','Filter')}</span><select id="catalogue-filter">
        ${[['all', t('Все чертежи','All blueprints')], ['available', t('Доступные','Available')], ...[1,2,3,4,5].map(i => [i, t(`Принтер ур. ${i}`, `Printer tier ${i}`)])].map(([value, label]) => `<option value="${value}" ${String(value) === filter ? 'selected' : ''}>${label}</option>`).join('')}
      </select></label>
    </div>
    <div class="catalogue-grid">${list.map(product => card(product, state, h)).join('')}</div>
  </div>`
}

export function printerShop(state, h) {
  const { t, money } = h
  const illustrations = ['starter', 'advanced', 'professional', 'multicolor', 'industrial']
  return `<div class="shop-grid">${PRINTERS.map((printer, index) => {
    const owned = state.ownedPrinters?.includes(printer.tier) || state.tier === printer.tier
    const selected = owned && (state.activeTier || state.tier) === printer.tier
    const purchasable = !owned && printer.tier <= state.tier + 1
    const speed = printer.speed ? `×${printer.speed}` : `${printer.tier}/5`
    return `<article class="shop-card">
      <div class="printer-illustration ${illustrations[index]}"><div class="printer-outline"><i></i><b></b><em></em></div><span class="tier-marker">${t('Уровень','Tier')} ${printer.tier}</span></div>
      <div class="shop-body">
        <h2>${escape(t(printer.ru, printer.en))}</h2>
        <p>${t(...([
          ['Открытая рама для игрушек и простых деталей.', 'Open frame for toys and simple parts.'],
          ['Широкая платформа и жёсткая двойная рама.', 'Wider build plate and reinforced twin frame.'],
          ['Закрытая камера для точных деталей.', 'Enclosed build chamber for precision parts.'],
          ['Несколько цветов на одном изделии.', 'Combine several colours in one print.'],
          ['Большая термокамера для крупных серий.', 'Large heated chamber for industrial batches.']
        ][index]))}</p>
        <div class="shop-info"><span>${icon('bolt', 15)} ${speed}</span>${owned ? t('В наличии','Owned') : money(printer.cost)}</div>
        <button class="${purchasable || owned && !selected ? 'secondary' : 'quiet'}" type="button" data-action="${owned ? 'usePrinter' : 'buyPrinter'}" data-tier="${printer.tier}" ${selected || !owned && !purchasable ? 'disabled' : ''}>
          ${selected ? t('Выбран','Selected') : owned ? t('Установить','Use printer') : purchasable ? t('Купить принтер','Buy printer') : t('Закрыто','Locked')}
        </button>
      </div>
    </article>`
  }).join('')}</div>`
}

export function materialShop(state, h) {
  const { t, money, fmt } = h
  return `<div class="shop-grid material-shop">${MATERIALS.map(material => {
    const color = colorHex(material.colors?.[0])
    const locked = state.tier < (material.minTier || material.tier || 1)
    const grams = Number(material.grams || material.pack || 250)
    const cost = material.cost ?? material.price ?? 0
    return `<article class="shop-card">
      <div class="spool-illustration" style="--filament:${color}"><span class="illustrated-spool"><i></i></span><span class="tier-marker">${fmt(state.stock[material.id] || 0)} ${t('г', 'g')}</span></div>
      <div class="shop-body"><h2>${escape(t(material.ru, material.en))}</h2>
      <div class="material-palette" aria-hidden="true">${(material.colors || []).map(value => `<i style="--swatch:${colorHex(value)}"></i>`).join('')}</div>
      <div class="shop-info"><span>${icon('spool', 15)} ${fmt(grams)} ${t('г','g')}</span>${money(cost)}</div>
      <button class="secondary" data-action="buyMaterial" data-id="${material.id}" type="button" ${locked ? 'disabled' : ''}>${locked ? t('Нужен принтер ур. ', 'Requires tier ') + (material.minTier || material.tier) : t('Купить катушку','Buy spool')}</button>
      </div>
    </article>`
  }).join('')}</div>`
}

const modes = [['fast','Быстро','Fast'], ['standard','Стандарт','Standard'], ['fine','Точно','Fine']]
const multiplierFormats = {
  ru: new Intl.NumberFormat('ru', { maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat('en', { maximumFractionDigits: 2 })
}

function formatMultiplier(finish, t) {
  return `×${multiplierFormats[t('ru', 'en')].format(1 + finish.premium)}`
}

function describeFinishOdds(mode, h) {
  const { t, fmt } = h
  return `<details class="finish-odds">
    <summary>${t('Шансы отделки','Finish odds')}</summary>
    <table>
      <thead><tr><th scope="col">${t('Отделка', 'Finish')}</th><th scope="col">${t('Шанс', 'Odds')}</th><th scope="col">${t('Продажа', 'Sale')}</th></tr></thead>
      <tbody>${finishOdds(mode).map(finish => `<tr><th scope="row" class="rarity-${finish.rarity}">${t(finish.ru, finish.en)}</th><td>${fmt(finish.chance)}%</td><td>${formatMultiplier(finish, t)}</td></tr>`).join('')}</tbody>
    </table>
    <p>${t('Отделка выпадает при ручной печати. Множитель действует при свободной продаже.', 'Finishes are rolled on manual prints. Multipliers apply to open sales.')}</p>
  </details>`
}

function describeSaleEstimate(product, material, estimate, h) {
  const { t, money } = h
  const price = salePrice(product, material, estimate.quality, 'standard')
  const cost = filamentCost(material, estimate.grams)
  return `<dl class="sale-estimate" data-sale-estimate>
    <div><dt>${t('Обычная продажа', 'Standard sale')}</dt><dd data-sale-price>${money(price)}</dd></div>
    <div><dt>${t('Стоимость пластика', 'Filament cost')}</dt><dd data-sale-cost>≈${money(cost)}</dd></div>
    <div class="sale-profit"><dt>${t('Прибыль', 'Profit')}</dt><dd data-sale-profit>≈${money(price - cost)}</dd></div>
  </dl>`
}

export function printPanel(state, h) {
  const { t, money, fmt } = h
  const product = productFor(state.job?.model || state.completed?.model || state.model)
  const material = materialFor(state.job?.material || state.completed?.material || state.material)
  const ready = state.completed
  const finish = finishFor(ready?.finish)
  const firstOrder = state.orders.find(order => order.id === INTRO_ORDERS.first.id)
  const linkedOrder = ready?.orderId && state.orders.find(order => order.id === ready.orderId && order.expires > h.now)
  const relevantOrder = linkedOrder || firstOrder
  const eligible = orderEligible(state, relevantOrder)
  const canShip = ready && relevantOrder && eligible.length >= relevantOrder.qty && eligible.some(item => item.id === ready.id)
  const busy = Boolean(state.job)
  const stock = state.stock[material.id] || 0
  const notInstalled = state.tier === 0
  const starter = printerFor(1)
  const color = state.job?.color ?? ready?.color ?? state.color ?? product.color
  const editable = !notInstalled && !busy && !ready
  const quality = state.qualityMode || 'standard'
  const tier = state.activeTier || state.tier || 1
  const estimate = estimatePrint(state, product.id, material.id, tier, quality, h.now)
  const estSeconds = state.job ? (state.job.ends - state.job.started) / 1000 : estimate?.seconds || product.seconds
  const grams = state.job?.grams || estimate?.grams || product.grams
  const shownSeconds = fmt(Math.round(estSeconds * 10) / 10)
  return `<div class="control-heading"><div class="control-icon">${icon('settings', 20)}</div>
      <div><h2>${t('Пульт печати', 'Print control')}</h2><span>${t('Подготовка задания','Prepare your print job')}</span></div>
    </div>
    <div class="control-content">
      <div class="field-heading"><span>${t('Чертёж', 'Blueprint')}</span><button class="text-button" data-nav="catalog" type="button">${t('Сменить','Change')} ${icon('chevron', 15)}</button></div>
      <div class="selected-object rarity-${rarityClass(ready?.rarity || product.rarity)}">
        <div class="selected-object-art">${thumbnail(product.id, '', color)}</div>
        <div class="selected-object-copy"><strong>${escape(productName(product, t))}</strong><span class="rarity-text"><i></i> ${itemRarity(ready?.rarity || product.rarity, t)}</span>
        <div class="selected-object-spec"><span>${icon('timer', 14)} ${shownSeconds} ${t('с','s')}</span><span>${icon('spool',14)} ${grams} ${t('г','g')}</span></div>
        ${ready ? `<span data-print-finish="${finish.id}" class="print-finish rarity-${finish.rarity}">${icon('sparkles', 13)} ${t(finish.ru, finish.en)}${finish.premium ? ` · ${formatMultiplier(finish, t)}` : ''}</span>` : ''}
        </div>
      </div>
      <div class="field-heading material-heading"><span>${t('Материал', 'Material')}</span><button class="text-button" data-nav="materials" type="button">${t('Магазин','Shop')} ${icon('chevron',15)}</button></div>
      <label class="material-picker">${icon('spool', 22)}<span class="sr-only">${t('Материал','Material')}</span><select id="material-select" ${editable ? '' : 'disabled'}>
        ${MATERIALS.map(entry => `<option value="${entry.id}" ${entry.id === material.id ? 'selected' : ''} ${tier < (entry.minTier || 1) || product.materials?.length && !product.materials.includes(entry.id) ? 'disabled' : ''}>${escape(t(entry.ru, entry.en))}</option>`).join('')}
      </select><span class="material-in-stock ${stock < grams ? 'shortage' : ''}">${fmt(stock)} ${t('г', 'g')}</span>${icon('down', 15)}</label>
      <div class="field-heading color-heading"><span>${t('Цвет', 'Colour')}</span></div>
      <div class="swatches" role="group" aria-label="${t('Цвет пластика','Filament colour')}">
        ${(material.colors || []).slice(0, 10).map((value, index) => `<button class="swatch ${value === color ? 'chosen' : ''}" data-action="selectColor" data-color="${value}" style="--swatch:${colorHex(value)}" type="button" aria-label="${material.colorNames?.[index] ? escape(t(...material.colorNames[index])) : colorHex(value)}" aria-pressed="${value === color}" ${editable ? '' : 'disabled'}>${value === color ? icon('check', 14) : ''}</button>`).join('')}
      </div>
      <div class="field-heading quality-heading"><span>${t('Режим печати', 'Print mode')}</span></div>
      <div class="segments" role="group" aria-label="${t('Режим печати','Print mode')}">
        ${modes.map(([value, ru, en]) => `<button type="button" class="${quality === value ? 'selected' : ''}" data-action="setQualityMode" data-id="${value}" aria-pressed="${quality === value}" ${editable ? '' : 'disabled'}>${t(ru, en)}</button>`).join('')}
      </div>
      ${state.stats.printed > 0 && editable && estimate ? describeSaleEstimate(product, material, estimate, h) : ''}
      ${state.stats.printed > 0 && editable ? describeFinishOdds(quality, h) : ''}
    </div>
    <div class="control-action">
      ${notInstalled ? `<button class="primary" data-action="buyPrinter" data-tier="1" type="button">${icon('truck', 21)} <span>${t('Купить первый принтер','Buy your first printer')}</span><b>${money(starter.cost)}</b></button>
          <p class="control-context">${icon('info', 14)} ${t('Принтер поставят на рабочий стол','The printer will be set up on your workbench')}</p>` :
        ready ? `<div class="completed-banner">${icon('check', 19)} <span><b>${t('Изделие готово','Print complete')}</b><small>${t('Качество', 'Quality')} ${ready.quality}%</small></span></div>
          ${canShip ? `<button class="primary" data-action="shipOrder" data-id="${escape(relevantOrder.id)}" type="button">${icon('truck', 21)} <span>${relevantOrder === firstOrder ? t('Отправить первый заказ','Ship first order') : t('Отправить заказ','Ship order')}</span><b>${money(relevantOrder.pay)}</b></button>` : ''}
          <button class="${canShip ? 'secondary order-sell' : 'primary'}" data-action="sell" type="button">${icon('coin', canShip ? 15 : 21)} <span>${t('Продать изделие','Sell print')}</span><b>${money(ready.price)}</b></button>
          <div class="completed-actions"><button type="button" class="secondary" data-action="collect">${icon('archive', 15)} ${t('На полку','To shelf')}</button><button type="button" class="secondary" data-action="take" ${linkedOrder ? 'data-return-to-orders="true"' : ''}>${icon('package', 15)} ${t('На склад','To storage')}</button></div>` :
        busy ? `<div class="progress-box"><div><span>${icon('layers',17)} ${t('Печать идёт','Printing')}</span><b data-progress-number>0%</b></div><div class="progress-track" role="progressbar" aria-label="${t('Прогресс печати','Print progress')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i data-progress-bar></i></div><p data-progress-detail></p></div>` :
        `<button class="primary" data-action="print" type="button">${icon('play', 22)} <span>${t('Начать печать','Start printing')}</span><b>${shownSeconds} ${t('с', 's')}</b></button>
         <p class="control-context">${icon('info', 14)} ${state.tutorial === 1 ? t('Запустите пробную печать','Start your first test print') : t('Пробел для запуска печати','Press Space to start printing')}</p>`}
      ${relevantOrder && !busy && !canShip ? `<button class="first-order-link" type="button" data-nav="orders">
        ${icon('clipboard', 19)} <span><strong>${relevantOrder === firstOrder ? t('Первый заказ','First order') : t('К заказам','Back to orders')}</strong><small>${escape(productName(productFor(relevantOrder.model), t))} ×${relevantOrder.qty} · ${linkedOrder ? t(`Готово ${eligible.length} / ${linkedOrder.qty}`, `Ready ${eligible.length} / ${linkedOrder.qty}`) : money(relevantOrder.pay)}</small></span>
        ${icon('chevron', 15)}
      </button>` : ''}
    </div>`
}

export function sceneHud(state, h, mode) {
  const { t } = h
  const selected = printerFor(state.activeTier || state.tier)
  const status = state.job ? ['Печать идёт','Printing'] : state.completed ? ['Печать завершена','Print complete'] :
    state.tier ? ['Готов к печати','Ready to print'] : ['Ожидает установки','Awaiting installation']
  return `<div class="scene-top"><div class="scene-ident">
    <span class="scene-device">${icon('printer', 16)} ${mode === 'collection' ? t('Коллекционная полка','Collection shelf') : mode === 'factory' ? escape(t(stageFor(state).ru, stageFor(state).en)) : escape(t(selected.ru, selected.en))}</span>
    ${mode === 'printer' ? `<span class="scene-status ${state.job ? 'busy' : ''} ${state.tier ? 'online' : ''}"><i></i>${t(...status)}</span>` : ''}</div>
    <button class="scene-button scene-full" data-ui="fullscreen" title="${t('На весь экран','Fullscreen')}" aria-label="${t('На весь экран','Fullscreen')}" type="button">${icon('maximize', 18)}</button>
  </div>
  <div class="scene-bottom">
    <div class="scene-hint"><span class="orbit-icon">${icon('rotate',14)}</span> <span>${t('Перетащите для вращения','Drag to orbit')}</span></div>
    <div class="scene-tools">
      <button class="scene-button" data-ui="zoom-out" type="button" title="${t('Отдалить','Zoom out')}" aria-label="${t('Отдалить','Zoom out')}">${icon('minus', 19)}</button>
      <button class="scene-button" data-ui="zoom-in" type="button" title="${t('Приблизить','Zoom in')}" aria-label="${t('Приблизить','Zoom in')}">${icon('plus', 19)}</button>
      <button class="scene-button" data-ui="reset-camera" type="button" title="${t('Сбросить камеру','Reset camera')}" aria-label="${t('Сбросить камеру','Reset camera')}">${icon('rotate', 17)}</button>
    </div>
  </div>`
}
