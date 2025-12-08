import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Search, Ship, MapPin, Briefcase } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { Company } from "@shared/schema";

interface CompanyWithJobCount extends Company {
  jobCount?: number;
}

export default function Companies() {
  const [search, setSearch] = useState("");

  const { data: companies, isLoading } = useQuery<CompanyWithJobCount[]>({
    queryKey: ["/api/companies"],
  });

  const filteredCompanies = useMemo(() => {
    if (!companies) return [];

    return companies.filter((company) => {
      if (search) {
        const searchLower = search.toLowerCase();
        return (
          company.name.toLowerCase().includes(searchLower) ||
          company.location?.toLowerCase().includes(searchLower) ||
          company.description?.toLowerCase().includes(searchLower)
        );
      }
      return true;
    });
  }, [companies, search]);

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl font-bold mb-2" data-testid="text-companies-title">
            Shipping Companies
          </h1>
          <p className="text-muted-foreground">
            Discover top maritime employers and explore their opportunities
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search companies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-companies-search"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <Search className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No companies found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search criteria.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCompanies.map((company) => (
              <Link key={company.id} href={`/companies/${company.id}`}>
                <Card className="h-full hover-elevate transition-all cursor-pointer" data-testid={`card-company-${company.id}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-14 w-14 rounded-lg flex-shrink-0">
                        <AvatarImage src={company.logoUrl || undefined} alt={company.name} className="object-cover" />
                        <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-lg">
                          {company.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-lg truncate" data-testid={`text-company-name-${company.id}`}>
                          {company.name}
                        </h3>

                        {company.location && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                            <span className="truncate">{company.location}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {company.description && (
                      <p className="text-sm text-muted-foreground mt-4 line-clamp-2">
                        {company.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 mt-4">
                      {company.fleetSize && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Ship className="h-3.5 w-3.5" />
                          <span>{company.fleetSize} vessels</span>
                        </div>
                      )}
                      {company.jobCount !== undefined && company.jobCount > 0 && (
                        <Badge variant="secondary">
                          <Briefcase className="h-3 w-3 mr-1" />
                          {company.jobCount} open jobs
                        </Badge>
                      )}
                    </div>

                    {company.vesselTypes && company.vesselTypes.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {company.vesselTypes.slice(0, 3).map((type) => (
                          <Badge key={type} variant="outline" className="text-xs">
                            {type}
                          </Badge>
                        ))}
                        {company.vesselTypes.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{company.vesselTypes.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
