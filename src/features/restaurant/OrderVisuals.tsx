import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import {
  Badge,
  Button,
  Card,
  Icon,
  Line,
  Notice,
  Row,
  T,
  usePalette,
  type ButtonVariant,
  type IconName,
} from "./ui";
import {
  STATUS,
  isClosed,
  money,
  subtotal,
  total,
  type RestaurantOrder,
  type OrderAction,
} from "./model";

export const orderNumber = (o: RestaurantOrder) => "#ZF-" + o.id;
const isWaiting = (o: RestaurantOrder) => o.status === "awaiting_customer";
const orderTone = (o: RestaurantOrder) =>
  o.status === "cancelled" ? "warning" : STATUS[o.status].tone;
export const OrderBadge = ({ order }: { order: RestaurantOrder }) => (
  <Badge
    label={
      isWaiting(order) ? "Tasdiqlash kutilmoqda" : STATUS[order.status].label
    }
    tone={orderTone(order)}
  />
);
export const shortItems = (o: RestaurantOrder) =>
  o.items.map((i) => i.quantity + "× " + i.name).join(", ");
export const remaining = (o: RestaurantOrder, now = Date.now()) =>
  Math.max(
    0,
    Math.ceil(
      ((o.startedAt ?? now) + (o.preparationMinutes ?? 20) * 60000 - now) /
        60000,
    ),
  );
type Props = {
  order: RestaurantOrder;
  onOpen: () => void;
  onAccept: () => void;
  onReject: () => void;
  mode?: "new" | "active" | "summary" | "history";
};
export function OrderCard({
  order: o,
  onOpen,
  onAccept,
  onReject,
  mode = "active",
}: Props) {
  const p = usePalette();
  const isNew = o.status === "new";
  const action: { label: string; variant: ButtonVariant; icon?: IconName } =
    o.status === "preparing"
      ? {
          label: "Oshxona jarayoni",
          variant: "primary",
          icon: "restaurant-menu",
        }
      : o.status === "ready"
        ? {
            label: "Taksiga topshirish",
            variant: "success",
            icon: "local-taxi",
          }
        : o.status === "dispatched"
          ? { label: "Yetkazilganini tasdiqlash", variant: "info" }
          : { label: "Tasdiqlash holatini ko‘rish", variant: "outline" };
  if (mode === "summary" || mode === "history")
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={orderNumber(o) + " tafsilotlari"}
        onPress={onOpen}
      >
        <Card style={{ padding: 12, borderRadius: 12, gap: 6 }}>
          <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <Row style={{ flex: 1, flexWrap: "wrap" }}>
              <T weight="semi" numeric>
                {orderNumber(o)}
              </T>
              <OrderBadge order={o} />
            </Row>
            <T
              weight="semi"
              numeric
              style={
                isClosed(o) && o.status !== "completed"
                  ? { textDecorationLine: "line-through", color: p.muted }
                  : undefined
              }
            >
              {money(total(o))}
            </T>
          </Row>
          <Row
            style={{
              alignItems: "flex-start",
              justifyContent: "space-between",
            }}
          >
            <T size={12} muted style={{ flex: 1 }}>
              {mode === "history" ? "Bugun, " + o.time + " • " : ""}
              {o.status === "rejected"
                ? "Sabab: " + (o.rejectionReason ?? "Taom mavjud emas")
                : o.status === "cancelled"
                  ? "Mijoz bekor qildi"
                  : o.customer}
              {mode === "summary"
                ? o.status === "preparing"
                  ? " • " +
                    o.items.length +
                    " ta taom • " +
                    remaining(o) +
                    " daq qoldi"
                  : o.status === "ready"
                    ? " • Taksiga topshirish kutilmoqda"
                    : " • " + o.items.length + " ta taom"
                : ""}
            </T>
            {mode === "summary" && (
              <T size={11} muted>
                Naqd pul
              </T>
            )}
          </Row>
        </Card>
      </Pressable>
    );
  return (
    <Card
      style={{
        borderRadius: 16,
        gap: 12,
        borderColor: mode === "active" && isNew ? p.warningSoft : p.line,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={orderNumber(o) + " tafsilotlari"}
        onPress={onOpen}
        style={{ gap: 10 }}
      >
        <Row
          style={{ justifyContent: "space-between", alignItems: "flex-start" }}
        >
          <View style={{ flex: 1, gap: 3 }}>
            <T size={16} weight="semi" numeric>
              {orderNumber(o)}
            </T>
            <T size={12} muted numeric>
              {o.time} • {o.customer}
              {o.status === "preparing"
                ? " • " + remaining(o) + " daq qoldi"
                : ""}
            </T>
          </View>
          <OrderBadge order={o} />
        </Row>
        <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
          <T size={13} style={{ flex: 1 }}>
            {mode === "new"
              ? shortItems(o)
              : isWaiting(o)
                ? "Mijoz tasdig‘i kutilmoqda"
                : o.items.length +
                  " ta taom • " +
                  (o.status === "ready" ? "Taksi orqali" : "Naqd pul")}
          </T>
          <T size={15} weight="semi" numeric>
            {money(total(o))}
          </T>
        </Row>
      </Pressable>
      {isNew ? (
        <>
          <Line />
          <Row style={{ flexWrap: "wrap", gap: 8 }}>
            {mode === "new" && (
              <Button
                label="Rad etish"
                variant="danger"
                small
                onPress={onReject}
                style={{ flex: 1, minWidth: 78 }}
              />
            )}
            <Button
              label="Tafsilotlar"
              variant="outline"
              small
              onPress={onOpen}
              style={{ flex: 1, minWidth: 80 }}
            />
            <Button
              label="Qabul qilish"
              small
              onPress={onAccept}
              style={{ flex: 1, minWidth: 106 }}
            />
          </Row>
        </>
      ) : (
        !isClosed(o) && <Button {...action} onPress={onOpen} small />
      )}
    </Card>
  );
}
export function CustomerCard({
  order: o,
  showNote = false,
}: {
  order: RestaurantOrder;
  showNote?: boolean;
}) {
  const p = usePalette();
  return (
    <Card style={{ padding: 16, gap: 14 }}>
      <Row style={{ alignItems: "center", flexWrap: "wrap" }}>
        <View style={{ flex: 1, minWidth: 105, gap: 2 }}>
          <T size={12} muted>
            Mijoz
          </T>
          <T weight="semi" size={16}>
            {o.customer}
          </T>
        </View>
        <View
          style={{ backgroundColor: p.brandSoft, borderRadius: 8, padding: 9 }}
        >
          <Row style={{ gap: 5 }}>
            <Icon name="call" color={p.brand} size={17} />
            <T weight="semi" size={12} color={p.brand} numeric>
              {o.phone}
            </T>
          </Row>
        </View>
      </Row>
      <Row style={{ alignItems: "flex-start" }}>
        <Icon name="location-on" color={p.muted} size={20} />
        <View style={{ flex: 1, gap: 3 }}>
          <T size={12} muted>
            Yetkazib berish manzili
          </T>
          <T>{o.address}</T>
        </View>
      </Row>
      {showNote && o.note && (
        <Notice tone="warning" icon="chat" title="Mijoz izohi" body={o.note} />
      )}
    </Card>
  );
}
export function PriceLine({
  label,
  value,
  muted = false,
  bold = false,
  tone,
}: {
  label: string;
  value: string;
  muted?: boolean;
  bold?: boolean;
  tone?: string;
}) {
  return (
    <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
      <T
        size={muted ? 13 : 14}
        weight={bold ? "semi" : undefined}
        muted={muted}
        style={{ flex: 1 }}
      >
        {label}
      </T>
      <T
        size={bold ? 20 : 14}
        weight={bold ? "bold" : "medium"}
        numeric
        color={tone}
        style={{ textAlign: "right", maxWidth: "55%" }}
      >
        {value}
      </T>
    </Row>
  );
}
export function ItemsCard({
  order: o,
  ready = false,
}: {
  order: RestaurantOrder;
  ready?: boolean;
}) {
  const p = usePalette();
  return (
    <Card style={{ padding: 16, gap: 12 }}>
      <T size={16} weight="semi">
        {ready
          ? "Taomlar ro‘yxati"
          : "Buyurtma tarkibi (" + o.items.length + " ta)"}
      </T>
      {o.items.map((i, index) => (
        <View key={i.id} style={{ gap: 10 }}>
          {index > 0 && !ready && <Line />}
          <Row
            style={{
              alignItems: "flex-start",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <T weight={ready ? "medium" : "semi"}>
                {i.quantity}× {i.name}
              </T>
              {i.note && !ready && (
                <T muted size={12}>
                  Qo‘shimcha: {i.note}
                </T>
              )}
            </View>
            <T weight={ready ? "medium" : "semi"} numeric>
              {money(i.quantity * i.price)}
            </T>
          </Row>
        </View>
      ))}
      <Line />
      {!ready && (
        <PriceLine label="Taomlar summasi" value={money(subtotal(o))} muted />
      )}
      <PriceLine
        label="Belgilangan yetkazish haqi"
        value={money(o.fee)}
        muted
      />
      <Line />
      <PriceLine
        label={
          ready ? "Mijozdan olinadigan naqd pul" : "Jami to‘lov (Naqd pul)"
        }
        value={money(total(o))}
        bold
        tone={p.brand}
      />
    </Card>
  );
}
export function OrderHistory({ order: o }: { order: RestaurantOrder }) {
  const p = usePalette();
  return (
    <Card style={{ padding: 16, gap: 12 }}>
      <T size={16} weight="semi">
        Buyurtma tarixi
      </T>
      {o.events.map((e, i) => (
        <Row key={i} style={{ alignItems: "flex-start" }}>
          <View
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              marginTop: 3,
              backgroundColor: p.orange,
            }}
          />
          <T size={13} style={{ flex: 1 }}>
            {e.label}
          </T>
          <T size={12} muted numeric>
            {e.time}
          </T>
        </Row>
      ))}
      {o.status === "new" && (
        <Row>
          <View
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: p.outline,
            }}
          />
          <T size={13} muted>
            Restoran tasdiqlashi kutilmoqda
          </T>
        </Row>
      )}
    </Card>
  );
}
export function Preparation({
  order: o,
  onAction,
}: {
  order: RestaurantOrder;
  onAction: (a: OrderAction) => void;
}) {
  const p = usePalette();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const mins = remaining(o, now),
    duration = o.preparationMinutes ?? 20;
  const elapsed = Math.max(
    0,
    Math.min(
      1,
      1 - ((o.startedAt ?? now) + duration * 60000 - now) / (duration * 60000),
    ),
  );
  return (
    <>
      <Card style={{ padding: 16, gap: 10 }}>
        <Row>
          <View style={{ flex: 1, gap: 3 }}>
            <T size={13} muted>
              Taxminiy tayyorlash vaqti
            </T>
            <T size={21} bold numeric color={p.brand}>
              {mins > 0
                ? mins + " daqiqa qoldi (" + duration + " daq dan)"
                : "Belgilangan vaqt tugadi"}
            </T>
          </View>
          <Icon name="timer" size={30} color={p.orange} />
        </Row>
        <View
          style={{
            height: 8,
            backgroundColor: p.brandSoft,
            borderRadius: 6,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              height: 8,
              width: `${elapsed * 100}%`,
              backgroundColor: p.orange,
              borderRadius: 6,
            }}
          />
        </View>
      </Card>
      {o.note && (
        <Notice
          tone="warning"
          icon="priority-high"
          title="Oshxona uchun mijoz izohi"
          body={o.note}
        />
      )}
      <Card style={{ padding: 16, gap: 12 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <T size={16} weight="semi" style={{ flex: 1 }}>
            Tayyorlanadigan taomlar
          </T>
          <T muted size={12} numeric>
            {o.preparedIds.length} / {o.items.length} tayyor
          </T>
        </Row>
        {o.items.map((i) => {
          const checked = o.preparedIds.includes(i.id);
          return (
            <Pressable
              key={i.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={i.name}
              onPress={() => onAction({ type: "toggle_item", id: i.id })}
              style={{
                minHeight: 60,
                borderWidth: 1,
                borderColor: checked ? p.successSoft : p.line,
                borderRadius: 12,
                backgroundColor: p.subtle,
                padding: 12,
              }}
            >
              <Row>
                <Icon
                  name={checked ? "check-circle" : "radio-button-unchecked"}
                  color={checked ? p.success : p.outline}
                  size={24}
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <T weight="semi">
                    {i.quantity}× {i.name}
                  </T>
                  {i.note && (
                    <T muted size={12}>
                      {i.note}
                    </T>
                  )}
                </View>
              </Row>
            </Pressable>
          );
        })}
      </Card>
    </>
  );
}
export function Confirmation({
  order: o,
  onAction,
}: {
  order: RestaurantOrder;
  onAction: (a: OrderAction) => void;
}) {
  const p = usePalette();
  const done = o.status === "completed";
  return (
    <>
      <Notice
        icon={done ? "verified" : "hourglass-top"}
        tone={done ? "success" : "info"}
        title={
          done
            ? "Buyurtma yakunlandi"
            : o.restaurantConfirmed
              ? "Mijoz tasdig‘i kutilmoqda"
              : "Yetkazishni tasdiqlash"
        }
        body="Buyurtma yakunlanishi uchun har ikki tomonning tasdig‘i talab qilinadi."
      />
      <Card style={{ padding: 16, gap: 12 }}>
        <T size={16} weight="semi">
          Tasdiqlash bosqichlari
        </T>
        {[
          {
            label: "Restoran tasdig‘i",
            done: o.restaurantConfirmed,
            sub: o.restaurantConfirmed
              ? "Yetkazilgani tasdiqlandi"
              : "Restoran tasdiqlashi kutilmoqda",
          },
          {
            label: "Mijoz qabul qilgani",
            done: o.customerConfirmed,
            sub: o.customerConfirmed
              ? "Mijoz qabul qildi"
              : o.customer + " tasdiqlashi kutilmoqda",
          },
        ].map((x) => (
          <View
            key={x.label}
            style={{
              borderWidth: 1,
              borderColor: p.line,
              borderRadius: 12,
              padding: 12,
              backgroundColor: p.subtle,
            }}
          >
            <Row>
              <Icon
                name={x.done ? "check-circle" : "schedule"}
                color={x.done ? p.success : p.warning}
                size={24}
              />
              <View style={{ flex: 1, gap: 4 }}>
                <T weight="semi">{x.label}</T>
                <T size={12} muted>
                  {x.sub}
                </T>
              </View>
              <Badge
                label={x.done ? "Tasdiqlandi" : "Kutilmoqda"}
                tone={x.done ? "success" : "warning"}
              />
            </Row>
          </View>
        ))}
      </Card>
      <Card style={{ padding: 16 }}>
        <Row>
          <View style={{ flex: 1, gap: 3 }}>
            <T size={12} muted>
              To‘lov turi
            </T>
            <T weight="semi">Naqd pul (yetkazilganda)</T>
          </View>
          <T size={19} bold numeric>
            {money(total(o))}
          </T>
        </Row>
      </Card>
      {!o.customerConfirmed && (
        <Button
          label="Demo: mijoz tasdig‘i"
          variant="outline"
          onPress={() => onAction({ type: "confirm_customer" })}
        />
      )}
    </>
  );
}
export function Incoming({ order: o }: { order: RestaurantOrder }) {
  const p = usePalette();
  return (
    <View style={{ flex: 1, justifyContent: "center", gap: 16 }}>
      <View style={{ gap: 4, alignItems: "center" }}>
        <T muted numeric>
          Qabul qilindi: {o.time}
        </T>
        <T size={36} bold numeric>
          {orderNumber(o)}
        </T>
      </View>
      <Card style={{ padding: 20, gap: 16 }}>
        <Row
          style={{ justifyContent: "space-between", alignItems: "flex-start" }}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <T muted size={12}>
              Mijoz
            </T>
            <T size={19} weight="semi">
              {o.customer}
            </T>
          </View>
          <View style={{ alignItems: "flex-end", gap: 4 }}>
            <T muted size={12}>
              Taomlar soni
            </T>
            <T size={19} bold numeric>
              {o.items.length} ta
            </T>
          </View>
        </Row>
        <Line />
        {o.items.map((i) => (
          <Row key={i.id} style={{ justifyContent: "space-between" }}>
            <T style={{ flex: 1 }}>
              {i.quantity}× {i.name}
            </T>
            <T muted numeric>
              {money(i.quantity * i.price)}
            </T>
          </Row>
        ))}
        <Line />
        <Row
          style={{
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          <Badge label="Naqd pul" tone="success" />
          <View style={{ alignItems: "flex-end", flex: 1, minWidth: 145 }}>
            <T muted size={12}>
              Jami summa (yetkazish bilan)
            </T>
            <T size={26} bold color={p.brand} numeric>
              {money(total(o))}
            </T>
          </View>
        </Row>
      </Card>
      <T muted size={12} style={{ textAlign: "center" }}>
        Buyurtma avtomatik qabul qilinmaydi. Iltimos, tasdiqlang yoki rad eting.
      </T>
    </View>
  );
}
