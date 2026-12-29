import { useEffect, useState, type ReactNode } from "react";
import {
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  Badge,
  Button,
  Card,
  Gap,
  Icon,
  IconButton,
  Line,
  PaletteContext,
  Row,
  Section,
  T,
  dark,
  light,
  usePalette,
  type IconName,
} from "./ui";
import {
  STATUS,
  applyOrderAction,
  demoMenu,
  demoOrders,
  isClosed,
  money,
  subtotal,
  total,
  type OrderAction,
  type RestaurantOrder,
} from "./model";

type Tab = "dashboard" | "orders" | "menu" | "reports" | "profile";
type Page = "new" | "details" | "alert" | "history" | "notifications";
type Dialog = "accept" | "reject";
const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: "dashboard", label: "Bosh sahifa", icon: "grid-outline" },
  { id: "orders", label: "Buyurtmalar", icon: "receipt-outline" },
  { id: "menu", label: "Menyu", icon: "restaurant-outline" },
  { id: "reports", label: "Hisobot", icon: "bar-chart-outline" },
  { id: "profile", label: "Profil", icon: "person-outline" },
];
const reasons = [
  "Taom mavjud emas",
  "Restoran band",
  "Ish vaqti yakunlangan",
  "Boshqa sabab",
];
const logo = require("./assets/logo.jpg");
const somsa = require("./assets/somsa.jpg");
const moneyStyle = { fontVariant: ["tabular-nums"] as ["tabular-nums"] };

function Search({
  value,
  onChange,
  placeholder = "Qidirish",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const p = usePalette();
  return (
    <Row
      style={{
        borderWidth: 1,
        borderColor: p.line,
        backgroundColor: p.card,
        borderRadius: 12,
        paddingHorizontal: 12,
        minHeight: 48,
      }}
    >
      <Icon name="search-outline" color={p.muted} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={p.muted}
        value={value}
        onChangeText={onChange}
        style={{
          color: p.ink,
          flex: 1,
          fontSize: 14,
          paddingVertical: 12,
          fontFamily: "Inter_400Regular",
        }}
      />
      {value !== "" && (
        <IconButton
          name="close"
          label="Qidiruvni tozalash"
          onPress={() => onChange("")}
        />
      )}
    </Row>
  );
}
function Chips({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const p = usePalette();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {items.map((item) => (
        <Pressable
          key={item}
          accessibilityRole="button"
          accessibilityState={{ selected: value === item }}
          onPress={() => onChange(item)}
          style={{
            minHeight: 40,
            justifyContent: "center",
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: value === item ? p.brand : p.line,
            backgroundColor: value === item ? p.brandSoft : p.card,
          }}
        >
          <T
            size={12}
            bold={value === item}
            color={value === item ? p.brand : p.muted}
          >
            {item}
          </T>
        </Pressable>
      ))}
    </View>
  );
}
function Empty({ label = "Buyurtmalar topilmadi" }: { label?: string }) {
  const p = usePalette();
  return (
    <Card style={{ alignItems: "center", paddingVertical: 28 }}>
      <Icon name="file-tray-outline" size={36} color={p.muted} />
      <T bold>{label}</T>
      <T muted style={{ textAlign: "center" }}>
        Bu bo‘limdagi ma’lumotlar shu yerda ko‘rinadi.
      </T>
    </Card>
  );
}
function SwitchRow({
  label,
  sub,
  value,
  onChange,
  icon,
}: {
  label: string;
  sub?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon?: IconName;
}) {
  const p = usePalette();
  return (
    <Row>
      {icon && <Icon name={icon} color={p.muted} />}
      <View style={{ flex: 1, gap: 3 }}>
        <T bold>{label}</T>
        {sub && (
          <T muted size={12}>
            {sub}
          </T>
        )}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: p.line, true: "#258655" }}
        thumbColor="#FFF"
      />
    </Row>
  );
}
function Info({
  icon,
  title,
  body,
}: {
  icon: IconName;
  title: string;
  body: string;
}) {
  const p = usePalette();
  return (
    <Card style={{ backgroundColor: p.brandSoft, borderColor: p.line }}>
      <Row style={{ alignItems: "flex-start" }}>
        <Icon name={icon} color={p.brand} />
        <View style={{ flex: 1, gap: 4 }}>
          <T bold color={p.brand}>
            {title}
          </T>
          <T size={13}>{body}</T>
        </View>
      </Row>
    </Card>
  );
}
function ItemRows({
  order,
  toggle,
}: {
  order: RestaurantOrder;
  toggle?: (id: string) => void;
}) {
  const p = usePalette();
  return (
    <>
      {order.items.map((i, index) => (
        <View key={i.id} style={{ gap: 10 }}>
          {index > 0 && <Line />}
          <Row style={{ alignItems: "flex-start" }}>
            {toggle ? (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={i.name}
                accessibilityState={{
                  checked: order.preparedIds.includes(i.id),
                }}
                onPress={() => toggle(i.id)}
                style={{
                  minWidth: 44,
                  minHeight: 44,
                  justifyContent: "center",
                }}
              >
                <Icon
                  name={
                    order.preparedIds.includes(i.id)
                      ? "checkbox"
                      : "square-outline"
                  }
                  color={order.preparedIds.includes(i.id) ? p.success : p.muted}
                />
              </Pressable>
            ) : (
              <View
                style={{
                  backgroundColor: p.brandSoft,
                  borderRadius: 8,
                  padding: 8,
                }}
              >
                <T bold color={p.brand}>
                  {i.quantity}×
                </T>
              </View>
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <T bold>{i.name}</T>
              {toggle && (
                <T muted size={12}>
                  {i.quantity} dona
                </T>
              )}
              {i.note && (
                <T muted size={12}>
                  {i.note}
                </T>
              )}
            </View>
            {!toggle && (
              <T bold size={13} style={moneyStyle}>
                {money(i.quantity * i.price)}
              </T>
            )}
          </Row>
        </View>
      ))}
    </>
  );
}
function PriceRows({ order }: { order: RestaurantOrder }) {
  const p = usePalette();
  return (
    <>
      <Line />
      <Row style={{ justifyContent: "space-between" }}>
        <T muted>Taomlar</T>
        <T>{money(subtotal(order))}</T>
      </Row>
      <Row style={{ justifyContent: "space-between" }}>
        <T muted>Yetkazish (taksi)</T>
        <T>{money(order.fee)}</T>
      </Row>
      <Line />
      <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <T bold>Jami · naqd</T>
        <T size={20} bold color={p.brand} style={moneyStyle}>
          {money(total(order))}
        </T>
      </Row>
    </>
  );
}
function Customer({ order }: { order: RestaurantOrder }) {
  const p = usePalette();
  return (
    <Card>
      <T bold size={16}>
        Mijoz ma’lumotlari
      </T>
      <Row>
        <Icon name="person-outline" color={p.muted} />
        <T bold>{order.customer}</T>
      </Row>
      <Row>
        <Icon name="call-outline" color={p.muted} />
        <T>{order.phone}</T>
      </Row>
      <Row style={{ alignItems: "flex-start" }}>
        <Icon name="location-outline" color={p.muted} />
        <T style={{ flex: 1 }}>{order.address}</T>
      </Row>
    </Card>
  );
}
function Timer({ order }: { order: RestaurantOrder }) {
  const p = usePalette();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const sec = Math.max(
    0,
    Math.ceil(
      ((order.startedAt ?? now) +
        (order.preparationMinutes ?? 20) * 60000 -
        now) /
        1000,
    ),
  );
  return (
    <Card style={{ alignItems: "center", backgroundColor: p.brandSoft }}>
      <T muted>Qolgan tayyorlash vaqti</T>
      <T size={48} bold color={p.brand} style={moneyStyle}>
        {String(Math.floor(sec / 60)).padStart(2, "0")}:
        {String(sec % 60).padStart(2, "0")}
      </T>
      <T size={12} muted>
        {sec === 0 ? "Belgilangan vaqt tugadi" : "Buyurtmani tayyorlang"}
      </T>
    </Card>
  );
}
function OrderCard({
  order,
  onOpen,
  onAccept,
  onReject,
}: {
  order: RestaurantOrder;
  onOpen: () => void;
  onAccept: () => void;
  onReject: () => void;
}) {
  const p = usePalette();
  const status = STATUS[order.status];
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={"Buyurtma #" + order.id + " tafsilotlari"}
        onPress={onOpen}
        style={{ gap: 9 }}
      >
        <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <T size={17} bold>
            #{order.id}
          </T>
          <Badge label={status.label} tone={status.tone} />
          <T muted size={12}>
            {order.time}
          </T>
        </Row>
        <T bold>{order.customer}</T>
        <T muted size={13}>
          {order.items.map((i) => i.quantity + "× " + i.name).join(" · ")}
        </T>
        <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <T bold size={17} color={p.brand} style={moneyStyle}>
            {money(total(order))}
          </T>
          <Icon name="chevron-forward" color={p.muted} />
        </Row>
      </Pressable>
      {order.status === "new" ? (
        <>
          <Line />
          <Row style={{ flexWrap: "wrap" }}>
            <Button
              label="Rad etish"
              variant="danger"
              onPress={onReject}
              style={{ flex: 1, minWidth: 100 }}
            />
            <Button
              label="Qabul qilish"
              onPress={onAccept}
              style={{ flex: 1, minWidth: 120 }}
            />
          </Row>
        </>
      ) : (
        !isClosed(order) && (
          <Button
            variant="outline"
            label={
              order.status === "preparing"
                ? "Tayyorlash jarayoni"
                : order.status === "ready"
                  ? "Taksiga topshirish"
                  : "Yetkazish tasdig‘i"
            }
            onPress={onOpen}
            icon="arrow-forward"
          />
        )
      )}
    </Card>
  );
}
function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: IconName;
}) {
  const p = usePalette();
  return (
    <Card style={{ flexGrow: 1, flexBasis: 135, minWidth: 0 }}>
      <Icon name={icon} color={p.brand} />
      <T size={12} muted>
        {label}
      </T>
      <T size={19} bold style={moneyStyle}>
        {value}
      </T>
    </Card>
  );
}
function Footer({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <View
      style={{
        backgroundColor: p.card,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: p.line,
        gap: 8,
      }}
    >
      {children}
    </View>
  );
}

export default function RestaurantPreview() {
  const system = useColorScheme();
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const isDark = (theme ?? system) === "dark";
  const p = isDark ? dark : light;
  const [tab, setTab] = useState<Tab>("dashboard");
  const [page, setPage] = useState<Page | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [orders, setOrders] = useState(demoOrders);
  const [menu, setMenu] = useState(() => demoMenu.map((x) => ({ ...x })));
  const [online, setOnline] = useState(true);
  const [notice, setNotice] = useState(true);
  const [unread, setUnread] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Barchasi");
  const [category, setCategory] = useState("Barchasi");
  const [minutes, setMinutes] = useState("20");
  const [reason, setReason] = useState(reasons[0]);
  const [other, setOther] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const order = orders.find((x) => x.id === selected);
  const newOrders = orders.filter((x) => x.status === "new");
  const active = orders.filter((x) => !isClosed(x) && x.status !== "new");
  const completed = orders.filter((x) => x.status === "completed");
  const revenue = completed.reduce((a, x) => a + subtotal(x), 0);
  const switchTab = (next: Tab) => {
    setTab(next);
    setPage(null);
    setQuery("");
    setFilter("Barchasi");
    setCategory("Barchasi");
  };
  const openPage = (next: Page, id?: string) => {
    setPage(next);
    setQuery("");
    setFilter("Barchasi");
    if (id) setSelected(id);
  };
  const back = () => {
    setPage(null);
    setQuery("");
    setFilter("Barchasi");
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (dialog) {
        setDialog(null);
        return true;
      }
      if (page) {
        back();
        return true;
      }
      if (tab !== "dashboard") {
        switchTab("dashboard");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [dialog, page, tab]);
  const act = (id: string, action: OrderAction) =>
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? applyOrderAction(o, action) : o)),
    );
  const showDialog = (id: string, next: Dialog) => {
    setSelected(id);
    setMinutes("20");
    setReason(reasons[0]);
    setOther("");
    setConfirmed(false);
    setDialog(next);
  };
  const card = (o: RestaurantOrder) => (
    <OrderCard
      key={o.id}
      order={o}
      onOpen={() => openPage("details", o.id)}
      onAccept={() => showDialog(o.id, "accept")}
      onReject={() => showDialog(o.id, "reject")}
    />
  );
  const match = (o: RestaurantOrder) =>
    [o.id, o.customer, ...o.items.map((i) => i.name)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const title =
    page === "new"
      ? "Yangi buyurtmalar"
      : page === "details"
        ? "Buyurtma #" + (order?.id ?? "")
        : page === "alert"
          ? "Yangi buyurtma"
          : page === "history"
            ? "Buyurtmalar tarixi"
            : page === "notifications"
              ? "Bildirishnomalar"
              : (tabs.find((x) => x.id === tab)?.label ?? "");
  let body: ReactNode;
  let footer: ReactNode = null;
  if (page === "details" && order) {
    body = (
      <>
        <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <Badge
            label={STATUS[order.status].label}
            tone={STATUS[order.status].tone}
          />
          <T muted>Soat {order.time}</T>
        </Row>
        {order.status === "preparing" && <Timer order={order} />}
        {order.status === "ready" && (
          <Info
            icon="car-outline"
            title="Taom jo‘natishga tayyor"
            body="Taksini restoran mustaqil chaqiradi. Haydovchiga manzil va mijoz raqamini bering."
          />
        )}
        {["dispatched", "awaiting_customer", "completed"].includes(
          order.status,
        ) && (
          <Card>
            <T bold size={16}>
              Yetkazishni tasdiqlash
            </T>
            {[
              { label: "Restoran tasdig‘i", done: order.restaurantConfirmed },
              { label: "Mijoz tasdig‘i", done: order.customerConfirmed },
            ].map((x) => (
              <Row key={x.label}>
                <Icon
                  name={x.done ? "checkmark-circle" : "time-outline"}
                  color={x.done ? p.success : p.muted}
                />
                <View style={{ flex: 1 }}>
                  <T bold>{x.label}</T>
                  <T muted size={12}>
                    {x.done ? "Tasdiqlangan" : "Kutilmoqda"}
                  </T>
                </View>
              </Row>
            ))}
            <Line />
            <T muted size={12}>
              Har ikkala tomon tasdiqlagach, buyurtma yakunlanadi.
            </T>
            {!order.customerConfirmed && (
              <Button
                label="Demo: mijoz tasdig‘i"
                variant="outline"
                onPress={() => act(order.id, { type: "confirm_customer" })}
              />
            )}
          </Card>
        )}
        <Customer order={order} />
        {order.note && (
          <Info
            icon="chatbubble-ellipses-outline"
            title="Mijoz izohi"
            body={order.note}
          />
        )}
        <Card>
          <Section
            title={
              order.status === "preparing"
                ? "Tayyorlash ro‘yxati"
                : "Buyurtma tarkibi"
            }
          />
          <ItemRows
            order={order}
            toggle={
              order.status === "preparing"
                ? (id) => act(order.id, { type: "toggle_item", id })
                : undefined
            }
          />
          <PriceRows order={order} />
        </Card>
        {order.rejectionReason && (
          <Info
            icon="alert-circle-outline"
            title="Rad etish sababi"
            body={order.rejectionReason}
          />
        )}
        <Card>
          <T size={16} bold>
            Buyurtma tarixi
          </T>
          {order.events.map((e, i) => (
            <Row key={i} style={{ alignItems: "flex-start" }}>
              <Icon name="time-outline" size={18} color={p.muted} />
              <T style={{ flex: 1 }}>{e.label}</T>
              <T muted size={12}>
                {e.time}
              </T>
            </Row>
          ))}
        </Card>
      </>
    );
    if (order.status === "new")
      footer = (
        <Footer>
          <Row style={{ flexWrap: "wrap" }}>
            <Button
              label="Rad etish"
              variant="danger"
              onPress={() => showDialog(order.id, "reject")}
              style={{ flex: 1, minWidth: 100 }}
            />
            <Button
              label="Qabul qilish"
              onPress={() => showDialog(order.id, "accept")}
              style={{ flex: 1, minWidth: 120 }}
            />
          </Row>
        </Footer>
      );
    if (order.status === "preparing")
      footer = (
        <Footer>
          <T muted size={12}>
            {order.preparedIds.length} / {order.items.length} ta taom tayyor
          </T>
          <Button
            label="Taom tayyor"
            icon="checkmark-circle-outline"
            disabled={
              !order.items.every((i) => order.preparedIds.includes(i.id))
            }
            onPress={() => act(order.id, { type: "ready" })}
          />
        </Footer>
      );
    if (order.status === "ready")
      footer = (
        <Footer>
          <Button
            icon="car-outline"
            label="Taksiga topshirildi"
            onPress={() => act(order.id, { type: "dispatch" })}
          />
        </Footer>
      );
    if (["dispatched", "awaiting_customer"].includes(order.status))
      footer = (
        <Footer>
          <Button
            icon="checkmark-circle-outline"
            label={
              order.restaurantConfirmed
                ? "Mijoz tasdig‘i kutilmoqda"
                : "Yetkazilganini tasdiqlash"
            }
            disabled={order.restaurantConfirmed}
            onPress={() => act(order.id, { type: "confirm_restaurant" })}
          />
        </Footer>
      );
  } else if (page === "alert" && order) {
    body = (
      <>
        <Card
          style={{
            backgroundColor: "#202D42",
            borderColor: "#354258",
            alignItems: "center",
            paddingVertical: 28,
          }}
        >
          <Icon name="notifications" color="#FFA661" size={48} />
          <T bold color="#FFA661">
            YANGI BUYURTMA
          </T>
          <T size={36} color="#FFFFFF" bold>
            #{order.id}
          </T>
          <T color="#DDE6F3">
            {order.customer} · {order.time}
          </T>
          <T color="#FFFFFF" size={25} bold>
            {money(total(order))}
          </T>
          <T color="#DDE6F3">Naqd pul · Taksi orqali</T>
        </Card>
        <Card>
          <ItemRows order={order} />
          <PriceRows order={order} />
        </Card>
      </>
    );
    footer = (
      <Footer>
        <Button
          label="Qabul qilish"
          onPress={() => showDialog(order.id, "accept")}
        />
        <Button
          label="Batafsil"
          variant="outline"
          onPress={() => openPage("details", order.id)}
        />
        <Button
          label="Rad etish"
          variant="danger"
          onPress={() => showDialog(order.id, "reject")}
        />
      </Footer>
    );
  } else if (page === "notifications") {
    body = (
      <>
        <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <T bold>{unread ? "Yangi bildirishnomalar" : "Barchasi o‘qilgan"}</T>
          <Button
            label="Hammasini o‘qish"
            variant="quiet"
            onPress={() => setUnread(false)}
          />
        </Row>
        {newOrders.map((o) => (
          <Pressable
            key={o.id}
            onPress={() => {
              setUnread(false);
              openPage("alert", o.id);
            }}
            accessibilityRole="button"
          >
            <Card>
              <Row>
                <Icon name="notifications-outline" color={p.brand} />
                <View style={{ flex: 1, gap: 4 }}>
                  <T bold>Yangi buyurtma #{o.id}</T>
                  <T muted>
                    {o.customer} · {money(total(o))}
                  </T>
                </View>
                {unread && <Badge label="Yangi" tone="warning" />}
              </Row>
            </Card>
          </Pressable>
        ))}
        {newOrders.length === 0 && <Empty label="Yangi bildirishnoma yo‘q" />}
      </>
    );
  } else if (page === "new" || page === "history" || tab === "orders") {
    const scope =
      page === "new"
        ? newOrders
        : page === "history"
          ? orders.filter(isClosed)
          : orders.filter((x) => !isClosed(x));
    const filters =
      page === "history"
        ? ["Barchasi", "Yakunlandi", "Rad etilgan", "Bekor qilingan"]
        : page === "new"
          ? ["Barchasi"]
          : [
              "Barchasi",
              "Yangi",
              "Tayyorlanmoqda",
              "Tayyor",
              "Yetkazilmoqda",
              "Mijoz kutilmoqda",
            ];
    const visible = scope.filter(
      (o) =>
        match(o) &&
        (filter === "Barchasi" || STATUS[o.status].label === filter),
    );
    body = (
      <>
        <Search
          value={query}
          onChange={setQuery}
          placeholder="Buyurtma raqami yoki mijoz"
        />
        {filters.length > 1 && (
          <Chips items={filters} value={filter} onChange={setFilter} />
        )}
        <Row style={{ justifyContent: "space-between" }}>
          <T muted>{visible.length} ta buyurtma</T>
          {!page && (
            <Button
              label="Tarix"
              variant="quiet"
              icon="time-outline"
              onPress={() => openPage("history")}
            />
          )}
        </Row>
        {visible.length ? visible.map(card) : <Empty />}
      </>
    );
  } else if (tab === "dashboard") {
    body = (
      <>
        <Card>
          <Row>
            <View style={{ flex: 1, gap: 4 }}>
              <Row>
                <View
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 5,
                    backgroundColor: online ? p.success : p.danger,
                  }}
                />
                <T bold color={online ? p.success : p.danger}>
                  {online ? "Restoran ochiq" : "Restoran yopiq"}
                </T>
              </Row>
              <T size={12} muted>
                09:00 – 23:00 · Ish vaqti
              </T>
            </View>
            <Switch
              accessibilityLabel="Restoran ochiq"
              value={online}
              onValueChange={setOnline}
              trackColor={{ false: p.line, true: "#258655" }}
              thumbColor="#FFF"
            />
          </Row>
        </Card>
        {newOrders.length > 0 && (
          <Card style={{ backgroundColor: p.brandSoft, borderColor: p.brand }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Icon name="notifications" color={p.brand} />
              <View style={{ flex: 1 }}>
                <T size={18} bold color={p.brand}>
                  {newOrders.length} ta yangi buyurtma
                </T>
                <T muted size={12}>
                  Qabul qilishni kutmoqda
                </T>
              </View>
            </Row>
            <Button
              label="Buyurtmalarni ko‘rish"
              onPress={() => openPage("new")}
            />
          </Card>
        )}
        <Section title="Bugungi ko‘rsatkichlar" />
        <View style={styles.stats}>
          <Stat
            label="Buyurtmalar"
            value={String(orders.length)}
            icon="receipt-outline"
          />
          <Stat
            label="Taom savdosi"
            value={money(revenue)}
            icon="wallet-outline"
          />
          <Stat
            label="Yakunlangan"
            value={String(completed.length)}
            icon="checkmark-circle-outline"
          />
          <Stat
            label="Faol buyurtmalar"
            value={String(active.length)}
            icon="time-outline"
          />
        </View>
        <Section
          title="Yangi buyurtmalar"
          action="Barchasi"
          onPress={() => openPage("new")}
        />
        {newOrders.length ? (
          newOrders.slice(0, 2).map(card)
        ) : (
          <Empty label="Yangi buyurtma yo‘q" />
        )}
        <Section
          title="Faol buyurtmalar"
          action="Barchasi"
          onPress={() => switchTab("orders")}
        />
        {active.length ? active.slice(0, 3).map(card) : <Empty />}
      </>
    );
  } else if (tab === "menu") {
    const visible = menu.filter(
      (x) =>
        (category === "Barchasi" || x.category === category) &&
        x.name.toLowerCase().includes(query.trim().toLowerCase()),
    );
    body = (
      <>
        <Info
          icon="information-circle-outline"
          title="Menyu boshqaruvi"
          body="Narxlar va taom ma’lumotlarini faqat administrator o‘zgartiradi. Siz mavjudlikni boshqarishingiz mumkin."
        />
        <Search value={query} onChange={setQuery} placeholder="Taom nomi" />
        <Chips
          items={["Barchasi", "Milliy taomlar", "Kaboblar", "Somsa"]}
          value={category}
          onChange={setCategory}
        />
        {visible.length ? (
          visible.map((x) => (
            <Card key={x.id}>
              <Row>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 12,
                    backgroundColor: p.brandSoft,
                    overflow: "hidden",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {x.id === "somsa" ? (
                    <Image source={somsa} style={{ width: 56, height: 56 }} />
                  ) : (
                    <Icon name="restaurant-outline" color={p.brand} size={26} />
                  )}
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T bold>{x.name}</T>
                  <T color={p.brand} bold>
                    {money(x.price)}
                  </T>
                  <T size={12} muted>
                    {x.available ? "Mavjud" : "Mavjud emas"}
                  </T>
                </View>
                <Switch
                  accessibilityLabel={x.name + " mavjudligi"}
                  value={x.available}
                  onValueChange={(v) =>
                    setMenu((prev) =>
                      prev.map((a) =>
                        a.id === x.id ? { ...a, available: v } : a,
                      ),
                    )
                  }
                  trackColor={{ false: p.line, true: "#258655" }}
                  thumbColor="#FFF"
                />
              </Row>
            </Card>
          ))
        ) : (
          <Empty label="Taom topilmadi" />
        )}
      </>
    );
  } else if (tab === "reports") {
    const groups = [
      { label: "Yangi", n: newOrders.length },
      { label: "Jarayonda", n: active.length },
      { label: "Yakunlangan", n: completed.length },
      {
        label: "Rad / bekor",
        n: orders.filter((o) => ["rejected", "cancelled"].includes(o.status))
          .length,
      },
    ];
    const max = Math.max(1, ...groups.map((g) => g.n));
    const popular = Object.entries(
      completed
        .flatMap((o) => o.items)
        .reduce<Record<string, number>>(
          (acc, i) => ({ ...acc, [i.name]: (acc[i.name] ?? 0) + i.quantity }),
          {},
        ),
    ).sort((a, b) => b[1] - a[1]);
    body = (
      <>
        <Info
          icon="information-circle-outline"
          title="Demo hisobot"
          body="Faqat sinov buyurtmalari hisoblanadi. Yetkazish haqi taom savdosiga kiritilmaydi."
        />
        <View style={styles.stats}>
          <Stat
            label="Taom savdosi"
            value={money(revenue)}
            icon="cash-outline"
          />
          <Stat
            label="Yakunlangan"
            value={String(completed.length)}
            icon="receipt-outline"
          />
          <Stat
            label="O‘rtacha chek (taom)"
            value={money(completed.length ? revenue / completed.length : 0)}
            icon="trending-up-outline"
          />
          <Stat
            label="Jami buyurtmalar"
            value={String(orders.length)}
            icon="bag-outline"
          />
        </View>
        <Card>
          <Section title="Buyurtmalar taqsimoti" />
          {groups.map((g) => (
            <View key={g.label} style={{ gap: 6 }}>
              <Row style={{ justifyContent: "space-between" }}>
                <T muted>{g.label}</T>
                <T bold>{g.n}</T>
              </Row>
              <View
                style={{
                  height: 10,
                  borderRadius: 6,
                  backgroundColor: p.line,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    height: 10,
                    width: `${(g.n / max) * 100}%`,
                    backgroundColor: p.brand,
                    borderRadius: 6,
                  }}
                />
              </View>
            </View>
          ))}
        </Card>
        <Card>
          <Section title="Ko‘p sotilgan taomlar" />
          {popular.map(([name, n]) => (
            <Row key={name} style={{ justifyContent: "space-between" }}>
              <T>{name}</T>
              <T bold>{n} dona</T>
            </Row>
          ))}
          {!popular.length && <T muted>Hozircha ma’lumot yo‘q</T>}
        </Card>
      </>
    );
  } else {
    body = (
      <>
        <Card>
          <Row>
            <Image source={logo} style={styles.logo} />
            <View style={{ flex: 1, gap: 5 }}>
              <T bold size={18}>
                Osh Markazi — Chilonzor
              </T>
              <Badge label="Demo restoran" tone="warning" />
              <T muted size={12}>
                Restoran akkaunti · Sinov rejimi
              </T>
            </View>
          </Row>
        </Card>
        <Card>
          <Section title="Restoran sozlamalari" />
          <SwitchRow
            icon="storefront-outline"
            label="Restoran ochiq"
            value={online}
            onChange={setOnline}
          />
          <Line />
          <SwitchRow
            icon="moon-outline"
            label="Tungi rejim"
            value={isDark}
            onChange={(v) => setTheme(v ? "dark" : "light")}
          />
          <Line />
          <SwitchRow
            icon="notifications-outline"
            label="Demo bildirishnomalar"
            value={notice}
            onChange={setNotice}
          />
          <Line />
          <Row>
            <Icon name="language-outline" color={p.muted} />
            <View style={{ flex: 1 }}>
              <T bold>Ilova tili</T>
              <T muted size={12}>
                O‘zbekcha
              </T>
            </View>
          </Row>
        </Card>
        <Card>
          <T size={16} bold>
            Akkaunt va yordam
          </T>
          <T muted>
            Parolni almashtirish, chiqish va restoran akkauntini bog‘lash
            haqiqiy backend ulanadigan bosqichda ishga tushadi.
          </T>
        </Card>
        <Button
          label="Demo ma’lumotlarini tiklash"
          variant="outline"
          onPress={() => {
            setOrders(demoOrders());
            setMenu(demoMenu.map((x) => ({ ...x })));
            setOnline(true);
            setUnread(true);
          }}
        />
      </>
    );
  }
  const allowedMinutes =
    /^\d{1,3}$/.test(minutes) && Number(minutes) >= 5 && Number(minutes) <= 180;
  const rejection = reason === reasons[3] ? other.trim() : reason;
  return (
    <PaletteContext.Provider value={p}>
      <SafeAreaView
        edges={["top", "bottom", "left", "right"]}
        style={{ flex: 1, backgroundColor: p.bg }}
      >
        <StatusBar style={isDark ? "light" : "dark"} />
        <View
          style={[
            styles.header,
            { borderColor: p.line, backgroundColor: p.card },
          ]}
        >
          <Row style={{ justifyContent: "space-between" }}>
            {page ? (
              <>
                <IconButton name="arrow-back" label="Orqaga" onPress={back} />
                <T size={18} bold style={{ flex: 1 }}>
                  {title}
                </T>
              </>
            ) : (
              <>
                <Image source={logo} style={styles.logoSmall} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T size={10} bold color={p.brand}>
                    ZARFOOD24 BUSINESS · DEMO
                  </T>
                  <T bold size={16}>
                    {tab === "dashboard" ? "Osh Markazi" : title}
                  </T>
                  <T muted size={11}>
                    Chilonzor · Sinov muhiti
                  </T>
                </View>
                <IconButton
                  name={isDark ? "sunny-outline" : "moon-outline"}
                  label="Rang rejimini almashtirish"
                  onPress={() => setTheme(isDark ? "light" : "dark")}
                />
                <IconButton
                  name={
                    notice && unread && newOrders.length
                      ? "notifications"
                      : "notifications-outline"
                  }
                  label="Bildirishnomalar"
                  onPress={() => openPage("notifications")}
                />
              </>
            )}
          </Row>
        </View>
        <ScrollView
          key={page ?? tab}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {body}
        </ScrollView>
        {footer}
        {!page && (
          <View
            style={[
              styles.tabs,
              { backgroundColor: p.card, borderColor: p.line },
            ]}
          >
            {tabs.map((t) => (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === t.id }}
                onPress={() => switchTab(t.id)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 56,
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  paddingHorizontal: 2,
                  paddingVertical: 6,
                }}
              >
                <Icon
                  name={t.icon}
                  color={tab === t.id ? p.brand : p.muted}
                  size={22}
                />
                <T
                  size={10}
                  bold={tab === t.id}
                  color={tab === t.id ? p.brand : p.muted}
                  style={{ textAlign: "center" }}
                >
                  {t.label}
                </T>
              </Pressable>
            ))}
          </View>
        )}
        <Modal
          visible={dialog !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setDialog(null)}
          statusBarTranslucent
          navigationBarTranslucent
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: "#0009" }}>
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : undefined}
              style={{ flex: 1, justifyContent: "flex-end" }}
            >
              <View
                style={{
                  maxHeight: "90%",
                  backgroundColor: p.card,
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  padding: 18,
                }}
              >
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ gap: 14 }}
                >
                  <Row style={{ justifyContent: "space-between" }}>
                    <T size={21} bold style={{ flex: 1 }}>
                      {dialog === "accept"
                        ? "Buyurtmani qabul qilish"
                        : "Buyurtmani rad etish"}
                    </T>
                    <IconButton
                      name="close"
                      label="Yopish"
                      onPress={() => setDialog(null)}
                    />
                  </Row>
                  <T muted>
                    Buyurtma #{order?.id} · {order?.customer}
                  </T>
                  {dialog === "accept" ? (
                    <>
                      <T bold>Tayyorlash vaqti (daqiqa)</T>
                      <Chips
                        items={["10", "15", "20", "30", "45", "60"]}
                        value={minutes}
                        onChange={setMinutes}
                      />
                      <TextInput
                        accessibilityLabel="Tayyorlash daqiqalari"
                        value={minutes}
                        keyboardType="number-pad"
                        onChangeText={setMinutes}
                        maxLength={3}
                        placeholder="5–180"
                        placeholderTextColor={p.muted}
                        style={[
                          styles.input,
                          { borderColor: p.line, color: p.ink },
                        ]}
                      />
                      <T size={12} muted>
                        5 dan 180 daqiqagacha
                      </T>
                      <Button
                        label="Qabul qilishni tasdiqlash"
                        disabled={!allowedMinutes}
                        onPress={() => {
                          if (order && allowedMinutes) {
                            act(order.id, {
                              type: "accept",
                              minutes: Number(minutes),
                            });
                            setDialog(null);
                            openPage("details", order.id);
                          }
                        }}
                      />
                    </>
                  ) : (
                    <>
                      <T bold>Rad etish sababini tanlang</T>
                      {reasons.map((r) => (
                        <Pressable
                          key={r}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: reason === r }}
                          onPress={() => setReason(r)}
                          style={{ minHeight: 44, justifyContent: "center" }}
                        >
                          <Row>
                            <Icon
                              name={
                                reason === r
                                  ? "radio-button-on"
                                  : "radio-button-off"
                              }
                              color={reason === r ? p.brand : p.muted}
                            />
                            <T>{r}</T>
                          </Row>
                        </Pressable>
                      ))}
                      {reason === reasons[3] && (
                        <TextInput
                          accessibilityLabel="Rad etish sababi"
                          value={other}
                          onChangeText={setOther}
                          placeholder="Sababni kiriting"
                          placeholderTextColor={p.muted}
                          multiline
                          maxLength={300}
                          style={[
                            styles.input,
                            {
                              borderColor: p.line,
                              color: p.ink,
                              minHeight: 70,
                            },
                          ]}
                        />
                      )}
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: confirmed }}
                        onPress={() => setConfirmed((x) => !x)}
                        style={{ minHeight: 44, justifyContent: "center" }}
                      >
                        <Row>
                          <Icon
                            name={confirmed ? "checkbox" : "square-outline"}
                            color={confirmed ? p.brand : p.muted}
                          />
                          <T style={{ flex: 1 }}>
                            Buyurtmani rad etishni tasdiqlayman
                          </T>
                        </Row>
                      </Pressable>
                      <Button
                        label="Buyurtmani rad etish"
                        variant="danger"
                        disabled={!confirmed || !rejection}
                        onPress={() => {
                          if (order && confirmed && rejection) {
                            act(order.id, {
                              type: "reject",
                              reason: rejection,
                            });
                            setDialog(null);
                            openPage("details", order.id);
                          }
                        }}
                      />
                    </>
                  )}
                  <Button
                    label="Orqaga"
                    variant="outline"
                    onPress={() => setDialog(null)}
                  />
                  <Gap size={4} />
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </PaletteContext.Provider>
  );
}
const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: { padding: 16, gap: 12, paddingBottom: 24 },
  tabs: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 5,
  },
  logo: { width: 64, height: 64, borderRadius: 16 },
  logoSmall: { width: 42, height: 42, borderRadius: 12 },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
});
