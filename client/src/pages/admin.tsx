import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { PlusCircle, School as SchoolIcon, List, BarChart3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type School = {
  id: number;
  name: string;
  slug: string;
  city: string;
  state: string;
  isActive: boolean;
};

export default function Admin() {
  const { data: schools } = useQuery<School[]>({
    queryKey: ["schools"],
    queryFn: async () => {
      const response = await fetch("/api/schools");
      if (!response.ok) throw new Error("Failed to fetch schools");
      return response.json();
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Administração</h1>
          <p className="text-muted-foreground">
            Gerencie escolas, listas de materiais e visualize métricas
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <SchoolIcon className="w-8 h-8 text-primary mb-2" />
              <CardTitle>{schools?.length || 0}</CardTitle>
              <CardDescription>Escolas cadastradas</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <List className="w-8 h-8 text-primary mb-2" />
              <CardTitle>-</CardTitle>
              <CardDescription>Listas de materiais</CardDescription>
            </CardHeader>
          </Card>
          <Link href="/admin/metrics">
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader>
                <BarChart3 className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Métricas</CardTitle>
                <CardDescription>Ver estatísticas e analytics</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Escolas</CardTitle>
                <CardDescription>Lista de todas as escolas cadastradas</CardDescription>
              </div>
              <Button data-testid="button-add-school">
                <PlusCircle className="w-4 h-4 mr-2" />
                Adicionar Escola
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {schools?.map((school) => (
                <div
                  key={school.id}
                  data-testid={`admin-school-${school.id}`}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{school.name}</h3>
                      {!school.isActive && (
                        <Badge variant="secondary">Inativa</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {school.city} - {school.state}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/escola/${school.slug}`}>
                      <Button variant="outline" size="sm" data-testid={`button-view-school-${school.id}`}>
                        Ver
                      </Button>
                    </Link>
                    <Button variant="outline" size="sm" data-testid={`button-edit-school-${school.id}`}>
                      Editar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
