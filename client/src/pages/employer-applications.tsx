import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import {
  ArrowLeft,
  Users,
  Eye,
  FileText,
  Download,
  Clock,
  CheckCircle,
  XCircle,
  User,
  Mail,
  Phone,
  Loader2,
  Filter,
  MessageSquare,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { ApplicationWithUser, Job, JobSeekerProfile } from "@shared/schema";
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

const statusOptions = [
  { value: "submitted", label: "Submitted" },
  { value: "reviewed", label: "Reviewed" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "interviewed", label: "Interviewed" },
  { value: "offered", label: "Offered" },
  { value: "rejected", label: "Rejected" },
];

export default function EmployerApplications() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [selectedJob, setSelectedJob] = useState<string>("all");
  const [selectedApplication, setSelectedApplication] = useState<ApplicationWithUser | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "Please log in to view applications.",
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

  const { data: jobs } = useQuery<Job[]>({
    queryKey: ["/api/employer/jobs"],
    enabled: isAuthenticated && user?.role === "employer",
  });

  const { data: applications, isLoading: applicationsLoading } = useQuery<ApplicationWithUser[]>({
    queryKey: ["/api/employer/applications", selectedJob],
    enabled: isAuthenticated && user?.role === "employer",
  });

  const updateStatus = useMutation({
    mutationFn: async ({ applicationId, status }: { applicationId: string; status: string }) => {
      const response = await apiRequest("PATCH", `/api/applications/${applicationId}/status`, {
        status,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employer/applications"] });
      toast({
        title: "Status Updated",
        description: "Application status has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update status. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createConversation = useMutation({
    mutationFn: async (participantId: string) => {
      const response = await apiRequest("POST", "/api/conversations", { participantId });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Conversation Started",
        description: "Redirecting to messages...",
      });
      setSelectedApplication(null);
      setLocation(`/messages?conversation=${data.id}`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to start conversation. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleMessage = (userId: string) => {
    createConversation.mutate(userId);
  };

  const filteredApplications = applications?.filter((app) => {
    if (selectedJob === "all") return true;
    return app.jobId === selectedJob;
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "employer") {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="max-w-7xl mx-auto px-4">
          <Link
            href="/employer/dashboard"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Dashboard
          </Link>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-applications-title">
                Applications
              </h1>
              <p className="text-muted-foreground">
                Review and manage job applications
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={selectedJob} onValueChange={setSelectedJob}>
                <SelectTrigger className="w-64" data-testid="select-filter-job">
                  <SelectValue placeholder="Filter by job" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Jobs</SelectItem>
                  {jobs?.map((job) => (
                    <SelectItem key={job.id} value={job.id}>
                      {job.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">
              All ({filteredApplications?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="new">
              New ({filteredApplications?.filter((a) => a.status === "submitted").length || 0})
            </TabsTrigger>
            <TabsTrigger value="shortlisted">
              Shortlisted ({filteredApplications?.filter((a) => a.status === "shortlisted").length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6">
            <ApplicationsList
              applications={filteredApplications || []}
              isLoading={applicationsLoading}
              onSelect={setSelectedApplication}
              onUpdateStatus={(id, status) => updateStatus.mutate({ applicationId: id, status })}
            />
          </TabsContent>

          <TabsContent value="new" className="mt-6">
            <ApplicationsList
              applications={filteredApplications?.filter((a) => a.status === "submitted") || []}
              isLoading={applicationsLoading}
              onSelect={setSelectedApplication}
              onUpdateStatus={(id, status) => updateStatus.mutate({ applicationId: id, status })}
            />
          </TabsContent>

          <TabsContent value="shortlisted" className="mt-6">
            <ApplicationsList
              applications={filteredApplications?.filter((a) => a.status === "shortlisted") || []}
              isLoading={applicationsLoading}
              onSelect={setSelectedApplication}
              onUpdateStatus={(id, status) => updateStatus.mutate({ applicationId: id, status })}
            />
          </TabsContent>
        </Tabs>
      </div>

      <ApplicationDetailDialog
        application={selectedApplication}
        onClose={() => setSelectedApplication(null)}
        onUpdateStatus={(status) => {
          if (selectedApplication) {
            updateStatus.mutate({ applicationId: selectedApplication.id, status });
          }
        }}
        onMessage={handleMessage}
        isMessagePending={createConversation.isPending}
      />
    </div>
  );
}

function ApplicationsList({
  applications,
  isLoading,
  onSelect,
  onUpdateStatus,
}: {
  applications: ApplicationWithUser[];
  isLoading: boolean;
  onSelect: (app: ApplicationWithUser) => void;
  onUpdateStatus: (id: string, status: string) => void;
}) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
            <Users className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No applications yet</h3>
          <p className="text-muted-foreground">
            Applications will appear here when candidates apply to your jobs.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {applications.map((application) => {
        const status = statusConfig[application.status || "submitted"];
        const StatusIcon = status.icon;

        return (
          <Card key={application.id} data-testid={`card-application-${application.id}`}>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div
                  className="flex items-start gap-4 flex-1 cursor-pointer"
                  onClick={() => onSelect(application)}
                >
                  <Avatar className="h-12 w-12">
                    <AvatarImage
                      src={application.user?.profileImageUrl || undefined}
                      className="object-cover"
                    />
                    <AvatarFallback>
                      {application.user?.firstName?.charAt(0)}
                      {application.user?.lastName?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold hover:text-primary transition-colors">
                      {application.user?.firstName} {application.user?.lastName}
                    </h3>
                    <p className="text-sm text-muted-foreground truncate">
                      {application.jobSeekerProfile?.title || "Job Seeker"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Applied {application.createdAt
                        ? formatDistanceToNow(new Date(application.createdAt), { addSuffix: true })
                        : "recently"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <Badge variant="secondary" className={`${status.color} bg-transparent`}>
                    <StatusIcon className="h-3.5 w-3.5 mr-1" />
                    {status.label}
                  </Badge>

                  <Select
                    value={application.status || "submitted"}
                    onValueChange={(value) => onUpdateStatus(application.id, value)}
                  >
                    <SelectTrigger className="w-36" data-testid={`select-status-${application.id}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSelect(application)}
                    data-testid={`button-view-application-${application.id}`}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function ApplicationDetailDialog({
  application,
  onClose,
  onUpdateStatus,
  onMessage,
  isMessagePending,
}: {
  application: ApplicationWithUser | null;
  onClose: () => void;
  onUpdateStatus: (status: string) => void;
  onMessage: (userId: string) => void;
  isMessagePending?: boolean;
}) {
  if (!application) return null;

  const profile = application.jobSeekerProfile;
  const status = statusConfig[application.status || "submitted"];
  const StatusIcon = status.icon;

  return (
    <Dialog open={!!application} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Application Details</DialogTitle>
          <DialogDescription>
            Review the candidate's application and profile
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage
                src={application.user?.profileImageUrl || undefined}
                className="object-cover"
              />
              <AvatarFallback className="text-xl">
                {application.user?.firstName?.charAt(0)}
                {application.user?.lastName?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="text-xl font-semibold">
                {application.user?.firstName} {application.user?.lastName}
              </h3>
              <p className="text-muted-foreground">
                {profile?.title || "Job Seeker"}
              </p>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                {application.user?.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    {application.user.email}
                  </span>
                )}
                {profile?.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    {profile.phone}
                  </span>
                )}
              </div>
            </div>
            <Badge variant="secondary" className={`${status.color} bg-transparent`}>
              <StatusIcon className="h-3.5 w-3.5 mr-1" />
              {status.label}
            </Badge>
          </div>

          {profile?.summary && (
            <div>
              <h4 className="font-medium mb-2">Professional Summary</h4>
              <p className="text-sm text-muted-foreground">{profile.summary}</p>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {profile?.experienceYears && (
              <div>
                <p className="text-xs text-muted-foreground">Experience</p>
                <p className="font-medium">{profile.experienceYears} years</p>
              </div>
            )}
            {profile?.currentRank && (
              <div>
                <p className="text-xs text-muted-foreground">Current Rank</p>
                <p className="font-medium">{profile.currentRank}</p>
              </div>
            )}
            {profile?.availability && (
              <div>
                <p className="text-xs text-muted-foreground">Availability</p>
                <p className="font-medium capitalize">{profile.availability.replace("_", " ")}</p>
              </div>
            )}
          </div>

          {profile?.vesselTypes && profile.vesselTypes.length > 0 && (
            <div>
              <h4 className="font-medium mb-2">Vessel Experience</h4>
              <div className="flex flex-wrap gap-2">
                {profile.vesselTypes.map((type) => (
                  <Badge key={type} variant="secondary">
                    {type}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {profile?.certifications && profile.certifications.length > 0 && (
            <div>
              <h4 className="font-medium mb-2">Certifications</h4>
              <div className="flex flex-wrap gap-2">
                {profile.certifications.map((cert) => (
                  <Badge key={cert} variant="outline">
                    {cert}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {application.coverLetter && (
            <div>
              <h4 className="font-medium mb-2">Cover Letter</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {application.coverLetter}
              </p>
            </div>
          )}

          {(application.cvUrl || profile?.cvUrl) && (
            <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-md">
              <FileText className="h-8 w-8 text-primary" />
              <div className="flex-1">
                <p className="font-medium">
                  {application.cvFileName || profile?.cvFileName || "CV/Resume"}
                </p>
                <p className="text-xs text-muted-foreground">Click to download</p>
              </div>
              <a
                href={application.cvUrl || profile?.cvUrl || "#"}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </a>
            </div>
          )}

          <div className="flex justify-between gap-4 pt-4 border-t">
            <Select
              value={application.status || "submitted"}
              onValueChange={onUpdateStatus}
            >
              <SelectTrigger className="w-48" data-testid="select-status-dialog">
                <SelectValue placeholder="Update status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => application.userId && onMessage(application.userId)}
                disabled={isMessagePending}
                data-testid="button-message-applicant"
              >
                {isMessagePending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <MessageSquare className="h-4 w-4 mr-2" />
                )}
                {isMessagePending ? "Starting..." : "Send Message"}
              </Button>
              <Button
                variant="outline"
                onClick={() => onUpdateStatus("rejected")}
                data-testid="button-reject"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
              <Button
                onClick={() => onUpdateStatus("shortlisted")}
                data-testid="button-shortlist"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Shortlist
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
