export const ECONOMY = {
  startingCash: 1250,
  startingPla: 300,
  firstSaleBonus: 180,
  catCollectionReward: 250,
  rewardMaterialGrams: 150,
  maxOfflineMilliseconds: 8 * 60 * 60 * 1000,
  lineQueueLimit: 100,
};

export const FINISHES = [
  { id: 'standard', ru: 'Обычная', en: 'Standard', rarity: 'common', premium: 0 },
  { id: 'pearl', ru: 'Перламутр', en: 'Pearlescent', rarity: 'uncommon', premium: 0.05 },
  { id: 'crystal', ru: 'Кристалл', en: 'Crystal', rarity: 'rare', premium: 0.20 },
  { id: 'chameleon', ru: 'Хамелеон', en: 'Chameleon', rarity: 'epic', premium: 0.60 },
  { id: 'gilded', ru: 'Позолота', en: 'Gilded', rarity: 'legendary', premium: 2 },
];

const finishWeights = {
  fast: [74, 16, 7, 2, 1],
  standard: [62, 22, 9, 4, 3],
  fine: [52, 24, 13, 6, 5],
};

const finishesById = new Map(FINISHES.map(finish => [finish.id, finish]));

export function finishFor(id) {
  return finishesById.get(id) ?? FINISHES[0];
}

export function salePrice(product, material, quality, finishId) {
  const base = Math.round(product.price * (0.52 + quality / 151) * (1 + material.quality * 0.012));
  return Math.round(base * (1 + finishFor(finishId).premium));
}

export function filamentCost(material, grams) {
  return grams > 0 ? Math.max(1, Math.ceil(material.cost / material.grams * grams)) : 0;
}

export function finishOdds(mode) {
  const weights = Object.hasOwn(finishWeights, mode) ? finishWeights[mode] : finishWeights.standard;
  return FINISHES.map((finish, index) => ({ ...finish, chance: weights[index] }));
}

export function rollFinish(mode, sample) {
  let remaining = sample * 100;
  for (const finish of finishOdds(mode)) {
    remaining -= finish.chance;
    if (remaining < 0) return finish.id;
  }
  return FINISHES.at(-1).id;
}

const printer = (tier, id, ru, en, cost, speed, quality, area, ruDetail, enDetail) => ({
  tier, id, ru, en, cost, price: cost, speed, quality, area, ruDetail, enDetail,
});

export const PRINTERS = [
  printer(1, 'starter', 'Starter / Tiny', 'Starter / Tiny', 400, 1, 76, '120 × 120 × 120', 'Открытая рама и одна катушка PLA.', 'Open frame and a single PLA spool.'),
  printer(2, 'advanced', 'Advanced / Small', 'Advanced / Small', 1500, 1.32, 81, '180 × 180 × 180', 'Две направляющие, скоростная подача PETG.', 'Twin rails and high-speed PETG feed.'),
  printer(3, 'professional', 'Professional / Medium', 'Professional / Medium', 3700, 1.68, 86, '260 × 260 × 280', 'Закрытая камера для гибких материалов и композитов.', 'Enclosed chamber for flexible filament and composites.'),
  printer(4, 'multicolor', 'MultiColor Pro / Large', 'MultiColor Pro / Large', 8400, 2.12, 91, '360 × 360 × 380', 'Автоматическая смена филамента и четыре цвета.', 'Automatic filament switching and four colors.'),
  printer(5, 'industrial', 'Industrial X / XL', 'Industrial X / XL', 18000, 2.62, 96, '520 × 520 × 640', 'Промышленная камера и усиленный экструдер.', 'Industrial chamber and a reinforced extruder.'),
];

const material = (id, ru, en, cost, grams, minTier, quality, colors, ruDetail, enDetail) => ({
  id, ru, en, cost, price: cost, grams, minTier, tier: minTier, quality, colors, ruDetail, enDetail,
});

export const MATERIALS = [
  material('pla', 'PLA', 'PLA', 95, 250, 1, 0, [0x38dc9e, 0xda7cff, 0xffb85b, 0x56aeff, 0xf0ecdb], 'Универсальный матовый пластик.', 'Versatile matte filament.'),
  material('petg', 'PETG', 'PETG', 175, 300, 2, 3, [0x58d8e0, 0xf47462, 0x5f7aff, 0xf1e999], 'Прочный пластик с лёгким блеском.', 'Tough filament with a subtle sheen.'),
  material('flex', 'Гибкий TPU', 'Flexible TPU', 290, 320, 3, 2, [0xe86e98, 0x69dc94, 0x2d3856], 'Упругий материал для шарниров и шин.', 'Flexible filament for hinges and tires.'),
  material('clear', 'Прозрачный PETG', 'Clear PETG', 330, 350, 3, 5, [0x88ede1, 0xc5a8ff, 0xf6d795], 'Полупрозрачный декоративный пластик.', 'Translucent decorative filament.'),
  material('wood', 'Древесный композит', 'Wood composite', 420, 400, 3, 5, [0xbb8054, 0x83573a, 0xd8b981], 'Тёплая текстура с древесным наполнителем.', 'Warm texture with a wood filler.'),
  material('metal', 'Металлик', 'Metallic filament', 740, 450, 4, 7, [0xaebacb, 0xd89353, 0xc5bb7c], 'Блестящий пластик с металлическим эффектом.', 'High sheen with a metallic effect.'),
  material('rainbow', 'Многоцветный PLA', 'Rainbow PLA', 910, 500, 4, 8, [0xde74ff, 0x31dcb8, 0xffb962], 'Выразительные переходы цвета между слоями.', 'Color transitions between layers.'),
  material('composite', 'Углепластик', 'Carbon composite', 1530, 650, 5, 11, [0x535f75, 0x197478, 0xa980dc], 'Плотный армированный композит.', 'Dense fiber-reinforced composite.'),
];

const stage = (stage, id, ru, en, cost, minTier, minRep, dimensions, capacity, ruDetail, enDetail) => ({
  stage, id, ru, en, cost, price: cost, minTier, minRep, dimensions, capacity, ruDetail, enDetail,
});

export const STAGES = [
  stage(0, 'home', 'Домашняя комната', 'Home studio', 0, 0, 0, [1, 1], 24, 'Первый принтер и коллекционная полка.', 'Your first printer and collection shelf.'),
  stage(1, 'workshop', 'Мастерская', 'Workshop', 4600, 5, 14, [4, 3], 80, 'Станки, персонал и серийная печать.', 'Workstations, staff, and batch printing.'),
  stage(2, 'laboratory', 'Лаборатория', 'Production lab', 12000, 5, 26, [5, 4], 160, 'Контроль качества, исследования и упаковка.', 'Quality control, research, and packaging.'),
  stage(3, 'factory', 'Фабрика', 'Factory', 27500, 5, 48, [7, 5], 300, 'Корпоративные контракты и автоматические линии.', 'Corporate contracts and automated lines.'),
  stage(4, 'corporation', 'Корпорация', 'Corporation', 61000, 5, 80, [9, 6], 650, 'Промышленные цеха и коллекционный музей.', 'Industrial divisions and a collection museum.'),
];

const worker = (id, ru, en, cost, stage, wage, specialty, ruDetail, enDetail) => ({
  id, ru, en, cost, price: cost, stage, minStage: stage, wage, specialty, ruDetail, enDetail,
});

export const STAFF = [
  worker('operator', 'Оператор', 'Printer operator', 840, 1, 6, 'printing', 'Обслуживает до двух автоматических линий.', 'Operates up to two automated lines.'),
  worker('technician', 'Техник', 'Technician', 960, 1, 5, 'processing', 'Ускоряет обработку и уменьшает обслуживание.', 'Speeds finishing and reduces maintenance.'),
  worker('packer', 'Упаковщик', 'Packer', 680, 1, 4, 'packaging', 'Ускоряет укладку и запечатывание коробок.', 'Speeds packing and sealing boxes.'),
  worker('quality', 'Контролёр качества', 'Quality inspector', 1320, 2, 6, 'inspection', 'Повышает оценку изделий на линии.', 'Raises the quality rating of line output.'),
  worker('warehouse', 'Кладовщик', 'Warehouse worker', 1150, 2, 4, 'warehouse', 'Добавляет место и ускоряет отправку.', 'Adds storage and speeds dispatch.'),
  worker('engineer', 'Инженер', 'Engineer', 2050, 2, 8, 'research', 'Удешевляет исследования и экономит материал.', 'Discounts research and saves filament.'),
  worker('manager', 'Менеджер', 'Manager', 2550, 2, 8, 'sourcing', 'Закупает материалы и координирует сбыт.', 'Restocks filament and coordinates sales.'),
  worker('chief', 'Начальник цеха', 'Production supervisor', 3900, 3, 11, 'production', 'Повышает пропускную способность нескольких участков.', 'Improves throughput across multiple stations.'),
];

const station = (id, ru, en, cost, stage, ruDetail, enDetail) => ({
  id, ru, en, cost, price: cost, stage, minStage: stage, ruDetail, enDetail,
});

export const EQUIPMENT = [
  station('printer', 'Принтер', 'Printer', 900, 1, 'Автоматическая печать по чертежу.', 'Automates a selected blueprint.'),
  station('table', 'Рабочий стол', 'Workbench', 520, 1, 'Зачистка изделий после печати.', 'Finishes items after printing.'),
  station('rack', 'Стеллаж', 'Storage rack', 680, 1, 'Дополнительное место для готовых изделий.', 'Extra room for finished items.'),
  station('pack', 'Упаковка', 'Packing station', 950, 1, 'Подготовка изделий к отправке.', 'Prepares finished goods for dispatch.'),
  station('quality', 'Контроль качества', 'Quality station', 1720, 2, 'Проверка размеров и поверхности изделий.', 'Checks dimensions and surface finish.'),
  station('dispatch', 'Отгрузка', 'Dispatch station', 1950, 2, 'Ускоренная отправка партий.', 'Faster dispatch of goods.'),
  station('lab', 'Лабораторный стенд', 'Research bench', 2350, 2, 'Снижает стоимость исследований.', 'Reduces research costs.'),
  station('robot', 'Робот-манипулятор', 'Robotic arm', 4200, 3, 'Переносит изделия между участками.', 'Moves products between stations.'),
];

const research = (id, ru, en, cost, stage, ruDetail, enDetail) =>
  station(id, ru, en, cost, stage, ruDetail, enDetail);

export const RESEARCH = [
  research('speed', 'Ускоренная траектория', 'Optimized toolpaths', 3200, 2, 'Сокращает время печати на 18%.', 'Reduces printing time by 18%.'),
  research('quality', 'Калибровка слоёв', 'Layer calibration', 3900, 2, 'Добавляет 5 пунктов качества.', 'Adds 5 quality points.'),
  research('efficiency', 'Лёгкое заполнение', 'Lightweight infill', 4150, 2, 'Сокращает расход пластика на 14%.', 'Reduces filament use by 14%.'),
  research('logistics', 'Умный склад', 'Warehouse routing', 5700, 3, 'Даёт 120 мест хранения и ускоряет отправку.', 'Adds 120 storage slots and speeds dispatch.'),
  research('pigments', 'Точные пигменты', 'Precision pigments', 7600, 3, 'Открывает премиальные многоцветные чертежи.', 'Unlocks premium multicolor blueprints.'),
  research('robotics', 'Роботизированная подача', 'Robotic handling', 10600, 3, 'Даёт две автоматические линии без оператора.', 'Supports two automated lines without operators.'),
  research('alloys', 'Армированные композиты', 'Reinforced composites', 16800, 4, 'Открывает промышленные и коллекционные чертежи.', 'Unlocks industrial and collectible blueprints.'),
];

export const PRINT_MODES = {
  fast: { time: 0.72, quality: -9, ru: 'Быстро', en: 'Fast' },
  standard: { time: 1, quality: 0, ru: 'Стандарт', en: 'Standard' },
  fine: { time: 1.36, quality: 10, ru: 'Детально', en: 'Fine' },
};

const achievement = (id, ru, en, stat, target, reward, ruDetail, enDetail) =>
  ({ id, ru, en, stat, target, reward, ruDetail, enDetail });

export const ACHIEVEMENTS = [
  achievement('first-print', 'Первый слой', 'First layer', 'printed', 1, 85, 'Завершить первую печать.', 'Finish your first print.'),
  achievement('dozen', 'Малая серия', 'Small batch', 'printed', 12, 380, 'Напечатать 12 изделий.', 'Print 12 items.'),
  achievement('first-order', 'Первый заказ', 'First order', 'orders', 1, 300, 'Отправить заказ клиенту.', 'Dispatch an order.'),
  achievement('shelf', 'Особая полка', 'A special shelf', 'collected', 5, 540, 'Поставить на полку 5 разных моделей.', 'Collect 5 distinct models.'),
  achievement('workshop', 'Своё дело', 'Open for business', 'stage', 1, 1000, 'Открыть мастерскую.', 'Open the workshop.'),
  achievement('assembly', 'Налаженная работа', 'Assembly line', 'auto', 50, 3800, 'Автоматически напечатать 50 изделий.', 'Automatically print 50 items.'),
  achievement('factory', 'На всю мощность', 'Full power', 'stage', 3, 5500, 'Открыть фабрику.', 'Open the factory.'),
  achievement('portfolio', 'Доверие рынка', 'Client portfolio', 'orders', 25, 9200, 'Выполнить 25 заказов.', 'Complete 25 orders.'),
  achievement('museum', 'Куратор музея', 'Museum curator', 'collected', 35, 14000, 'Собрать 35 разных моделей.', 'Collect 35 distinct models.'),
  achievement('corporation', 'Промышленная группа', 'Industrial group', 'stage', 4, 19000, 'Открыть корпорацию.', 'Open the corporation.'),
  achievement('million', 'Миллион в обороте', 'Million in sales', 'earned', 1000000, 45000, 'Заработать миллион на продажах.', 'Earn one million in sales.'),
];
