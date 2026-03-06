import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { IssueMap } from "@/components/map/IssueMap";
import { issuesApi } from "@/lib/api";
import { getIssueCoordinates } from "@/lib/mapUtils";
import { countByStatusGroup } from "@/lib/statusUtils";
import { MapPin, CheckCircle2, Clock, AlertCircle, TrendingUp } from "lucide-react";

export default function LiveDashboard() {
  const [issues, setIssues] = useState<any[]>([]);
  const [stats, setStats] = useState<{ total?: number; resolved?: number; pending?: number; inProgress?: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const issuesData = await issuesApi.getRecent();
        const list = Array.isArray(issuesData) ? issuesData : [];
        setIssues(list);
        const counts = countByStatusGroup(list);
        setStats({
          total: counts.total,
          resolved: counts.resolved,
          pending: counts.pending,
          inProgress: counts.inProgress,
        });
      } catch {
        setIssues([]);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const markers = issues
    .map((i: any) => {
      const coords = getIssueCoordinates(i);
      if (!coords) return null;
      return {
        id: i._id,
        lat: coords.lat,
        lng: coords.lng,
      status: (i.status === "pending" ? "reported" : i.status === "assigned" ? "assigned" : i.status === "in-progress" ? "progress" : i.status === "pending_approval" ? "pending_approval" : i.status === "rejected" ? "rejected" : i.status) as "reported" | "verified" | "progress" | "resolved" | "pending_approval" | "rejected" | "assigned",
      title: i.title,
      isHighPriority: i.isHighPriority,
      redAlertAt: i.redAlertAt,
    };
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);

  const counts = countByStatusGroup(issues);
  const statCards = [
    { title: "Total Issues", value: stats?.total ?? counts.total, icon: MapPin, color: "text-primary" },
    { title: "Resolved", value: stats?.resolved ?? counts.resolved, icon: CheckCircle2, color: "text-status-resolved" },
    { title: "Pending", value: stats?.pending ?? counts.pending, icon: Clock, color: "text-status-verified" },
    { title: "In Progress", value: stats?.inProgress ?? counts.inProgress, icon: TrendingUp, color: "text-status-progress" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <section className="py-12 border-b border-border">
          <div className="container mx-auto px-4">
            <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-2">
              Live Dashboard
            </h1>
            <p className="text-muted-foreground mb-8">
              Real-time view of civic issues across the platform.
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {statCards.map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="glass-card rounded-xl p-5"
                >
                  <s.icon className={`w-8 h-8 mb-2 ${s.color}`} />
                  <p className="text-2xl font-bold text-foreground">{s.value}</p>
                  <p className="text-sm text-muted-foreground">{s.title}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Issue Map</h2>
              <Link to="/issues">
                <Button variant="outline" size="sm">View All</Button>
              </Link>
            </div>
            {loading ? (
              <div className="h-[400px] bg-card/50 rounded-xl flex items-center justify-center">
                <div className="animate-pulse text-muted-foreground">Loading map...</div>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <IssueMap markers={markers} className="h-[400px] md:h-[500px]" showViewToggle />
              </motion.div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
