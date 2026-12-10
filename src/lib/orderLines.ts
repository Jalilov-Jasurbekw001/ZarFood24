import type { CartLine } from '../store/cart';
import type { OrderLine } from '../store/orders';
import { dishUnitPrice, findDish, modifierLabels } from '../utils/menu';

/**
 * Savat qatorlarini buyurtma qatorlariga aylantiradi.
 * Savatda faqat dishId + modifierIds saqlanadi; nom va narx mock'dan olinadi.
 */
export function toOrderLines(lines: CartLine[]): OrderLine[] {
  return lines.map((line) => {
    const dish = findDish(line.dishId);
    const labels = modifierLabels(line.dishId, line.modifierIds);
    return {
      dishId: line.dishId,
      name: dish?.name ?? 'Taom',
      qty: line.qty,
      unitPrice: dishUnitPrice(line.dishId, line.modifierIds),
      modifiers: labels ? labels.split(', ') : [],
    };
  });
}
