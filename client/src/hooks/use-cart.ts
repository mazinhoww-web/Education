import { useState, useEffect, useCallback } from "react";
import type { MaterialItem } from "@shared/schema";

const CART_STORAGE_KEY = "lista_escolar_cart";

export interface CartItem {
  id: number;
  materialItemId: number;
  name: string;
  brand?: string | null;
  description?: string | null;
  quantity: number;
  unitPrice: number | null;
  affiliateLink?: string | null;
  affiliatePartner?: string | null;
  categoryId?: number | null;
  schoolId?: number;
  gradeId?: number;
  addedAt: string;
}

export interface Cart {
  items: CartItem[];
  schoolId?: number;
  gradeId?: number;
  createdAt: string;
  updatedAt: string;
}

function loadCart(): Cart {
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error("Failed to load cart:", e);
  }
  return {
    items: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function saveCart(cart: Cart): void {
  try {
    cart.updatedAt = new Date().toISOString();
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (e) {
    console.error("Failed to save cart:", e);
  }
}

export function useCart() {
  const [cart, setCart] = useState<Cart>(() => loadCart());

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  const addItem = useCallback(
    (item: MaterialItem, schoolId?: number, gradeId?: number) => {
      setCart((prev) => {
        const existingIndex = prev.items.findIndex(
          (i) => i.materialItemId === item.id
        );

        if (existingIndex >= 0) {
          const updated = [...prev.items];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + 1,
          };
          return { ...prev, items: updated };
        }

        const newItem: CartItem = {
          id: Date.now(),
          materialItemId: item.id,
          name: item.name,
          brand: item.brand,
          description: item.description,
          quantity: 1,
          unitPrice: item.estimatedPrice ? parseFloat(item.estimatedPrice) : null,
          affiliateLink: item.affiliateLink,
          affiliatePartner: item.affiliatePartner,
          categoryId: item.categoryId,
          schoolId,
          gradeId,
          addedAt: new Date().toISOString(),
        };

        return {
          ...prev,
          items: [...prev.items, newItem],
          schoolId: schoolId || prev.schoolId,
          gradeId: gradeId || prev.gradeId,
        };
      });
    },
    []
  );

  const removeItem = useCallback((materialItemId: number) => {
    setCart((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.materialItemId !== materialItemId),
    }));
  }, []);

  const updateQuantity = useCallback(
    (materialItemId: number, quantity: number) => {
      if (quantity <= 0) {
        removeItem(materialItemId);
        return;
      }

      setCart((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.materialItemId === materialItemId ? { ...item, quantity } : item
        ),
      }));
    },
    [removeItem]
  );

  const clearCart = useCallback(() => {
    setCart({
      items: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const isInCart = useCallback(
    (materialItemId: number) => {
      return cart.items.some((i) => i.materialItemId === materialItemId);
    },
    [cart.items]
  );

  const getItemQuantity = useCallback(
    (materialItemId: number) => {
      const item = cart.items.find((i) => i.materialItemId === materialItemId);
      return item?.quantity || 0;
    },
    [cart.items]
  );

  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  const totalPrice = cart.items.reduce((sum, item) => {
    if (item.unitPrice) {
      return sum + item.unitPrice * item.quantity;
    }
    return sum;
  }, 0);

  const getCheckoutData = useCallback(() => {
    return {
      items: cart.items.map((item) => ({
        id: item.materialItemId,
        name: item.name,
        quantity: item.quantity,
        price: item.unitPrice,
        affiliateLink: item.affiliateLink,
        affiliatePartner: item.affiliatePartner,
      })),
      schoolId: cart.schoolId,
      gradeId: cart.gradeId,
      totalItems,
      totalPrice,
    };
  }, [cart, totalItems, totalPrice]);

  const getAffiliateLinks = useCallback(() => {
    return cart.items
      .filter((item) => item.affiliateLink)
      .map((item) => ({
        name: item.name,
        link: item.affiliateLink!,
      }));
  }, [cart.items]);

  const openAllLinks = useCallback(() => {
    const links = getAffiliateLinks();
    links.forEach((item, index) => {
      setTimeout(() => {
        window.open(item.link, "_blank");
      }, index * 400);
    });
  }, [getAffiliateLinks]);

  return {
    cart,
    items: cart.items,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    isInCart,
    getItemQuantity,
    totalItems,
    totalPrice,
    getCheckoutData,
    getAffiliateLinks,
    openAllLinks,
  };
}
