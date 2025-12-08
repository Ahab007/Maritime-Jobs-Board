import { useState } from "react";
import { Search, Filter, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { VESSEL_TYPES, MARITIME_RANKS } from "@shared/schema";

export interface JobFilters {
  search: string;
  vesselTypes: string[];
  ranks: string[];
  jobType: string;
  experienceLevel: string;
  location: string;
}

interface JobFiltersProps {
  filters: JobFilters;
  onFiltersChange: (filters: JobFilters) => void;
}

const jobTypes = [
  { value: "full_time", label: "Full Time" },
  { value: "contract", label: "Contract" },
  { value: "temporary", label: "Temporary" },
  { value: "part_time", label: "Part Time" },
];

const experienceLevels = [
  { value: "entry", label: "Entry Level" },
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid Level" },
  { value: "senior", label: "Senior" },
  { value: "executive", label: "Executive" },
];

export function JobFilters({ filters, onFiltersChange }: JobFiltersProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const updateFilter = <K extends keyof JobFilters>(key: K, value: JobFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const toggleArrayFilter = (key: "vesselTypes" | "ranks", value: string) => {
    const current = filters[key];
    const updated = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    updateFilter(key, updated);
  };

  const clearFilters = () => {
    onFiltersChange({
      search: "",
      vesselTypes: [],
      ranks: [],
      jobType: "",
      experienceLevel: "",
      location: "",
    });
  };

  const activeFilterCount =
    filters.vesselTypes.length +
    filters.ranks.length +
    (filters.jobType ? 1 : 0) +
    (filters.experienceLevel ? 1 : 0) +
    (filters.location ? 1 : 0);

  const FilterContent = () => (
    <div className="space-y-6">
      <div>
        <Label className="text-sm font-medium mb-3 block">Job Type</Label>
        <Select value={filters.jobType} onValueChange={(v) => updateFilter("jobType", v)}>
          <SelectTrigger data-testid="select-job-type">
            <SelectValue placeholder="All job types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All job types</SelectItem>
            {jobTypes.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-sm font-medium mb-3 block">Experience Level</Label>
        <Select value={filters.experienceLevel} onValueChange={(v) => updateFilter("experienceLevel", v)}>
          <SelectTrigger data-testid="select-experience-level">
            <SelectValue placeholder="All levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All levels</SelectItem>
            {experienceLevels.map((level) => (
              <SelectItem key={level.value} value={level.value}>
                {level.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-sm font-medium mb-3 block">Vessel Type</Label>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {VESSEL_TYPES.map((type) => (
            <div key={type} className="flex items-center gap-2">
              <Checkbox
                id={`vessel-${type}`}
                checked={filters.vesselTypes.includes(type)}
                onCheckedChange={() => toggleArrayFilter("vesselTypes", type)}
                data-testid={`checkbox-vessel-${type.toLowerCase().replace(" ", "-")}`}
              />
              <label htmlFor={`vessel-${type}`} className="text-sm cursor-pointer">
                {type}
              </label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-sm font-medium mb-3 block">Position / Rank</Label>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {MARITIME_RANKS.map((rank) => (
            <div key={rank} className="flex items-center gap-2">
              <Checkbox
                id={`rank-${rank}`}
                checked={filters.ranks.includes(rank)}
                onCheckedChange={() => toggleArrayFilter("ranks", rank)}
                data-testid={`checkbox-rank-${rank.toLowerCase().replace(" ", "-")}`}
              />
              <label htmlFor={`rank-${rank}`} className="text-sm cursor-pointer">
                {rank}
              </label>
            </div>
          ))}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <Button variant="outline" onClick={clearFilters} className="w-full" data-testid="button-clear-filters">
          <X className="h-4 w-4 mr-2" />
          Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search jobs, positions, companies..."
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            className="pl-9"
            data-testid="input-job-search"
          />
        </div>

        <div className="relative flex-1 max-w-[200px]">
          <Input
            placeholder="Location"
            value={filters.location}
            onChange={(e) => updateFilter("location", e.target.value)}
            data-testid="input-location"
          />
        </div>

        <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="lg:hidden" data-testid="button-mobile-filters">
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              <FilterContent />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.vesselTypes.map((type) => (
            <Badge key={type} variant="secondary" className="gap-1">
              {type}
              <button onClick={() => toggleArrayFilter("vesselTypes", type)}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {filters.ranks.map((rank) => (
            <Badge key={rank} variant="secondary" className="gap-1">
              {rank}
              <button onClick={() => toggleArrayFilter("ranks", rank)}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {filters.jobType && filters.jobType !== "all" && (
            <Badge variant="secondary" className="gap-1">
              {jobTypes.find((t) => t.value === filters.jobType)?.label}
              <button onClick={() => updateFilter("jobType", "")}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.experienceLevel && filters.experienceLevel !== "all" && (
            <Badge variant="secondary" className="gap-1">
              {experienceLevels.find((l) => l.value === filters.experienceLevel)?.label}
              <button onClick={() => updateFilter("experienceLevel", "")}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      )}

      <div className="hidden lg:block w-64 flex-shrink-0 sticky top-24">
        <div className="bg-card rounded-lg border p-4">
          <h3 className="font-semibold mb-4">Filters</h3>
          <FilterContent />
        </div>
      </div>
    </div>
  );
}

export function JobFiltersSidebar({ filters, onFiltersChange }: JobFiltersProps) {
  const updateFilter = <K extends keyof JobFilters>(key: K, value: JobFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const toggleArrayFilter = (key: "vesselTypes" | "ranks", value: string) => {
    const current = filters[key];
    const updated = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    updateFilter(key, updated);
  };

  const clearFilters = () => {
    onFiltersChange({
      search: "",
      vesselTypes: [],
      ranks: [],
      jobType: "",
      experienceLevel: "",
      location: "",
    });
  };

  const activeFilterCount =
    filters.vesselTypes.length +
    filters.ranks.length +
    (filters.jobType ? 1 : 0) +
    (filters.experienceLevel ? 1 : 0) +
    (filters.location ? 1 : 0);

  return (
    <div className="space-y-6">
      <div>
        <Label className="text-sm font-medium mb-3 block">Job Type</Label>
        <Select value={filters.jobType} onValueChange={(v) => updateFilter("jobType", v)}>
          <SelectTrigger data-testid="select-job-type-sidebar">
            <SelectValue placeholder="All job types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All job types</SelectItem>
            {jobTypes.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-sm font-medium mb-3 block">Experience Level</Label>
        <Select value={filters.experienceLevel} onValueChange={(v) => updateFilter("experienceLevel", v)}>
          <SelectTrigger data-testid="select-experience-sidebar">
            <SelectValue placeholder="All levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All levels</SelectItem>
            {experienceLevels.map((level) => (
              <SelectItem key={level.value} value={level.value}>
                {level.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-sm font-medium mb-3 block">Vessel Type</Label>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {VESSEL_TYPES.map((type) => (
            <div key={type} className="flex items-center gap-2">
              <Checkbox
                id={`sidebar-vessel-${type}`}
                checked={filters.vesselTypes.includes(type)}
                onCheckedChange={() => toggleArrayFilter("vesselTypes", type)}
              />
              <label htmlFor={`sidebar-vessel-${type}`} className="text-sm cursor-pointer">
                {type}
              </label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-sm font-medium mb-3 block">Position / Rank</Label>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {MARITIME_RANKS.map((rank) => (
            <div key={rank} className="flex items-center gap-2">
              <Checkbox
                id={`sidebar-rank-${rank}`}
                checked={filters.ranks.includes(rank)}
                onCheckedChange={() => toggleArrayFilter("ranks", rank)}
              />
              <label htmlFor={`sidebar-rank-${rank}`} className="text-sm cursor-pointer">
                {rank}
              </label>
            </div>
          ))}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <Button variant="outline" onClick={clearFilters} className="w-full" data-testid="button-clear-sidebar-filters">
          <X className="h-4 w-4 mr-2" />
          Clear all filters
        </Button>
      )}
    </div>
  );
}
