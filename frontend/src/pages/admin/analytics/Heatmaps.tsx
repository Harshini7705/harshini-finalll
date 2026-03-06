import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, TrendingUp, AlertTriangle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { isPending, isResolved } from "@/lib/statusUtils";
import { issuesApi } from "@/lib/api";

export default function Heatmaps() {
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const issuesData = await issuesApi.getAll();
            setIssues(issuesData);
            setLoading(false);
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to load heatmap data",
                variant: "destructive",
            });
            setLoading(false);
        }
    };

    const locationStats = issues.reduce((acc: any, issue) => {
        const location = typeof issue.location === 'object' ? issue.location?.address : issue.location;
        if (!location) return acc;

        if (!acc[location]) {
            acc[location] = { count: 0, pending: 0, resolved: 0 };
        }
        acc[location].count++;
        if (isPending(issue.status)) acc[location].pending++;
        if (isResolved(issue.status)) acc[location].resolved++;
        return acc;
    }, {});

    const sortedLocations = Object.entries(locationStats)
        .map(([location, stats]: [string, any]) => ({
            location,
            ...stats,
            resolutionRate: stats.count > 0 ? (stats.resolved / stats.count) * 100 : 0,
        }))
        .sort((a, b) => b.count - a.count);

    const categoryByLocation = issues.reduce((acc: any, issue) => {
        const location = typeof issue.location === 'object' ? issue.location?.address : issue.location;
        if (!location) return acc;

        if (!acc[location]) {
            acc[location] = {};
        }
        const category = issue.category || 'Other';
        acc[location][category] = (acc[location][category] || 0) + 1;
        return acc;
    }, {});

    const hotspots = sortedLocations.slice(0, 5);
    const lowActivity = sortedLocations.slice(-5).reverse();

    return (
        <div className="min-h-screen bg-background">
            <Header />
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Issue Heatmaps</h1>
                    <p className="text-muted-foreground">
                        Geographical distribution of issues and problem-prone areas
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        {/* Summary Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <Card className="border-l-4 border-l-red-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Hotspot Area</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-start gap-3">
                                        <AlertTriangle className="w-8 h-8 text-red-600 mt-1" />
                                        <div>
                                            <div className="text-xl font-bold">
                                                {hotspots.length > 0 ? hotspots[0].location : 'N/A'}
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {hotspots.length > 0 ? `${hotspots[0].count} issues reported` : ''}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-blue-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Locations</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-3">
                                        <MapPin className="w-8 h-8 text-blue-600" />
                                        <div className="text-3xl font-bold">{Object.keys(locationStats).length}</div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-green-500">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">Best Resolved Area</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-start gap-3">
                                        <TrendingUp className="w-8 h-8 text-green-600 mt-1" />
                                        <div>
                                            <div className="text-xl font-bold">
                                                {sortedLocations.length > 0
                                                    ? sortedLocations.reduce((best, loc) => loc.resolutionRate > best.resolutionRate ? loc : best).location
                                                    : 'N/A'}
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {sortedLocations.length > 0
                                                    ? `${sortedLocations.reduce((best, loc) => loc.resolutionRate > best.resolutionRate ? loc : best).resolutionRate.toFixed(1)}% resolution rate`
                                                    : ''}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Hotspots */}
                        <Card className="mb-8">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <AlertTriangle className="w-5 h-5 text-red-600" />
                                    Top Issue Hotspots
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">
                                    Areas with the highest number of reported issues
                                </p>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {hotspots.map((loc, index) => (
                                        <div key={loc.location} className="p-4 border rounded-lg">
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold">
                                                        {index + 1}
                                                    </div>
                                                    <div>
                                                        <h3 className="font-semibold">{loc.location}</h3>
                                                        <p className="text-sm text-muted-foreground">{loc.count} total issues</p>
                                                    </div>
                                                </div>
                                                <Badge variant={loc.resolutionRate > 60 ? "default" : "destructive"}>
                                                    {loc.resolutionRate.toFixed(1)}% resolved
                                                </Badge>
                                            </div>
                                            <div className="grid grid-cols-3 gap-4 text-sm">
                                                <div>
                                                    <div className="text-orange-600 font-medium">{loc.pending} Pending</div>
                                                </div>
                                                <div>
                                                    <div className="text-green-600 font-medium">{loc.resolved} Resolved</div>
                                                </div>
                                                <div>
                                                    <div className="text-muted-foreground">
                                                        {categoryByLocation[loc.location]
                                                            ? Object.entries(categoryByLocation[loc.location])
                                                                .sort((a: any, b: any) => b[1] - a[1])[0][0]
                                                            : 'N/A'} (most common)
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {hotspots.length === 0 && (
                                        <p className="text-center text-muted-foreground py-8">No location data available</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* All Locations */}
                        <Card>
                            <CardHeader>
                                <CardTitle>All Location Statistics</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b">
                                                <th className="text-left py-3 px-4 font-semibold">Location</th>
                                                <th className="text-left py-3 px-4 font-semibold">Total Issues</th>
                                                <th className="text-left py-3 px-4 font-semibold">Pending</th>
                                                <th className="text-left py-3 px-4 font-semibold">Resolved</th>
                                                <th className="text-left py-3 px-4 font-semibold">Resolution Rate</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {sortedLocations.map((loc) => (
                                                <tr key={loc.location} className="border-b hover:bg-muted/50">
                                                    <td className="py-3 px-4 font-medium">{loc.location}</td>
                                                    <td className="py-3 px-4">{loc.count}</td>
                                                    <td className="py-3 px-4 text-orange-600">{loc.pending}</td>
                                                    <td className="py-3 px-4 text-green-600">{loc.resolved}</td>
                                                    <td className="py-3 px-4">
                                                        <Badge variant={loc.resolutionRate > 60 ? "default" : "outline"}>
                                                            {loc.resolutionRate.toFixed(1)}%
                                                        </Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    </>
                )}
            </main>
        </div>
    );
}
