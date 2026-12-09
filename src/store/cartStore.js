import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useCartStore = create(persist((set, get) => ({
  items: [],
  addItem: (product, quantity = 1) => set((state) => {
    const found = state.items.find((item) => item.id === product.id);
    return { items: found
      ? state.items.map((item) => item.id === product.id ? { ...item, ...product, quantity: item.quantity + quantity } : item)
      : [...state.items, { ...product, quantity }] };
  }),
  updateQuantity: (id, quantity) => set((state) => ({ items: quantity < 1 ? state.items.filter((item) => item.id !== id) : state.items.map((item) => item.id === id ? { ...item, quantity } : item) })),
  removeItem: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
  clearCart: () => set({ items: [] }),
  getCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
  getSubtotal: () => get().items.reduce((sum, item) => sum + item.price * item.quantity, 0)
}), { name: 'keriartistry-cart' }));
