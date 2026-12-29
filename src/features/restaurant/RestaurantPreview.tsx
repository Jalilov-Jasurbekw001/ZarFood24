import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  Button,
  Card,
  Chips,
  Empty,
  Footer,
  Icon,
  IconButton,
  Notice,
  PaletteContext,
  Row,
  Search,
  T,
  dark,
  light,
  usePalette,
  type IconName,
} from "./ui";
import {
  Confirmation,
  CustomerCard,
  Incoming,
  ItemsCard,
  OrderBadge,
  OrderCard,
  OrderHistory,
  Preparation,
  orderNumber,
} from "./OrderVisuals";
import {
  Dashboard,
  MenuScreen,
  Notifications,
  Profile,
  Reports,
  periods,
} from "./BusinessScreens";
import {
  STATUS,
  applyOrderAction,
  demoMenu,
  demoOrders,
  isClosed,
  money,
  total,
  type OrderAction,
  type RestaurantOrder,
} from "./model";
type Tab = "dashboard" | "orders" | "menu" | "reports" | "profile";
type Page = "new" | "details" | "alert" | "history" | "notifications";
type Route = { page: Page; id?: string };
type Dialog = { kind: "accept" | "reject"; id: string };
const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "orders", label: "Buyurtmalar", icon: "receipt-long" },
  { id: "menu", label: "Menyu", icon: "restaurant-menu" },
  { id: "reports", label: "Hisobot", icon: "bar-chart" },
  { id: "profile", label: "Profil", icon: "storefront" },
];
const reasons = [
  "Taom vaqtincha mavjud emas",
  "Restoran vaqtincha yopiq",
  "Buyurtmani tayyorlash imkoni yo‘q",
  "Boshqa sabab",
];
const logo = require("./assets/logo.jpg");
const filterLabel = (o: RestaurantOrder) =>
  o.status === "awaiting_customer"
    ? "Tasdiqlash kutilmoqda"
    : STATUS[o.status].label;

function Header({
  title,
  subtitle,
  onBack,
  action,
  status,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  action?: ReactNode;
  status?: RestaurantOrder;
}) {
  const p = usePalette();
  return (
    <View
      style={[styles.header, { borderColor: p.line, backgroundColor: p.bg }]}
    >
      <Row style={{ gap: 10 }}>
        {onBack && (
          <IconButton name="arrow-back" label="Orqaga" onPress={onBack} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <T size={onBack ? 18 : 20} bold>
            {title}
          </T>
          {subtitle && (
            <T size={12} muted>
              {subtitle}
            </T>
          )}
        </View>
        {status && <OrderBadge order={status} />}
        {action}
      </Row>
    </View>
  );
}
function DashboardHeader({
  isDark,
  onTheme,
  onNotice,
  hasNotice,
}: {
  isDark: boolean;
  onTheme: () => void;
  onNotice: () => void;
  hasNotice: boolean;
}) {
  const p = usePalette();
  return (
    <View
      style={[styles.header, { backgroundColor: p.bg, borderColor: p.line }]}
    >
      <Row style={{ gap: 8 }}>
        <Image
          source={logo}
          style={{ width: 40, height: 40, borderRadius: 20 }}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <T size={10} bold color={p.brand} style={{ letterSpacing: 0.8 }}>
            ZARFOOD24 BUSINESS
          </T>
          <T size={15} weight="semi">
            Osh Markazi — Chilonzor
          </T>
        </View>
        <IconButton
          name={isDark ? "light-mode" : "dark-mode"}
          label="Rang rejimini almashtirish"
          onPress={onTheme}
        />
        <IconButton
          name="notifications-none"
          label="Bildirishnomalar"
          notification={hasNotice}
          onPress={onNotice}
        />
      </Row>
    </View>
  );
}
function Tabs({
  tab,
  onChange,
  newCount,
}: {
  tab: Tab;
  onChange: (t: Tab) => void;
  newCount: number;
}) {
  const p = usePalette();
  return (
    <View
      style={[styles.tabs, { backgroundColor: p.card, borderColor: p.line }]}
    >
      {tabs.map((t) => (
        <Pressable
          key={t.id}
          accessibilityRole="tab"
          accessibilityLabel={t.label}
          accessibilityState={{ selected: t.id === tab }}
          onPress={() => onChange(t.id)}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 64,
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            paddingVertical: 5,
            paddingHorizontal: 1,
          }}
        >
          <View>
            <Icon
              name={t.icon}
              size={24}
              color={t.id === tab ? p.brand : p.muted}
            />
            {t.id === "orders" && newCount > 0 && (
              <View
                style={{
                  position: "absolute",
                  top: -5,
                  right: -8,
                  minWidth: 17,
                  height: 17,
                  borderRadius: 9,
                  paddingHorizontal: 3,
                  backgroundColor: "#C24D00",
                  alignItems: "center",
                  justifyContent: "center",
                  borderColor: p.card,
                  borderWidth: 1,
                }}
              >
                <T size={10} bold numeric color="#FFF">
                  {newCount}
                </T>
              </View>
            )}
          </View>
          <T
            size={11}
            weight="semi"
            color={t.id === tab ? p.brand : p.muted}
            style={{ textAlign: "center" }}
          >
            {t.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}
function OrderDialog({
  dialog,
  order,
  onClose,
  onSubmit,
}: {
  dialog: Dialog | null;
  order: RestaurantOrder | undefined;
  onClose: () => void;
  onSubmit: (id: string, a: OrderAction) => void;
}) {
  const p = usePalette();
  const [minutes, setMinutes] = useState("20"),
    [reason, setReason] = useState(reasons[0]),
    [other, setOther] = useState(""),
    [confirmed, setConfirmed] = useState(false);
  const valid =
    /^\d{1,3}$/.test(minutes) && Number(minutes) >= 5 && Number(minutes) <= 180;
  const rejection = reason === reasons[3] ? other.trim() : reason;
  const accept = dialog?.kind === "accept";
  return (
    <Modal
      transparent
      visible={!!dialog && !!order}
      animationType={accept ? "slide" : "fade"}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: "#0006" }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            flex: 1,
            justifyContent: accept ? "flex-end" : "center",
            paddingHorizontal: accept ? 0 : 16,
          }}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityLabel="Modalni yopish"
          />
          {order && (
            <View style={{ maxHeight: "92%", gap: 12 }}>
              {accept && (
                <Card
                  style={{
                    marginHorizontal: 16,
                    backgroundColor: p.card,
                    padding: 12,
                    gap: 3,
                  }}
                >
                  <T weight="semi">
                    {orderNumber(order)} • {order.customer}
                  </T>
                  <T muted size={12}>
                    {order.items.length} ta taom • {money(total(order))}
                  </T>
                </Card>
              )}
              <View
                style={{
                  backgroundColor: p.card,
                  borderRadius: accept ? 0 : 24,
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  padding: 16,
                  flexShrink: 1,
                  gap: 12,
                }}
              >
                {accept && (
                  <View
                    style={{
                      width: 40,
                      height: 4,
                      borderRadius: 3,
                      backgroundColor: p.line,
                      alignSelf: "center",
                    }}
                  />
                )}
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  bounces={false}
                  contentContainerStyle={{ gap: 12 }}
                >
                  <Row style={{ alignItems: "center" }}>
                    {!accept && (
                      <View
                        style={{
                          backgroundColor: p.dangerSoft,
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <Icon name="cancel" color={p.danger} size={24} />
                      </View>
                    )}
                    <View style={{ flex: 1, gap: 3 }}>
                      <T size={20} bold>
                        {accept
                          ? "Buyurtmani qabul qilish"
                          : "Buyurtmani rad etish"}
                      </T>
                      <T muted size={12}>
                        {accept
                          ? "Taxminiy tayyorlash vaqtini belgilang"
                          : orderNumber(order) + " • " + money(total(order))}
                      </T>
                    </View>
                    <IconButton name="close" label="Yopish" onPress={onClose} />
                  </Row>
                  {accept ? (
                    <>
                      <Card
                        style={{
                          backgroundColor: p.subtle,
                          borderRadius: 10,
                          padding: 12,
                        }}
                      >
                        <Row>
                          <View style={{ flex: 1, gap: 3 }}>
                            <T weight="semi" size={13}>
                              {orderNumber(order)} • {order.items.length} ta
                              taom
                            </T>
                            <T muted size={12}>
                              {order.customer} • Naqd pul
                            </T>
                          </View>
                          <T size={14} weight="semi" numeric color={p.brand}>
                            {money(total(order))}
                          </T>
                        </Row>
                      </Card>
                      <T weight="semi" size={13}>
                        Tayyorlash vaqti (daqiqa)
                      </T>
                      <Row style={{ gap: 6 }}>
                        {["10", "15", "20", "30", "45"].map((v) => (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected: v === minutes }}
                            onPress={() => setMinutes(v)}
                            key={v}
                            style={{
                              flex: 1,
                              minHeight: 44,
                              backgroundColor:
                                v === minutes ? p.brandSoft : p.card,
                              borderColor: v === minutes ? p.brand : p.line,
                              borderWidth: v === minutes ? 2 : 1,
                              borderRadius: 10,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <T
                              weight="semi"
                              color={v === minutes ? p.brand : p.ink}
                              numeric
                            >
                              {v}
                            </T>
                          </Pressable>
                        ))}
                      </Row>
                      <T size={12} muted>
                        Yoki boshqa vaqt kiriting (daqiqa)
                      </T>
                      <TextInput
                        value={minutes}
                        onChangeText={setMinutes}
                        keyboardType="number-pad"
                        maxLength={3}
                        accessibilityLabel="Tayyorlash daqiqalari"
                        placeholder="5–180"
                        placeholderTextColor={p.muted}
                        style={[
                          styles.input,
                          { color: p.ink, borderColor: p.line },
                        ]}
                      />
                      <Button
                        label={
                          valid
                            ? "Qabul qilish (" + minutes + " daqiqa)"
                            : "Qabul qilish"
                        }
                        icon="check-circle-outline"
                        disabled={!valid}
                        onPress={() =>
                          onSubmit(order.id, {
                            type: "accept",
                            minutes: Number(minutes),
                          })
                        }
                      />
                    </>
                  ) : (
                    <>
                      <T weight="semi" size={13}>
                        Rad etish sababini tanlang
                      </T>
                      {reasons.map((r) => (
                        <Pressable
                          accessibilityRole="radio"
                          accessibilityState={{ selected: reason === r }}
                          key={r}
                          onPress={() => setReason(r)}
                          style={{
                            minHeight: 48,
                            justifyContent: "center",
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            backgroundColor: p.subtle,
                            borderWidth: 1,
                            borderColor: p.line,
                            borderRadius: 10,
                          }}
                        >
                          <Row>
                            <Icon
                              name={
                                reason === r
                                  ? "radio-button-checked"
                                  : "radio-button-unchecked"
                              }
                              color={reason === r ? p.danger : p.outline}
                              size={23}
                            />
                            <T style={{ flex: 1 }}>{r}</T>
                          </Row>
                        </Pressable>
                      ))}
                      {reason === reasons[3] && (
                        <TextInput
                          accessibilityLabel="Rad etish sababi"
                          value={other}
                          onChangeText={setOther}
                          placeholder="Sababni qisqacha yozing"
                          placeholderTextColor={p.muted}
                          multiline
                          maxLength={300}
                          style={[
                            styles.input,
                            {
                              color: p.ink,
                              borderColor: p.line,
                              minHeight: 65,
                            },
                          ]}
                        />
                      )}
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: confirmed }}
                        onPress={() => setConfirmed((v) => !v)}
                        style={{ minHeight: 44, justifyContent: "center" }}
                      >
                        <Row>
                          <Icon
                            name={
                              confirmed
                                ? "check-box"
                                : "check-box-outline-blank"
                            }
                            color={confirmed ? p.danger : p.muted}
                            size={23}
                          />
                          <T muted size={12} style={{ flex: 1 }}>
                            Buyurtmani rad etishni tasdiqlayman. Bu amalni ortga
                            qaytarib bo‘lmaydi.
                          </T>
                        </Row>
                      </Pressable>
                      <Row>
                        <Button
                          label="Orqaga"
                          variant="outline"
                          style={{ flex: 1 }}
                          onPress={onClose}
                        />
                        <Button
                          label="Rad etish"
                          variant="dangerSolid"
                          style={{ flex: 1 }}
                          disabled={!confirmed || !rejection}
                          onPress={() =>
                            onSubmit(order.id, {
                              type: "reject",
                              reason: rejection,
                            })
                          }
                        />
                      </Row>
                    </>
                  )}
                </ScrollView>
              </View>
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export default function RestaurantPreview() {
  const system = useColorScheme();
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [routes, setRoutes] = useState<Route[]>([]);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [orders, setOrders] = useState(demoOrders);
  const [menu, setMenu] = useState(() => demoMenu.map((x) => ({ ...x })));
  const [online, setOnline] = useState(true),
    [notice, setNotice] = useState(true),
    [unread, setUnread] = useState(true);
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("Barchasi"),
    [category, setCategory] = useState("Barchasi"),
    [period, setPeriod] = useState("Bugun");
  const route = routes[routes.length - 1],
    page = route?.page,
    order = orders.find((o) => o.id === route?.id);
  const fresh = orders.filter((o) => o.status === "new"),
    active = orders.filter((o) => !isClosed(o));
  const alertScreen = page === "alert" && !!order,
    isDark = alertScreen || (theme ?? system) === "dark",
    p = isDark ? dark : light;
  const resetSearch = useCallback(() => {
    setQuery("");
    setFilter("Barchasi");
    setCategory("Barchasi");
  }, []);
  const goTab = useCallback(
    (next: Tab) => {
      setTab(next);
      setRoutes([]);
      resetSearch();
    },
    [resetSearch],
  );
  const open = (next: Page, id?: string) => {
    setRoutes((prev) => [...prev, { page: next, id }]);
    resetSearch();
  };
  const replace = (next: Page, id?: string) => {
    setRoutes((prev) => [...prev.slice(0, -1), { page: next, id }]);
    resetSearch();
  };
  const back = useCallback(() => {
    setRoutes((prev) => prev.slice(0, -1));
    resetSearch();
  }, [resetSearch]);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (message) {
        setMessage(null);
        return true;
      }
      if (dialog) {
        setDialog(null);
        return true;
      }
      if (routes.length) {
        back();
        return true;
      }
      if (tab !== "dashboard") {
        goTab("dashboard");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [dialog, message, routes.length, tab, back, goTab]);
  const act = (id: string, a: OrderAction) =>
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? applyOrderAction(o, a) : o)),
    );
  const show = (id: string, kind: Dialog["kind"]) => setDialog({ kind, id });
  const openDetails = (id: string) => open("details", id);
  const onSubmit = (id: string, a: OrderAction) => {
    act(id, a);
    setDialog(null);
    if (page === "alert" || page === "details") replace("details", id);
    else open("details", id);
  };
  const orderCard = (
    o: RestaurantOrder,
    mode: "new" | "active" | "history",
  ) => (
    <OrderCard
      key={o.id}
      order={o}
      mode={mode}
      onOpen={() => openDetails(o.id)}
      onAccept={() => show(o.id, "accept")}
      onReject={() => show(o.id, "reject")}
    />
  );
  const matches = (o: RestaurantOrder) =>
    [orderNumber(o), o.customer, ...o.items.map((i) => i.name)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  let header: ReactNode,
    body: ReactNode,
    footer: ReactNode = null;
  if (page === "details" && order) {
    const o = order,
      s = o.status;
    const confirmation = [
      "dispatched",
      "awaiting_customer",
      "completed",
    ].includes(s);
    header = (
      <Header
        title={orderNumber(o)}
        subtitle={
          s === "preparing"
            ? "Oshxona jarayoni"
            : s === "ready"
              ? "Topshirishga tayyor"
              : confirmation
                ? "Ikki tomonlama tasdiqlash"
                : "Bugun, " + o.time
        }
        status={o}
        onBack={back}
      />
    );
    if (s === "preparing") {
      body = <Preparation order={o} onAction={(a) => act(o.id, a)} />;
      footer = (
        <Footer>
          <Button
            label="Taom tayyor bo‘ldi"
            icon="task-alt"
            variant="success"
            disabled={!o.items.every((i) => o.preparedIds.includes(i.id))}
            onPress={() => act(o.id, { type: "ready" })}
          />
        </Footer>
      );
    } else if (s === "ready") {
      body = (
        <>
          <Notice
            icon="local-taxi"
            title="Mustaqil taksi yetkazib berishi"
            body="Taksini restoran o‘zi mustaqil chaqiradi. Buyurtmani haydovchiga topshirgach, quyidagi tugmani bosing."
          />
          <CustomerCard order={o} />
          <ItemsCard order={o} ready />
        </>
      );
      footer = (
        <Footer>
          <Button
            label="Taksiga topshirish"
            icon="local-taxi"
            onPress={() => act(o.id, { type: "dispatch" })}
          />
        </Footer>
      );
    } else if (confirmation) {
      body = <Confirmation order={o} onAction={(a) => act(o.id, a)} />;
      if (s !== "completed")
        footer = (
          <Footer>
            <Button
              icon="verified"
              label={
                o.restaurantConfirmed
                  ? "Mijoz tasdig‘i kutilmoqda"
                  : "Yetkazilganini tasdiqlash"
              }
              disabled={o.restaurantConfirmed}
              onPress={() => act(o.id, { type: "confirm_restaurant" })}
            />
          </Footer>
        );
    } else {
      body = (
        <>
          <CustomerCard order={o} showNote />
          <ItemsCard order={o} />
          {o.rejectionReason && (
            <Notice
              icon="cancel"
              tone="danger"
              title="Rad etish sababi"
              body={o.rejectionReason}
            />
          )}
          <OrderHistory order={o} />
        </>
      );
      if (s === "new")
        footer = (
          <Footer>
            <Row style={{ gap: 8 }}>
              <Button
                label="Rad etish"
                variant="danger"
                style={{ flex: 1 }}
                onPress={() => show(o.id, "reject")}
              />
              <Button
                label="Buyurtmani qabul qilish"
                icon="check-circle-outline"
                style={{ flex: 2 }}
                onPress={() => show(o.id, "accept")}
              />
            </Row>
          </Footer>
        );
    }
  } else if (alertScreen && order) {
    header = (
      <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <View
            style={{
              backgroundColor: "#FF7A00",
              paddingVertical: 7,
              paddingHorizontal: 12,
              borderRadius: 18,
            }}
          >
            <Row style={{ gap: 5 }}>
              <Icon name="notifications-active" size={18} color="#111827" />
              <T weight="semi" color="#111827">
                Yangi buyurtma
              </T>
            </Row>
          </View>
          <IconButton name="close" label="Yopish" onPress={back} />
        </Row>
      </View>
    );
    body = <Incoming order={order} />;
    footer = (
      <View style={{ padding: 16, gap: 10 }}>
        <Button
          label="Buyurtmani qabul qilish"
          icon="check-circle-outline"
          onPress={() => show(order.id, "accept")}
        />
        <Row>
          <Button
            label="Tafsilotlar"
            variant="outline"
            onPress={() => replace("details", order.id)}
            style={{ flex: 1 }}
          />
          <Button
            label="Rad etish"
            variant="danger"
            onPress={() => show(order.id, "reject")}
            style={{ flex: 1 }}
          />
        </Row>
      </View>
    );
  } else if (page === "notifications") {
    header = (
      <Header
        title="Bildirishnomalar"
        onBack={back}
        action={
          <Button
            label="Barchasini o‘qish"
            variant="quiet"
            small
            onPress={() => setUnread(false)}
          />
        }
      />
    );
    body = (
      <Notifications
        orders={orders}
        unread={unread}
        onRead={() => setUnread(false)}
        onOpen={(o) => open(o.status === "new" ? "alert" : "details", o.id)}
      />
    );
  } else if (page === "new" || page === "history" || tab === "orders") {
    const scope =
      page === "new"
        ? fresh
        : page === "history"
          ? orders.filter(isClosed)
          : active;
    const filters =
      page === "history"
        ? ["Barchasi", "Yakunlandi", "Bekor qilingan", "Rad etilgan"]
        : [
            "Barchasi",
            "Yangi",
            "Tayyorlanmoqda",
            "Tayyor",
            "Yetkazilmoqda",
            "Tasdiqlash kutilmoqda",
          ];
    const counts = Object.fromEntries(
      filters.map((f) => [
        f,
        f === "Barchasi"
          ? scope.length
          : scope.filter((o) => filterLabel(o) === f).length,
      ]),
    );
    const visible = scope.filter(
      (o) => matches(o) && (filter === "Barchasi" || filterLabel(o) === filter),
    );
    header =
      page === "new" ? (
        <Header
          title="Yangi buyurtmalar"
          subtitle={fresh.length + " ta tasdiqlanmagan buyurtma"}
          onBack={back}
        />
      ) : page === "history" ? (
        <Header
          title="Buyurtmalar tarixi"
          subtitle="Yakunlangan, bekor va rad etilganlar"
          onBack={back}
        />
      ) : (
        <Header
          title="Buyurtmalar"
          subtitle={scope.length + " ta faol buyurtma"}
          action={
            <Button
              label="Tarix"
              variant="outline"
              small
              icon="history"
              onPress={() => open("history")}
            />
          }
        />
      );
    body = (
      <>
        {page && (
          <Search
            value={query}
            onChange={setQuery}
            placeholder={
              page === "new"
                ? "Buyurtma raqami bo‘yicha qidirish (#ZF-...)"
                : "Raqam yoki mijoz..."
            }
          />
        )}
        {page !== "new" && (
          <Chips
            items={filters}
            value={filter}
            onChange={setFilter}
            counts={page === "history" ? undefined : counts}
          />
        )}
        {visible.length ? (
          visible.map((o) =>
            orderCard(
              o,
              page === "new"
                ? "new"
                : page === "history"
                  ? "history"
                  : "active",
            ),
          )
        ) : (
          <Empty
            label={
              page === "new"
                ? "Yangi buyurtmalar yo‘q"
                : "Buyurtmalar topilmadi"
            }
          />
        )}
      </>
    );
  } else if (tab === "dashboard") {
    header = (
      <DashboardHeader
        isDark={isDark}
        onTheme={() => setTheme(isDark ? "light" : "dark")}
        onNotice={() => open("notifications")}
        hasNotice={notice && unread && fresh.length > 0}
      />
    );
    body = (
      <Dashboard
        orders={orders}
        online={online}
        setOnline={setOnline}
        onNew={() => open("new")}
        onDetails={openDetails}
        onAccept={(id) => show(id, "accept")}
        onActive={() => goTab("orders")}
      />
    );
  } else if (tab === "menu") {
    header = (
      <Header
        title="Menyu mavjudligi"
        subtitle="Taomlarni vaqtincha yoqish yoki o‘chirish"
      />
    );
    body = (
      <MenuScreen
        menu={menu}
        query={query}
        setQuery={setQuery}
        category={category}
        setCategory={setCategory}
        onToggle={(id, v) =>
          setMenu((prev) =>
            prev.map((x) => (x.id === id ? { ...x, available: v } : x)),
          )
        }
      />
    );
  } else if (tab === "reports") {
    header = (
      <Header
        title="Savdo hisoboti"
        subtitle="Yalpi buyurtma qiymati (komissiyasiz)"
        action={
          <Button
            label={period}
            icon="expand-more"
            small
            variant="outline"
            onPress={() =>
              setPeriod(periods[(periods.indexOf(period) + 1) % periods.length])
            }
          />
        }
      />
    );
    body = <Reports orders={orders} period={period} />;
  } else {
    header = <Header title="Restoran profili" />;
    body = (
      <Profile
        online={online}
        setOnline={setOnline}
        isDark={isDark}
        setDark={(v) => setTheme(v ? "dark" : "light")}
        notice={notice}
        onNotice={setNotice}
        onUnavailable={setMessage}
        onReset={() => {
          setOrders(demoOrders());
          setMenu(demoMenu.map((x) => ({ ...x })));
          setOnline(true);
          setUnread(true);
        }}
      />
    );
  }
  return (
    <PaletteContext.Provider value={p}>
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={{ flex: 1, backgroundColor: p.bg }}
      >
        <StatusBar style={isDark ? "light" : "dark"} />
        {header}
        <ScrollView
          key={page ?? tab}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.content,
            alertScreen && { flexGrow: 1 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {body}
        </ScrollView>
        <SafeAreaView
          edges={["bottom"]}
          style={{
            backgroundColor: alertScreen || (page && !footer) ? p.bg : p.card,
          }}
        >
          {footer}
          {!page && <Tabs tab={tab} onChange={goTab} newCount={fresh.length} />}
        </SafeAreaView>
        {dialog && (
          <PaletteContext.Provider
            value={(theme ?? system) === "dark" ? dark : light}
          >
            <OrderDialog
              key={dialog.kind + dialog.id}
              dialog={dialog}
              order={orders.find((o) => o.id === dialog.id)}
              onClose={() => setDialog(null)}
              onSubmit={onSubmit}
            />
          </PaletteContext.Provider>
        )}
        <Modal
          visible={!!message}
          transparent
          onRequestClose={() => setMessage(null)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#0006",
              justifyContent: "center",
              padding: 20,
            }}
          >
            <Card style={{ padding: 20, gap: 12 }}>
              <T size={20} bold>
                {message}
              </T>
              <T muted>
                Bu sinov rejimi. Ushbu funksiya haqiqiy restoran akkaunti va
                backend integratsiyasidan keyin ishga tushadi.
              </T>
              <Button label="Tushunarli" onPress={() => setMessage(null)} />
            </Card>
          </View>
        </Modal>
      </SafeAreaView>
    </PaletteContext.Provider>
  );
}
const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 12,
  },
  tabs: { flexDirection: "row", borderTopWidth: 1, paddingHorizontal: 3 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
});
