import { Link } from "wouter";
import { MapPin, Ship, Clock, Bookmark, BookmarkCheck, DollarSign, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { JobWithCompany } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

interface JobCardProps {
  job: JobWithCompany;
  isSaved?: boolean;
  onToggleSave?: () => void;
  showCompanyLogo?: boolean;
}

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

export function JobCard({ job, isSaved = false, onToggleSave, showCompanyLogo = true }: JobCardProps) {
  const formatSalary = () => {
    if (!job.salaryMin && !job.salaryMax) return null;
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

  const salary = formatSalary();
  const timeAgo = job.createdAt ? formatDistanceToNow(new Date(job.createdAt), { addSuffix: true }) : null;

  return (
    <Card 
      className={`hover-elevate transition-all duration-200 ${
        job.isFeatured 
          ? "ring-2 ring-amber-500/30 dark:ring-amber-400/30 bg-gradient-to-r from-amber-500/5 to-transparent dark:from-amber-400/5" 
          : ""
      }`} 
      data-testid={`card-job-${job.id}`}
    >
      <CardContent className="p-4">
        <div className="flex gap-4">
          {showCompanyLogo && (
            <Avatar className="h-12 w-12 rounded-md flex-shrink-0">
              <AvatarImage src={job.company?.logoUrl || undefined} alt={job.company?.name} className="object-cover" />
              <AvatarFallback className="rounded-md bg-primary/10 text-primary">
                {job.company?.name?.charAt(0) || "C"}
              </AvatarFallback>
            </Avatar>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link href={`/jobs/${job.id}`}>
                  <h3 className="font-semibold text-lg hover:text-primary transition-colors truncate" data-testid={`text-job-title-${job.id}`}>
                    {job.title}
                  </h3>
                </Link>
                <Link href={`/companies/${job.companyId}`}>
                  <p className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid={`text-company-name-${job.id}`}>
                    {job.company?.name}
                  </p>
                </Link>
              </div>

              {onToggleSave && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.preventDefault();
                    onToggleSave();
                  }}
                  className="flex-shrink-0"
                  data-testid={`button-save-job-${job.id}`}
                >
                  {isSaved ? (
                    <BookmarkCheck className="h-5 w-5 text-primary" />
                  ) : (
                    <Bookmark className="h-5 w-5" />
                  )}
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              {job.location && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{job.location}</span>
                </div>
              )}
              {job.vesselType && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Ship className="h-3.5 w-3.5" />
                  <span>{job.vesselType}</span>
                </div>
              )}
              {salary && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <DollarSign className="h-3.5 w-3.5" />
                  <span>{salary}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              {job.jobType && (
                <Badge variant="secondary" className="text-xs">
                  {jobTypeLabels[job.jobType] || job.jobType}
                </Badge>
              )}
              {job.experienceLevel && (
                <Badge variant="outline" className="text-xs">
                  {experienceLevelLabels[job.experienceLevel] || job.experienceLevel}
                </Badge>
              )}
              {job.rank && (
                <Badge variant="outline" className="text-xs">
                  {job.rank}
                </Badge>
              )}
              {job.isFeatured && (
                <Badge className="text-xs bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30">
                  <Star className="h-3 w-3 mr-1 fill-current" />
                  Featured
                </Badge>
              )}
            </div>

            {timeAgo && (
              <div className="flex items-center gap-1 mt-3 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>Posted {timeAgo}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
