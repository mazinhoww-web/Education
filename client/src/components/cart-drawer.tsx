import { ShoppingCart, Trash2, Plus, Minus, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useCart } from "@/hooks/use-cart";
import { useEventTracker } from "@/hooks/use-event-tracker";

export function CartDrawer() {
  const {
    items,
    removeItem,
    updateQuantity,
    clearCart,
    totalItems,
    totalPrice,
    openAllLinks,
  } = useCart();
  const { trackCheckoutStart } = useEventTracker();

  const handleCheckout = () => {
    trackCheckoutStart({
      itemCount: totalItems,
      totalPrice,
      metadata: { itemIds: items.map(i => i.materialItemId) },
    });
    openAllLinks();
  };

  const itemsWithLinks = items.filter(i => i.affiliateLink);

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button
          data-testid="button-cart"
          variant="outline"
          size="icon"
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50 bg-white hover:bg-gray-50"
        >
          <ShoppingCart className="h-6 w-6" />
          {totalItems > 0 && (
            <Badge
              className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 flex items-center justify-center bg-green-600"
              data-testid="badge-cart-count"
            >
              {totalItems}
            </Badge>
          )}
        </Button>
      </DrawerTrigger>
      <DrawerContent className="max-h-[85vh]">
        <DrawerHeader className="text-left">
          <DrawerTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Meu Carrinho
          </DrawerTitle>
          <DrawerDescription>
            {totalItems === 0
              ? "Seu carrinho está vazio"
              : `${totalItems} ${totalItems === 1 ? "item" : "itens"} selecionados`}
          </DrawerDescription>
        </DrawerHeader>

        {items.length > 0 ? (
          <>
            <div className="px-4 overflow-y-auto max-h-[40vh]">
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg"
                    data-testid={`cart-item-${item.materialItemId}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.name}</p>
                      {item.unitPrice && (
                        <p className="text-sm text-muted-foreground">
                          R$ {item.unitPrice.toFixed(2)} cada
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => updateQuantity(item.materialItemId, item.quantity - 1)}
                        data-testid={`button-decrease-${item.materialItemId}`}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => updateQuantity(item.materialItemId, item.quantity + 1)}
                        data-testid={`button-increase-${item.materialItemId}`}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => removeItem(item.materialItemId)}
                        data-testid={`button-remove-${item.materialItemId}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator className="my-4" />

            <div className="px-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal ({totalItems} itens)</span>
                <span className="font-semibold">R$ {totalPrice.toFixed(2)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                * Valores estimados. Preços finais nos sites parceiros.
              </p>
            </div>

            <DrawerFooter>
              <Button
                data-testid="button-checkout"
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={handleCheckout}
                disabled={itemsWithLinks.length === 0}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Finalizar compra ({itemsWithLinks.length} {itemsWithLinks.length === 1 ? "link" : "links"})
              </Button>
              <Button
                variant="outline"
                onClick={clearCart}
                data-testid="button-clear-cart"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Limpar carrinho
              </Button>
              <DrawerClose asChild>
                <Button variant="ghost">Continuar comprando</Button>
              </DrawerClose>
            </DrawerFooter>
          </>
        ) : (
          <div className="px-4 py-8 text-center">
            <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              Adicione itens da lista ao carrinho para comprar tudo de uma vez.
            </p>
            <DrawerClose asChild>
              <Button variant="outline">Ver listas de materiais</Button>
            </DrawerClose>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
