import type { Schedule, Weekday } from '../utils/hours';

export type Restaurant = {
  id: string;
  name: string;
  cuisine: string;
  /** Kategoriya filtri shu ro'yxatdan ishlaydi (bitta restoran bir nechta bo'lishi mumkin). */
  categories: Category[];
  image: string;
  /** Haftalik ish vaqti; dam olish kuni — `null`. */
  schedule: Schedule;
  etaMin: number;
  etaMax: number;
  deliveryFee: number;
  minOrder: number;
  verified: boolean;
  distanceKm: number;
  tags: ('free' | 'discount' | 'fast')[];
};

export type Dish = {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  image: string;
  price: number;
  weightG: number;
  group: Category;
  modifiers: { id: string; label: string; price: number }[];
};

export type Category = 'milliy' | 'fastfood' | 'shirinlik' | 'ichimlik';

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`;

const ALL_DAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

/** Haftaning barcha kunlariga bir xil vaqt; `closedDays` — dam olish kunlari. */
function week(open: string, close: string, closedDays: Weekday[] = []): Schedule {
  const schedule = {} as Schedule;
  for (const day of ALL_DAYS) {
    schedule[day] = closedDays.includes(day) ? null : { open, close };
  }
  return schedule;
}

/** Ro'yxat tartibi — mashhurlik tartibi (Home'dagi «Mashhur restoranlar» shundan oladi). */
export const RESTAURANTS: Restaurant[] = [
  {
    id: 'r5',
    name: 'Shirin Dükon',
    cuisine: 'Shirinliklar',
    categories: ['shirinlik'],
    image: img('photo-1578985545062-69928b1d9587'),
    schedule: week('09:00', '22:00'),
    etaMin: 20,
    etaMax: 30,
    deliveryFee: 6000,
    minOrder: 25000,
    verified: true,
    distanceKm: 0.4,
    tags: ['fast', 'discount'],
  },
  {
    id: 'r1',
    name: 'Zarafshon Osh Markazi',
    cuisine: "O'zbek taomlari",
    categories: ['milliy'],
    image: img('photo-1512058564366-18510be2db19'),
    schedule: week('08:00', '22:00'),
    etaMin: 25,
    etaMax: 35,
    deliveryFee: 8000,
    minOrder: 30000,
    verified: true,
    distanceKm: 1.2,
    tags: ['fast', 'free'],
  },
  {
    id: 'r3',
    name: 'Burger Lab',
    cuisine: 'Fast food',
    categories: ['fastfood'],
    image: img('photo-1568901346375-23c9450c58cd'),
    schedule: week('11:00', '23:00'),
    etaMin: 20,
    etaMax: 30,
    deliveryFee: 0,
    minOrder: 25000,
    verified: true,
    distanceKm: 0.8,
    tags: ['free', 'fast'],
  },
  {
    id: 'r2',
    name: 'Milliy Taomlar',
    cuisine: 'Milliy taomlar',
    categories: ['milliy'],
    image: img('photo-1546069901-ba9599a7e63c'),
    // Dushanba — dam olish kuni.
    schedule: week('10:00', '21:00', [1]),
    etaMin: 30,
    etaMax: 40,
    deliveryFee: 12000,
    minOrder: 40000,
    verified: false,
    distanceKm: 2.4,
    tags: ['discount'],
  },
  {
    id: 'r4',
    name: 'Lazzat Kafe',
    cuisine: "O'zbek taomlari",
    categories: ['milliy'],
    image: img('photo-1504674900247-0877df9cc836'),
    // Yakshanba — dam olish kuni.
    schedule: week('09:00', '20:00', [0]),
    etaMin: 35,
    etaMax: 45,
    deliveryFee: 10000,
    minOrder: 35000,
    verified: false,
    distanceKm: 3.6,
    tags: ['discount'],
  },
  {
    id: 'r6',
    name: 'Choyxona 24',
    cuisine: 'Milliy taomlar',
    categories: ['milliy', 'ichimlik'],
    image: img('photo-1576092768241-dec231879fc3'),
    // Kecha-kunduz ochiq.
    schedule: week('00:00', '24:00'),
    etaMin: 30,
    etaMax: 45,
    deliveryFee: 9000,
    minOrder: 60000,
    verified: false,
    distanceKm: 4.8,
    tags: ['free'],
  },
];

export const DISHES: Dish[] = [
  {
    id: 'd1',
    restaurantId: 'r1',
    name: 'Zarafshon oshi',
    description: "Qo'y go'shti, sarimsoq va qazi bilan",
    image: img('photo-1585937421612-70a008356fbe'),
    price: 38000,
    weightG: 450,
    group: 'milliy',
    modifiers: [
      { id: 'm1', label: 'Qazi qo\'shimcha', price: 12000 },
      { id: 'm2', label: 'Achichuq', price: 3000 },
    ],
  },
  {
    id: 'd2',
    restaurantId: 'r1',
    name: 'Qozon kabob',
    description: "Kartoshka va piyoz bilan qozonda dimlangan go'sht",
    image: img('photo-1544025162-d76694265947'),
    price: 52000,
    weightG: 500,
    group: 'milliy',
    modifiers: [{ id: 'm3', label: 'Non', price: 2000 }],
  },
  {
    id: 'd3',
    restaurantId: 'r2',
    name: 'Norin',
    description: 'Qo\'lda kesilgan xamir, qazi va qovurilgan piyoz',
    image: img('photo-1563379926898-05f4575a45d8'),
    price: 32000,
    weightG: 400,
    group: 'milliy',
    modifiers: [{ id: 'm4', label: 'Qazi qo\'shimcha', price: 10000 }],
  },
  {
    id: 'd4',
    restaurantId: 'r2',
    name: 'Manti (6 dona)',
    description: "Bug'da pishirilgan, qatiq bilan beriladi",
    image: img('photo-1496116218417-1a781b1c416c'),
    price: 34000,
    weightG: 480,
    group: 'milliy',
    modifiers: [
      { id: 'm5', label: 'Qatiq', price: 4000 },
      { id: 'm6', label: "Qizil qalampir", price: 1000 },
    ],
  },
  {
    id: 'd5',
    restaurantId: 'r3',
    name: 'Double Burger',
    description: "Ikki qatlam mol go'shti, chedar va sous",
    image: img('photo-1568901346375-23c9450c58cd'),
    price: 45000,
    weightG: 380,
    group: 'fastfood',
    modifiers: [
      { id: 'm7', label: "Qo'shimcha pishloq", price: 6000 },
      { id: 'm8', label: 'Bekon', price: 9000 },
    ],
  },
  {
    id: 'd6',
    restaurantId: 'r3',
    name: 'Fri kartoshka',
    description: 'Dengiz tuzi va sous bilan',
    image: img('photo-1573080496219-bb080dd4f877'),
    price: 18000,
    weightG: 250,
    group: 'fastfood',
    modifiers: [{ id: 'm9', label: 'Sous', price: 3000 }],
  },
  {
    id: 'd7',
    restaurantId: 'r4',
    name: "Lag'mon",
    description: "Qo'l xamiri, go'sht va sabzavotlar bilan",
    image: img('photo-1552611052-33e04de081de'),
    price: 36000,
    weightG: 520,
    group: 'milliy',
    modifiers: [{ id: 'm10', label: "Qo'shimcha go'sht", price: 12000 }],
  },
  {
    id: 'd8',
    restaurantId: 'r4',
    name: 'Shashlik (3 sixcha)',
    description: "Cho'g'da pishirilgan qo'y go'shti",
    image: img('photo-1555939594-58d7cb561ad1'),
    price: 58000,
    weightG: 600,
    group: 'milliy',
    modifiers: [
      { id: 'm11', label: 'Non', price: 2000 },
      { id: 'm12', label: 'Sous', price: 3000 },
    ],
  },
  {
    id: 'd9',
    restaurantId: 'r5',
    name: 'Medovik tort',
    description: 'Asalli yumshoq qatlamli tort',
    image: img('photo-1578985545062-69928b1d9587'),
    price: 24000,
    weightG: 300,
    group: 'shirinlik',
    modifiers: [{ id: 'm13', label: 'Qaymoq', price: 4000 }],
  },
  {
    id: 'd10',
    restaurantId: 'r5',
    name: 'Chak-chak',
    description: 'Asalga botirilgan milliy shirinlik',
    image: img('photo-1551024506-0bccd828d307'),
    price: 12000,
    weightG: 250,
    group: 'shirinlik',
    modifiers: [{ id: 'm14', label: 'Asal', price: 2000 }],
  },
  {
    id: 'd11',
    restaurantId: 'r6',
    name: "Ko'k choy",
    description: 'Choynakda, limon bilan',
    image: img('photo-1544787219-7f47ccb76574'),
    price: 12000,
    weightG: 400,
    group: 'ichimlik',
    modifiers: [{ id: 'm15', label: 'Limon', price: 2000 }],
  },
  {
    id: 'd12',
    restaurantId: 'r6',
    name: 'Ayron',
    description: "Sovuq, uy sharoitida tayyorlangan",
    image: img('photo-1437418747212-8d9709afab22'),
    price: 15000,
    weightG: 350,
    group: 'ichimlik',
    modifiers: [{ id: 'm16', label: 'Non', price: 2000 }],
  },
];

/** Yorliqlar `t('categories.<id>')` orqali olinadi. */
export const CATEGORIES: Category[] = ['milliy', 'fastfood', 'shirinlik', 'ichimlik'];
