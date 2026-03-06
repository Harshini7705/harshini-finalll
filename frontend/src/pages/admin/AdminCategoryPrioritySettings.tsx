import { Header } from "@/components/layout/Header";

export default function AdminCategoryPrioritySettings() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Category & Priority Settings</h1>
        <p className="text-muted-foreground mb-6">
          Manage issue categories, priority levels, and SLA rules for the system.
        </p>
      </main>
    </div>
  );
}

