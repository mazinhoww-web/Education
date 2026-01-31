import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { PlusCircle, School as SchoolIcon, List, BarChart3, MapPin, Pencil, Trash2, Eye, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

type School = {
  id: number;
  name: string;
  slug: string;
  cep: string;
  address: string;
  city: string;
  state: string;
  region?: string;
  phone?: string;
  email?: string;
  website?: string;
  isActive: boolean;
};

type SchoolFormData = {
  name: string;
  cep: string;
  address: string;
  city: string;
  state: string;
  region?: string;
  phone?: string;
  email?: string;
  website?: string;
};

const initialFormData: SchoolFormData = {
  name: "",
  cep: "",
  address: "",
  city: "",
  state: "",
  region: "",
  phone: "",
  email: "",
  website: "",
};

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export default function Admin() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [formData, setFormData] = useState<SchoolFormData>(initialFormData);
  const [searchQuery, setSearchQuery] = useState("");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: schools, isLoading } = useQuery<School[]>({
    queryKey: ["schools"],
    queryFn: async () => {
      const response = await fetch("/api/schools");
      if (!response.ok) throw new Error("Failed to fetch schools");
      return response.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: SchoolFormData) => {
      const slug = generateSlug(data.name);
      const response = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, slug }),
      });
      if (!response.ok) throw new Error("Failed to create school");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      setIsAddOpen(false);
      setFormData(initialFormData);
      toast({ title: "Escola criada!", description: "A escola foi adicionada com sucesso." });
    },
    onError: () => {
      toast({ title: "Erro", description: "Não foi possível criar a escola.", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<SchoolFormData> }) => {
      const response = await fetch(`/api/schools/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update school");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      setIsEditOpen(false);
      setSelectedSchool(null);
      setFormData(initialFormData);
      toast({ title: "Escola atualizada!", description: "As alterações foram salvas." });
    },
    onError: () => {
      toast({ title: "Erro", description: "Não foi possível atualizar a escola.", variant: "destructive" });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const response = await fetch(`/api/schools/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!response.ok) throw new Error("Failed to update school");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      setIsDeleteOpen(false);
      setSelectedSchool(null);
      toast({ title: "Status atualizado!", description: "O status da escola foi alterado." });
    },
  });

  const handleOpenEdit = (school: School) => {
    setSelectedSchool(school);
    setFormData({
      name: school.name,
      cep: school.cep,
      address: school.address,
      city: school.city,
      state: school.state,
      region: school.region || "",
      phone: school.phone || "",
      email: school.email || "",
      website: school.website || "",
    });
    setIsEditOpen(true);
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSchool) {
      updateMutation.mutate({ id: selectedSchool.id, data: formData });
    }
  };

  const handleToggleActive = () => {
    if (selectedSchool) {
      toggleActiveMutation.mutate({ id: selectedSchool.id, isActive: !selectedSchool.isActive });
    }
  };

  const filteredSchools = schools?.filter(school =>
    school.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    school.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
    school.cep.includes(searchQuery)
  );

  const activeCount = schools?.filter(s => s.isActive).length || 0;
  const inactiveCount = schools?.filter(s => !s.isActive).length || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Administração</h1>
            <p className="text-muted-foreground">
              Gerencie escolas, listas de materiais e visualize métricas
            </p>
          </div>
          <Link href="/">
            <Button variant="outline">Voltar ao Início</Button>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <SchoolIcon className="w-8 h-8 text-primary mb-2" />
              <CardTitle className="text-2xl">{activeCount}</CardTitle>
              <CardDescription>Escolas ativas</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <SchoolIcon className="w-8 h-8 text-muted-foreground mb-2" />
              <CardTitle className="text-2xl">{inactiveCount}</CardTitle>
              <CardDescription>Escolas inativas</CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <List className="w-8 h-8 text-primary mb-2" />
              <CardTitle className="text-2xl">-</CardTitle>
              <CardDescription>Listas de materiais</CardDescription>
            </CardHeader>
          </Card>
          <Link href="/admin/metrics">
            <Card className="cursor-pointer hover:shadow-md transition-shadow h-full">
              <CardHeader className="pb-2">
                <BarChart3 className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Métricas</CardTitle>
                <CardDescription>Ver estatísticas e analytics</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>

        {/* Schools List */}
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <CardTitle>Escolas</CardTitle>
                <CardDescription>Lista de todas as escolas cadastradas</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Buscar escola..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64"
                />
                <Button data-testid="button-add-school" onClick={() => setIsAddOpen(true)}>
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Adicionar
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-muted-foreground mt-2">Carregando escolas...</p>
              </div>
            ) : filteredSchools?.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Nenhuma escola encontrada.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredSchools?.map((school) => (
                  <div
                    key={school.id}
                    data-testid={`admin-school-${school.id}`}
                    className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${school.isActive ? "hover:bg-muted/50" : "bg-muted/30 opacity-75"
                      }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">{school.name}</h3>
                        {!school.isActive && (
                          <Badge variant="secondary">Inativa</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {school.city} - {school.state} | CEP: {school.cep}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/escola/${school.slug}`}>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-testid={`button-view-school-${school.id}`}
                          title="Ver página"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        data-testid={`button-edit-school-${school.id}`}
                        onClick={() => handleOpenEdit(school)}
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedSchool(school);
                          setIsDeleteOpen(true);
                        }}
                        className={school.isActive ? "text-destructive hover:text-destructive" : "text-green-600 hover:text-green-700"}
                        title={school.isActive ? "Desativar" : "Ativar"}
                      >
                        {school.isActive ? <Trash2 className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add School Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Adicionar Nova Escola</DialogTitle>
            <DialogDescription>
              Preencha os dados da escola para cadastrá-la na plataforma.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitCreate}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nome da Escola *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="cep">CEP *</Label>
                  <Input
                    id="cep"
                    value={formData.cep}
                    onChange={(e) => setFormData(prev => ({ ...prev, cep: e.target.value }))}
                    maxLength={9}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="state">Estado (UF) *</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value.toUpperCase() }))}
                    maxLength={2}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="address">Endereço *</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="city">Cidade *</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="region">Região</Label>
                  <Input
                    id="region"
                    value={formData.region}
                    onChange={(e) => setFormData(prev => ({ ...prev, region: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="phone">Telefone</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  value={formData.website}
                  onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Salvando..." : "Cadastrar Escola"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit School Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Escola</DialogTitle>
            <DialogDescription>
              Atualize as informações da escola.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitEdit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Nome da Escola *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-cep">CEP *</Label>
                  <Input
                    id="edit-cep"
                    value={formData.cep}
                    onChange={(e) => setFormData(prev => ({ ...prev, cep: e.target.value }))}
                    maxLength={9}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-state">Estado (UF) *</Label>
                  <Input
                    id="edit-state"
                    value={formData.state}
                    onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value.toUpperCase() }))}
                    maxLength={2}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-address">Endereço *</Label>
                <Input
                  id="edit-address"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-city">Cidade *</Label>
                  <Input
                    id="edit-city"
                    value={formData.city}
                    onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-region">Região</Label>
                  <Input
                    id="edit-region"
                    value={formData.region}
                    onChange={(e) => setFormData(prev => ({ ...prev, region: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-phone">Telefone</Label>
                  <Input
                    id="edit-phone"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-website">Website</Label>
                <Input
                  id="edit-website"
                  value={formData.website}
                  onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete/Toggle Active Confirmation */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedSchool?.isActive ? "Desativar escola?" : "Reativar escola?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedSchool?.isActive
                ? `A escola "${selectedSchool?.name}" será desativada e não aparecerá mais nas buscas. Esta ação pode ser revertida.`
                : `A escola "${selectedSchool?.name}" será reativada e voltará a aparecer nas buscas.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleActive}
              className={selectedSchool?.isActive ? "bg-destructive hover:bg-destructive/90" : "bg-green-600 hover:bg-green-700"}
            >
              {selectedSchool?.isActive ? "Desativar" : "Reativar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
