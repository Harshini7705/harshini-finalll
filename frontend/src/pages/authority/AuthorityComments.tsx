import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { issuesApi, departmentsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { MessageSquare, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function AuthorityComments() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const departmentId = user?.department?._id || (typeof user?.department === "string" ? user.department : null);

  useEffect(() => {
    const fetchIssues = async () => {
      setLoading(true);
      try {
        let data: any[] = [];
        if (departmentId) {
          data = await departmentsApi.getIssues(departmentId);
        } else {
          data = await issuesApi.getAll();
        }
        const list = Array.isArray(data) ? data : [];
        setIssues(list.filter((i) => ["pending", "verified", "in-progress"].includes(i.status)));
      } catch (error: any) {
        toast({
          title: "Error loading issues",
          description: error.message || "Failed to load",
          variant: "destructive",
        });
        setIssues([]);
      } finally {
        setLoading(false);
      }
    };
    fetchIssues();
  }, [departmentId]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">Comments & Communication</h1>
          <p className="text-muted-foreground">
            Respond to citizen comments and coordinate on reported issues. Click an issue to view details and add comments.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : issues.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No active issues to respond to.</p>
              <Link to="/authority/issues" className="text-primary hover:underline mt-2">
                View all issues →
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {issues.map((issue) => (
              <Card key={issue._id} className="hover:border-primary/50 transition-colors">
                <Link to={`/issues/${issue._id}`}>
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="flex items-start gap-4">
                      <div className="p-2 rounded-full bg-primary/10">
                        <MessageSquare className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{issue.title || "Untitled"}</p>
                        <p className="text-sm text-muted-foreground">
                          {issue.issueId || issue._id} · {issue.category} · {issue.status?.replace("_", " ")}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-muted-foreground shrink-0" />
                  </CardContent>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
