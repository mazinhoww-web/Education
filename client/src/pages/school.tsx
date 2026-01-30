import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef, useMemo } from "react";
import { Share2, ShoppingCart, ArrowLeft, Download, Copy, Check, CheckCircle, Plus, CheckSquare, Square } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useEventTracker } from "@/hooks/use-event-tracker";
import { useCart } from "@/hooks/use-cart";
import { useOwnedItems } from "@/hooks/use-owned-items";
import { CartDrawer } from "@/components/cart-drawer";

type School = {
  id: number;
  name: string;
  slug: string;
  address: string;
  city: string;
  state: string;
};

type Grade = {
  id: number;
  name: string;
  displayName: string;
  educationLevel: string;
};

type MaterialItem = {
  id: number;
  name: string;
  description: string | null;
  quantity: number;
  unit: string | null;
  estimatedPrice: string | null;
  affiliateLink: string | null;
  isOptional: boolean;
  categoryId: number | null;
};

type MaterialList = {
  id: number;
  title: string | null;
  description: string | null;
  year: number;
  isOfficial: boolean;
  items: MaterialItem[];
};

type Category = {
  id: number;
  name: string;
  displayName: string;
  icon: string | null;
  order: number;
};

export default function School() {
  const { slug } = useParams();
  const [selectedGrade, setSelectedGrade] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { trackSchoolView, trackListView, trackBuyClick, trackShare, trackCartAdd } = useEventTracker();
  const { addItem, isInCart } = useCart();
  const schoolViewTracked = useRef(false);
  const listViewTracked = useRef<string | null>(null);

  const { data: school } = useQuery<School>({
    queryKey: ["school", slug],
    queryFn: async () => {
      const response = await fetch(`/api/schools/${slug}`);
      if (!response.ok) throw new Error("School not found");
      return response.json();
    },
  });

  const { data: grades } = useQuery<Grade[]>({
    queryKey: ["grades"],
    queryFn: async () => {
      const response = await fetch("/api/grades");
      if (!response.ok) throw new Error("Failed to fetch grades");
      return response.json();
    },
  });

  const { data: materialList } = useQuery<MaterialList>({
    queryKey: ["materials", school?.id, selectedGrade, new Date().getFullYear()],
    queryFn: async () => {
      if (!school || !selectedGrade) return null;
      const response = await fetch(
        `/api/materials/${school.id}/${selectedGrade}/${new Date().getFullYear()}`
      );
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error("Failed to fetch material list");
      }
      return response.json();
    },
    enabled: !!school && !!selectedGrade,
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await fetch("/api/categories");
      if (!response.ok) return [];
      return response.json();
    },
  });

  const gradeIdNum = selectedGrade ? parseInt(selectedGrade) : undefined;
  const { toggleOwned, isOwned, ownedCount } = useOwnedItems(school?.id, gradeIdNum);

  const groupedItems = useMemo(() => {
    if (!materialList?.items) return [];
    
    const categoryMap = new Map<number | null, { category: Category | null; items: MaterialItem[] }>();
    
    for (const item of materialList.items) {
      const catId = item.categoryId;
      if (!categoryMap.has(catId)) {
        const category = categories?.find(c => c.id === catId) || null;
        categoryMap.set(catId, { category, items: [] });
      }
      categoryMap.get(catId)!.items.push(item);
    }

    return Array.from(categoryMap.values()).sort((a, b) => {
      if (!a.category && !b.category) return 0;
      if (!a.category) return 1;
      if (!b.category) return -1;
      return a.category.order - b.category.order;
    });
  }, [materialList?.items, categories]);

  useEffect(() => {
    if (school && !schoolViewTracked.current) {
      trackSchoolView(school.id);
      schoolViewTracked.current = true;
    }
  }, [school, trackSchoolView]);

  useEffect(() => {
    const listKey = `${school?.id}-${selectedGrade}`;
    if (school && selectedGrade && materialList && listViewTracked.current !== listKey) {
      trackListView({
        schoolId: school.id,
        gradeId: parseInt(selectedGrade),
        materialListId: materialList.id > 0 ? materialList.id : undefined,
      });
      listViewTracked.current = listKey;
    }
  }, [school, selectedGrade, materialList, trackListView]);

  const handleShare = async () => {
    const url = window.location.href;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    trackShare({
      schoolId: school?.id,
      gradeId: selectedGrade ? parseInt(selectedGrade) : undefined,
      materialListId: materialList?.id && materialList.id > 0 ? materialList.id : undefined,
      shareMethod: "copy_link",
    });
    toast({
      title: "Link copiado!",
      description: "O link foi copiado para a área de transferência.",
    });
  };

  const handlePurchaseClick = (item: MaterialItem) => {
    trackBuyClick({
      schoolId: school?.id,
      gradeId: selectedGrade ? parseInt(selectedGrade) : undefined,
      materialItemId: item.id > 0 ? item.id : undefined,
      materialListId: materialList?.id && materialList.id > 0 ? materialList.id : undefined,
      metadata: { itemName: item.name, price: item.estimatedPrice },
    });
    if (item.affiliateLink) {
      window.open(item.affiliateLink, "_blank");
    }
  };

  const handleAddToCart = (item: MaterialItem) => {
    const materialItem = {
      ...item,
      brand: null,
      affiliatePartner: null,
      metadata: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      order: 0,
      substituteFor: null,
      isAvailable: true,
      isSubstitutable: false,
      materialListId: materialList?.id || 0,
    };
    addItem(materialItem, school?.id, selectedGrade ? parseInt(selectedGrade) : undefined);
    trackCartAdd(item.id, { itemName: item.name, price: item.estimatedPrice, schoolId: school?.id });
    toast({
      title: "Item adicionado!",
      description: `${item.name} foi adicionado ao carrinho.`,
    });
  };

  const totalEstimated = materialList?.items.reduce((sum, item) => {
    const price = parseFloat(item.estimatedPrice || "0");
    return sum + (price * item.quantity);
  }, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/">
            <Button data-testid="button-back" variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </Link>
          
          {school && (
            <div className="mb-6">
              <h1 className="text-3xl font-bold mb-2">{school.name}</h1>
              <p className="text-muted-foreground">
                {school.address}, {school.city} - {school.state}
              </p>
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Selecione a série</CardTitle>
                <CardDescription>Escolha a série para ver a lista de materiais</CardDescription>
              </CardHeader>
              <CardContent>
                <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                  <SelectTrigger data-testid="select-grade">
                    <SelectValue placeholder="Selecione a série" />
                  </SelectTrigger>
                  <SelectContent>
                    {grades?.map((grade) => (
                      <SelectItem key={grade.id} value={grade.id.toString()} data-testid={`option-grade-${grade.id}`}>
                        {grade.displayName} - {grade.educationLevel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {materialList ? (
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle>{materialList.title || "Lista de Materiais"}</CardTitle>
                        {materialList.isOfficial && (
                          <Badge 
                            className="bg-green-600 hover:bg-green-700" 
                            data-testid="badge-official-list"
                          >
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Lista Oficial
                          </Badge>
                        )}
                      </div>
                      <CardDescription>
                        {materialList.description || `Ano letivo ${materialList.year}`}
                      </CardDescription>
                    </div>
                    <Button 
                      data-testid="button-share" 
                      variant={copied ? "default" : "outline"} 
                      size="sm" 
                      onClick={handleShare}
                      className={copied ? "bg-green-600 hover:bg-green-600 text-white" : ""}
                    >
                      {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                      {copied ? "Link copiado!" : "Compartilhar"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {groupedItems.map((group, groupIndex) => (
                      <div key={group.category?.id !== null && group.category?.id !== undefined ? `cat-${group.category.id}` : 'uncategorized'}>
                        {groupIndex > 0 && <Separator className="my-6" />}
                        <div className="mb-4">
                          <h3 className="font-semibold text-lg text-primary">
                            {group.category?.displayName || "Outros materiais"}
                          </h3>
                        </div>
                        <div className="space-y-3">
                          {group.items.map((item) => {
                            const owned = isOwned(item.id);
                            return (
                              <div 
                                key={item.id} 
                                data-testid={`item-${item.id}`}
                                className={`p-3 rounded-lg border ${owned ? 'bg-muted/50 opacity-60' : 'bg-white'}`}
                              >
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex items-start gap-3 flex-1">
                                    <button
                                      onClick={() => toggleOwned(item.id)}
                                      className="mt-0.5 text-muted-foreground hover:text-primary transition-colors"
                                      data-testid={`button-owned-${item.id}`}
                                      title={owned ? "Marcar como não tenho" : "Marcar como já tenho"}
                                    >
                                      {owned ? (
                                        <CheckSquare className="w-5 h-5 text-green-600" />
                                      ) : (
                                        <Square className="w-5 h-5" />
                                      )}
                                    </button>
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                                        <h4 className={`font-medium ${owned ? 'line-through' : ''}`}>{item.name}</h4>
                                        {item.isOptional && (
                                          <Badge variant="outline" className="text-xs">Opcional</Badge>
                                        )}
                                        {owned && (
                                          <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                                            Já tenho
                                          </Badge>
                                        )}
                                      </div>
                                      {item.description && (
                                        <p className="text-sm text-muted-foreground mb-1">{item.description}</p>
                                      )}
                                      <div className="flex items-center gap-4 text-sm">
                                        <span className="text-muted-foreground">
                                          Qtd: {item.quantity} {item.unit || "un"}
                                        </span>
                                        {item.estimatedPrice && (
                                          <span className="font-semibold text-primary">
                                            R$ {parseFloat(item.estimatedPrice).toFixed(2)}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  {!owned && (
                                    <div className="flex flex-col gap-2">
                                      {isInCart(item.id) ? (
                                        <Badge variant="secondary" className="px-3 py-1.5">
                                          <Check className="w-3 h-3 mr-1" />
                                          No carrinho
                                        </Badge>
                                      ) : (
                                        <Button
                                          data-testid={`button-add-cart-${item.id}`}
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleAddToCart(item)}
                                        >
                                          <Plus className="w-4 h-4 mr-1" />
                                          Adicionar
                                        </Button>
                                      )}
                                      {item.affiliateLink && (
                                        <Button
                                          data-testid={`button-buy-${item.id}`}
                                          size="sm"
                                          className="bg-green-600 hover:bg-green-700 text-white shadow-md"
                                          onClick={() => handlePurchaseClick(item)}
                                        >
                                          <ShoppingCart className="w-4 h-4 mr-1" />
                                          Comprar
                                        </Button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : selectedGrade && (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">
                    Não há lista de materiais cadastrada para esta série no momento.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          <div>
            {materialList && (
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle>Resumo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Total de itens:</span>
                    <span className="font-semibold">{materialList.items.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Itens que já tenho:</span>
                    <span className="font-semibold text-green-600">
                      {materialList.items.filter(i => isOwned(i.id)).length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Faltam comprar:</span>
                    <span className="font-semibold">
                      {materialList.items.filter(i => !isOwned(i.id)).length}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Valor restante:</span>
                    <span className="text-xl font-bold text-primary">
                      R$ {materialList.items
                        .filter(i => !isOwned(i.id))
                        .reduce((sum, item) => sum + (parseFloat(item.estimatedPrice || "0") * item.quantity), 0)
                        .toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    * Valores aproximados, podem variar conforme o fornecedor
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
      <CartDrawer />
    </div>
  );
}
