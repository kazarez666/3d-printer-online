import { PRODUCTS } from './products.js'

const paths = {
  logo: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3 7 9 5 9-5m-9 5v10M7.5 4.5l9 5v4.25"/>',
  printer: '<path d="M6 7V3h12v4M6 17H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6zM17 12h1"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8m-9 4h4"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m8 13 2 2 5-5"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm-9 5 9 5 9-5m-9 5v10"/>',
  package: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm-9 5 9 5 9-5m-9 5v10m-4.5-17.5 9 5v4"/>',
  building: '<path d="M3 21V10l6-3v5l6-3v4l6-2v10Zm4-4h2m3 0h2m3 0h2M17 10V3h3l1 8"/>',
  settings: '<path d="M4 7h16M4 17h16m-11-13v6m6 4v6"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  rotate: '<path d="M3 11a9 9 0 1 0 2-6l-2 2m0-4v4h4"/>',
  zoom: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M7 10h6m-3-3v6"/>',
  minus: '<path d="M5 12h14"/>',
  maximize: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8z"/>',
  play: '<path d="m7 4 14 8-14 8V4Z" fill="currentColor" stroke="none"/>',
  spool: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3"/>',
  timer: '<path d="M9 2h6m-3 4v2m0 4 3-2"/><circle cx="12" cy="13" r="8"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 8h-4a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4H9m3-10v12"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4m-4 4v2"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4m-5 2v6m-5 0h10"/>',
  truck: '<path d="M3 5h12v12H3zm12 5h4l3 4v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z"/>',
  chart: '<path d="M3 3v18h18M7 16l4-5 4 2 5-7"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  flask: '<path d="M9 3h6m-5 0v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-10V3M7 15h10"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  sparkles: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1m-.1 6h.1m-.1 6h.1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-1 .6-2 1-2 2.5m0 3v.1"/>'
}

const aliases = { box: 'cube', clock: 'timer', order: 'clipboard', sliders: 'settings', layer: 'layers', menu: 'list', 'chevron-right': 'chevron' }

export function icon(name, size = 20) {
  const path = paths[aliases[name] || name] || paths.cube
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
}

export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
export const colorHex = color => `#${Number(color ?? 0x44e0bc).toString(16).padStart(6, '0')}`
export const rarityClass = value => ['uncommon', 'rare', 'epic', 'legendary'].includes(value) ? value : 'common'

export function thumbnail(model, label = '', color) {
  const product = PRODUCTS.find(entry => entry.id === model)
  const index = product?.thumb ?? PRODUCTS.indexOf(product)
  if (index < 0) return `<span class="product-thumb" aria-hidden="true">${icon('cube', 38)}</span>`
  const hue = colorHex(color ?? product.color)
  return `<span style="--object-color:${hue}" class="product-thumb" aria-hidden="true"><span class="product-sprite" data-product-sprite="${escape(model)}" style="background-position:${(index % 10) / 9 * 100}% ${Math.floor(index / 10) / 5 * 100}%"></span><span class="product-fallback">${icon(model === 'gear' ? 'settings' : 'cube', 38)}</span></span>`
}

export const navEntries = [
  ['print', 'printer', 'Печать', 'Print'],
  ['catalog', 'layers', 'Чертежи', 'Blueprints'],
  ['collection', 'archive', 'Коллекция', 'Collection'],
  ['orders', 'clipboard', 'Заказы', 'Orders'],
  ['warehouse', 'package', 'Склад', 'Warehouse'],
  ['printers', 'printer', 'Принтеры', 'Printers'],
  ['materials', 'spool', 'Материалы', 'Materials'],
  ['factory', 'building', 'Производство', 'Production'],
  ['staff', 'user', 'Персонал', 'Staff'],
  ['research', 'flask', 'Исследования', 'Research'],
  ['achievements', 'trophy', 'Достижения', 'Achievements']
]

export const sectionCopy = {
  catalog: ['Каталог чертежей', 'Blueprint catalogue', 'Выберите, что напечатать следующим.', 'Choose what to print next.'],
  collection: ['Коллекционная полка', 'Collection shelf', 'Ваши лучшие отпечатки.', 'Your best prints.'],
  orders: ['Доска заказов', 'Order board', 'Выпускайте изделия для клиентов.', 'Make prints for your customers.'],
  warehouse: ['Склад продукции', 'Finished goods', 'Управляйте готовыми изделиями.', 'Manage your finished prints.'],
  printers: ['Магазин принтеров', 'Printer shop', 'Пять поколений оборудования для вашего бизнеса.', 'Five generations of equipment for your business.'],
  materials: ['Магазин материалов', 'Material shop', 'Пополните запас и подберите цвет для печати.', 'Restock filament and choose your print colour.'],
  factory: ['Производство', 'Production', 'Печатайте партии для заказов и склада.', 'Print batches for orders and storage.'],
  staff: ['Команда', 'Your team', 'Нанимайте и распределяйте сотрудников.', 'Hire people and assign them to jobs.'],
  research: ['Исследования', 'Research', 'Открывайте технологии для производства.', 'Unlock technologies for your business.'],
  achievements: ['Достижения', 'Achievements', 'Статистика и этапы развития вашего дела.', 'Statistics and milestones for your business.']
}

const errors = {
  locked: ['Пока недоступно', 'Still locked'],
  funds: ['Не хватает средств', 'Insufficient funds'],
  materials: ['Не хватает материала', 'Insufficient material'],
  busy: ['Сначала завершите текущую работу', 'Finish the current job first'],
  full: ['В хранилище нет места', 'Storage is full'],
  invalid: ['Проверьте параметры операции', 'Check the operation settings'],
  duplicate: ['Эта награда уже получена', 'Reward already claimed'],
  duplicateEdition: ['Этот вариант уже в коллекции', 'This edition is already in your collection'],
  missing: ['Изделия ещё не готовы', 'The items are not ready yet'],
  staff: ['Нужен сотрудник', 'A staff member is required'],
  occupied: ['Эта клетка уже занята', 'This tile is occupied'],
  quality: ['Недостаточное качество изделий', 'Print quality is too low'],
  stale: ['Расчёт изменился. Проверьте заказ и запустите печать ещё раз.', 'The estimate changed. Review the order and start printing again.'],
  queued: ['Изделия уже печатаются или стоят в очереди', 'The items are already printing or queued'],
  ready: ['Все изделия для этого заказа уже готовы', 'All items for this order are ready'],
  soldOut: ['Покупка уже выполнена', 'Already purchased'],
  expired: ['Срок заказа истёк', 'This order expired']
}
export function actionError(code, t) {
  return t(...(errors[code] || errors.invalid))
}
