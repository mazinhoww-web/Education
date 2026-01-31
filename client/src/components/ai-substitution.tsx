import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, RefreshCw, AlertCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface AiSubstitutionProps {
    item: {
        id: number;
        name: string;
        description: string | null;
        estimatedPrice: string | null;
    };
    onApply: (newItem: any) => void;
}

export function AiSubstitution({ item, onApply }: AiSubstitutionProps) {
    const [isOpen, setIsOpen] = useState(false);

    // Mock AI Latency
    const [loading, setLoading] = useState(false);
    const [suggestions, setSuggestions] = useState<any[]>([]);

    const handleGetSuggestions = async () => {
        if (isOpen && suggestions.length > 0) {
            setIsOpen(false);
            return;
        }

        setIsOpen(true);
        setLoading(true);

        // Simulate AI API call
        setTimeout(() => {
            const mockSuggestions = [
                {
                    id: -1,
                    name: `${item.name} (Econômico)`,
                    description: "Alternativa com melhor custo-benefício",
                    estimatedPrice: (parseFloat(item.estimatedPrice || "10") * 0.7).toFixed(2),
                    matchScore: 95
                },
                {
                    id: -2,
                    name: `${item.name} (Premium)`,
                    description: "Maior durabilidade e qualidade",
                    estimatedPrice: (parseFloat(item.estimatedPrice || "10") * 1.4).toFixed(2),
                    matchScore: 88
                }
            ];
            setSuggestions(mockSuggestions);
            setLoading(false);
        }, 1500);
    };

    return (
        <div className="mt-2">
            {!isOpen ? (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleGetSuggestions}
                    className="text-purple-600 hover:text-purple-700 hover:bg-purple-50 h-8"
                >
                    <Sparkles className="w-3 h-3 mr-2" />
                    Sugestões via IA
                </Button>
            ) : (
                <Card className="border-purple-200 bg-purple-50/30 animate-in fade-in slide-in-from-top-2">
                    <CardContent className="p-3">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-sm font-semibold flex items-center text-purple-800">
                                <Sparkles className="w-4 h-4 mr-2" />
                                Sugestões Inteligentes
                            </h4>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setIsOpen(false)}>
                                &times;
                            </Button>
                        </div>

                        {loading ? (
                            <div className="space-y-2">
                                <Skeleton className="h-12 w-full bg-purple-100" />
                                <Skeleton className="h-12 w-full bg-purple-100" />
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {suggestions.map((sug) => (
                                    <div key={sug.id} className="flex items-center justify-between bg-white p-2 rounded border border-purple-100 hover:border-purple-300 transition-colors">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium text-sm">{sug.name}</span>
                                                <Badge variant="secondary" className="text-[10px] bg-green-100 text-green-700">
                                                    {sug.matchScore}% match
                                                </Badge>
                                            </div>
                                            <p className="text-xs text-muted-foreground">{sug.description}</p>
                                            <p className="text-xs font-semibold mt-0.5">R$ {sug.estimatedPrice.replace('.', ',')}</p>
                                        </div>
                                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => onApply(sug)}>
                                            <Check className="w-3 h-3 mr-1" />
                                            Aplicar
                                        </Button>
                                    </div>
                                ))}
                                <p className="text-[10px] text-muted-foreground text-center pt-1">
                                    Sugestões geradas com base no histórico de compras da plataforma.
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
