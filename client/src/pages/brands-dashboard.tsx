import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowLeft, TrendingUp, MapPin, GraduationCap, Package } from "lucide-react";
import { Separator } from "@/components/ui/separator";

type BrandsDashboardData = {
  totalDemand: number;
  topCategories: { categoryName: string; demand: number }[];
  demandByState: { state: string; demand: number }[];
  demandByEducationLevel: { level: string; demand: number }[];
  topItems: { itemName: string; brand: string | null; demand: number; avgPrice: string | null }[];
};

export default function BrandsDashboard() {
  const { data, isLoading, error } = useQuery<BrandsDashboardData>({
    queryKey: ["brands-dashboard"],
    queryFn: async () => {
      const response = await fetch("/api/brands/dashboard");
      if (!response.ok) throw new Error("Failed to fetch dashboard data");
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 flex items-center justify-center">
        <p className="text-muted-foreground">Carregando dados...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 flex items-center justify-center">
        <p className="text-destructive">Erro ao carregar dados</p>
      </div>
    );
  }

  const maxDemand = Math.max(...(data?.topItems.map(i => i.demand) || [1]));
  const maxStateDemand = Math.max(...(data?.demandByState.map(s => s.demand) || [1]));
  const maxLevelDemand = Math.max(...(data?.demandByEducationLevel.map(l => l.demand) || [1]));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/">
            <Button data-testid="button-back" variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </Link>
          
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Dashboard para Marcas</h1>
              <p className="text-muted-foreground text-sm">
                Visualização agregada de demanda educacional
              </p>
            </div>
          </div>
        </div>

        <Card className="mb-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-0">
          <CardContent className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Demanda Total Registrada</p>
                <p className="text-4xl font-bold" data-testid="text-total-demand">
                  {data?.totalDemand.toLocaleString("pt-BR")}
                </p>
                <p className="text-blue-100 text-xs mt-1">
                  Cliques de compra e adições ao carrinho
                </p>
              </div>
              <Package className="w-16 h-16 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Demanda por Estado</CardTitle>
              </div>
              <CardDescription>Distribuição geográfica da demanda</CardDescription>
            </CardHeader>
            <CardContent>
              {data?.demandByState.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Sem dados ainda</p>
              ) : (
                <div className="space-y-3">
                  {data?.demandByState.slice(0, 10).map((item) => (
                    <div key={item.state} data-testid={`state-demand-${item.state}`}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{item.state}</span>
                        <span className="text-muted-foreground">{item.demand.toLocaleString("pt-BR")}</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"
                          style={{ width: `${(item.demand / maxStateDemand) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Demanda por Nível Educacional</CardTitle>
              </div>
              <CardDescription>Distribuição por etapa de ensino</CardDescription>
            </CardHeader>
            <CardContent>
              {data?.demandByEducationLevel.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Sem dados ainda</p>
              ) : (
                <div className="space-y-3">
                  {data?.demandByEducationLevel.map((item) => (
                    <div key={item.level} data-testid={`level-demand-${item.level}`}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{item.level}</span>
                        <span className="text-muted-foreground">{item.demand.toLocaleString("pt-BR")}</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full"
                          style={{ width: `${(item.demand / maxLevelDemand) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Categorias com Maior Demanda</CardTitle>
            <CardDescription>Top categorias por volume de interesse</CardDescription>
          </CardHeader>
          <CardContent>
            {data?.topCategories.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">Sem dados ainda</p>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data?.topCategories.map((cat, index) => (
                  <div
                    key={cat.categoryName}
                    className="flex items-center gap-3 p-3 rounded-lg bg-slate-50"
                    data-testid={`category-${index}`}
                  >
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{cat.categoryName}</p>
                      <p className="text-xs text-muted-foreground">{cat.demand.toLocaleString("pt-BR")} interações</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Itens Mais Procurados</CardTitle>
            <CardDescription>Produtos com maior demanda agregada</CardDescription>
          </CardHeader>
          <CardContent>
            {data?.topItems.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">Sem dados ainda</p>
            ) : (
              <div className="space-y-4">
                {data?.topItems.slice(0, 15).map((item, index) => (
                  <div key={`${item.itemName}-${index}`} data-testid={`top-item-${index}`}>
                    {index > 0 && <Separator className="mb-4" />}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-600">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{item.itemName}</p>
                          {item.brand && (
                            <p className="text-sm text-muted-foreground">Marca: {item.brand}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-primary">{item.demand.toLocaleString("pt-BR")}</p>
                        <p className="text-xs text-muted-foreground">interações</p>
                        {item.avgPrice && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Preço médio: R$ {parseFloat(item.avgPrice).toFixed(2)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"
                        style={{ width: `${(item.demand / maxDemand) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>Dados agregados e anonimizados. Nenhuma informação pessoal é exibida.</p>
          <p className="mt-1">Dashboard apenas para visualização.</p>
        </div>
      </div>
    </div>
  );
}
