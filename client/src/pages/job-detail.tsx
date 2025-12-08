import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useEffect, useRef } from "react";
import { MapPin, Ship, Clock, Briefcase, DollarSign, ArrowLeft, Building2, Globe, CheckCircle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { JobWithCompany } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

const jobTypeLabels: Record<string, string> = {
  full_time: "Full Time",
  contract: "Contract",
  temporary: "Temporary",
  part_time: "Part Time",
};

const experienceLevelLabels: Record<string, string> = {
  entry: "Entry Level",
  junior: "Junior",
  mid: "Mid Level",
  senior: "Senior",
  executive: "Executive",
};

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const hasTrackedView = useRef(false);

  const { data: job, isLoading } = useQuery<JobWithCompany>({
    queryKey: ["/api/jobs", id],
  });

  useEffect(() => {
    if (id && !hasTrackedView.current) {
      hasTrackedView.current = true;
      fetch(`/api/jobs/${id}/view`, { method: "POST" }).catch(() => {});
    }
  }, [id]);

  const { data: hasApplied } = useQuery<{ hasApplied: boolean }>({
    queryKey: ["/api/jobs", id, "applied"],
    enabled: isAuthenticated && user?.role === "jobseeker",
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/jobs/${id}/apply`, {});
    },
    onSuccess: () => {
      toast({
        title: "Application Submitted",
        description: "Your application has been sent to the employer.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", id, "applied"] });
      queryClient.invalidateQueries({ queryKey: ["/api/applications"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatSalary = () => {
    if (!job?.salaryMin && !job?.salaryMax) return null;
    const currency = job.salaryCurrency || "USD";
    const formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    });
    if (job.salaryMin && job.salaryMax) {
      return `${formatter.format(job.salaryMin)} - ${formatter.format(job.salaryMax)}`;
    }
    if (job.salaryMin) return `From ${formatter.format(job.salaryMin)}`;
    if (job.salaryMax) return `Up to ${formatter.format(job.salaryMax)}`;
    return null;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <Skeleton className="h-8 w-32 mb-6" />
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-48" />
              <Skeleton className="h-96" />
            </div>
            <div>
              <Skeleton className="h-64" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Job Not Found</h1>
          <p className="text-muted-foreground mb-4">This job posting may have been removed or expired.</p>
          <Link href="/jobs">
            <Button>Browse All Jobs</Button>
          </Link>
        </div>
      </div>
    );
  }

  const salary = formatSalary();
  const timeAgo = job.createdAt ? formatDistanceToNow(new Date(job.createdAt), { addSuffix: true }) : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <Link href="/jobs" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="h-4 w-4" />
            Back to Jobs
          </Link>

          <div className="flex flex-col md:flex-row md:items-start gap-6">
            <Avatar className="h-16 w-16 rounded-lg flex-shrink-0">
              <AvatarImage src={job.company?.logoUrl || undefined} alt={job.company?.name} className="object-cover" />
              <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-xl">
                {job.company?.name?.charAt(0) || "C"}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold mb-2" data-testid="text-job-title">
                {job.title}
              </h1>
              <Link href={`/companies/${job.companyId}`}>
                <p className="text-lg text-muted-foreground hover:text-foreground transition-colors" data-testid="text-job-company">
                  {job.company?.name}
                </p>
              </Link>

              <div className="flex flex-wrap items-center gap-4 mt-4">
                {job.location && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span>{job.location}</span>
                  </div>
                )}
                {job.vesselType && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Ship className="h-4 w-4" />
                    <span>{job.vesselType}</span>
                  </div>
                )}
                {salary && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <DollarSign className="h-4 w-4" />
                    <span>{salary}</span>
                  </div>
                )}
                {timeAgo && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>Posted {timeAgo}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                {job.jobType && (
                  <Badge variant="secondary">
                    {jobTypeLabels[job.jobType] || job.jobType}
                  </Badge>
                )}
                {job.experienceLevel && (
                  <Badge variant="outline">
                    {experienceLevelLabels[job.experienceLevel] || job.experienceLevel}
                  </Badge>
                )}
                {job.rank && (
                  <Badge variant="outline">{job.rank}</Badge>
                )}
                {job.isFeatured && (
                  <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">
                    Featured
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Job Description</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose dark:prose-invert max-w-none" data-testid="text-job-description">
                  {job.description?.split("\n").map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              </CardContent>
            </Card>

            {job.responsibilities && (
              <Card>
                <CardHeader>
                  <CardTitle>Key Responsibilities</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose dark:prose-invert max-w-none">
                    {job.responsibilities.split("\n").map((item, i) => (
                      <p key={i}>{item}</p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {job.requirements && (
              <Card>
                <CardHeader>
                  <CardTitle>Requirements</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose dark:prose-invert max-w-none">
                    {job.requirements.split("\n").map((item, i) => (
                      <p key={i}>{item}</p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {job.certifications && job.certifications.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Required Certifications</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {job.certifications.map((cert) => (
                      <Badge key={cert} variant="secondary">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {cert}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {job.benefits && (
              <Card>
                <CardHeader>
                  <CardTitle>Benefits</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose dark:prose-invert max-w-none">
                    {job.benefits.split("\n").map((item, i) => (
                      <p key={i}>{item}</p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card className="lg:sticky lg:top-24">
              <CardContent className="p-6">
                {hasApplied?.hasApplied ? (
                  <div className="text-center py-4">
                    <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-3" />
                    <h3 className="font-semibold mb-1">Application Submitted</h3>
                    <p className="text-sm text-muted-foreground">
                      You've already applied to this position.
                    </p>
                    <Link href="/dashboard">
                      <Button variant="outline" className="mt-4 w-full">
                        View My Applications
                      </Button>
                    </Link>
                  </div>
                ) : isAuthenticated && user?.role === "jobseeker" ? (
                  <div>
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={() => applyMutation.mutate()}
                      disabled={applyMutation.isPending}
                      data-testid="button-apply-now"
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      {applyMutation.isPending ? "Submitting..." : "Apply Now"}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center mt-3">
                      Your profile and CV will be shared with the employer.
                    </p>
                  </div>
                ) : isAuthenticated && user?.role === "employer" ? (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground">
                      Employers cannot apply to jobs.
                    </p>
                  </div>
                ) : (
                  <div>
                    <a href="/api/login">
                      <Button className="w-full" size="lg" data-testid="button-login-to-apply">
                        Log in to Apply
                      </Button>
                    </a>
                    <p className="text-xs text-muted-foreground text-center mt-3">
                      Create a free account to apply for this position.
                    </p>
                  </div>
                )}

                <Separator className="my-6" />

                <div className="space-y-4">
                  <h4 className="font-semibold">About the Company</h4>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 rounded-md">
                      <AvatarImage src={job.company?.logoUrl || undefined} className="object-cover" />
                      <AvatarFallback className="rounded-md">
                        {job.company?.name?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <Link href={`/companies/${job.companyId}`}>
                        <p className="font-medium hover:text-primary transition-colors">
                          {job.company?.name}
                        </p>
                      </Link>
                      {job.company?.location && (
                        <p className="text-sm text-muted-foreground">{job.company.location}</p>
                      )}
                    </div>
                  </div>

                  {job.company?.description && (
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {job.company.description}
                    </p>
                  )}

                  <div className="space-y-2 text-sm">
                    {job.company?.fleetSize && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Ship className="h-4 w-4" />
                        <span>Fleet size: {job.company.fleetSize} vessels</span>
                      </div>
                    )}
                    {job.company?.website && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Globe className="h-4 w-4" />
                        <a
                          href={job.company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-foreground transition-colors"
                        >
                          Company Website
                        </a>
                      </div>
                    )}
                  </div>

                  <Link href={`/companies/${job.companyId}`}>
                    <Button variant="outline" className="w-full">
                      <Building2 className="h-4 w-4 mr-2" />
                      View Company Profile
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
