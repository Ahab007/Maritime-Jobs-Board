import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Briefcase, FileText, Bookmark, User, Clock, CheckCircle, XCircle, Eye, Bell, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { ApplicationWithJob, SavedJob, JobWithCompany, JobSeekerProfile, SavedSearch } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

const statusConfig: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  submitted: { label: "Submitted", icon: Clock, color: "text-blue-500" },
  reviewed: { label: "Reviewed", icon: Eye, color: "text-purple-500" },
  shortlisted: { label: "Shortlisted", icon: CheckCircle, color: "text-green-500" },
  interviewed: { label: "Interviewed", icon: User, color: "text-amber-500" },
  offered: { label: "Offered", icon: CheckCircle, color: "text-emerald-500" },
  rejected: { label: "Rejected", icon: XCircle, color: "text-red-500" },
  withdrawn: { label: "Withdrawn", icon: XCircle, color: "text-gray-500" },
};

export default function Dashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: applications, isLoading: applicationsLoading } = useQuery<ApplicationWithJob[]>({
    queryKey: ["/api/applications"],
    enabled: isAuthenticated,
  });

  const { data: savedJobs, isLoading: savedJobsLoading } = useQuery<(SavedJob & { job: JobWithCompany })[]>({
    queryKey: ["/api/saved-jobs"],
    enabled: isAuthenticated,
  });

  const { data: profile, isLoading: profileLoading } = useQuery<JobSeekerProfile>({
    queryKey: ["/api/profile"],
    enabled: isAuthenticated,
  });

  const { data: savedSearches } = useQuery<SavedSearch[]>({
    queryKey: ["/api/saved-searches"],
    enabled: isAuthenticated,
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const stats = [
    {
      label: "Active Applications",
      value: applications?.filter((a) => !["rejected", "withdrawn"].includes(a.status || "")).length || 0,
      icon: Briefcase,
    },
    {
      label: "Shortlisted",
      value: applications?.filter((a) => a.status === "shortlisted").length || 0,
      icon: CheckCircle,
    },
    {
      label: "Saved Jobs",
      value: savedJobs?.length || 0,
      icon: Bookmark,
    },
  ];

  const profileComplete = profile?.title && profile?.summary && profile?.cvUrl;

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={user?.profileImageUrl || undefined} className="object-cover" />
              <AvatarFallback className="text-xl">
                {user?.firstName?.charAt(0)}
                {user?.lastName?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-dashboard-welcome">
                Welcome back, {user?.firstName || "Seafarer"}!
              </h1>
              <p className="text-muted-foreground">Manage your job applications and profile</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {!profileComplete && (
          <Card className="mb-8 border-amber-500/50 bg-amber-500/5">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-amber-600 dark:text-amber-400">
                    Complete Your Profile
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    A complete profile increases your chances of getting hired.
                  </p>
                </div>
                <Link href="/profile">
                  <Button>
                    <User className="h-4 w-4 mr-2" />
                    Update Profile
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold" data-testid={`text-stat-${stat.label.toLowerCase().replace(" ", "-")}`}>
                      {stat.value}
                    </p>
                  </div>
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <stat.icon className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mb-8">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Link href="/jobs">
                <Button variant="outline" data-testid="button-browse-jobs">
                  <Search className="h-4 w-4 mr-2" />
                  Browse Jobs
                </Button>
              </Link>
              <Link href="/saved-searches">
                <Button variant="outline" data-testid="button-saved-searches">
                  <Bell className="h-4 w-4 mr-2" />
                  Saved Searches
                  {savedSearches && savedSearches.length > 0 && (
                    <Badge variant="secondary" className="ml-2">
                      {savedSearches.length}
                    </Badge>
                  )}
                </Button>
              </Link>
              <Link href="/profile">
                <Button variant="outline" data-testid="button-my-profile">
                  <User className="h-4 w-4 mr-2" />
                  My Profile
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="applications">
          <TabsList>
            <TabsTrigger value="applications">My Applications</TabsTrigger>
            <TabsTrigger value="saved">Saved Jobs</TabsTrigger>
          </TabsList>

          <TabsContent value="applications" className="mt-6">
            {applicationsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
            ) : !applications || applications.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                    <FileText className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">No applications yet</h3>
                  <p className="text-muted-foreground mb-6">
                    Start applying to jobs to see your applications here.
                  </p>
                  <Link href="/jobs">
                    <Button>Browse Jobs</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {applications.map((application) => {
                  const status = statusConfig[application.status || "submitted"];
                  const StatusIcon = status.icon;

                  return (
                    <Card key={application.id} data-testid={`card-application-${application.id}`}>
                      <CardContent className="p-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <Avatar className="h-12 w-12 rounded-md flex-shrink-0">
                              <AvatarImage
                                src={application.job?.company?.logoUrl || undefined}
                                className="object-cover"
                              />
                              <AvatarFallback className="rounded-md">
                                {application.job?.company?.name?.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <Link href={`/jobs/${application.jobId}`}>
                                <h3 className="font-semibold hover:text-primary transition-colors">
                                  {application.job?.title}
                                </h3>
                              </Link>
                              <p className="text-sm text-muted-foreground">
                                {application.job?.company?.name}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                Applied {application.createdAt
                                  ? formatDistanceToNow(new Date(application.createdAt), { addSuffix: true })
                                  : "recently"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <Badge variant="secondary" className={`${status.color} bg-transparent`}>
                              <StatusIcon className="h-3.5 w-3.5 mr-1" />
                              {status.label}
                            </Badge>
                            <Link href={`/jobs/${application.jobId}`}>
                              <Button variant="outline" size="sm">
                                View Job
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="saved" className="mt-6">
            {savedJobsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
            ) : !savedJobs || savedJobs.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                    <Bookmark className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">No saved jobs</h3>
                  <p className="text-muted-foreground mb-6">
                    Save jobs you're interested in to view them here later.
                  </p>
                  <Link href="/jobs">
                    <Button>Browse Jobs</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {savedJobs.map((saved) => (
                  <Card key={saved.id} data-testid={`card-saved-job-${saved.id}`}>
                    <CardContent className="p-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <Avatar className="h-12 w-12 rounded-md flex-shrink-0">
                            <AvatarImage
                              src={saved.job?.company?.logoUrl || undefined}
                              className="object-cover"
                            />
                            <AvatarFallback className="rounded-md">
                              {saved.job?.company?.name?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <Link href={`/jobs/${saved.jobId}`}>
                              <h3 className="font-semibold hover:text-primary transition-colors">
                                {saved.job?.title}
                              </h3>
                            </Link>
                            <p className="text-sm text-muted-foreground">
                              {saved.job?.company?.name}
                            </p>
                            {saved.job?.location && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {saved.job.location}
                              </p>
                            )}
                          </div>
                        </div>

                        <Link href={`/jobs/${saved.jobId}`}>
                          <Button size="sm">View Job</Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
