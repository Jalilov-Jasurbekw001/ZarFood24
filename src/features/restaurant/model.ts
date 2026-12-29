/** Restaurant UI domain. Demo data is deliberately separate from customer data/API. */
export type OrderStatus =
  | "new"
  | "preparing"
  | "ready"
  | "dispatched"
  | "awaiting_customer"
  | "completed"
  | "rejected"
  | "cancelled";
export type OrderItem = {
  id: string;
  name: string;
  quantity: number;
  price: number;
  note?: string;
};
export type RestaurantOrder = {
  id: string;
  customer: string;
  phone: string;
  address: string;
  time: string;
  items: OrderItem[];
  fee: number;
  note?: string;
  status: OrderStatus;
  preparationMinutes?: number;
  startedAt?: number;
  preparedIds: string[];
  restaurantConfirmed: boolean;
  customerConfirmed: boolean;
  rejectionReason?: string;
  events: { label: string; time: string }[];
};
export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  available: boolean;
};
export const STATUS: Record<
  OrderStatus,
  { label: string; tone: "warning" | "success" | "info" | "danger" | "neutral" }
> = {
  new: { label: "Yangi", tone: "warning" },
  preparing: { label: "Tayyorlanmoqda", tone: "warning" },
  ready: { label: "Tayyor", tone: "success" },
  dispatched: { label: "Yetkazilmoqda", tone: "info" },
  awaiting_customer: { label: "Mijoz kutilmoqda", tone: "info" },
  completed: { label: "Yakunlandi", tone: "success" },
  rejected: { label: "Rad etilgan", tone: "danger" },
  cancelled: { label: "Bekor qilingan", tone: "neutral" },
};
export const money = (value: number) =>
  `${Math.round(value).toLocaleString("ru-RU").replace(/\s/g, " ")} so‘m`;
export const subtotal = (o: RestaurantOrder) =>
  o.items.reduce((sum, item) => sum + item.quantity * item.price, 0);
export const total = (o: RestaurantOrder) => subtotal(o) + o.fee;
export const isClosed = (o: RestaurantOrder) =>
  ["completed", "rejected", "cancelled"].includes(o.status);
export const clock = (time = Date.now()) =>
  new Intl.DateTimeFormat("uz-UZ", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tashkent",
    hour12: false,
  }).format(new Date(time));
export type OrderAction =
  | { type: "accept"; minutes: number }
  | { type: "reject"; reason: string }
  | { type: "toggle_item"; id: string }
  | { type: "ready" }
  | { type: "dispatch" }
  | { type: "confirm_restaurant" }
  | { type: "confirm_customer" };
export function applyOrderAction(
  order: RestaurantOrder,
  action: OrderAction,
  now = Date.now(),
): RestaurantOrder {
  const event = (
    label: string,
    patch: Partial<RestaurantOrder>,
  ): RestaurantOrder => ({
    ...order,
    ...patch,
    events: [...order.events, { label, time: clock(now) }],
  });
  switch (action.type) {
    case "accept":
      return order.status === "new" &&
        Number.isInteger(action.minutes) &&
        action.minutes >= 5 &&
        action.minutes <= 180
        ? event("Restoran buyurtmani qabul qildi", {
            status: "preparing",
            preparationMinutes: action.minutes,
            startedAt: now,
          })
        : order;
    case "reject":
      return order.status === "new" && action.reason.trim()
        ? event("Buyurtma rad etildi", {
            status: "rejected",
            rejectionReason: action.reason.trim(),
          })
        : order;
    case "toggle_item":
      return order.status === "preparing" &&
        order.items.some((i) => i.id === action.id)
        ? {
            ...order,
            preparedIds: order.preparedIds.includes(action.id)
              ? order.preparedIds.filter((id) => id !== action.id)
              : [...order.preparedIds, action.id],
          }
        : order;
    case "ready":
      return order.status === "preparing" &&
        order.items.every((i) => order.preparedIds.includes(i.id))
        ? event("Taom tayyor bo‘ldi", { status: "ready" })
        : order;
    case "dispatch":
      return order.status === "ready"
        ? event("Taksiga topshirildi", { status: "dispatched" })
        : order;
    case "confirm_restaurant":
      return (order.status === "dispatched" ||
        order.status === "awaiting_customer") &&
        !order.restaurantConfirmed
        ? event("Restoran yetkazilganini tasdiqladi", {
            restaurantConfirmed: true,
            status: order.customerConfirmed ? "completed" : "awaiting_customer",
          })
        : order;
    case "confirm_customer":
      return (order.status === "dispatched" ||
        order.status === "awaiting_customer") &&
        !order.customerConfirmed
        ? event("Mijoz qabul qilganini tasdiqladi", {
            customerConfirmed: true,
            status: order.restaurantConfirmed ? "completed" : "dispatched",
          })
        : order;
  }
}
const make = (
  id: string,
  customer: string,
  time: string,
  items: OrderItem[],
  status: OrderStatus = "new",
  note?: string,
): RestaurantOrder => ({
  id,
  customer,
  time,
  items,
  status,
  fee: 18000,
  phone: "+998 90 123 45 67",
  address: "Chilonzor tumani, 7-mavze, 24-uy, 12-xonadon",
  note,
  preparedIds:
    status === "ready" || status === "dispatched" || status === "completed"
      ? items.map((i) => i.id)
      : [],
  restaurantConfirmed: status === "completed",
  customerConfirmed: status === "completed",
  events: [{ label: "Yangi buyurtma tushdi", time }],
  ...(status === "preparing"
    ? { preparationMinutes: 20, startedAt: Date.now() - 8 * 60000 }
    : {}),
});
export function demoOrders(): RestaurantOrder[] {
  return [
    make(
      "4092",
      "Sardorbek Alimov",
      "14:22",
      [
        {
          id: "1",
          name: "To‘y oshi",
          quantity: 2,
          price: 48000,
          note: "Katta porsiya, qazi bilan",
        },
        { id: "2", name: "Achichuk salati", quantity: 1, price: 22000 },
        { id: "3", name: "Issiq patir non", quantity: 2, price: 6000 },
      ],
      "new",
      "Oshga ko‘proq qazi qo‘shilsin, iltimos. Domofon kodi: 12.",
    ),
    make("4091", "Malika Toshmatova", "14:18", [
      { id: "1", name: "Tovuq shashlik", quantity: 4, price: 26000 },
      { id: "2", name: "Choy", quantity: 2, price: 5000 },
    ]),
    make("4089", "Azizbek Rustamov", "14:15", [
      { id: "1", name: "Qozon kabob", quantity: 1, price: 64000 },
      { id: "2", name: "Tandir somsa", quantity: 3, price: 12000 },
    ]),
    {
      ...make(
        "4090",
        "Dilnoza Karimova",
        "14:10",
        [
          {
            id: "1",
            name: "Uyg‘ur lag‘mon",
            quantity: 2,
            price: 36500,
            note: "O‘rta achchiq, ko‘katsiz",
          },
          {
            id: "2",
            name: "Tandir somsa (go‘shtli)",
            quantity: 4,
            price: 12000,
            note: "Issiq holda qadoqlansin",
          },
        ],
        "preparing",
        "Sho‘rvasiga ko‘kat solinmasin, non alohida o‘ralsin.",
      ),
      preparedIds: ["1"],
    },
    {
      ...make(
        "4088",
        "Jasur Rahimov",
        "13:58",
        [
          { id: "1", name: "Jizzax somsa", quantity: 2, price: 18000 },
          { id: "2", name: "Mastava", quantity: 1, price: 30000 },
        ],
        "ready",
      ),
      phone: "+998 93 555 44 33",
      address: "Chilonzor tumani, 9-mavze, 18-uy, 45-xonadon",
    },
    make(
      "4086",
      "Bobur Mirzayev",
      "13:45",
      [
        { id: "1", name: "To‘y oshi", quantity: 3, price: 48000 },
        { id: "2", name: "Achichuk salati", quantity: 1, price: 22000 },
      ],
      "dispatched",
    ),
    {
      ...make(
        "4085",
        "Nodira Usmonova",
        "13:30",
        [{ id: "1", name: "Qozon kabob", quantity: 1, price: 74000 }],
        "awaiting_customer",
      ),
      restaurantConfirmed: true,
      preparedIds: ["1"],
    },
    make(
      "4084",
      "Kamola Tursunova",
      "12:40",
      [
        { id: "1", name: "To‘y oshi", quantity: 2, price: 48000 },
        { id: "2", name: "Choy", quantity: 2, price: 5000 },
      ],
      "completed",
    ),
    make(
      "4081",
      "Sardorbek Alimov",
      "11:55",
      [{ id: "1", name: "Tandir somsa", quantity: 5, price: 12000 }],
      "rejected",
    ),
    make(
      "4079",
      "Madina Sobirova",
      "11:12",
      [{ id: "1", name: "To‘y oshi", quantity: 1, price: 48000 }],
      "cancelled",
    ),
  ];
}
export const demoMenu: MenuItem[] = [
  {
    id: "osh",
    name: "To‘y oshi (katta porsiya)",
    category: "Milliy taomlar",
    price: 48000,
    available: true,
  },
  {
    id: "shashlik",
    name: "Mol go‘shtidan shashlik",
    category: "Kaboblar",
    price: 28000,
    available: true,
  },
  {
    id: "somsa",
    name: "Tandir somsa (go‘shtli)",
    category: "Somsa",
    price: 12000,
    available: false,
  },
  {
    id: "lagmon",
    name: "Uyg‘ur lag‘mon",
    category: "Milliy taomlar",
    price: 38000,
    available: true,
  },
];
