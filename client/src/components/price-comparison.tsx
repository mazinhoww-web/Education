import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShoppingCart, ExternalLink, TrendingDown, AlertCircle } from "lucide-react";

interface PriceComparisonProps {
    itemName: string;
    basePrice: number;
}

type Offer = {
    store: string;
    price: number;
    url: string;
    logo: string; // url or initials
    inStock: boolean;
};

export function PriceComparison({ itemName, basePrice }: PriceComparisonProps) {
    // Mock logic to generate offers around the base price
    // In production, this would fetch from an API scraping real stores
    const [offers] = useState<Offer[]>(() => {
        const variance = (p: number) => p * (0.85 + Math.random() * 0.3); // +/- 15-30%
        return [
            {
                store: "Amazon",
                price: variance(basePrice),
                url: "#",
                logo: "A",
                inStock: true
            },
            {
                store: "Magazine Luiza",
                price: variance(basePrice),
                url: "#",
                logo: "M",
                inStock: true
            },
            {
                store: "Kalunga",
                price: variance(basePrice),
                url: "#",
                logo: "K",
                inStock: Math.random() > 0.2
            },
        ].sort((a, b) => a.price - b.price);
    });

    const bestOffer = offers.find(o => o.inStock);
    const savings = bestOffer ? basePrice - bestOffer.price : 0;
    const savingsPercent = bestOffer ? Math.round((savings / basePrice) * 100) : 0;

    return (
        <Card className="mt-4 border-dashed border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <ShoppingCart className="w-4 h-4 text-primary" />
                        Comparador de Preços
                    </CardTitle>
                    {savings > 0 && (
                        <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-100">
                            <TrendingDown className="w-3 h-3 mr-1" />
                            Economize {savingsPercent}%
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {offers.map((offer, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded hover:bg-white/50 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded bg-white border flex items-center justify-center font-bold text-gray-500">
                                    {offer.logo}
                                </div>
                                <div>
                                    <p className="font-medium text-sm">{offer.store}</p>
                                    {offer.inStock ? (
                                        <p className="text-xs text-green-600">Em estoque</p>
                                    ) : (
                                        <p className="text-xs text-red-500 flex items-center">
                                            <AlertCircle className="w-3 h-3 mr-1" />
                                            Esgotado
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-sm">
                                    R$ {offer.price.toFixed(2).replace('.', ',')}
                                </p>
                                <Button size="sm" variant="ghost" className="h-6 w-full text-xs" disabled={!offer.inStock} asChild>
                                    <a href={offer.url} target="_blank" rel="noreferrer">
                                        Ver <ExternalLink className="w-3 h-3 ml-1" />
                                    </a>
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
