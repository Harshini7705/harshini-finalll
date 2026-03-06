import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { IssueMap } from "@/components/map/IssueMap";
import { issuesApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { MapPin, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

import type { MapMarker } from "@/components/map/IssueMap";
import { getIssueCoordinates } from "@/lib/mapUtils";

const statusMap: Record<string, MapMarker["status"]> = {
  pending: "reported",
  assigned: "assigned",
  verified: "verified",
  pending_approval: "pending_approval",
  "in-progress": "progress",
  resolved: "resolved",
  rejected: "rejected",
};

export default function AuthorityMap() {
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIssues = async () => {
      setLoading(true);
      try {
        const issues = await issuesApi.getAll();
        const list = Array.isArray(issues) ? issues : [];
        const mapped: MapMarker[] = list
          .map((i: any) => {
            const coords = getIssueCoordinates(i);
            if (!coords) return null;
            return {
              id: i._id,
              lat: coords.lat,
              lng: coords.lng,
            status: statusMap[i.status] || "reported",
            title: i.title || "Untitled",
            isHighPriority: i.isHighPriority,
            redAlertAt: i.redAlertAt,
          };
          })
          .filter((m): m is MapMarker => m !== null);
        setMarkers(mapped);
      } catch (error: any) {
        toast({
          title: "Error loading issues",
          description: error.message || "Failed to load map data",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    fetchIssues();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Authority Map View</h1>
            <p className="text-muted-foreground">
              View and manage reported issues by location. Click markers for details.
            </p>
          </div>
          <Link
            to="/authority/issues"
            className="text-sm text-primary hover:underline"
          >
            View list →
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[400px] bg-secondary/30 rounded-xl border border-border">
            <div className="text-center">
              <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading map...</p>
            </div>
          </div>
        ) : markers.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] bg-secondary/30 rounded-xl border border-border">
            <MapPin className="w-16 h-16 text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-2">No issues with location data</p>
            <p className="text-sm text-muted-foreground">Issues with coordinates will appear on the map.</p>
          </div>
        ) : (
          <IssueMap markers={markers} className="h-[500px]" showViewToggle />
        )}
      </main>
    </div>
  );
}
