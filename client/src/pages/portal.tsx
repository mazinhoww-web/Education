import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, School, LogOut, FileText, CheckCircle, Circle, Users } from "lucide-react";
import type { School as SchoolType, MaterialList } from "@shared/schema";

interface PortalSchoolData {
  school: SchoolType;
  role: string;
}

export default function Portal() {
  const { user, isLoading: authLoading, isAuthenticated, logout } = useAuth();
  const queryClient = useQueryClient();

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

  const { data: lists, isLoading: listsLoading } = useQuery<MaterialList[]>({
    queryKey: ["/api/portal/lists"],
    queryFn: async () => {
      const res = await fetch("/api/portal/lists", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch lists");
      return res.json();
    },
    enabled: !!portalData?.school,
  });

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
    },
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/api/login";
    }
  }, [authLoading, isAuthenticated]);

  if (authLoading || portalLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="portal-loading">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (error) {
    const errorMessage = (error as Error).message;
    if (errorMessage === "NO_SCHOOL_ACCESS") {
      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <School className="h-6 w-6" />
                Acesso Restrito
              </CardTitle>
              <CardDescription>
                Sua conta ainda não está vinculada a uma escola.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Entre em contato com o administrador da sua escola para solicitar acesso.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => logout()} data-testid="btn-logout">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sair
                </Button>
                <Button asChild>
                  <a href="/">Voltar ao Início</a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Erro</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-destructive">{errorMessage}</p>
            <Button className="mt-4" onClick={() => window.location.reload()}>
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canEdit = portalData?.role === "admin" || portalData?.role === "editor";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <School className="h-8 w-8 text-primary" />
            <div>
              <h1 className="font-bold text-lg" data-testid="text-school-name">
                {portalData?.school.name}
              </h1>
              <p className="text-sm text-muted-foreground">Portal da Escola</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium">{user?.firstName} {user?.lastName}</p>
              <Badge variant="secondary" className="capitalize">{portalData?.role}</Badge>
            </div>
            <Button variant="ghost" size="icon" onClick={() => logout()} data-testid="btn-logout">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Listas de Materiais
              </CardTitle>
              <CardDescription>
                Gerencie as listas de materiais da sua escola. Marque como oficial para que os pais vejam o selo de aprovação.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {listsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : lists && lists.length > 0 ? (
                <div className="space-y-3">
                  {lists.map((list) => (
                    <div
                      key={list.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                      data-testid={`list-item-${list.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {list.title || `Lista ${list.year}`}
                            </span>
                            {list.isOfficial && (
                              <Badge className="bg-green-600" data-testid={`badge-official-${list.id}`}>
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Oficial
                              </Badge>
                            )}
                            {!list.isActive && (
                              <Badge variant="secondary">Inativa</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Ano: {list.year} | Versão: {list.version}
                          </p>
                        </div>
                      </div>
                      {canEdit && list.isActive && (
                        <Button
                          variant={list.isOfficial ? "outline" : "default"}
                          size="sm"
                          onClick={() => toggleOfficialMutation.mutate({
                            listId: list.id,
                            isOfficial: !list.isOfficial,
                          })}
                          disabled={toggleOfficialMutation.isPending}
                          data-testid={`btn-toggle-official-${list.id}`}
                        >
                          {list.isOfficial ? (
                            <>
                              <Circle className="h-4 w-4 mr-1" />
                              Remover Oficial
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Marcar Oficial
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Nenhuma lista encontrada para este ano.
                </p>
              )}
            </CardContent>
          </Card>

          {portalData?.role === "admin" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Gerenciar Usuários
                </CardTitle>
                <CardDescription>
                  Adicione outros usuários para ajudar a gerenciar as listas.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Em breve: convide professores e coordenadores para ajudar.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
