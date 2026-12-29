import { Image, Pressable, View } from "react-native";
import {
  Badge,
  Button,
  Card,
  Chips,
  Empty,
  Icon,
  Line,
  Notice,
  Row,
  Search,
  Section,
  T,
  Toggle,
  usePalette,
  type IconName,
} from "./ui";
import { OrderCard, orderNumber, PriceLine } from "./OrderVisuals";
import {
  money,
  total,
  isClosed,
  type MenuItem,
  type RestaurantOrder,
} from "./model";
const logo = require("./assets/logo.jpg");
const menuPhotos: Record<string, number> = {
  osh: require("./assets/osh.png"),
  shashlik: require("./assets/shashlik.png"),
  somsa: require("./assets/somsa-reference.png"),
  lagmon: require("./assets/lagmon.png"),
};
const availablePhotos: Record<string, number> = {
  ...menuPhotos,
  somsa: require("./assets/somsa.jpg"),
};

export function Dashboard({
  orders,
  online,
  setOnline,
  onNew,
  onDetails,
  onAccept,
  onActive,
}: {
  orders: RestaurantOrder[];
  online: boolean;
  setOnline: (v: boolean) => void;
  onNew: () => void;
  onDetails: (id: string) => void;
  onAccept: (id: string) => void;
  onActive: () => void;
}) {
  const p = usePalette();
  const fresh = orders.filter((x) => x.status === "new"),
    active = orders.filter((x) => !isClosed(x) && x.status !== "new"),
    completed = orders.filter((x) => x.status === "completed"),
    top = fresh[0];
  return (
    <>
      <Card style={{ gap: 12, padding: 16 }}>
        <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <Row>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: online ? p.success : p.danger,
              }}
            />
            <T weight="semi" size={13} color={online ? p.success : p.danger}>
              {online ? "Restoran ochiq" : "Restoran yopiq"}
            </T>
          </Row>
          <T muted size={12} numeric>
            09:00 – 23:00
          </T>
        </Row>
        <Line />
        <Row>
          <View style={{ flex: 1, gap: 3 }}>
            <T weight="semi">Buyurtma qabul qilish</T>
            <T muted size={12}>
              {online
                ? "Yangi buyurtmalar mijozlar uchun faol."
                : "Yangi buyurtmalar vaqtincha o‘chirilgan."}
            </T>
          </View>
          <Toggle
            label="Buyurtma qabul qilish"
            value={online}
            onChange={setOnline}
          />
        </Row>
      </Card>
      {top && (
        <Card
          style={{
            backgroundColor: p.brandSoft,
            borderColor: p.orange,
            padding: 12,
            gap: 12,
          }}
        >
          <Row>
            <Icon name="notifications-active" color={p.orange} size={24} />
            <View style={{ flex: 1, gap: 2 }}>
              <T weight="semi" size={16}>
                {fresh.length} ta yangi buyurtma
              </T>
              <T muted size={12}>
                Darhol tasdiqlash kutilmoqda
              </T>
            </View>
            <Button label="Ko‘rish" onPress={onNew} small />
          </Row>
          <Card style={{ padding: 12, gap: 10 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T weight="semi" numeric>
                {orderNumber(top)}
              </T>
              <T size={12} muted numeric>
                {top.time}
              </T>
            </Row>
            <Row style={{ justifyContent: "space-between" }}>
              <T size={13} style={{ flex: 1 }}>
                {top.customer} • {top.items.length} ta taom
              </T>
              <T weight="semi" numeric>
                {money(total(top))}
              </T>
            </Row>
            <Line />
            <Row>
              <Button
                small
                label="Batafsil"
                variant="outline"
                onPress={() => onDetails(top.id)}
                style={{ flex: 1 }}
              />
              <Button
                small
                label="Qabul qilish"
                onPress={() => onAccept(top.id)}
                style={{ flex: 1 }}
              />
            </Row>
          </Card>
        </Card>
      )}
      <Row style={{ alignItems: "stretch", gap: 12 }}>
        <Card style={{ flex: 1, gap: 5, padding: 12 }}>
          <Row>
            <T size={12} muted style={{ flex: 1 }}>
              Bugungi buyurtmalar
            </T>
            <Icon name="receipt-long" size={20} color={p.orange} />
          </Row>
          <T size={26} bold numeric>
            {orders.length}
          </T>
        </Card>
        <Card style={{ flex: 1, gap: 5, padding: 12 }}>
          <Row>
            <T size={12} muted style={{ flex: 1 }}>
              Bugungi tushum
            </T>
            <Icon name="payments" size={20} color={p.success} />
          </Row>
          <T size={22} bold numeric>
            {money(completed.reduce((sum, x) => sum + total(x), 0))}
          </T>
        </Card>
      </Row>
      <Row style={{ alignItems: "stretch", gap: 8 }}>
        {[
          { label: "Yangi", n: fresh.length, c: p.brand },
          {
            label: "Tayyorlanmoqda",
            n: orders.filter((x) => x.status === "preparing").length,
            c: p.warning,
          },
          { label: "Yakunlangan", n: completed.length, c: p.success },
        ].map((x) => (
          <Card
            key={x.label}
            style={{ flex: 1, padding: 9, gap: 4, borderRadius: 12 }}
          >
            <T size={11} weight="semi" color={x.c}>
              {x.label}
            </T>
            <T size={22} bold numeric>
              {x.n}
            </T>
          </Card>
        ))}
      </Row>
      <Section title="Faol buyurtmalar" action="Barchasi" onPress={onActive} />
      {active.length ? (
        active
          .slice(0, 4)
          .map((o) => (
            <OrderCard
              key={o.id}
              mode="summary"
              order={o}
              onOpen={() => onDetails(o.id)}
              onAccept={() => onAccept(o.id)}
              onReject={() => onDetails(o.id)}
            />
          ))
      ) : (
        <Empty label="Faol buyurtmalar yo‘q" />
      )}
    </>
  );
}

export function MenuScreen({
  menu,
  query,
  setQuery,
  category,
  setCategory,
  onToggle,
}: {
  menu: MenuItem[];
  query: string;
  setQuery: (s: string) => void;
  category: string;
  setCategory: (s: string) => void;
  onToggle: (id: string, v: boolean) => void;
}) {
  const p = usePalette();
  const cats = ["Barchasi", "Milliy taomlar", "Kaboblar", "Somsa va non"];
  const matches = menu.filter(
    (x) =>
      (category === "Barchasi" ||
        x.category === (category === "Somsa va non" ? "Somsa" : category)) &&
      x.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <Notice
        icon="lock"
        body="Narxlar, tavsiflar va rasmlar ZarFood24 Super Admin tomonidan boshqariladi. Restoran xodimlari faqat mavjudlikni o‘zgartira oladi."
      />
      <Search
        value={query}
        onChange={setQuery}
        placeholder="Taom nomini qidirish..."
      />
      <Chips
        items={cats}
        value={category}
        onChange={setCategory}
        counts={{ Barchasi: menu.length }}
      />
      {matches.length ? (
        matches.map((x) => (
          <Card key={x.id} style={{ padding: 12, gap: 0 }}>
            <Row style={{ gap: 12 }}>
              <Image
                source={(x.available ? availablePhotos : menuPhotos)[x.id]}
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 10,
                  opacity: !x.available && x.id !== "somsa" ? 0.45 : 1,
                }}
                resizeMode="cover"
              />
              <View style={{ flex: 1, gap: 3 }}>
                <T size={15} weight="semi">
                  {x.name}
                </T>
                <T size={12} muted numeric>
                  {money(x.price)} •{" "}
                  <T
                    size={12}
                    weight="semi"
                    color={x.available ? p.success : p.danger}
                  >
                    {x.available ? "Mavjud" : "Mavjud emas"}
                  </T>
                </T>
              </View>
              <Toggle
                label={x.name + " mavjudligi"}
                value={x.available}
                onChange={(v) => onToggle(x.id, v)}
              />
            </Row>
          </Card>
        ))
      ) : (
        <Empty label="Taom topilmadi" />
      )}
    </>
  );
}

// Explicitly synthetic historical values for the offline design preview only.
const historic = [22, 31, 37, 28, 42, 44, 38];
export const periods = ["Bugun", "Shu hafta", "Shu oy"];
export function Reports({
  orders,
  period,
}: {
  orders: RestaurantOrder[];
  period: string;
}) {
  const p = usePalette();
  const completed = orders.filter((o) => o.status === "completed"),
    active = orders.filter((o) => !isClosed(o)),
    rejected = orders.filter((o) => o.status === "rejected").length;
  const gross = orders
      .filter((o) => o.status !== "rejected" && o.status !== "cancelled")
      .reduce((a, o) => a + total(o), 0),
    cash = completed.reduce((a, o) => a + total(o), 0),
    pending = active.reduce((a, o) => a + total(o), 0);
  const bars = [...historic.slice(0, 6), orders.length];
  const weekAmount =
      gross + historic.slice(0, 6).reduce((a, b) => a + b, 0) * 130000,
    monthAmount = weekAmount + 23 * 32 * 130000;
  const selectedGross =
    period === "Shu hafta"
      ? weekAmount
      : period === "Shu oy"
        ? monthAmount
        : gross;
  const popular = Object.entries(
    completed
      .flatMap((o) => o.items)
      .reduce<Record<string, number>>(
        (a, i) => ({ ...a, [i.name]: (a[i.name] ?? 0) + i.quantity }),
        {},
      ),
  ).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <Card style={{ padding: 16, gap: 12 }}>
        <T muted size={13}>
          {period === "Bugun"
            ? "Bugungi"
            : period === "Shu hafta"
              ? "Haftalik"
              : "Oylik"}{" "}
          yalpi buyurtma qiymati
        </T>
        <T size={28} bold color={p.brand} numeric>
          {money(selectedGross)}
        </T>
        <Line />
        <Row style={{ alignItems: "flex-start" }}>
          <View style={{ flex: 1, gap: 4 }}>
            <T muted size={12}>
              Haftalik yalpi
            </T>
            <T weight="semi" size={15} numeric>
              {money(weekAmount)}
            </T>
          </View>
          <View
            style={{ width: 1, alignSelf: "stretch", backgroundColor: p.line }}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <T muted size={12}>
              Oylik yalpi
            </T>
            <T weight="semi" size={15} numeric>
              {money(monthAmount)}
            </T>
          </View>
        </Row>
      </Card>
      <Row style={{ alignItems: "stretch", gap: 10 }}>
        <Card style={{ flex: 1, gap: 4 }}>
          <T size={12} muted>
            Bugungi buyurtmalar
          </T>
          <T size={22} bold numeric>
            {orders.length} ta
          </T>
          <T size={11} color={p.success}>
            {completed.length} yakunlangan • {rejected} rad
          </T>
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <T size={12} muted>
            Bugungi o‘rtacha chek
          </T>
          <T size={19} bold numeric>
            {money(
              orders.filter(
                (o) => o.status !== "rejected" && o.status !== "cancelled",
              ).length
                ? gross /
                    orders.filter(
                      (o) =>
                        o.status !== "rejected" && o.status !== "cancelled",
                    ).length
                : 0,
            )}
          </T>
          <T size={11} muted>
            Naqd to‘lov
          </T>
        </Card>
      </Row>
      <Card style={{ padding: 16, gap: 16 }}>
        <T size={15} weight="semi">
          Naqd to‘lov va yetkazish holati
        </T>
        <PriceLine
          label={"Tasdiqlangan naqd tushum (" + completed.length + " ta)"}
          value={money(cash)}
          tone={p.success}
        />
        <PriceLine
          label={"Jarayondagi buyurtmalar (" + active.length + " ta)"}
          value={money(pending)}
          tone={p.brand}
        />
      </Card>
      <Card style={{ padding: 16, gap: 12 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <T weight="semi" size={15} style={{ flex: 1 }}>
            Haftalik buyurtmalar dinamikasi
          </T>
          <T muted size={12} numeric>
            {bars.reduce((a, b) => a + b, 0)} ta
          </T>
        </Row>
        <Row style={{ alignItems: "flex-end", gap: 6, height: 124 }}>
          {bars.map((n, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 5,
              }}
            >
              <View
                accessibilityLabel={
                  [
                    "Dushanba",
                    "Seshanba",
                    "Chorshanba",
                    "Payshanba",
                    "Juma",
                    "Shanba",
                    "Yakshanba",
                  ][i] +
                  ": " +
                  n +
                  " ta"
                }
                style={{
                  width: "100%",
                  height: Math.max(5, (n / Math.max(...bars, 1)) * 96),
                  backgroundColor:
                    i === 6
                      ? "#C24D00"
                      : i >= 4
                        ? "#FF7A00"
                        : i >= 2
                          ? "#FDBA74"
                          : "#FED7AA",
                  borderTopLeftRadius: 5,
                  borderTopRightRadius: 5,
                }}
              />
              <T size={11} muted>
                {["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"][i]}
              </T>
            </View>
          ))}
        </Row>
      </Card>
      <Card style={{ padding: 16, gap: 12 }}>
        <T size={15} weight="semi">
          Eng ko‘p sotilgan taomlar
        </T>
        {popular.length ? (
          popular.slice(0, 5).map(([name, n], i) => (
            <View key={name} style={{ gap: 10 }}>
              {i > 0 && <Line />}
              <Row style={{ justifyContent: "space-between" }}>
                <T style={{ flex: 1 }}>
                  {i + 1}. {name}
                </T>
                <T weight="semi" numeric>
                  {n} dona
                </T>
              </Row>
            </View>
          ))
        ) : (
          <T muted>Hozircha ma’lumot yo‘q</T>
        )}
      </Card>
      <T muted size={11}>
        Demo hisobot: tarixiy haftalik va oylik qiymatlar namunaviy, bugungi
        qiymatlar sinov buyurtmalaridan hisoblanadi.
      </T>
    </>
  );
}
export function Notifications({
  orders,
  unread,
  onOpen,
  onRead,
}: {
  orders: RestaurantOrder[];
  unread: boolean;
  onOpen: (o: RestaurantOrder) => void;
  onRead: () => void;
}) {
  const p = usePalette();
  const first = orders.find((o) => o.status === "new");
  const done = orders.find((o) => o.status === "completed"),
    cancelled = orders.find((o) => o.status === "cancelled");
  const data: [
    IconName,
    string,
    string,
    string,
    string,
    RestaurantOrder | undefined,
  ][] = [];
  if (first)
    data.push([
      "notifications-active",
      "Yangi buyurtma " + orderNumber(first),
      first.customer +
        " • " +
        first.items.length +
        " ta taom • " +
        money(total(first)) +
        " (Naqd)",
      first.time,
      "brand",
      first,
    ]);
  if (done)
    data.push([
      "verified",
      "Mijoz yetkazishni tasdiqladi",
      orderNumber(done) +
        " buyurtma mijoz tomonidan qabul qilindi va yakunlandi.",
      done.time,
      "success",
      done,
    ]);
  if (cancelled)
    data.push([
      "cancel",
      "Buyurtma bekor qilindi " + orderNumber(cancelled),
      "Mijoz buyurtmani tasdiqlashdan oldin bekor qildi.",
      cancelled.time,
      "danger",
      cancelled,
    ]);
  data.push([
    "campaign",
    "ZarFood24 ma’muriyati xabari",
    "Yangi yil bayrami kunlari ish vaqtini oldindan yangilab qo‘yishingizni so‘raymiz.",
    "Kecha, 18:00",
    "info",
    undefined,
  ]);
  const colors = {
    brand: [p.brand, p.brandSoft],
    success: [p.success, p.successSoft],
    danger: [p.danger, p.dangerSoft],
    info: [p.info, p.infoSoft],
  };
  return (
    <>
      {data.map(([icon, title, body, time, tone, o], i) => {
        const [ink, bg] = colors[tone as keyof typeof colors];
        return (
          <Pressable
            key={title}
            accessibilityRole="button"
            onPress={() => {
              onRead();
              if (o) onOpen(o);
            }}
          >
            <Card
              style={{
                padding: 14,
                backgroundColor: i === 0 && unread ? p.brandSoft : p.card,
                borderColor: i === 0 && unread ? p.orange : p.line,
              }}
            >
              <Row style={{ alignItems: "flex-start", gap: 10 }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    backgroundColor: tone === "brand" ? p.orange : bg,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon
                    name={icon}
                    size={22}
                    color={tone === "brand" ? "#111827" : ink}
                  />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <T weight="semi">{title}</T>
                  <T muted size={12}>
                    {body}
                  </T>
                  <T muted size={12} numeric>
                    {time}
                  </T>
                </View>
                {unread && i < 2 && (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: p.orange,
                      marginTop: 5,
                    }}
                  />
                )}
              </Row>
            </Card>
          </Pressable>
        );
      })}
    </>
  );
}
function Setting({
  icon,
  label,
  children,
  onPress,
  color,
}: {
  icon: IconName;
  label: string;
  children?: React.ReactNode;
  onPress?: () => void;
  color?: string;
}) {
  const p = usePalette();
  const content = (
    <Row style={{ minHeight: 52, paddingHorizontal: 12, gap: 12 }}>
      <Icon name={icon} color={color ?? p.muted} size={21} />
      <T style={{ flex: 1 }}>{label}</T>
      {children ?? <Icon name="chevron-right" color={p.muted} size={21} />}
    </Row>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {content}
    </Pressable>
  ) : (
    content
  );
}
export function Profile({
  online,
  setOnline,
  isDark,
  setDark,
  notice,
  onNotice,
  onUnavailable,
  onReset,
}: {
  online: boolean;
  setOnline: (v: boolean) => void;
  isDark: boolean;
  setDark: (v: boolean) => void;
  notice: boolean;
  onNotice: (v: boolean) => void;
  onUnavailable: (s: string) => void;
  onReset: () => void;
}) {
  const p = usePalette();
  return (
    <>
      <Card style={{ padding: 16, gap: 14 }}>
        <Row style={{ gap: 12 }}>
          <Image
            source={logo}
            style={{ width: 60, height: 60, borderRadius: 12 }}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <T size={17} weight="semi">
              Osh Markazi — Chilonzor
            </T>
            <T muted size={12} numeric>
              +998 71 200 45 45
            </T>
            <Badge label="Faol demo hisob" tone="success" />
          </View>
        </Row>
        <Line />
        <Row
          style={{ justifyContent: "space-between", alignItems: "flex-start" }}
        >
          <T size={12} muted>
            Manzil (Admin)
          </T>
          <T size={12} weight="medium" style={{ flex: 1, textAlign: "right" }}>
            Chilonzor tumani, Bunyodkor ko‘chasi 14
          </T>
        </Row>
        <Row style={{ justifyContent: "space-between" }}>
          <T size={12} muted>
            Ish vaqti
          </T>
          <T size={13} numeric>
            09:00 – 23:00
          </T>
        </Row>
        <Line />
        <Row>
          <Icon name="lock-outline" size={18} color={p.muted} />
          <T size={12} muted style={{ flex: 1 }}>
            Belgilangan yetkazish haqi
          </T>
          <T weight="semi" numeric>
            {money(18000)}
          </T>
        </Row>
      </Card>
      <T muted size={13} weight="semi">
        Boshqaruv va sozlamalar
      </T>
      <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
        <Setting
          icon="storefront"
          color={p.success}
          label={"Restoran holati (" + (online ? "Ochiq" : "Yopiq") + ")"}
        >
          <Toggle value={online} onChange={setOnline} label="Restoran holati" />
        </Setting>
        <Line />
        <Setting
          icon="dark-mode"
          color={p.orange}
          label="Tungi rejim (Dark Mode)"
        >
          <Toggle value={isDark} onChange={setDark} label="Tungi rejim" />
        </Setting>
        <Line />
        <Setting
          icon="language"
          color={p.info}
          label="Ilova tili"
          onPress={() => onUnavailable("Rus tili")}
        >
          <Badge label="O‘zbekcha" />
        </Setting>
        <Line />
        <Setting icon="notifications-none" label="Bildirishnoma sozlamalari">
          <Toggle value={notice} onChange={onNotice} label="Bildirishnomalar" />
        </Setting>
        <Line />
        <Setting
          icon="key"
          label="Parolni o‘zgartirish"
          onPress={() => onUnavailable("Parolni o‘zgartirish")}
        />
        <Line />
        <Setting
          icon="support-agent"
          label="ZarFood24 qo‘llab-quvvatlash"
          onPress={() => onUnavailable("Qo‘llab-quvvatlash")}
        />
      </Card>
      <Button
        label="Hisobdan chiqish"
        icon="logout"
        variant="danger"
        onPress={() => onUnavailable("Hisobdan chiqish")}
      />
      <Button
        label="Demo ma’lumotlarini tiklash"
        variant="quiet"
        onPress={onReset}
      />
    </>
  );
}
