import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Users, Shield, UserCircle, ArrowRight } from "lucide-react";

export default function AdminRoleManagement() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Role Management</h1>
          <p className="text-muted-foreground">
            Assign and manage roles for users, including citizens, authorities, and admins.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Manage User Roles</CardTitle>
            <CardDescription>
              Role management is integrated with User Management. Use the User Management page to assign roles, change permissions, and manage department assignments for authority users.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="p-4 rounded-lg border bg-muted/30">
                <UserCircle className="w-8 h-8 text-muted-foreground mb-2" />
                <h3 className="font-semibold">Citizen</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Report issues, upvote, comment, track submissions
                </p>
              </div>
              <div className="p-4 rounded-lg border bg-muted/30">
                <Shield className="w-8 h-8 text-blue-600 mb-2" />
                <h3 className="font-semibold">Authority</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Manage issues, assign departments, set budget, request approval
                </p>
              </div>
              <div className="p-4 rounded-lg border bg-muted/30">
                <Users className="w-8 h-8 text-purple-600 mb-2" />
                <h3 className="font-semibold">Admin</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Full oversight, approve high-budget issues, manage users
                </p>
              </div>
            </div>
            <Link to="/admin/users" className="inline-flex mt-6">
              <Button>
                Open User Management
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
