import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, TrendingUp, Share2, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Metrics = {
  totalPurchases: number;
  totalShares: number;
  topItems: { itemName: string; count: number }[];
  purchasesBySchool: { schoolId: number; schoolName: string; count: number }[];
};

export default function Metrics() {
  const { data: metrics } = useQuery<Metrics>({
    queryKey: ["metrics"],
    queryFn: async () => {
      const response = await fetch("/api/metrics");
      if (!response.ok) throw new Error("Failed to fetch metrics");
      return response.json();
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/admin">
            <Button data-testid="button-back" variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </Link>
          <h1 className="text-3xl font-bold mb-2">Métricas e Analytics</h1>
          <p className="text-muted-foreground">
            Acompanhe o desempenho e uso da plataforma
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Compras</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics?.totalPurchases || 0}</div>
              <p className="text-xs text-muted-foreground">
                Cliques em links de afiliados
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Compartilhamentos</CardTitle>
              <Share2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics?.totalShares || 0}</div>
              <p className="text-xs text-muted-foreground">
                Listas compartilhadas
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Escolas Ativas</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics?.purchasesBySchool.length || 0}</div>
              <p className="text-xs text-muted-foreground">
                Com atividade de compra
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Itens Mais Comprados</CardTitle>
              <CardDescription>Top 10 produtos com mais cliques</CardDescription>
            </CardHeader>
            <CardContent>
              {metrics && metrics.topItems.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Cliques</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {metrics.topItems.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.itemName}</TableCell>
                        <TableCell className="text-right">{item.count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Nenhum dado de compra ainda
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Compras por Escola</CardTitle>
              <CardDescription>Escolas com mais atividade</CardDescription>
            </CardHeader>
            <CardContent>
              {metrics && metrics.purchasesBySchool.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Escola</TableHead>
                      <TableHead className="text-right">Compras</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {metrics.purchasesBySchool.map((school) => (
                      <TableRow key={school.schoolId}>
                        <TableCell className="font-medium">{school.schoolName}</TableCell>
                        <TableCell className="text-right">{school.count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Nenhum dado de compra ainda
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
