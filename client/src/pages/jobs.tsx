import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { JobCard } from "@/components/job-card";
import { JobFiltersSidebar, type JobFilters } from "@/components/job-filters";
import type { JobWithCompany } from "@shared/schema";

export default function Jobs() {
  const [location] = useLocation();
  const params = new URLSearchParams(location.split("?")[1] || "");

  const [filters, setFilters] = useState<JobFilters>({
    search: params.get("search") || "",
    vesselTypes: params.get("vessel") ? [params.get("vessel")!] : [],
    ranks: params.get("rank") ? [params.get("rank")!] : [],
    jobType: "",
    experienceLevel: "",
    location: "",
  });

  const { data: jobs, isLoading } = useQuery<JobWithCompany[]>({
    queryKey: ["/api/jobs"],
  });

  const filteredJobs = useMemo(() => {
    if (!jobs) return [];

    return jobs.filter((job) => {
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          job.title.toLowerCase().includes(searchLower) ||
          job.company?.name?.toLowerCase().includes(searchLower) ||
          job.description?.toLowerCase().includes(searchLower) ||
          job.rank?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      if (filters.location) {
        const locationLower = filters.location.toLowerCase();
        if (!job.location?.toLowerCase().includes(locationLower)) return false;
      }

      if (filters.vesselTypes.length > 0) {
        if (!job.vesselType || !filters.vesselTypes.includes(job.vesselType)) return false;
      }

      if (filters.ranks.length > 0) {
        if (!job.rank || !filters.ranks.includes(job.rank)) return false;
      }

      if (filters.jobType && filters.jobType !== "all") {
        if (job.jobType !== filters.jobType) return false;
      }

      if (filters.experienceLevel && filters.experienceLevel !== "all") {
        if (job.experienceLevel !== filters.experienceLevel) return false;
      }

      return true;
    });
  }, [jobs, filters]);

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl font-bold mb-2" data-testid="text-jobs-title">
            Maritime Jobs
          </h1>
          <p className="text-muted-foreground">
            {isLoading ? "Loading..." : `${filteredJobs.length} jobs available`}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="w-full lg:w-64 flex-shrink-0">
            <div className="lg:sticky lg:top-24">
              <div className="bg-card rounded-lg border p-4">
                <h3 className="font-semibold mb-4">Filters</h3>
                <JobFiltersSidebar filters={filters} onFiltersChange={setFilters} />
              </div>
            </div>
          </aside>

          <main className="flex-1">
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search jobs, positions, companies..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="pl-9"
                  data-testid="input-jobs-search"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-40 w-full" />
                ))}
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="text-center py-16">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                  <Search className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No jobs found</h3>
                <p className="text-muted-foreground max-w-sm mx-auto">
                  Try adjusting your search or filter criteria to find more opportunities.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
