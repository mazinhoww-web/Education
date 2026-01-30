import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, BookOpen, GraduationCap, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { useEventTracker } from "@/hooks/use-event-tracker";

type School = {
  id: number;
  name: string;
  slug: string;
  cep: string;
  address: string;
  city: string;
  state: string;
};

export default function Home() {
  const [cep, setCep] = useState("");
  const [searchCep, setSearchCep] = useState("");
  const { trackSearch } = useEventTracker();
  const lastTrackedSearch = useRef<string | null>(null);

  const { data: schools, isLoading } = useQuery<School[]>({
    queryKey: ["schools", "search", searchCep],
    queryFn: async () => {
      if (!searchCep) return [];
      const response = await fetch(`/api/schools/search?cep=${searchCep}`);
      if (!response.ok) throw new Error("Failed to fetch schools");
      return response.json();
    },
    enabled: searchCep.length >= 5,
  });

  useEffect(() => {
    if (searchCep && schools && lastTrackedSearch.current !== searchCep) {
      trackSearch(searchCep, { resultCount: schools.length });
      lastTrackedSearch.current = searchCep;
    }
  }, [searchCep, schools, trackSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCep = cep.replace(/\D/g, "");
    if (cleanCep.length >= 5) {
      setSearchCep(cleanCep);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <GraduationCap className="w-10 h-10 text-primary" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
              Lista Escolar
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Encontre listas de materiais escolares por escola e série. Busque, compare e compre com facilidade.
          </p>
        </div>

        <Card className="max-w-2xl mx-auto mb-12 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              Buscar por CEP
            </CardTitle>
            <CardDescription>
              Digite o CEP da escola para encontrar as listas de materiais disponíveis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex gap-2">
              <Input
                data-testid="input-cep"
                type="text"
                placeholder="00000-000"
                value={cep}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  const formatted = value.replace(/^(\d{5})(\d)/, "$1-$2");
                  setCep(formatted);
                }}
                maxLength={9}
                className="flex-1"
              />
              <Button data-testid="button-search" type="submit" disabled={cep.replace(/\D/g, "").length < 5}>
                Buscar
              </Button>
            </form>
          </CardContent>
        </Card>

        {isLoading && (
          <div className="text-center py-8">
            <div className="inline-block w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-muted-foreground">Buscando escolas...</p>
          </div>
        )}

        {schools && schools.length > 0 && (
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-semibold mb-4">Escolas encontradas</h2>
            <div className="grid gap-4">
              {schools.map((school) => (
                <Card key={school.id} className="hover:shadow-md transition-shadow" data-testid={`card-school-${school.id}`}>
                  <CardHeader>
                    <CardTitle className="text-lg">{school.name}</CardTitle>
                    <CardDescription>
                      {school.address}, {school.city} - {school.state}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-muted-foreground">
                        CEP: {school.cep}
                      </div>
                      <Link href={`/escola/${school.slug}`}>
                        <Button data-testid={`button-view-${school.id}`} variant="outline" size="sm">
                          Ver listas
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {searchCep && schools && schools.length === 0 && !isLoading && (
          <Card className="max-w-2xl mx-auto">
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">
                Nenhuma escola encontrada para este CEP. Tente outro CEP ou entre em contato com a escola.
              </p>
            </CardContent>
          </Card>
        )}

        {!searchCep && (
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mt-16">
            <Card>
              <CardHeader>
                <BookOpen className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Listas Organizadas</CardTitle>
                <CardDescription>
                  Todas as listas de materiais organizadas por escola e série
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <Search className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Busca Fácil</CardTitle>
                <CardDescription>
                  Encontre rapidamente a lista da sua escola por CEP
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <TrendingUp className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Links Diretos</CardTitle>
                <CardDescription>
                  Compre com links afiliados e ajude a manter o serviço gratuito
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
