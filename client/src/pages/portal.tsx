import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import {
  Building2,
  BarChart3,
  List,
  Users,
  FileText,
  Settings,
  PlusCircle,
  Edit,
  Eye,
  Download,
  TrendingUp,
  ShoppingCart,
  Share2,
  Calendar,
  Clock,
  ChevronRight,
  LogOut,
  GraduationCap,
  LayoutDashboard,
  CheckCircle,
  Circle,
  Loader2,
  Search,
  Copy,
  AlertCircle
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import type { School, MaterialList } from "@shared/schema";

interface PortalSchoolData {
  school: School;
  role: string;
}

type PortalMetrics = {
  totalPurchases: number;
  totalShares: number;
  topItems: { itemName: string; count: number }[];
  purchasesBySchool: { schoolId: number; schoolName: string; count: number }[];
};

export default function Portal() {
  const { user, isLoading: authLoading, isAuthenticated, logout } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("dashboard");

  // Fetch School Data
  const { data: portalData, isLoading: portalLoading, error } = useQuery<PortalSchoolData>({
    queryKey: ["/api/portal/school"],
    queryFn: async () => {
      const res = await fetch("/api/portal/school", { credentials: "include" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.code || data.error || "Failed to fetch");
      }
      return res.json();
    },
    enabled: isAuthenticated,
    retry: false,
  });

  // Fetch Lists
  const { data: lists, isLoading: listsLoading } = useQuery<MaterialList[]>({
    queryKey: ["/api/portal/lists"],
    queryFn: async () => {
      const res = await fetch("/api/portal/lists", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch lists");
      return res.json();
    },
    enabled: !!portalData?.school,
  });

  // Fetch Metrics
  const { data: metrics, isLoading: metricsLoading } = useQuery<PortalMetrics>({
    queryKey: ["/api/metrics", portalData?.school.id],
    queryFn: async () => {
      if (!portalData?.school.id) return null;
      const res = await fetch(`/api/metrics?schoolId=${portalData.school.id}`);
      if (!res.ok) throw new Error("Failed to fetch metrics");
      return res.json();
    },
    enabled: !!portalData?.school,
  });

  // Toggle Official Mutation
  const toggleOfficialMutation = useMutation({
    mutationFn: async ({ listId, isOfficial }: { listId: number; isOfficial: boolean }) => {
      const res = await fetch(`/api/portal/lists/${listId}/official`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isOfficial }),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portal/lists"] });
      toast({ title: "Lista atualizada", description: "Status oficial alterado com sucesso." });
    },
    onError: () => {
      toast({ title: "Erro", description: "Não foi possível atualizar a lista.", variant: "destructive" });
    }
  });

  // Duplicate Mutation
  const duplicateMutation = useMutation({
    mutationFn: async ({ listId, targetYear }: { listId: number; targetYear: number }) => {
      const res = await fetch(`/api/portal/lists/${listId}/duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ targetYear }),
      });
      if (!res.ok) throw new Error("Failed to duplicate");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portal/lists"] });
      toast({ title: "Lista duplicada", description: "Nova versão criada com sucesso para o próximo ano." });
    },
    onError: () => {
      toast({ title: "Erro", description: "Falha ao duplicar lista.", variant: "destructive" });
    }
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/api/login"; // Redirect to login if not authenticated
    }
  }, [authLoading, isAuthenticated]);

  if (authLoading || portalLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Carregando portal...</p>
        </div>
      </div>
    );
  }

  if (error || !portalData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <Building2 className="h-6 w-6" />
              Acesso Restrito
            </CardTitle>
            <CardDescription>
              {(error as Error)?.message === "NO_SCHOOL_ACCESS"
                ? "Sua conta não está vinculada a nenhuma escola."
                : "Ocorreu um erro ao carregar o portal."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(error as Error)?.message === "NO_SCHOOL_ACCESS" && (
              <p className="text-sm text-muted-foreground">
                Solicite ao administrador da escola para vincular seu usuário.
              </p>
            )}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => logout()}>
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
              <Link href="/">
                <Button>Voltar ao Início</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { school, role } = portalData;
  const canEdit = role === "admin" || role === "editor";
  const currentYear = new Date().getFullYear();
  const hasOfficialList = lists?.some(l => l.year === currentYear && l.isOfficial);

  return (
    <div className="min-h-screen bg-gray-100/50 flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-white border-r min-h-screen flex-shrink-0">
        <div className="p-6 border-b">
          <div className="flex items-center gap-2 font-bold text-xl text-primary">
            <Building2 className="h-6 w-6" />
            <span>Portal Escola</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 truncate" title={school.name}>{school.name}</p>
        </div>

        <nav className="p-4 space-y-2">
          <Button
            variant={activeTab === "dashboard" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => setActiveTab("dashboard")}
          >
            <LayoutDashboard className="h-4 w-4 mr-2" />
            Dashboard
          </Button>
          <Button
            variant={activeTab === "lists" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => setActiveTab("lists")}
          >
            <List className="h-4 w-4 mr-2" />
            Listas de Materiais
          </Button>
          <Button
            variant={activeTab === "users" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => setActiveTab("users")}
            disabled={role !== "admin"}
          >
            <Users className="h-4 w-4 mr-2" />
            Usuários
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:text-foreground mt-4"
            asChild
          >
            <Link href={`/escola/${school.slug}`} target="_blank">
              <Eye className="h-4 w-4 mr-2" />
              Ver Página Pública
            </Link>
          </Button>
        </nav>

        <div className="p-4 mt-auto border-t">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{user?.firstName}</p>
              <p className="text-xs text-muted-foreground capitalize">{role}</p>
            </div>
          </div>
          <Button variant="outline" className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => logout()}>
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto">
        {activeTab === "dashboard" && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
              <p className="text-muted-foreground">Visão geral do desempenho das suas listas</p>
            </div>

            {!hasOfficialList && !listsLoading && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Nenhuma lista oficial ativa</AlertTitle>
                <AlertDescription>
                  Sua escola não possui uma lista oficial marcada para {currentYear}. Pais que buscarem listas verão uma versão genérica.
                  Recomendamos <span className="font-bold underline cursor-pointer" onClick={() => setActiveTab("lists")}>ativar uma lista agora</span>.
                </AlertDescription>
              </Alert>
            )}

            {/* Metrics Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Vendas</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{metrics?.totalPurchases || 0}</div>
                  <p className="text-xs text-muted-foreground">Compras realizadas via links</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Compartilhamentos</CardTitle>
                  <Share2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{metrics?.totalShares || 0}</div>
                  <p className="text-xs text-muted-foreground">Listas compartilhadas</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Conversão</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {metrics && metrics.totalShares > 0
                      ? ((metrics.totalPurchases / metrics.totalShares) * 100).toFixed(1)
                      : 0}%
                  </div>
                  <p className="text-xs text-muted-foreground">Taxa de conversão estimada</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Listas Ativas</CardTitle>
                  <List className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{lists?.filter(l => l.isActive).length || 0}</div>
                  <p className="text-xs text-muted-foreground">De {lists?.length || 0} listas totais</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
              {/* Top Items */}
              <Card className="col-span-4">
                <CardHeader>
                  <CardTitle>Itens Mais Procurados</CardTitle>
                  <CardDescription>
                    Produtos mais clicados nas suas listas
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {metrics?.topItems.map((item, i) => (
                      <div key={i} className="flex items-center">
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium leading-none">{item.itemName}</p>
                          <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary"
                              style={{ width: `${(item.count / (metrics.topItems[0]?.count || 1)) * 100}%` }}
                            />
                          </div>
                        </div>
                        <div className="ml-4 font-medium text-sm">{item.count} clicks</div>
                      </div>
                    ))}
                    {(!metrics?.topItems || metrics.topItems.length === 0) && (
                      <p className="text-sm text-muted-foreground text-center py-4">Nenhum dado disponível</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card className="col-span-3">
                <CardHeader>
                  <CardTitle>Ações Rápidas</CardTitle>
                  <CardDescription>Atalhos para gestão</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full justify-start" onClick={() => setActiveTab("lists")}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Nova Lista de Materiais
                  </Button>
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <Link href={`/escola/${school.slug}`}>
                      <Eye className="mr-2 h-4 w-4" />
                      Visualizar Página da Escola
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full justify-start" disabled>
                    <Download className="mr-2 h-4 w-4" />
                    Baixar Relatório (Em breve)
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === "lists" && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Listas de Materiais</h1>
                <p className="text-muted-foreground">Gerencie as listas escolares para {currentYear}</p>
              </div>
              {canEdit && (
                <Button>
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Adicionar Lista
                </Button>
              )}
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Todas as Listas</CardTitle>
                  <div className="bg-muted px-3 py-1 rounded-full text-xs font-medium">
                    {lists?.length || 0} listas encontradas
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {listsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : lists && lists.length > 0 ? (
                  <div className="space-y-4">
                    {lists.map((list) => (
                      <div key={list.id} className="flex items-center justify-between p-4 border rounded-lg bg-white hover:shadow-sm transition-shadow">
                        <div className="flex items-center gap-4">
                          <div className="bg-primary/10 p-2 rounded-lg">
                            <FileText className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-lg">{list.title || `Lista ${list.year}`}</h3>
                              {list.isOfficial && (
                                <Badge className="bg-green-600 hover:bg-green-700">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Oficial
                                </Badge>
                              )}
                              {!list.isActive && (
                                <Badge variant="secondary">Inativa</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              Ano {list.year} • Versão {list.version} • {new Date(list.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {canEdit && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => duplicateMutation.mutate({ listId: list.id, targetYear: list.year + 1 })}
                                disabled={duplicateMutation.isPending}
                                title="Criar cópia para o próximo ano"
                              >
                                <Copy className="h-4 w-4 mr-2" />
                                {list.year + 1}
                              </Button>
                              <Button
                                variant={list.isOfficial ? "outline" : "ghost"}
                                size="sm"
                                onClick={() => toggleOfficialMutation.mutate({
                                  listId: list.id,
                                  isOfficial: !list.isOfficial
                                })}
                                disabled={toggleOfficialMutation.isPending}
                              >
                                {list.isOfficial ? "Remover Oficial" : "Marcar Oficial"}
                              </Button>
                            </>
                          )}
                          <Button variant="outline" size="sm">
                            <Edit className="h-4 w-4 mr-2" />
                            Editar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900">Nenhuma lista encontrada</h3>
                    <p className="text-muted-foreground mt-1 mb-6">Comece criando a primeira lista de materiais para este ano.</p>
                    {canEdit && (
                      <Button>
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Criar Lista
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "users" && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Usuários</h1>
              <p className="text-muted-foreground">Gerencie quem tem acesso ao portal da escola</p>
            </div>

            <Card>
              <CardContent className="py-12 text-center">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium">Gestão de Usuários em Desenvolvimento</h3>
                <p className="text-muted-foreground mt-2">
                  Esta funcionalidade estará disponível em breve. Você poderá convidar outros administradores e editores.
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
