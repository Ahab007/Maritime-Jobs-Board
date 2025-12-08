import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Briefcase,
  Users,
  Eye,
  Plus,
  Building2,
  TrendingUp,
  Clock,
  CheckCircle,
  FileText,
  Edit,
  Star,
  BarChart3,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { Company, Job, ApplicationWithUser } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

const jobTypeLabels: Record<string, string> = {
  full_time: "Full Time",
  contract: "Contract",
  temporary: "Temporary",
  part_time: "Part Time",
};

export default function EmployerDashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "Please log in to access your dashboard.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role !== "employer") {
      toast({
        title: "Access Denied",
        description: "This area is for employers only.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 500);
    }
  }, [user, isAuthenticated, authLoading, toast]);

  const { data: company, isLoading: companyLoading } = useQuery<Company>({
    queryKey: ["/api/company"],
    enabled: isAuthenticated && user?.role === "employer",
  });

  const { data: jobs, isLoading: jobsLoading } = useQuery<Job[]>({
    queryKey: ["/api/employer/jobs"],
    enabled: isAuthenticated && user?.role === "employer",
  });

  const { data: recentApplications, isLoading: applicationsLoading } = useQuery<ApplicationWithUser[]>({
    queryKey: ["/api/employer/applications/recent"],
    enabled: isAuthenticated && user?.role === "employer",
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: async (jobId: string) => {
      return apiRequest("PATCH", `/api/jobs/${jobId}/featured`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employer/jobs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({
        title: "Success",
        description: "Job featured status updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update featured status.",
        variant: "destructive",
      });
    },
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "employer") {
    return null;
  }

  const activeJobs = jobs?.filter((j) => j.isActive).length || 0;
  const totalApplications = recentApplications?.length || 0;
  const newApplications = recentApplications?.filter((a) => a.status === "submitted").length || 0;

  const stats = [
    { label: "Active Jobs", value: activeJobs, icon: Briefcase, color: "text-blue-500" },
    { label: "Total Applications", value: totalApplications, icon: Users, color: "text-green-500" },
    { label: "New Applications", value: newApplications, icon: Clock, color: "text-amber-500" },
    { label: "Profile Views", value: "—", icon: Eye, color: "text-purple-500" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 rounded-md">
                <AvatarImage src={company?.logoUrl || undefined} className="object-cover" />
                <AvatarFallback className="rounded-md text-xl">
                  {company?.name?.charAt(0) || "C"}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold" data-testid="text-employer-dashboard-title">
                  {company?.name || "Your Company"}
                </h1>
                <p className="text-muted-foreground">Employer Dashboard</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/employer/analytics">
                <Button variant="outline" data-testid="button-analytics">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Analytics
                </Button>
              </Link>
              <Link href="/employer/company/edit">
                <Button variant="outline" data-testid="button-edit-company">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Company
                </Button>
              </Link>
              <Link href="/employer/jobs/new">
                <Button data-testid="button-post-job">
                  <Plus className="h-4 w-4 mr-2" />
                  Post New Job
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {!company && !companyLoading && (
          <Card className="mb-8 border-amber-500/50 bg-amber-500/5">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-amber-600 dark:text-amber-400">
                    Complete Your Company Profile
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Set up your company profile to start posting jobs.
                  </p>
                </div>
                <Link href="/employer/company/edit">
                  <Button>
                    <Building2 className="h-4 w-4 mr-2" />
                    Set Up Company
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-md bg-muted ${stat.color}`}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold" data-testid={`text-stat-${stat.label.toLowerCase().replace(" ", "-")}`}>
                      {stat.value}
                    </p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
              <CardTitle className="text-lg">Your Jobs</CardTitle>
              <Link href="/employer/jobs">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </CardHeader>
            <CardContent>
              {jobsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : !jobs || jobs.length === 0 ? (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-3">
                    <Briefcase className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="font-medium mb-1">No jobs posted yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Post your first job to start receiving applications.
                  </p>
                  <Link href="/employer/jobs/new">
                    <Button size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Post a Job
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {jobs.slice(0, 5).map((job) => (
                    <div
                      key={job.id}
                      className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50"
                      data-testid={`card-job-${job.id}`}
                    >
                      <div className="min-w-0 flex-1">
                        <Link href={`/employer/jobs/${job.id}`}>
                          <h4 className="font-medium truncate hover:text-primary transition-colors">
                            {job.title}
                          </h4>
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{job.location || "Remote"}</span>
                          <span>•</span>
                          <span>{jobTypeLabels[job.jobType || "full_time"]}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {job.isFeatured && (
                          <Badge className="text-xs bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30">
                            <Star className="h-3 w-3 mr-1 fill-current" />
                            Featured
                          </Badge>
                        )}
                        <Badge variant={job.isActive ? "default" : "secondary"} size="sm">
                          {job.isActive ? "Active" : "Closed"}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleFeaturedMutation.mutate(job.id)}
                          disabled={toggleFeaturedMutation.isPending}
                          data-testid={`button-toggle-featured-${job.id}`}
                          title={job.isFeatured ? "Remove from featured" : "Mark as featured"}
                          aria-label={job.isFeatured ? "Remove job from featured listings" : "Mark job as featured"}
                        >
                          <Star className={`h-4 w-4 ${job.isFeatured ? "fill-amber-500 text-amber-500" : ""}`} />
                        </Button>
                        <Link href={`/employer/jobs/${job.id}/edit`}>
                          <Button variant="ghost" size="icon">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
              <CardTitle className="text-lg">Recent Applications</CardTitle>
              <Link href="/employer/applications">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </CardHeader>
            <CardContent>
              {applicationsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : !recentApplications || recentApplications.length === 0 ? (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-3">
                    <FileText className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="font-medium mb-1">No applications yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Applications will appear here when candidates apply.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentApplications.slice(0, 5).map((application) => (
                    <div
                      key={application.id}
                      className="flex items-center gap-3 p-3 rounded-md bg-muted/50"
                      data-testid={`card-application-${application.id}`}
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarImage
                          src={application.user?.profileImageUrl || undefined}
                          className="object-cover"
                        />
                        <AvatarFallback>
                          {application.user?.firstName?.charAt(0)}
                          {application.user?.lastName?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-medium truncate">
                          {application.user?.firstName} {application.user?.lastName}
                        </h4>
                        <p className="text-xs text-muted-foreground truncate">
                          {application.jobSeekerProfile?.title || "Job Seeker"}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={application.status === "submitted" ? "default" : "secondary"}
                          size="sm"
                        >
                          {application.status === "submitted" ? "New" : application.status}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {application.createdAt
                            ? formatDistanceToNow(new Date(application.createdAt), { addSuffix: true })
                            : "Recently"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
