import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { MapPin, Ship, Globe, Phone, Mail, Calendar, ArrowLeft, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JobCard } from "@/components/job-card";
import type { Company, JobWithCompany } from "@shared/schema";

export default function CompanyDetail() {
  const { id } = useParams<{ id: string }>();

  const { data: company, isLoading: companyLoading } = useQuery<Company>({
    queryKey: ["/api/companies", id],
  });

  const { data: jobs, isLoading: jobsLoading } = useQuery<JobWithCompany[]>({
    queryKey: ["/api/companies", id, "jobs"],
  });

  if (companyLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="h-48 bg-card" />
        <div className="max-w-7xl mx-auto px-4 -mt-16">
          <Skeleton className="h-32 w-32 rounded-lg mb-4" />
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Company Not Found</h1>
          <p className="text-muted-foreground mb-4">This company profile may have been removed.</p>
          <Link href="/companies">
            <Button>Browse All Companies</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="relative h-48 bg-gradient-to-br from-primary/20 to-primary/5">
        {company.bannerUrl && (
          <img
            src={company.bannerUrl}
            alt={`${company.name} banner`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-4">
        <div className="-mt-16 relative z-10 mb-8">
          <Link href="/companies" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="h-4 w-4" />
            Back to Companies
          </Link>

          <div className="flex flex-col md:flex-row md:items-end gap-6">
            <Avatar className="h-28 w-28 rounded-lg border-4 border-background shadow-lg flex-shrink-0">
              <AvatarImage src={company.logoUrl || undefined} alt={company.name} className="object-cover" />
              <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-3xl">
                {company.name.charAt(0)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2" data-testid="text-company-name">
                {company.name}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                {company.location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    <span>{company.location}</span>
                  </div>
                )}
                {company.foundedYear && (
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Founded {company.foundedYear}</span>
                  </div>
                )}
                {company.fleetSize && (
                  <div className="flex items-center gap-1">
                    <Ship className="h-4 w-4" />
                    <span>{company.fleetSize} vessels</span>
                  </div>
                )}
              </div>
            </div>

            {company.website && (
              <a href={company.website} target="_blank" rel="noopener noreferrer">
                <Button variant="outline">
                  <Globe className="h-4 w-4 mr-2" />
                  Visit Website
                </Button>
              </a>
            )}
          </div>
        </div>

        <Tabs defaultValue="about" className="pb-12">
          <TabsList>
            <TabsTrigger value="about">About</TabsTrigger>
            <TabsTrigger value="jobs">
              Open Jobs {jobs && jobs.length > 0 && `(${jobs.length})`}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="about" className="mt-6">
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                {company.description && (
                  <Card>
                    <CardHeader>
                      <CardTitle>About {company.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="prose dark:prose-invert max-w-none" data-testid="text-company-description">
                        {company.description.split("\n").map((paragraph, i) => (
                          <p key={i}>{paragraph}</p>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {company.vesselTypes && company.vesselTypes.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Fleet Types</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {company.vesselTypes.map((type) => (
                          <Badge key={type} variant="secondary">
                            <Ship className="h-3 w-3 mr-1" />
                            {type}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Contact Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {company.contactEmail && (
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Mail className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Email</p>
                          <a href={`mailto:${company.contactEmail}`} className="font-medium hover:text-primary transition-colors">
                            {company.contactEmail}
                          </a>
                        </div>
                      </div>
                    )}

                    {company.contactPhone && (
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Phone className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Phone</p>
                          <a href={`tel:${company.contactPhone}`} className="font-medium hover:text-primary transition-colors">
                            {company.contactPhone}
                          </a>
                        </div>
                      </div>
                    )}

                    {company.website && (
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Globe className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Website</p>
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium hover:text-primary transition-colors"
                          >
                            {company.website.replace(/^https?:\/\//, "")}
                          </a>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {company.fleetSize && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Fleet Size</span>
                        <span className="font-semibold">{company.fleetSize} vessels</span>
                      </div>
                    )}
                    {company.foundedYear && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Founded</span>
                        <span className="font-semibold">{company.foundedYear}</span>
                      </div>
                    )}
                    {jobs && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Open Positions</span>
                        <span className="font-semibold">{jobs.length}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="jobs" className="mt-6">
            {jobsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-40" />
                ))}
              </div>
            ) : !jobs || jobs.length === 0 ? (
              <div className="text-center py-16">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                  <Briefcase className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No open positions</h3>
                <p className="text-muted-foreground">
                  {company.name} doesn't have any open positions at the moment.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {jobs.map((job) => (
                  <JobCard key={job.id} job={job} showCompanyLogo={false} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
