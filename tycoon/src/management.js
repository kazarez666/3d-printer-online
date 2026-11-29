import * as simulation from './sim.js';
import { COLLECTIONS, PRODUCTS } from './products.js';
import { filamentCost, finishFor } from './economy.js';
import './management.css';

const productsById = new Map(PRODUCTS.map(product => [product.id, product]));
const state = {
    factoryTab: 'overview', build: '', move: '', collectionSort: 'shelf', collectionFilter: '', inspect: '',
    lines: {}, orderFilter: '', warehouseFilter: '', batchModel: '', batchQty: 3,
};

const rarityNames = {
    common: ['Обычное', 'Common'], uncommon: ['Необычное', 'Uncommon'], rare: ['Редкое', 'Rare'],
    epic: ['Эпическое', 'Epic'], legendary: ['Легендарное', 'Legendary'],
};
const phaseNames = {
    idle: ['Ожидание', 'Idle'], material: ['Подача материала', 'Feeding material'],
    print: ['Печать', 'Printing'], printing: ['Печать', 'Printing'],
    process: ['Обработка', 'Finishing'], processing: ['Обработка', 'Finishing'],
    inspection: ['Контроль качества', 'Quality control'], quality: ['Контроль качества', 'Quality control'], inspect: ['Контроль качества', 'Quality control'],
    pack: ['Упаковка', 'Packing'], packaging: ['Упаковка', 'Packing'],
    storage: ['Склад', 'Storage'], store: ['Склад', 'Storage'], warehouse: ['Склад', 'Storage'],
    ship: ['Отправка', 'Shipping'], shipping: ['Отправка', 'Shipping'],
};
const blockNames = {
    materials: ['Закончился материал', 'Out of material'], funds: ['Недостаточно средств', 'Insufficient funds'],
    full: ['Склад заполнен', 'Warehouse full'], warehouse: ['Склад заполнен', 'Warehouse full'],
    staff: ['Назначьте оператора', 'Assign an operator'], operator: ['Назначьте оператора', 'Assign an operator'],
    packer: ['Не хватает упаковщиков', 'Not enough packers'], packing: ['Упаковка занята', 'Packing at capacity'],
    packaging: ['Упаковка занята', 'Packing at capacity'], processing: ['Обработка занята', 'Finishing at capacity'],
    printer: ['Принтер недоступен', 'Printer unavailable'], empty: ['Очередь пуста', 'Queue empty'],
    paused: ['Пауза', 'Paused'], queue: ['Очередь пуста', 'Queue empty'],
    inspection: ['Контроль качества занят', 'Quality control at capacity'], shipping: ['Отгрузка занята', 'Dispatch at capacity'], research: ['Требуется исследование', 'Research required'], quality: ['Контроль качества занят', 'Quality control at capacity'],
};

export function productionBlockLabel(code, h) {
    return label(blockNames[code], h, ['Линия ожидает ресурсы', 'Line waiting for resources']);
}
const orderNames = {
    personal: ['Частный заказ', 'Custom order'], wholesale: ['Оптовый заказ', 'Bulk order'],
    individual: ['Частный заказ', 'Custom order'], custom: ['Частный заказ', 'Custom order'],
    retail: ['Частный заказ', 'Custom order'], bulk: ['Оптовый заказ', 'Bulk order'],
    corporate: ['Корпоративный контракт', 'Corporate contract'], contract: ['Корпоративный контракт', 'Corporate contract'],
};
const stationIcons = {
    printer: 'printer', table: 'grid', rack: 'layers', storage: 'box', material: 'layers', warehouse: 'archive',
    processing: 'settings', quality: 'check', pack: 'package', packaging: 'package', shipping: 'truck', dispatch: 'truck',
    research: 'flask', lab: 'flask', conveyor: 'truck', logistics: 'truck', robot: 'settings',
};

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function itemName(product, h) {
    return h.t(product?.ru || 'Изделие', product?.en || 'Product');
}

function label(pair, h, fallback = ['Другое', 'Other']) {
    return h.t(...(pair || fallback));
}

function categoryLabel(category, h) {
    if (COLLECTIONS[category]) return h.t(COLLECTIONS[category].ru, COLLECTIONS[category].en);
    return h.t('Изделия', 'Products');
}

function desc(definition, h, fallback = [' ', ' ']) {
    const detail = definition?.description;
    if (Array.isArray(detail)) return label(detail, h, fallback);
    return h.t(definition?.ruDetail ?? definition?.descriptionRu ?? definition?.descRu ?? detail?.ru ?? fallback[0], definition?.enDetail ?? definition?.descriptionEn ?? definition?.descEn ?? detail?.en ?? fallback[1]);
}

function meter(value, max, note = '') {
    const fraction = max > 0 ? Math.min(100, Math.max(0, Math.round(value / max * 100))) : 0;
    return `<div class="mg-meter" role="progressbar" aria-label="${esc(note)}" aria-valuenow="${fraction}" aria-valuemin="0" aria-valuemax="100"><span style="width:${fraction}%"></span></div>`;
}

function icon(h, name) {
    return `<span class="mg-icon" aria-hidden="true">${h.icon(name) || h.icon('box') || ''}</span>`;
}

function blank(h, glyph, title, detail, action = '') {
    return `<div class="mg-empty">${icon(h, glyph)}<h3>${esc(title)}</h3><p>${esc(detail)}</p>${action}</div>`;
}

function simButton(action, content, params = {}, { disabled = false, primary = false, title = '' } = {}) {
    const attrs = Object.entries(params).map(([key, value]) => `data-${key}="${esc(value)}"`).join(' ');
    return `<button type="button" class="mg-button${primary ? ' is-primary' : ''}" data-action="${action}" ${attrs} ${disabled ? 'disabled' : ''} ${title ? `title="${esc(title)}"` : ''}>${content}</button>`;
}

function manageButton(action, content, params = {}, { disabled = false, active = false, primary = false, title = '' } = {}) {
    const attrs = Object.entries(params).map(([key, value]) => `data-${key}="${esc(value)}"`).join(' ');
    return `<button type="button" class="mg-button${primary ? ' is-primary' : ''}${active ? ' is-active' : ''}" data-manage="${action}" ${attrs} ${disabled ? 'disabled' : ''} ${title ? `title="${esc(title)}"` : ''}>${content}</button>`;
}

function option(value, text, selected, disabled = false) {
    return `<option value="${esc(value)}" ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}>${esc(text)}</option>`;
}

function stat(h, glyph, value, title) {
    return `<div class="mg-stat">${icon(h, glyph)}<div><strong>${esc(value)}</strong><span>${esc(title)}</span></div></div>`;
}

function countColor(value) {
    return `#${(Number(value) >>> 0).toString(16).padStart(6, '0').slice(-6)}`;
}

function choices(collection, filter, s) {
    if (filter === 'rarity') return [...collection].sort((a, b) => collectibleRank(b) - collectibleRank(a));
    if (filter === 'name') return [...collection].sort((a, b) => String(productsById.get(a.model)?.[s.settings.locale]).localeCompare(String(productsById.get(b.model)?.[s.settings.locale]), s.settings.locale));
    return [...collection].sort((a, b) => (a.slot ?? 999) - (b.slot ?? 999));
}

function rarityWeight(id) {
    return Object.keys(rarityNames).indexOf(id);
}

function collectibleRank(item) {
    return Math.max(rarityWeight(item.rarity), rarityWeight(finishFor(item.finish).rarity));
}

function itemFinishBadge(item, h) {
    const finish = finishFor(item.finish);
    if (!finish.premium) return '';
    return `<span class="print-finish rarity-${finish.rarity}" data-item-finish="${finish.id}">${icon(h, 'sparkles')} ${h.t(finish.ru, finish.en)}</span>`;
}

function collectionView(s, h) {
    const collection = s.collection || [];
    if (!collection.length) return blank(h, 'layers', h.t('Полка ждёт первую модель', 'The shelf awaits its first model'), h.t('В мастерской выберите «В коллекцию» после завершения печати. Здесь можно осматривать и расставлять изделия.', 'Choose “Collect” after a print finishes. Then inspect and arrange the pieces here.'), manageButton('go', h.t('К принтеру', 'Back to printer'), { page: 'print' }, { primary: true }));
    const categories = [...new Set(PRODUCTS.map(product => product.category))];
    const group = state.collectionFilter;
    const shown = choices(collection.filter(item => !group || productsById.get(item.model)?.category === group), state.collectionSort, s);
    const cap = simulation.shelfCapacity(s);
    const shelfCodes = new Set(collection.filter(item => Number.isInteger(item.slot) && item.slot >= 0).map(item => item.slot));
    const allSets = simulation.getCollectionSets(s);
    const vacancies = Array.from({ length: cap }, (_, slot) => slot).filter(slot => !shelfCodes.has(slot)).slice(0, 5);
    return `<div class="mg-stat-row">${stat(h, 'layers', `${h.fmt(new Set(collection.map(item => item.model)).size)} / ${PRODUCTS.length}`, h.t('Моделей в коллекции', 'Models collected'))}${stat(h, 'grid', `${shelfCodes.size} / ${cap}`, h.t('Мест занято', 'Shelf spaces used'))}${stat(h, 'trophy', `${collection.filter(item => collectibleRank(item) >= 2).length}`, h.t('Редкие и выше', 'Rare and higher'))}</div>
        <div class="mg-toolbar"><label>${h.t('Подборка', 'Set')}<select data-manage-field="collectionFilter">${option('', h.t('Все изделия', 'All items'), !group)}${categories.map(id => option(id, categoryLabel(id, h), group === id)).join('')}</select></label><label>${h.t('Сортировка', 'Sort by')}<select data-manage-field="collectionSort">${option('shelf', h.t('Порядок на полке', 'Shelf position'), state.collectionSort === 'shelf')}${option('rarity', h.t('Редкость', 'Rarity'), state.collectionSort === 'rarity')}${option('name', h.t('Название', 'Name'), state.collectionSort === 'name')}</select></label>${state.inspect ? manageButton('inspect', `${icon(h, 'grid')}${h.t('Общий вид', 'Full shelf')}`) : ''}</div>
        <div class="mg-set">${allSets.filter(set => group ? set.id === group : set.count > 0).map(set => `<div><strong>${esc(categoryLabel(set.id, h))}</strong> ${set.count} / ${set.total}${meter(set.count, set.total, h.t('Прогресс набора', 'Set progress'))}${set.claimed ? `<small class="mg-success">${icon(h, 'check')}${h.t('Награда получена', 'Reward earned')}</small>` : `<small>${h.t('Награда', 'Reward')} ${h.money(set.reward)}</small>`}</div>`).join('')}</div>
        <div class="mg-products">${shown.map(item => collectionCard(item, cap, state.inspect, shelfCodes, h)).join('')}${group ? '' : vacancies.map(n => `<div class="mg-shelf-empty">${icon(h, 'layers')}<span>${h.t('Свободное место', 'Empty slot')} ${n + 1}</span></div>`).join('')}</div>
        ${shown.length === 0 ? blank(h, 'archive', h.t('В подборке пока пусто', 'This set is empty'), h.t('Допечатайте изделия этой категории, чтобы продолжить набор.', 'Print more items in this category to fill the set.')) : ''}`;
}

function collectionCard(item, cap, inspected, slots, h) {
    const product = productsById.get(item.model);
    const name = itemName(product, h);
    return `<article class="mg-product" data-rarity="${esc(item.rarity)}"><button type="button" class="mg-render" data-manage="inspect" data-id="${esc(item.id)}" aria-pressed="${inspected === item.id}" aria-label="${esc(h.t('Осмотреть', 'Inspect') + ' ' + name)}">${h.thumbnail(item.model, name, item.color)}<span>${icon(h, 'rotate')}</span></button><div class="mg-card-body"><h3>${esc(name)}</h3><span class="mg-rarity">${label(rarityNames[item.rarity], h)}</span>${itemFinishBadge(item, h)}<label class="mg-field">${h.t('Место на полке', 'Shelf position')}<select data-manage-field="shelfSlot" data-id="${esc(item.id)}">${option(-1, h.t('В запасе', 'In storage'), item.slot == null || item.slot < 0)}${Array.from({ length: cap }, (_, slot) => option(slot, `${slot + 1}${slots.has(slot) && item.slot !== slot ? h.t(' · обмен', ' · swap') : ''}`, item.slot === slot)).join('')}</select></label></div></article>`;
}

function minutesUntil(time, h) {
    const minutes = Math.max(0, Math.ceil((Number(time) - h.now) / 60000));
    if (minutes >= 120) return `${Math.ceil(minutes / 60)} ${h.t('ч', 'h')}`;
    return `${minutes} ${h.t('мин', 'min')}`;
}

function ordersView(s, h) {
    const orders = s.orders || [];
    const available = orders.filter(order => !state.orderFilter || order.kind === state.orderFilter);
    const kinds = [...new Set(orders.map(order => order.kind))];
    return `<div class="mg-stat-row">${stat(h, 'archive', h.fmt(orders.length), h.t('Открыто заказов', 'Open orders'))}${stat(h, 'truck', h.fmt(s.stats.orders || 0), h.t('Выполнено заказов', 'Orders fulfilled'))}</div>
        ${kinds.length > 1 ? `<div class="mg-toolbar"><label>${h.t('Тип заказа', 'Order type')}<select data-manage-field="orderFilter">${option('', h.t('Все заказы', 'All orders'), !state.orderFilter)}${kinds.map(id => option(id, label(orderNames[id], h), id === state.orderFilter)).join('')}</select></label></div>` : ''}
        ${available.length ? `<div class="mg-order-list">${available.map(order => orderCard(order, s, h)).join('')}</div>` : blank(h, 'box', h.t('Сейчас заказов нет', 'No orders right now'), h.t('Новые заказы появятся с развитием бизнеса.', 'New orders will arrive as your business grows.'))}`;
}

function orderPlanEstimate(plan, h) {
    const { kind, material, mode, tier, quality, grams, seconds, materialCost, payrollCost, profit } = plan;
    if (!material || !plan.qty) return '';
    const filament = simulation.MATERIALS.find(entry => entry.id === material);
    const printer = simulation.PRINTERS[tier - 1];
    const setting = simulation.PRINT_MODES[mode];
    const duration = seconds < 60
        ? `${h.fmt(Math.ceil(seconds))} ${h.t('с', 's')}`
        : `${h.fmt(Math.ceil(seconds / 60))} ${h.t('мин', 'min')}`;
    const printCost = kind === 'batch' ? h.t('Пластик и работа', 'Filament and labor') : h.t('Стоимость пластика', 'Filament cost');
    const costs = h.money(materialCost + payrollCost);
    const processor = kind === 'batch' ? h.t('Принтер цеха', 'Workshop printer') : h.t('Личный принтер', 'Personal printer');
    const planTitle = plan.qty < plan.missing ? `<span>${h.t('Следующая печать', 'Next print')}</span>` : '';
    const estimateProfit = Number.isFinite(profit)
        ? `<div><dt>${h.t('Останется после допечатки', 'Order payout after remaining costs')}</dt><dd data-order-plan-profit${profit < 0 ? ' class="mg-warning"' : ''}>≈ ${h.money(profit)}</dd></div>`
        : '';
    return `<div class="mg-order-plan" data-order-estimate="${kind}">${planTitle}<div class="mg-order-plan-machine">${icon(h, 'printer')}<span>${processor} · ${esc(h.t(printer.ru, printer.en))}</span></div>
        <dl><div><dt>${h.t('Пластик', 'Filament')}</dt><dd>${esc(h.t(filament.ru, filament.en))} · ${h.fmt(grams)} ${h.t('г', 'g')}</dd></div>
        <div><dt>${h.t('Печать', 'Print')}</dt><dd>${esc(h.t(setting.ru, setting.en))} · ${h.fmt(quality)}% · ≈ ${duration}</dd></div>
        <div><dt>${printCost}</dt><dd data-order-plan-cost>≈ ${costs}</dd></div>${estimateProfit}</dl></div>`;
}

function buyMissingFilament(s, materialId, shortage, h) {
    const material = simulation.MATERIALS.find(entry => entry.id === materialId);
    const cost = material ? filamentCost(material, shortage) : 0;
    if (!material || shortage <= 0 || shortage > material.grams * 4 || cost > s.money) {
        return manageButton('go', h.t('В магазин пластика', 'Go to filament shop'), { page: 'materials' });
    }
    const grams = h.fmt(shortage);
    const purchase = h.t(`Купить ${grams} г · ${h.money(cost)}`, `Buy ${grams} g · ${h.money(cost)}`);
    return simButton('buyMaterial', purchase, { id: materialId, grams: shortage }, { primary: true });
}

function orderPlanAction(plan, s, h) {
    const { kind, code, qty } = plan;
    if (!code && kind) {
        const print = kind === 'batch'
            ? h.t(`Напечатать ещё ${h.fmt(qty)}`, `Print ${h.fmt(qty)} more`)
            : h.t('Напечатать 1 шт.', 'Print 1 item');
        const action = kind === 'batch' ? 'launchOrderBatch' : 'launchOrderPrint';
        const { material, mode, tier, printer, color, grams, materialCost, payrollCost } = plan;
        const params = { id: plan.order.id, qty, material, mode, tier, color, grams, 'material-cost': materialCost, 'payroll-cost': payrollCost };
        if (printer) params.printer = printer;
        return [simButton(action, `${icon(h, 'printer')}${print}`, params, { primary: true }), ''];
    }
    const go = (page, ru, en) => manageButton('go', h.t(ru, en), { page });
    switch (code) {
        case 'queued': {
            const { line } = plan;
            if (!line) return [go('print', 'К принтеру', 'Go to printer'), ''];
            if (!line.running) {
                const resume = simButton('toggleLine', h.t('Продолжить печать', 'Resume printing'), { id: line.id }, { primary: true });
                return [resume, productionBlockLabel('paused', h)];
            }
            const detail = line.blocked ? productionBlockLabel(line.blocked, h) : '';
            if (line.blocked === 'materials') {
                const material = simulation.MATERIALS.find(entry => entry.id === (line.queue[0]?.material ?? line.material));
                const name = material && h.t(material.ru, material.en);
                const note = name ? h.t(`Линия ждёт пластик ${name}.`, `The line needs ${name} filament.`) : detail;
                return [go('materials', 'В магазин пластика', 'Go to filament shop'), note];
            }
            if (line.blocked === 'full') return [go('warehouse', 'На склад', 'Go to warehouse'), detail];
            if (line.blocked === 'staff') return [go('staff', 'К персоналу', 'Go to staff'), detail];
            return [manageButton('go', h.t('К линии', 'Go to line'), { page: 'factory', tab: 'lines', id: line.id }), detail];
        }
        case 'busy':
            return [go('print', 'К принтеру', 'Go to printer'), h.t('Завершите текущую работу на личном принтере.', 'Finish the current work at your personal printer.')];
        case 'materials': {
            const grams = h.fmt(plan.shortage);
            const note = h.t(`Не хватает ${grams} г пластика.`, `You need ${grams} g more filament.`);
            return [buyMissingFilament(s, plan.material, plan.shortage, h), note];
        }
        case 'full':
            return [go('warehouse', 'На склад', 'Go to warehouse'), h.t('Освободите место на складе для партии.', 'Make room in the warehouse for this batch.')];
        case 'staff':
            return [go('staff', 'К персоналу', 'Go to staff'), h.t('Для партии нужен свободный оператор.', 'The batch needs an available operator.')];
        case 'quality':
            return [go('printers', 'К принтерам', 'Go to printers'), h.t('Доступные настройки не дают нужного качества.', 'Available settings fall short of the required quality.')];
        case 'locked':
            return [go('catalog', 'К чертежам', 'Go to blueprints'), h.t('Нужен доступный чертёж и подходящий принтер.', 'An unlocked blueprint and a compatible printer are needed.')];
        case 'expired':
            return ['', h.t('Срок заказа истёк.', 'The order has expired.')];
        default:
            return ['', ''];
    }
}

function orderCard(order, s, h) {
    const product = productsById.get(order.model);
    const name = itemName(product, h);
    const qty = order.qty || 1;
    const first = order.id === simulation.INTRO_ORDERS.first.id;
    const workshop = order.id === simulation.INTRO_ORDERS.workshop.id;
    const plan = first || workshop ? null : simulation.getOrderPrintPlan(s, order, h.now);
    const available = plan?.available ?? Math.min(qty, simulation.orderEligible(s, order).length);
    const completed = available >= qty && plan?.code !== 'expired';
    const kind = first ? h.t('Первый заказ', 'First order') : workshop ? h.t('Первая партия', 'First batch') : label(orderNames[order.kind], h);
    let action;
    let status = '';
    let quote = '';
    if (completed) {
        action = simButton('shipOrder', `${icon(h, 'truck')}${h.t('Отправить', 'Ship order')}`, { id: order.id }, { primary: true });
    } else if (workshop) {
        action = manageButton('go', h.t('К линии', 'Go to production'), { page: 'factory' });
    } else if (first) {
        action = manageButton('printOrder', `${icon(h, 'printer')}${h.t('Выбрать модель', 'Select model')}`, { id: order.id }, { disabled: Boolean(s.job || s.completed) });
    } else {
        const [button, detail] = orderPlanAction(plan, s, h);
        action = button;
        quote = orderPlanEstimate(plan, h);
        const pending = plan.pending > 0 ? h.t(`В печати или очереди ${h.fmt(plan.pending)} шт.`, `${h.fmt(plan.pending)} in print or queue.`) : '';
        const remaining = Math.max(0, plan.missing - plan.pending);
        const needed = remaining > plan.qty
            ? h.t(`Нужно напечатать ещё ${h.fmt(remaining)} шт.`, `${h.fmt(remaining)} more to print.`)
            : '';
        status = [pending, needed, detail].filter(Boolean).join(' ');
    }
    return `<article class="mg-order" data-order-id="${esc(order.id)}">
        <div class="mg-order-visual">${h.thumbnail(order.model, name, order.color)}</div>
        <div class="mg-order-body"><div class="mg-meta"><span class="mg-chip">${kind}</span>${order.expires && !first && !workshop ? `<span>${icon(h, 'clock')}${esc(minutesUntil(order.expires, h))}</span>` : ''}</div>
            <h3>${esc(name)} <small>×${h.fmt(qty)}</small></h3>
            <div class="mg-order-spec">${h.t('Качество', 'Quality')} ≥ ${h.fmt(order.minQuality || 0)}%${order.color != null ? ` <span class="mg-color" style="--swatch:${countColor(order.color)}" role="img" aria-label="${h.t('Цвет заказа', 'Order color')}"></span>` : ''}</div>
            <div class="mg-numerator"><span>${h.t('Готово к отправке', 'Ready to ship')}</span><strong>${h.fmt(available)} / ${h.fmt(qty)}</strong></div>
            ${meter(available, qty, h.t('Готовность поставки', 'Fulfillment progress'))}
            ${status ? `<p data-order-status>${esc(status)}</p>` : ''}${quote}
        </div>
        <div class="mg-order-actions"><strong aria-label="${esc(h.t('Оплата заказа', 'Order payout'))} ${h.money(order.pay)}">${h.money(order.pay)}</strong>${action}</div>
    </article>`;
}

function warehouseView(s, h) {
    const inventory = s.inventory || [];
    const capac = simulation.warehouseCapacity(s);
    const materials = (simulation.MATERIALS || []).filter(material => (s.stock[material.id] || 0) > 0);
    const stacks = new Map();
    for (const item of inventory) {
        if (state.warehouseFilter && item.model !== state.warehouseFilter) continue;
        const key = `${item.model}/${item.color}/${item.material}/${finishFor(item.finish).id}/${item.quality}/${item.price}`;
        if (!stacks.has(key)) stacks.set(key, []);
        stacks.get(key).push(item);
    }
    const filter = [...new Set(inventory.map(item => item.model))];
    return `<div class="mg-stat-row">${stat(h, 'archive', `${h.fmt(inventory.length)} / ${h.fmt(capac)}`, h.t('Заполненность склада', 'Warehouse usage'))}${stat(h, 'layers', `${h.fmt(Object.values(s.stock).reduce((a, b) => a + b, 0))} ${h.t('г', 'g')}`, h.t('Запас пластика', 'Filament stock'))}${stat(h, 'box', h.money(inventory.reduce((sum, item) => sum + (item.price || 0), 0)), h.t('Стоимость продукции', 'Inventory value'))}</div>
        ${meter(inventory.length, capac, h.t('Заполненность склада', 'Warehouse usage'))}
        <div class="mg-materials">${materials.map(material => `<span class="mg-chip"><i class="mg-color" style="--swatch:${countColor(material.colors?.[0] ?? 0x39e1be)}"></i>${esc(h.t(material.ru, material.en))} <b>${h.fmt(s.stock[material.id])} ${h.t('г', 'g')}</b></span>`).join('')}</div>
        ${filter.length > 1 ? `<div class="mg-toolbar"><label>${h.t('Модель', 'Model')}<select data-manage-field="warehouseFilter">${option('', h.t('Все модели', 'All models'), !state.warehouseFilter)}${filter.map(id => option(id, itemName(productsById.get(id), h), id === state.warehouseFilter)).join('')}</select></label></div>` : ''}
        ${stacks.size ? `<div class="mg-products">${[...stacks.values()].map(items => warehouseCard(items, h)).join('')}</div>` : blank(h, 'archive', h.t('Здесь хранится готовая продукция', 'Finished products are stored here'), h.t('После печати выберите «На склад» или настройте производственную линию.', 'Store a completed print or set up a production line.'), manageButton('go', h.t('К принтеру', 'Back to printer'), { page: 'print' }, { primary: true }))}`;
}

function warehouseCard(items, h) {
    const [item] = items;
    const name = itemName(productsById.get(item.model), h);
    return `<article class="mg-product" data-rarity="${esc(item.rarity)}"><div class="mg-render">${h.thumbnail(item.model, name, item.color)}<b class="mg-quantity">×${h.fmt(items.length)}</b></div><div class="mg-card-body"><h3>${esc(name)}</h3><span class="mg-rarity">${label(rarityNames[item.rarity], h)}</span>${itemFinishBadge(item, h)}<span class="mg-line-value">${h.t('Качество', 'Quality')} ${h.fmt(item.quality)}%</span><div class="mg-card-actions">${simButton('sell', h.money(item.price), { id: item.id }, { primary: true, title: h.t('Продать одно изделие', 'Sell one item') })}${simButton('collect', icon(h, 'layers'), { id: item.id }, { title: h.t('В коллекцию', 'Add to collection') })}</div></div></article>`;
}

function roomOffer(s, h) {
    const next = (simulation.STAGES || [])[s.stage + 1];
    if (!next) return '';
    const offer = simulation.getRoomOffer(s);
    const price = offer.cost ?? next.cost;
    const tier = offer.minTier ?? next.minTier;
    const reputation = offer.minRep ?? next.minRep;
    const eligible = offer.eligible && offer.affordable;
    return `<article class="mg-room-offer"><div class="mg-room-symbol">${icon(h, 'building')}</div><div class="mg-room-copy"><span>${h.t('Следующий этап', 'Next stage')}</span><h3>${esc(h.t(next.ru, next.en))}</h3><p>${esc(desc(next, h))}</p><div class="mg-room-reqs"><span class="${s.tier >= tier ? 'is-met' : ''}">${icon(h, s.tier >= tier ? 'check' : 'printer')}${h.t('Принтер', 'Printer level')} ${s.tier}/${tier}</span><span class="${s.reputation >= reputation ? 'is-met' : ''}">${icon(h, s.reputation >= reputation ? 'check' : 'star')}${h.t('Репутация', 'Reputation')} ${s.reputation}/${reputation}</span><span>${icon(h, 'grid')}${next.dimensions.join(' × ')}</span></div></div><div class="mg-room-action">${simButton('upgradeRoom', `${h.t('Переехать', 'Move in')} <b>${h.money(price)}</b>`, {}, { disabled: !eligible, primary: true })}</div></article>`;
}

function factoryView(s, h) {
    const lineHelp = `<p class="mg-line-help">${h.t('Линия — это очередь одного принтера. Подключите принтер, добавьте модели в очередь и запустите печать.', 'A line is the queue for one printer. Set it up, add items to its queue and start printing.')}</p>`;
    const details = state.factoryTab === 'lines' ? lineHelp + linesView(s, h)
        : state.factoryTab === 'floor' ? floorView(s, simulation.STAGES[s.stage], h) : '';
    return details + roomOffer(s, h);
}

export function showProductionScene() {
    return state.factoryTab !== 'lines';
}

export function renderProductionTop(s, h) {
    const tabs = [
        ['overview', h.t('Партии', 'Batches')],
        ['floor', h.t('План цеха', 'Floor plan')],
        ['lines', h.t('Настройка линий', 'Line setup')],
    ];
    const tabButtons = tabs.map(([tab, name]) =>
        manageButton('factoryTab', name, { tab }, { active: state.factoryTab === tab })
    ).join('');
    const overview = state.factoryTab === 'overview' ? workshopIntro(s, h) || productionOverview(s, h) : '';
    return `<div class="management production-header"><nav class="mg-tabs" aria-label="${h.t('Разделы производства', 'Production sections')}">${tabButtons}</nav>${overview}</div>`;
}

function productionOverview(s, h) {
    const job = simulation.getQuickBatchStatus(s);
    const done = job && job.produced >= job.qty;
    const orders = s.orders.filter(order => order.expires > h.now);
    const ready = orders.filter(order => simulation.orderEligible(s, order).length >= order.qty).length;
    const openOrders = manageButton('browseOrders', h.t('Открыть заказы', 'Open orders'), {}, { primary: ready > 0 });
    const inventory = manageButton('browseWarehouse', h.t('Склад и продажа', 'Warehouse and sales'));
    const lines = manageButton('factoryTab', h.t('Настроить линии', 'Manage lines'), { tab: 'lines' });
    const orderSummary = ready
        ? h.t(`К отправке готово ${h.fmt(ready)} из ${h.fmt(orders.length)} заказов`, `${h.fmt(ready)} of ${h.fmt(orders.length)} orders ready to ship`)
        : h.t(`Открытых заказов — ${h.fmt(orders.length)}`, `${h.fmt(orders.length)} open orders`);
    const shortcuts = `<div class="mg-batch-shortcuts" data-workshop-next-order><small>${orderSummary}</small><div class="mg-tabs">${openOrders}${inventory}${lines}</div></div>`;
    const activity = s.stage >= 2 && s.lines.length ? simulation.getProduction(s) : null;
    const stats = activity ? `<div class="mg-stat-row">
        ${stat(h, 'printer', `${activity.running} / ${activity.lanes}`, h.t('Запущено линий', 'Lines running'))}
        ${stat(h, 'bolt', `${h.fmt(activity.rate)} ${h.t('шт/мин', 'pcs/min')}`, h.t('Производительность', 'Throughput'))}
        ${stat(h, 'package', h.fmt(activity.waiting), h.t('Линий в ожидании', 'Lines waiting'))}
        ${stat(h, 'coin', h.money(activity.profit), h.t('Прибыль за минуту', 'Profit per minute'))}
        </div>` : '';
    return `${job ? quickBatchStatus(job, done, s, h) : ''}${job && !done ? '' : quickBatchForm(s, h)}${shortcuts}${stats}`;
}

function quickBatchStatus(job, done, s, h) {
    const { model, qty, produced, line } = job;
    const name = itemName(productsById.get(model), h);
    const title = done ? h.t('Партия готова', 'Batch complete') : h.t('Партия в работе', 'Batch in progress');
    const counter = h.t('Поступило на склад', 'Delivered to the warehouse');
    let action = '';
    let detail = '';
    if (done) {
        if (s.inventory.some(item => item.model === model)) {
            action = manageButton('browseWarehouse', h.t('Продать со склада', 'Sell from warehouse'), { id: model }, { primary: true });
        }
    } else if (!line.running) {
        detail = h.t('Печать на паузе.', 'Printing is paused.');
        action = simButton('toggleLine', h.t('Продолжить печать', 'Resume printing'), { id: line.id }, { primary: true });
    } else if (line.blocked === 'materials') {
        const material = line.queue[0]?.material ?? line.material;
        const filament = simulation.MATERIALS.find(entry => entry.id === material);
        const name = filament && h.t(filament.ru, filament.en);
        detail = name ? h.t(`Нужен пластик ${name}.`, `The batch needs ${name} filament.`) : productionBlockLabel(line.blocked, h);
        action = manageButton('go', h.t('В магазин пластика', 'Go to filament shop'), { page: 'materials' }, { primary: true });
    } else if (line.blocked === 'full') {
        detail = productionBlockLabel(line.blocked, h);
        action = manageButton('browseWarehouse', h.t('Освободить склад', 'Make room in storage'), {}, { primary: true });
    } else if (line.blocked === 'staff') {
        detail = productionBlockLabel(line.blocked, h);
        action = manageButton('go', h.t('К персоналу', 'Go to staff'), { page: 'staff' }, { primary: true });
    } else {
        detail = line.blocked ? productionBlockLabel(line.blocked, h) : label(phaseNames[line.phase], h, ['В работе', 'In progress']);
    }
    return `<article class="mg-room-offer production-card mg-batch-status" data-production-job>
        <div class="mg-room-copy"><h3>${title}</h3><p>${esc(name)} · ${h.fmt(qty)} ${h.t('шт.', 'pcs')}${detail ? ` · ${esc(detail)}` : ''}</p>
        <div class="mg-numerator"><span>${counter}</span><strong>${h.fmt(produced)} / ${h.fmt(qty)}</strong></div>
        ${meter(produced, qty, counter)}</div>${action ? `<div class="mg-room-action">${action}</div>` : ''}</article>`;
}

function quickBatchForm(s, h) {
    const printers = s.equipment.filter(device => device.type === 'printer');
    const maxTier = printers.length ? Math.max(...printers.map(device => device.tier)) : s.tier;
    const products = PRODUCTS.filter(product => product.tier <= maxTier && simulation.isUnlocked(s, product));
    const model = products.find(product => product.id === state.batchModel)
        || products.find(product => product.id === simulation.INTRO_ORDERS.workshop.model)
        || products[0];
    const { batchQty: qty } = state;
    const plan = simulation.getQuickBatchPlan(s, { model: model?.id, qty }, h.now);
    const models = products.map(product => option(product.id, itemName(product, h), product === model)).join('');
    const sizes = simulation.QUICK_BATCH_SIZES.map(size => option(size, `${h.fmt(size)} ${h.t('шт.', 'pcs')}`, size === qty)).join('');
    const [action, detail] = quickBatchAction(plan, s, h);
    const filament = simulation.MATERIALS.find(material => material.id === plan.material);
    const printer = simulation.PRINTERS[plan.tier - 1];
    const estimate = filament && printer ? `<div class="mg-batch-plan" data-production-estimate>
        <small>${h.t('Принтер', 'Printer')} · ${esc(h.t(printer.ru, printer.en))}</small>
        <dl>
            <div><dt>${h.t('Пластик', 'Filament')}</dt><dd>${h.fmt(plan.grams)} ${h.t('г', 'g')} · ${esc(h.t(filament.ru, filament.en))}</dd></div>
            <div><dt>${h.t('Время', 'Time')}</dt><dd>≈ ${plan.seconds < 60 ? `${h.fmt(Math.ceil(plan.seconds))} ${h.t('с', 's')}` : `${h.fmt(Math.ceil(plan.seconds / 60))} ${h.t('мин', 'min')}`}</dd></div>
            <div><dt>${h.t('Прибыль при продаже', 'Profit if sold')}</dt><dd data-batch-profit${plan.profit < 0 ? ' class="mg-warning"' : ''}>≈ ${h.money(plan.profit)}</dd></div>
        </dl>
        </div>` : '';
    const preview = model ? `<span class="mg-batch-preview">${h.thumbnail(model.id, itemName(model, h), plan.color)}</span>` : '';
    return `<article class="mg-room-offer production-card mg-batch-form" data-production-batch>
        <div class="mg-batch-heading">${preview}<div class="mg-room-copy"><h3>${h.t('Напечатать партию', 'Print a batch')}</h3><p>${h.t('Выберите игрушку и количество. Готовые изделия поступят на склад.', 'Choose an item and quantity. Finished items go to the warehouse.')}</p></div></div>
        <div class="mg-batch-fields">
            <label class="mg-field">${h.t('Игрушка', 'Item')}<select id="quick-batch-model" data-manage-field="batchModel" ${model ? '' : 'disabled'}>${models}</select></label>
            <label class="mg-field">${h.t('Количество', 'Quantity')}<select id="quick-batch-qty" data-manage-field="batchQty">${sizes}</select></label>
        </div>
        ${estimate}
        ${detail || action ? `<div class="mg-batch-action">${detail ? `<p data-batch-status>${esc(detail)}</p>` : ''}${action}</div>` : ''}
        </article>`;
}

function quickBatchAction(plan, s, h) {
    const { model, qty, material, mode, tier, printer, color, grams, materialCost, payrollCost, code } = plan;
    const go = (page, ru, en) => manageButton('go', h.t(ru, en), { page }, { primary: true });
    switch (code) {
        case '':
            return [simButton('launchQuickBatch', `${icon(h, 'play')}${h.t('Запустить печать', 'Start printing')}`,
                { model, qty, material, mode, tier, printer, color, grams, 'material-cost': materialCost, 'payroll-cost': payrollCost }, { primary: true }), ''];
        case 'materials':
            return [buyMissingFilament(s, material, plan.shortage, h),
                h.t(`Не хватает ${h.fmt(plan.shortage)} г пластика.`, `You need ${h.fmt(plan.shortage)} g more filament.`)];
        case 'staff':
            return [go('staff', 'К персоналу', 'Go to staff'), h.t('Для печати нужен свободный оператор.', 'Printing needs an available operator.')];
        case 'printer':
            return [manageButton('factoryTab', h.t('Открыть план цеха', 'Open floor plan'), { tab: 'floor' }, { primary: true }),
                h.t('Установите подходящий принтер на плане цеха.', 'Place a compatible printer on the floor plan.')];
        case 'busy':
            return [manageButton('factoryTab', h.t('Проверить принтеры', 'Check printers'), { tab: 'lines' }),
                h.t('Подходящие принтеры заняты. Можно дождаться окончания печати.', 'Compatible printers are busy. Wait for a print to finish.')];
        case 'full':
            return [manageButton('browseWarehouse', h.t('Освободить склад', 'Make room in storage'), {}, { primary: true }),
                h.t('Освободите место или выберите меньшую партию.', 'Make room or choose a smaller batch.')];
        default:
            return [go('catalog', 'К чертежам', 'Go to blueprints'), h.t('Выберите доступную игрушку для печати.', 'Choose an unlocked item to print.')];
    }
}

function workshopIntro(s, h) {
    const intro = simulation.getWorkshopIntro(s);
    if (!intro) return '';
    const { order, line, launchPrinter, hireCost, available } = intro;
    let tip;
    let button = '';
    if (available >= order.qty) {
        tip = h.t('Партия готова. Подтвердите отправку покупателю.', 'The batch is ready. Confirm shipping to the customer.');
        button = simButton('shipOrder', h.t('Отправить партию', 'Ship batch'), { id: order.id }, { primary: true });
    } else if (!line && launchPrinter && s.money >= hireCost) {
        tip = hireCost
            ? h.t('Оператор начнёт печать на свободном принтере. Готовые утята попадут на склад.', 'An operator will start printing on a free printer. Finished ducklings will go to storage.')
            : h.t('Оператор уже есть. Запустите печать и дождитесь, пока утята попадут на склад.', 'Your operator is ready. Start printing and wait for the ducklings to reach storage.');
        const start = hireCost
            ? h.t(`Нанять и запустить · ${h.money(hireCost)}`, `Hire and start · ${h.money(hireCost)}`)
            : h.t('Запустить партию', 'Start batch');
        button = simButton('launchWorkshopBatch', start, {}, { primary: true });
    } else if (!line && launchPrinter) {
        const shortfall = h.money(hireCost - s.money);
        tip = h.t(`На найм оператора не хватает ${shortfall}. Продайте несколько изделий с ручного принтера.`, `Earn ${shortfall} more to hire an operator. You can sell prints from your manual printer.`);
        button = manageButton('go', h.t('К ручной печати', 'Back to manual printing'), { page: 'print' }, { primary: true });
    } else if (!line) {
        tip = h.t('Для партии нужен свободный принтер. Его можно добавить на плане цеха или освободить во вкладке «Настройка линий».', 'The batch needs a free printer. Build one on the floor plan or free up a printer on the Line setup tab.');
        button = manageButton('factoryTab', h.t('Открыть план цеха', 'Open floor plan'), { tab: 'floor' }, { primary: true });
    } else if (line.blocked === 'staff' || !s.staff.operator) {
        tip = h.t('Назначьте оператора на этот принтер в разделе «Персонал».', 'Assign an operator to this printer in Staff.');
        button = manageButton('go', h.t('К персоналу', 'Go to staff'), { page: 'staff' }, { primary: true });
    } else if (!line.product && !line.queue.length) {
        tip = h.t('В партии не хватает изделий. Добавьте их в очередь.', 'Some pieces are missing. Queue the remaining prints.');
        button = simButton('topUpWorkshopLine', h.t('Допечатать партию', 'Queue missing prints'), {}, { primary: true });
    } else if (!line.running) {
        tip = h.t('Партия в очереди. Запустите линию, чтобы принтер начал работу.', 'The batch is queued. Start the line to begin printing.');
        button = simButton('toggleLine', h.t('Запустить линию', 'Start line'), { id: line.id }, { primary: true });
    } else if (line.blocked === 'materials') {
        tip = productionBlockLabel(line.blocked, h);
        button = simButton('buyMaterial', h.t('Купить PLA', 'Buy PLA'), { id: 'pla' }, { primary: true });
    } else if (line.blocked === 'full') {
        tip = productionBlockLabel(line.blocked, h);
        button = manageButton('go', h.t('Освободить место на складе', 'Make room in the warehouse'), { page: 'warehouse' }, { primary: true });
    } else {
        tip = line.blocked ? productionBlockLabel(line.blocked, h) : h.t('Линия работает. Готовые утята поступят на склад.', 'The line is running. Finished ducklings will go to storage.');
    }
    const title = h.t('Первая партия — 3 утёнка', 'First batch — 3 ducklings');
    return `<article class="mg-room-offer production-card" data-workshop-guide><div class="mg-room-copy"><h3>${title}</h3><p>${esc(tip)}</p><div class="mg-room-reqs"><span>${h.t('Готово', 'Ready')} ${Math.min(available, order.qty)} / ${order.qty}</span><span>${h.t('За заказ', 'Order payout')} <b>${h.money(order.pay)}</b></span></div></div>${button ? `<div class="mg-room-action">${button}</div>` : ''}</article>`;
}

function floorView(s, stage, h) {
    const [width, height] = stage.dimensions;
    const occupies = new Map(s.equipment.map(equipment => [`${equipment.x}/${equipment.y}`, equipment]));
    const station = simulation.EQUIPMENT.find(def => def.id === state.build);
    const moving = s.equipment.find(equipment => equipment.id === state.move);
    const hand = station ? h.t('Выберите свободную клетку', 'Choose a free tile') : moving ? h.t('Выберите клетку для переноса', 'Choose a destination tile') : h.t('Нажмите на станцию, чтобы переместить её', 'Select a station to move it');
    const tile = (column, row) => {
        const equipment = occupies.get(`${column}/${row}`);
        const definition = simulation.EQUIPMENT.find(def => def.id === equipment?.type);
        const active = moving && equipment?.id === moving.id;
        const name = definition ? h.t(definition.ru, definition.en) : h.t('Свободная клетка', 'Empty tile');
        const aria = `${name}, ${column + 1} / ${row + 1}`;
        return `<button type="button" class="mg-tile${equipment ? ' is-occupied' : ''}${(!equipment && (station || moving)) ? ' is-placeable' : ''}${active ? ' is-moving' : ''}" data-manage="tile" data-x="${column}" data-y="${row}" ${equipment ? `data-id="${esc(equipment.id)}"` : ''} aria-label="${esc(aria)}" title="${esc(aria)}" draggable="${Boolean(equipment)}" ${!equipment && !station && !moving ? 'aria-disabled="true" tabindex="-1"' : ''}><span class="mg-coord">${column + 1}.${row + 1}</span>${equipment ? `${icon(h, stationIcons[equipment.type] || 'box')}<span class="mg-tile-name">${esc(name)}</span>${equipment.tier ? `<b>${equipment.tier}</b>` : ''}` : icon(h, 'plus')}</button>`;
    };
    return `<div class="mg-floor"><div class="mg-subheading"><div><h3>${esc(h.t(stage.ru, stage.en))}</h3><p>${esc(hand)}</p></div><div>${station || moving ? manageButton('clearWork', h.t('Отмена', 'Cancel')) : `<strong>${s.equipment.length} / ${width * height}</strong>`}</div></div><div class="mg-floor-scroll"><div class="mg-floor-grid" style="--columns:${width}" aria-label="${h.t('Сетка размещения', 'Placement grid')}">${Array.from({ length: width * height }, (_, index) => tile(index % width, Math.floor(index / width))).join('')}</div></div></div>
        <div class="mg-equipment"><h3>${h.t('Строительство', 'Build stations')}</h3><div class="mg-equipment-grid">${simulation.EQUIPMENT.filter(item => item.minStage <= s.stage).map(item => equipmentCard(item, s, h)).join('')}</div>${station?.id === 'printer' ? `<label class="mg-field mg-build-tier">${h.t('Уровень принтера', 'Printer level')}<select data-manage-field="buildTier">${simulation.PRINTERS.filter(printer => printer.tier <= s.tier).map(printer => option(printer.tier, `${h.t(printer.ru, printer.en)} — ${h.money(printerBuildCost(s, printer.tier))}`, selectedBuildTier(s) === printer.tier)).join('')}</select></label>` : ''}</div>`;
}

function selectedBuildTier(s) {
    return Number(state.buildTier) || Math.min(1, s.tier);
}

function printerBuildCost(s, tier) {
    return simulation.getEquipmentCost(s, 'printer', tier);
}

function equipmentCard(equipment, s, h) {
    const chosen = state.build === equipment.id;
    const cost = equipment.id === 'printer' ? printerBuildCost(s, selectedBuildTier(s)) : equipment.cost;
    return `<button type="button" class="mg-equipment-card${chosen ? ' is-selected' : ''}" data-manage="buildPick" data-id="${esc(equipment.id)}" aria-pressed="${chosen}" draggable="${s.money >= cost}" ${s.money < cost && equipment.id !== 'printer' ? 'disabled' : ''}><div>${icon(h, stationIcons[equipment.id] || 'box')}<strong>${h.money(cost)}</strong></div><h4>${esc(h.t(equipment.ru, equipment.en))}</h4><p>${esc(desc(equipment, h))}</p></button>`;
}

function lineDefaults(printer, s) {
    const selected = productsById.get(s.model);
    const model = selected?.tier <= printer.tier && simulation.isUnlocked(s, selected) ? selected.id : 'cat';
    const matching = lineMaterials(model, printer.tier);
    const chosen = matching.find(material => material.id === s.material) ?? matching[0];
    return { model, material: chosen.id, color: chosen.colors.includes(s.color) ? s.color : chosen.colors[0], qty: 1 };
}

function lineDraft(line, printer, s) {
    if (state.lines[line.id]) return state.lines[line.id];
    return { ...lineDefaults(printer, s), model: line.model, material: line.material, color: line.color, qty: 1 };
}

function lineMaterials(model, tier) {
    const product = productsById.get(model);
    return simulation.MATERIALS.filter(item => item.minTier <= tier && (!product?.materials?.length || product.materials.includes(item.id)));
}

function lineInputs(config, suffix, printer, s, h) {
    const materials = lineMaterials(config.model, printer.tier);
    const material = materials.find(entry => entry.id === config.material) ?? materials[0];
    const palette = material?.colors || [];
    const printable = PRODUCTS.filter(product => product.tier <= printer.tier && simulation.isUnlocked(s, product));
    return `<div class="mg-line-fields"><label class="mg-field">${h.t('Чертёж', 'Blueprint')}<select data-manage-field="lineModel" data-id="${esc(suffix)}">${printable.map(product => option(product.id, itemName(product, h), config.model === product.id)).join('')}</select></label><label class="mg-field">${h.t('Материал', 'Material')}<select data-manage-field="lineMaterial" data-id="${esc(suffix)}">${materials.map(item => option(item.id, h.t(item.ru, item.en), item.id === config.material)).join('')}</select></label><fieldset class="mg-palette"><legend>${h.t('Цвет', 'Color')}</legend>${palette.map((color, index) => `<button type="button" class="mg-swatch${config.color === color ? ' is-selected' : ''}" aria-pressed="${config.color === color}" aria-label="${h.t('Цвет', 'Color')} ${index + 1}" data-manage="lineColor" data-id="${esc(suffix)}" data-color="${color}" style="--swatch:${countColor(color)}"></button>`).join('')}</fieldset></div>`;
}

const pipeline = [['printing', 'printer'], ['processing', 'settings'], ['inspection', 'check'], ['packaging', 'package'], ['warehouse', 'archive'], ['shipping', 'truck']];
const phaseAliases = { print: 'printing', process: 'processing', quality: 'inspection', inspect: 'inspection', pack: 'packaging', store: 'warehouse', storage: 'warehouse', ship: 'shipping' };

function linePipeline(phase, h) {
    const current = pipeline.findIndex(([code]) => code === (phaseAliases[phase] || phase));
    return `<div class="mg-pipeline" aria-label="${h.t('Этапы производства', 'Production stages')}">${pipeline.map(([key, glyph], index) => `<div class="${index === current ? 'is-current' : index < current ? 'is-done' : ''}" title="${label(phaseNames[key], h)}">${icon(h, glyph)}<span>${label(phaseNames[key], h)}</span></div>`).join('')}</div>`;
}

function linesView(s, h) {
    const printers = s.equipment.filter(equipment => equipment.type === 'printer');
    if (!printers.length) return blank(h, 'printer', h.t('Нужен производственный принтер', 'Place a production printer'), h.t('Установите принтер на плане цеха, чтобы запустить линию.', 'Build a printer on the floor plan to run a line.'), manageButton('factoryTab', h.t('Открыть план цеха', 'Open floor plan'), { tab: 'floor' }, { primary: true }));
    return `<div class="mg-line-list">${printers.map(printer => {
        const line = s.lines.find(entry => entry.printer === printer.id);
        return line ? lineCard(line, printer, s, h) : lineCreate(printer, s, h);
    }).join('')}</div>`;
}

function lineCreate(printer, s, h) {
    const config = state.lines[printer.id] ?? lineDefaults(printer, s);
    return `<article class="mg-line-card"><div class="mg-subheading"><div>${icon(h, 'printer')}<h3>${h.t('Принтер', 'Printer')} ${printer.x + 1}.${printer.y + 1}</h3><p>${esc(h.t(simulation.PRINTERS[printer.tier - 1]?.ru, simulation.PRINTERS[printer.tier - 1]?.en))}</p></div>${manageButton('createLine', h.t('Подключить принтер', 'Set up printer'), { id: printer.id }, { primary: true })}</div>${lineInputs(config, printer.id, printer, s, h)}</article>`;
}

function lineCard(line, printer, s, h) {
    const config = lineDraft(line, printer, s);
    const queued = (line.queue || []).reduce((count, entry) => count + entry.qty, 0);
    const canManage = (s.staff.manager || 0) > 0 || s.research.includes('logistics');
    const base = line.blocked ? productionBlockLabel(line.blocked, h) : label(phaseNames[line.phase], h, ['Ожидание', 'Idle']);
    const running = Boolean(line.running);
    const progress = Math.max(0, Math.min(1, Number(line.progress) || 0));
    return `<article class="mg-line-card" data-line-id="${esc(line.id)}"><div class="mg-subheading"><div>${icon(h, 'printer')}<h3>${h.t('Линия', 'Line')} ${printer.x + 1}.${printer.y + 1} · ${esc(itemName(productsById.get(line.model), h))}</h3><p class="${line.blocked ? 'mg-warning' : ''}">${esc(base)} · ${h.t('Выпущено', 'Produced')} ${h.fmt(line.produced || 0)}</p></div><div class="mg-inline-actions">${simButton('toggleLine', `${icon(h, running ? 'check' : 'play')}${running ? h.t('Пауза', 'Pause') : h.t('Запустить', 'Start')}`, { id: line.id }, { primary: !running })}${simButton('removeLine', icon(h, 'close'), { id: line.id }, { disabled: running || (line.phase !== 'idle' && line.phase != null), title: h.t('Удалить линию', 'Remove line') })}</div></div>
        ${linePipeline(line.phase, h)}${meter(progress, 1, h.t('Текущий этап', 'Active stage'))}${lineInputs(config, line.id, printer, s, h)}<div class="mg-line-queue"><label class="mg-field">${h.t('Размер партии', 'Batch size')}<select data-manage-field="lineQty" data-id="${esc(line.id)}">${[1, 5, 10, 20, 50, 100].map(qty => option(qty, `×${qty}`, config.qty === qty)).join('')}</select></label>${manageButton('queueLine', `${icon(h, 'plus')}${h.t('В очередь', 'Add to queue')}`, { id: line.id }, { primary: true })}${manageButton('applyLine', h.t('Сохранить параметры', 'Apply setup'), { id: line.id })}<span>${h.t('В очереди', 'Queued')} · <strong>${h.fmt(queued)}</strong></span></div>
        <div class="mg-line-options">${toggleInput(line, 'repeat', h.t('Повторять', 'Repeat'))}${toggleInput(line, 'autoBuy', h.t('Автозакупка', 'Auto resupply'), !canManage)}${toggleInput(line, 'autoSell', h.t('Автопродажа', 'Auto sell'), !canManage)}${!canManage ? `<small>${h.t('Автозакупка и автопродажа открываются с менеджером.', 'A manager unlocks automatic sourcing and sales.')}</small>` : orderBinding(line, printer, s, h)}</div>${queueSummary(line, h)}</article>`;
}

function queueSummary(line, h) {
    const queue = line.queue || [];
    if (!queue.length) return '';
    return `<div class="mg-materials" aria-label="${h.t('Состав очереди', 'Queue contents')}">${queue.map(entry => `<span class="mg-chip"><i class="mg-color" style="--swatch:${countColor(entry.color)}"></i>${esc(itemName(productsById.get(entry.model), h))} <b>×${h.fmt(entry.qty)}</b></span>`).join('')}</div>`;
}

function orderBinding(line, printer, s, h) {
    const orders = s.orders.filter(order => productsById.get(order.model)?.tier <= printer.tier);
    if (!orders.length && !line.orderId) return '';
    return `<label class="mg-field">${h.t('Автоотправка по заказу', 'Automatic order dispatch')}<select data-manage-field="lineOrder" data-id="${esc(line.id)}">${option('', h.t('Без заказа', 'No order'), !line.orderId)}${orders.map(order => option(order.id, `${itemName(productsById.get(order.model), h)} ×${order.qty}`, line.orderId === order.id)).join('')}</select></label>`;
}

function toggleInput(line, field, labelText, disabled = false) {
    return `<label class="mg-toggle"><input type="checkbox" data-manage-field="${field}" data-id="${esc(line.id)}" ${line[field] ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span>${esc(labelText)}</span></label>`;
}

function staffView(s, h) {
    if (s.stage < 1) return blank(h, 'user', h.t('Команда появится в мастерской', 'Staff unlock in the workshop'), h.t('Переедьте из домашней комнаты, чтобы открыть найм.', 'Move out of the home studio to unlock hiring.'));
    const roles = simulation.STAFF.filter(role => role.minStage <= s.stage);
    const workers = Object.values(s.staff).reduce((a, b) => a + b, 0);
    return `<div class="mg-stat-row">${stat(h, 'user', h.fmt(workers), h.t('Сотрудников', 'Hired staff'))}${stat(h, 'grid', h.fmt(Object.keys(s.assignments || {}).length), h.t('Назначенных мест', 'Assigned workstations'))}${stat(h, 'printer', h.fmt(s.staff.operator || 0), h.t('Операторов принтеров', 'Printer operators'))}</div>
        <div class="mg-card-grid">${roles.map(role => staffCard(role, s, h)).join('')}</div>
        ${s.equipment.length ? assignmentGrid(s, roles, h) : ''}`;
}

const roleGlyphs = { operator: 'printer', technician: 'settings', packer: 'package', quality: 'check', warehouse: 'archive', engineer: 'flask', manager: 'clipboard', chief: 'building' };

function staffCard(role, s, h) {
    const count = s.staff[role.id] || 0;
    return `<article class="mg-work-card"><div class="mg-work-top"><div>${icon(h, roleGlyphs[role.id] || 'user')}</div><span class="mg-chip">${h.t('Нанято', 'Hired')} ${h.fmt(count)}</span></div><h3>${esc(h.t(role.ru, role.en))}</h3><p>${esc(desc(role, h))}</p><span class="mg-line-value">${h.t('Расходы на выпуск', 'Operating cost')} · ${h.money(role.wage)}</span><footer>${simButton('hire', `${h.t('Нанять', 'Hire')} <b>${h.money(role.cost)}</b>`, { id: role.id }, { primary: true, disabled: s.money < role.cost || count >= 30 })}</footer></article>`;
}

function assignmentGrid(s, roles, h) {
    const allAssigned = Object.values(s.assignments || {});
    return `<section class="mg-assignments"><div class="mg-subheading"><div><h3>${h.t('Рабочие места', 'Workstations')}</h3><p>${h.t('Закрепите сотрудников за оборудованием.', 'Assign team members to equipment.')}</p></div>${icon(h, 'grid')}</div><div class="mg-assign-grid">${s.equipment.map(equipment => {
        const definition = simulation.EQUIPMENT.find(item => item.id === equipment.type);
        const assigned = s.assignments?.[equipment.id];
        const candidates = roles.filter(role => s.staff[role.id] > 0);
        const name = definition ? h.t(definition.ru, definition.en) : h.t('Станция', 'Station');
        return `<div class="mg-assign"><div>${icon(h, stationIcons[equipment.type] || 'box')}<strong>${esc(name)}</strong><span>${equipment.x + 1}.${equipment.y + 1}</span></div><label class="mg-field"><span class="mg-visually-hidden">${h.t('Сотрудник', 'Team member')} · ${esc(name)} ${equipment.x + 1}.${equipment.y + 1}</span><select data-manage-field="assignStaff" data-id="${esc(equipment.id)}">${option('', h.t('Без назначения', 'Unassigned'), !assigned)}${candidates.map(role => option(role.id, h.t(role.ru, role.en), assigned === role.id, assigned !== role.id && allAssigned.filter(id => id === role.id).length >= s.staff[role.id])).join('')}</select></label></div>`;
    }).join('')}</div></section>`;
}

function researchView(s, h) {
    const owned = s.research || [];
    return `<div class="mg-stat-row">${stat(h, 'flask', `${owned.length} / ${simulation.RESEARCH.length}`, h.t('Технологий изучено', 'Technologies researched'))}${stat(h, 'user', s.staff.engineer || 0, h.t('Инженеров', 'Engineers'))}</div><div class="mg-card-grid">${simulation.RESEARCH.map(research => {
        const done = owned.includes(research.id);
        const locked = research.minStage > s.stage;
        const cost = simulation.getResearchCost(s, research.id);
        const stage = simulation.STAGES[research.minStage];
        const stageLabel = stage ? h.t(stage.ru, stage.en) : '';
        return `<article class="mg-work-card${done ? ' is-upgraded' : ''}${locked ? ' is-locked' : ''}"><div class="mg-work-top"><div>${icon(h, done ? 'check' : locked ? 'lock' : 'flask')}</div><span class="mg-chip">${done ? h.t('Изучено', 'Researched') : esc(stageLabel)}</span></div><h3>${esc(h.t(research.ru, research.en))}</h3><p>${esc(desc(research, h))}</p><footer>${done ? `<span class="mg-success">${icon(h, 'check')}${h.t('Активно', 'Active')}</span>` : simButton('research', `${h.t('Изучить', 'Research')} <b>${h.money(cost)}</b>`, { id: research.id }, { primary: true, disabled: locked || s.money < cost })}</footer></article>`;
    }).join('')}</div>`;
}

function achievementsView(s, h) {
    const achievements = simulation.getAchievements(s);
    const staff = Object.values(s.staff).reduce((a, b) => a + b, 0);
    const assets = s.ownedPrinters.reduce((sum, tier) => sum + (simulation.PRINTERS[tier - 1]?.cost || 0), 0);
    const stations = s.equipment.reduce((sum, equipment) => sum + (simulation.EQUIPMENT.find(def => def.id === equipment.type)?.cost || 0), 0);
    const property = simulation.STAGES.slice(1, s.stage + 1).reduce((sum, stage) => sum + stage.cost, 0);
    const worth = s.money + assets + stations + property + s.inventory.reduce((sum, item) => sum + (item.price || 0), 0);
    const panels = [
        ['printer', h.fmt(s.stats.printed || 0), h.t('Изделий напечатано', 'Items printed')],
        ['coin', h.money(s.stats.earned || 0), h.t('Заработано', 'Lifetime earnings')],
        ['truck', h.fmt(s.stats.orders || 0), h.t('Заказов выполнено', 'Orders completed')],
        ['chart', `${h.fmt(s.stats.record || 0)} ${h.t('шт/мин', 'pcs/min')}`, h.t('Рекорд производства', 'Peak throughput')],
        ['user', h.fmt(staff), h.t('Сотрудников', 'Employees')],
        ['layers', h.fmt(s.collection.length), h.t('Изделий в коллекции', 'Collected pieces')],
        ['building', h.money(worth), h.t('Стоимость предприятия', 'Enterprise value')],
    ];
    return `<div class="mg-stat-row">${panels.map(([glyph, value, title]) => stat(h, glyph, value, title)).join('')}</div><div class="mg-subheading mg-achievement-heading"><h3>${h.t('Цели компании', 'Company milestones')}</h3><span>${achievements.filter(item => item.claimed).length} / ${achievements.length}</span></div><div class="mg-achievements">${achievements.map(achievement => {
        const width = Math.min(achievement.value, achievement.target);
        return `<article class="mg-achievement${achievement.claimed ? ' is-claimed' : achievement.eligible ? ' is-earned' : ''}"><div class="mg-achievement-symbol">${icon(h, achievement.claimed ? 'check' : 'trophy')}</div><div class="mg-achievement-copy"><h3>${esc(h.t(achievement.ru, achievement.en))}</h3><p>${esc(desc(achievement, h))}</p><div class="mg-numerator"><span>${h.t('Прогресс', 'Progress')}</span><strong>${h.fmt(width)} / ${h.fmt(achievement.target)}</strong></div>${meter(width, achievement.target, h.t(achievement.ru, achievement.en))}</div><div class="mg-achievement-reward">${achievement.claimed ? `<span class="mg-success">${h.t('Получено', 'Claimed')}</span>` : achievement.eligible ? simButton('claimAchievement', `${h.t('Забрать', 'Claim')} <b>${h.money(achievement.reward)}</b>`, { id: achievement.id }, { primary: true }) : `<span>${h.money(achievement.reward)}</span>`}</div></article>`;
    }).join('')}</div>`;
}

const screens = { collection: collectionView, orders: ordersView, warehouse: warehouseView, factory: factoryView, staff: staffView, research: researchView, achievements: achievementsView };
let callbacks = {};

export function renderManagement(screen, game, helpers) {
    const render = screens[screen];
    if (!render) return '';
    callbacks = {navigate: helpers.navigate, inspect: helpers.inspect};
    return `<div class="management" data-management="${screen}">${render(game, helpers)}</div>`;
}

function findDraft(id, s) {
    const line = s.lines.find(item => item.id === id);
    const equipment = s.equipment.find(item => item.id === (line?.printer ?? id));
    if (!equipment) return null;
    const draft = line ? lineDraft(line, equipment, s) : lineDefaults(equipment, s);
    return state.lines[id] ||= draft;
}

export function handleManagementClick(event, run, s, redraw) {
    const button = event.target.closest('[data-manage]');
    if (!button) return false;
    const { manage, id, tab, page, x, y, color } = button.dataset;
    if (button.disabled || button.getAttribute?.('aria-disabled') === 'true') return true;
    switch (manage) {
        case 'go':
            if (page === 'factory' && tab === 'lines') state.factoryTab = tab;
            callbacks.navigate?.(page);
            if (page === 'factory' && tab === 'lines' && id) {
                document.querySelector(`[data-line-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' });
            }
            return true;
        case 'browseOrders':
            state.orderFilter = '';
            callbacks.navigate?.('orders');
            return true;
        case 'browseWarehouse':
            state.warehouseFilter = id && s.inventory.some(item => item.model === id) ? id : '';
            callbacks.navigate?.('warehouse');
            return true;
        case 'inspect': {
            state.inspect = id || '';
            const item = (s.collection || []).find(possession => possession.id === id);
            if (item) callbacks.inspect?.(item);
            else callbacks.inspect?.(null);
            break;
        }
        case 'factoryTab':
            if (tab === 'overview' || tab === 'floor' || tab === 'lines') state.factoryTab = tab;
            break;
        case 'clearWork':
            state.build = '';
            state.move = '';
            break;
        case 'buildPick':
            state.build = state.build === id ? '' : id;
            state.move = '';
            break;
        case 'tile': {
            if (id) {
                state.move = state.move === id ? '' : id;
                state.build = '';
            } else if (state.build) {
                const result = run('build', { type: state.build, x: Number(x), y: Number(y), tier: selectedBuildTier(s) });
                if (result?.ok !== false) state.build = '';
            } else if (state.move) {
                const result = run('move', { id: state.move, x: Number(x), y: Number(y) });
                if (result?.ok !== false) state.move = '';
            }
            break;
        }
        case 'lineColor': {
            const draft = findDraft(id, s);
            if (draft) draft.color = Number(color);
            break;
        }
        case 'createLine': {
            const draft = findDraft(id, s);
            if (draft) run('createLine', { printer: id, model: draft.model, material: draft.material, color: draft.color });
            break;
        }
        case 'queueLine':
        case 'applyLine': {
            const draft = findDraft(id, s);
            if (draft) run(manage === 'queueLine' ? 'queue' : 'configureLine', { id, ...draft });
            break;
        }
        case 'printOrder': {
            const order = s.orders.find(item => item.id === id);
            if (!order) break;
            const changed = run('selectBlueprint', { id: order.model });
            if (changed?.ok === false) break;
            if (order.color != null) {
                const matching = lineMaterials(order.model, s.activeTier).find(material => material.colors.includes(order.color));
                if (matching) run('selectMaterial', { id: matching.id });
                if (matching) run('selectColor', { color: order.color });
            }
            const estimate = simulation.estimatePrint(s);
            if (estimate && estimate.quality < order.minQuality) run('setQualityMode', { id: 'fine' });
            callbacks.navigate?.('print');
            return true;
        }
        default:
            return false;
    }
    redraw?.();
    return true;
}

export function handleManagementChange(event, run, s, redraw) {
    const { dataset, value, checked } = event.target;
    const field = dataset?.manageField;
    const { id } = dataset || {};
    switch (field) {
        case 'collectionFilter':
        case 'collectionSort':
        case 'orderFilter':
        case 'warehouseFilter':
        case 'buildTier':
        case 'batchModel':
            state[field] = value;
            break;
        case 'batchQty':
            state.batchQty = Number(value);
            break;
        case 'shelfSlot':
            run('setShelfSlot', { id, slot: Number(value) });
            break;
        case 'assignStaff':
            run('assignStaff', { id: value || undefined, equipment: id });
            break;
        case 'lineOrder':
            run('lineOptions', { id, orderId: value || null });
            break;
        case 'autoBuy':
        case 'autoSell':
        case 'repeat':
            run('lineOptions', { id, [field]: checked });
            break;
        case 'lineQty':
        case 'lineModel':
        case 'lineMaterial': {
            const draft = findDraft(id, s);
            if (!draft) break;
            if (field === 'lineQty') draft.qty = Number(value);
            if (field === 'lineModel') {
                draft.model = value;
                const line = s.lines.find(entry => entry.id === id);
                const printer = s.equipment.find(entry => entry.id === (line?.printer ?? id));
                const materials = lineMaterials(value, printer?.tier);
                if (!materials.some(item => item.id === draft.material)) {
                    draft.material = materials[0]?.id;
                    draft.color = materials[0]?.colors[0];
                }
            }
            if (field === 'lineMaterial') {
                draft.material = value;
                draft.color = simulation.MATERIALS.find(item => item.id === value)?.colors[0];
            }
            break;
        }
        default:
            return false;
    }
    redraw?.();
    return true;
}

let draggedStation = null;

export function handleManagementDrag(event, run, game, redraw, withProgressLock) {
    const board = event.target.closest('.management[data-management="factory"]');
    const grid = board?.querySelector('.mg-floor-grid');
    if (event.type === 'dragend') {
        draggedStation = null;
        if (grid) delete grid.dataset.dragging;
        return false;
    }
    if (!grid) return false;
    if (event.type === 'dragstart') {
        const source = event.target.closest('[draggable="true"][data-manage]');
        if (!source || !event.dataTransfer) return false;
        const isMove = source.dataset.manage === 'tile';
        draggedStation = { id: source.dataset.id, isMove };
        event.dataTransfer.setData('text/plain', source.title || source.textContent.trim());
        event.dataTransfer.effectAllowed = isMove ? 'move' : 'copy';
        grid.dataset.dragging = 'true';
        return true;
    }
    const destination = event.target.closest('.mg-tile');
    if (!draggedStation || !destination || destination.dataset.id) return false;
    event.preventDefault();
    if (event.type === 'dragover') {
        if (event.dataTransfer) event.dataTransfer.dropEffect = draggedStation.isMove ? 'move' : 'copy';
        return true;
    }
    const { id, isMove } = draggedStation;
    const x = Number(destination.dataset.x);
    const y = Number(destination.dataset.y);
    draggedStation = null;
    delete grid.dataset.dragging;
    withProgressLock(() => {
        const result = isMove ? run('move', { id, x, y }) : run('build', { type: id, x, y, tier: selectedBuildTier(game) });
        if (result?.ok) {
            state.move = '';
            state.build = '';
            redraw?.();
        }
    });
    return true;
}
