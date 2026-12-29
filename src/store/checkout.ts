import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type PayMethod = 'cash' | 'card';

type CheckoutState = {
  address: string;
  phone: string;
  comment: string;
  payMethod: PayMethod;
  cardLast4: string;
  setAddress: (address: string) => void;
  setPhone: (phone: string) => void;
  setComment: (comment: string) => void;
  setPayMethod: (payMethod: PayMethod) => void;
  setCardLast4: (cardLast4: string) => void;
  /** Faqat bir martalik maydonlar tozalanadi: izoh va karta oxirgi 4 raqami. */
  reset: () => void;
};

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set) => ({
      address: '',
      phone: '+998 ',
      comment: '',
      payMethod: 'cash',
      cardLast4: '',

      setAddress: (address) => set({ address }),
      setPhone: (phone) => set({ phone }),
      setComment: (comment) => set({ comment }),
      setPayMethod: () => set({ payMethod: 'cash' }),
      setCardLast4: (cardLast4) => set({ cardLast4 }),

      reset: () => set({ comment: '', cardLast4: '' }),
    }),
    {
      name: 'zf-checkout',
      storage: createJSONStorage(() => AsyncStorage),
      // Manzil va telefon keyingi buyurtmada qulay bo'lishi uchun saqlanadi.
      merge: (persisted, current) => {
        const saved = persisted as Partial<CheckoutState> | undefined;
        return {
          ...current,
          address: typeof saved?.address === 'string' ? saved.address : current.address,
          phone: typeof saved?.phone === 'string' ? saved.phone : current.phone,
          payMethod: 'cash',
          cardLast4: '',
        };
      },
      partialize: (state) => ({
        address: state.address,
        phone: state.phone,
        payMethod: state.payMethod,
      }),
    },
  ),
);

// Telefon yordamchilari sof modulda — mavjud importlar buzilmasin.
export { formatPhoneInput, phoneDigitCount } from '../lib/phone';
