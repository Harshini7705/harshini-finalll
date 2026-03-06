import { Header } from "@/components/layout/Header";

export default function AdminProfile() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Admin Profile</h1>
        <p className="text-muted-foreground mb-6">
          Manage your admin account, security settings, and contact information.
        </p>
      </main>
    </div>
  );
}

