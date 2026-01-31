import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, GraduationCap, TrendingUp, MapPin, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Link, useLocation } from "wouter";
import { useEventTracker } from "@/hooks/use-event-tracker";
import { useOffline } from "@/hooks/use-offline";
import { SkeletonSchoolCard } from "@/components/ui/skeleton-school-card";
import { SearchAutocomplete } from "@/components/search-autocomplete";

type School = {
  id: number;
  name: string;
  slug: string;
  cep: string;
  address: string;
  city: string;
  state: string;
  region?: string;
};

export default function Home() {
  const [, navigate] = useLocation();
  const [searchResults, setSearchResults] = useState<School[]>([]);
  const [activeSearchQuery, setActiveSearchQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const { trackSearch, trackSchoolView } = useEventTracker();
  const { isOffline, wasOffline, acknowledgeReconnection } = useOffline();
  const lastTrackedSearch = useRef<string | null>(null);

  // Fetch schools based on search
  const { isLoading, isFetching } = useQuery<School[]>({
    queryKey: ["schools", "search", activeSearchQuery],
    queryFn: async () => {
      if (!activeSearchQuery) return [];
      const response = await fetch(`/api/schools/search?q=${encodeURIComponent(activeSearchQuery)}`);
      if (!response.ok) throw new Error("Failed to fetch schools");
      const results = await response.json();
      setSearchResults(results);
      return results;
    },
    enabled: activeSearchQuery.length >= 2,
  });

  // Track search
  useEffect(() => {
    if (activeSearchQuery && searchResults.length > 0 && lastTrackedSearch.current !== activeSearchQuery) {
      trackSearch(activeSearchQuery, { resultCount: searchResults.length });
      lastTrackedSearch.current = activeSearchQuery;
    }
  }, [activeSearchQuery, searchResults, trackSearch]);

  // Handle school selection from autocomplete
  const handleSchoolSelect = (school: School) => {
    trackSchoolView(school.id, school.name);
    navigate(`/escola/${school.slug}`);
  };

  // Handle search
  const handleSearch = (query: string) => {
    setActiveSearchQuery(query);
    setShowResults(true);
  };

  const hasResults = searchResults.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      {/* Offline Banner */}
      {isOffline && (
        <Alert className="rounded-none border-x-0 border-t-0 bg-amber-50 border-amber-200">
          <WifiOff className="w-4 h-4 text-amber-600" />
          <AlertDescription className="text-amber-800">
            Você está offline. Algumas funcionalidades podem não estar disponíveis.
          </AlertDescription>
        </Alert>
      )}

      {/* Reconnection Banner */}
      {wasOffline && !isOffline && (
        <Alert className="rounded-none border-x-0 border-t-0 bg-green-50 border-green-200">
          <Wifi className="w-4 h-4 text-green-600" />
          <AlertDescription className="text-green-800 flex items-center justify-between">
            <span>Você está online novamente!</span>
            <Button variant="ghost" size="sm" onClick={acknowledgeReconnection}>
              Dispensar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Header with branding */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer">
                <GraduationCap className="w-8 h-8 text-primary" />
                <span className="text-xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                  Lista Escolar
                </span>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/admin">
                <Button variant="ghost" size="sm">Admin</Button>
              </Link>
              <Link href="/portal">
                <Button variant="outline" size="sm">Portal da Escola</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
            Encontre a Lista de Materiais
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Digite o nome da escola, cidade ou CEP e encontre todos os materiais escolares em segundos.
          </p>
        </div>

        {/* Search Card */}
        <Card className="max-w-2xl mx-auto mb-12 shadow-lg border-2">
          <CardHeader className="pb-2">
            <CardTitle>Buscar Escola</CardTitle>
            <CardDescription>
              Comece a digitar para ver sugestões em tempo real
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SearchAutocomplete
              onSelect={handleSchoolSelect}
              onSearch={handleSearch}
              placeholder="Digite o nome da escola, cidade ou CEP..."
            />
            <p className="text-xs text-muted-foreground mt-3">
              💡 Dica: Clique diretamente em uma sugestão para ir para a página da escola
            </p>
          </CardContent>
        </Card>

        {/* Loading State */}
        {(isLoading || isFetching) && showResults && (
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              Buscando escolas...
            </h2>
            <SkeletonSchoolCard count={3} />
          </div>
        )}

        {/* Results */}
        {showResults && !isLoading && !isFetching && hasResults && (
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-semibold">
                Escolas encontradas
              </h2>
              <Badge variant="secondary">
                {searchResults.length} resultado{searchResults.length !== 1 ? 's' : ''}
              </Badge>
            </div>
            <div className="grid gap-4">
              {searchResults.map((school) => (
                <Card
                  key={school.id}
                  className="hover:shadow-md transition-all hover:border-primary/50"
                  data-testid={`card-school-${school.id}`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{school.name}</CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3" />
                          {school.address}, {school.city} - {school.state}
                        </CardDescription>
                      </div>
                      {school.region && (
                        <Badge variant="outline">{school.region}</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-muted-foreground">
                        CEP: {school.cep}
                      </div>
                      <Link href={`/escola/${school.slug}`}>
                        <Button data-testid={`button-view-${school.id}`} size="sm">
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

        {/* No Results */}
        {showResults && !isLoading && !isFetching && !hasResults && activeSearchQuery && (
          <Card className="max-w-2xl mx-auto">
            <CardContent className="py-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">Nenhuma escola encontrada</h3>
              <p className="text-muted-foreground mb-4">
                Não encontramos escolas para "{activeSearchQuery}".
                Tente buscar de outra forma ou verifique a ortografia.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Features Section - Only show when not searching */}
        {!showResults && (
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mt-16">
            <Card className="group hover:shadow-lg transition-all hover:border-primary/50">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2 group-hover:bg-primary/20 transition-colors">
                  <BookOpen className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>Listas Organizadas</CardTitle>
                <CardDescription>
                  Todas as listas de materiais organizadas por escola, série e ano
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="group hover:shadow-lg transition-all hover:border-primary/50">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2 group-hover:bg-primary/20 transition-colors">
                  <GraduationCap className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>Busca Inteligente</CardTitle>
                <CardDescription>
                  Encontre rapidamente por nome da escola, cidade ou CEP
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="group hover:shadow-lg transition-all hover:border-primary/50">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-2 group-hover:bg-primary/20 transition-colors">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
                <CardTitle>Links Diretos</CardTitle>
                <CardDescription>
                  Compre com links afiliados e ajude a manter o serviço gratuito
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        )}

        {/* PWA Install Prompt */}
        <div className="text-center mt-16 mb-8">
          <p className="text-sm text-muted-foreground">
            📱 Adicione ao seu celular para acesso rápido - funciona offline!
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-8 mt-16">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Lista Escolar. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
