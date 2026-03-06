import { Header } from "@/components/layout/Header";

export default function AdminAnalytics() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Analytics & Heatmaps</h1>
        <p className="text-muted-foreground mb-6">
          View system-wide analytics, heatmaps, and trends for civic issues and resolutions.
        </p>
      </main>
    </div>
  );
}

