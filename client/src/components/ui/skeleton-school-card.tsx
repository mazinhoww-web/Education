import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface SkeletonSchoolCardProps {
    count?: number;
}

function SkeletonCardItem() {
    return (
        <Card className="animate-pulse">
            <CardHeader>
                <div className="h-5 bg-muted rounded w-3/4 mb-2" />
                <div className="h-4 bg-muted rounded w-full" />
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between">
                    <div className="h-4 bg-muted rounded w-24" />
                    <div className="h-8 bg-muted rounded w-20" />
                </div>
            </CardContent>
        </Card>
    );
}

export function SkeletonSchoolCard({ count = 3 }: SkeletonSchoolCardProps) {
    return (
        <div className="grid gap-4">
            {Array.from({ length: count }).map((_, i) => (
                <SkeletonCardItem key={i} />
            ))}
        </div>
    );
}

// Skeleton for the material list items
export function SkeletonMaterialList({ count = 5 }: { count?: number }) {
    return (
        <div className="space-y-3">
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className="p-3 rounded-lg border bg-white animate-pulse"
                >
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1">
                            <div className="w-5 h-5 bg-muted rounded mt-0.5" />
                            <div className="flex-1">
                                <div className="h-5 bg-muted rounded w-2/3 mb-2" />
                                <div className="h-4 bg-muted rounded w-1/2 mb-2" />
                                <div className="flex items-center gap-4">
                                    <div className="h-4 bg-muted rounded w-16" />
                                    <div className="h-4 bg-muted rounded w-20" />
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col gap-2">
                            <div className="h-8 bg-muted rounded w-24" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

// Skeleton for the summary card
export function SkeletonSummaryCard() {
    return (
        <Card className="animate-pulse">
            <CardHeader>
                <div className="h-5 bg-muted rounded w-24" />
            </CardHeader>
            <CardContent className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex justify-between items-center">
                        <div className="h-4 bg-muted rounded w-24" />
                        <div className="h-4 bg-muted rounded w-16" />
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}

export default SkeletonSchoolCard;
