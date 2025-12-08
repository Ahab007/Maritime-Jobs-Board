import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Bell, BellOff, Trash2, Search, Plus, MapPin, Ship, Clock, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { SavedSearch } from "@shared/schema";
import { VESSEL_TYPES } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

export default function SavedSearches() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [newSearchOpen, setNewSearchOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    searchQuery: "",
    vesselType: "",
    jobType: "",
    location: "",
    alertFrequency: "daily" as "daily" | "weekly" | "instant",
  });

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

  const { data: savedSearches, isLoading } = useQuery<SavedSearch[]>({
    queryKey: ["/api/saved-searches"],
    enabled: isAuthenticated,
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return apiRequest("POST", "/api/saved-searches", {
        name: data.name,
        searchQuery: data.searchQuery || undefined,
        vesselType: data.vesselType || undefined,
        jobType: data.jobType || undefined,
        location: data.location || undefined,
        alertFrequency: data.alertFrequency,
        alertsEnabled: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-searches"] });
      setNewSearchOpen(false);
      setFormData({
        name: "",
        searchQuery: "",
        vesselType: "",
        jobType: "",
        location: "",
        alertFrequency: "daily",
      });
      toast({ title: "Saved search created", description: "You'll receive job alerts based on your criteria." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create saved search", variant: "destructive" });
    },
  });

  const toggleAlertsMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("PATCH", `/api/saved-searches/${id}/toggle-alerts`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-searches"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to toggle alerts", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/saved-searches/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-searches"] });
      toast({ title: "Saved search deleted" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete saved search", variant: "destructive" });
    },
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

  const buildSearchUrl = (search: SavedSearch) => {
    const params = new URLSearchParams();
    if (search.searchQuery) params.set("search", search.searchQuery);
    if (search.vesselType) params.set("vessel", search.vesselType);
    if (search.location) params.set("location", search.location);
    const queryString = params.toString();
    return queryString ? `/jobs?${queryString}` : "/jobs";
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold mb-2" data-testid="text-saved-searches-title">
                Saved Searches
              </h1>
              <p className="text-muted-foreground">
                Manage your job alerts and saved search criteria
              </p>
            </div>
            <Dialog open={newSearchOpen} onOpenChange={setNewSearchOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-new-saved-search">
                  <Plus className="h-4 w-4 mr-2" />
                  New Search
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Saved Search</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Search Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g., Chief Engineer Positions"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      data-testid="input-search-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="searchQuery">Keywords</Label>
                    <Input
                      id="searchQuery"
                      placeholder="e.g., Chief Engineer, Navigation"
                      value={formData.searchQuery}
                      onChange={(e) => setFormData({ ...formData, searchQuery: e.target.value })}
                      data-testid="input-search-keywords"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vesselType">Vessel Type (Optional)</Label>
                    <Select
                      value={formData.vesselType || undefined}
                      onValueChange={(value) => setFormData({ ...formData, vesselType: value })}
                    >
                      <SelectTrigger data-testid="select-vessel-type">
                        <SelectValue placeholder="Any vessel type" />
                      </SelectTrigger>
                      <SelectContent>
                        {VESSEL_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="jobType">Job Type (Optional)</Label>
                    <Select
                      value={formData.jobType || undefined}
                      onValueChange={(value) => setFormData({ ...formData, jobType: value })}
                    >
                      <SelectTrigger data-testid="select-job-type">
                        <SelectValue placeholder="Any job type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full_time">Full Time</SelectItem>
                        <SelectItem value="contract">Contract</SelectItem>
                        <SelectItem value="temporary">Temporary</SelectItem>
                        <SelectItem value="part_time">Part Time</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      placeholder="e.g., Singapore, Rotterdam"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      data-testid="input-search-location"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="alertFrequency">Alert Frequency</Label>
                    <Select
                      value={formData.alertFrequency}
                      onValueChange={(value) => setFormData({ ...formData, alertFrequency: value as "daily" | "weekly" | "instant" })}
                    >
                      <SelectTrigger data-testid="select-alert-frequency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="instant">Instant</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <Button
                    onClick={() => createMutation.mutate(formData)}
                    disabled={!formData.name || createMutation.isPending}
                    data-testid="button-save-search"
                  >
                    {createMutation.isPending ? "Saving..." : "Save Search"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        ) : savedSearches?.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No saved searches yet</h3>
              <p className="text-muted-foreground text-center max-w-sm mb-4">
                Save your job search criteria to receive alerts when matching jobs are posted.
              </p>
              <Button onClick={() => setNewSearchOpen(true)} data-testid="button-create-first-search">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Search
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {savedSearches?.map((search) => (
              <Card key={search.id} data-testid={`card-saved-search-${search.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold" data-testid={`text-search-name-${search.id}`}>
                          {search.name}
                        </h3>
                        {search.alertsEnabled ? (
                          <Badge variant="secondary" className="text-xs">
                            <Bell className="h-3 w-3 mr-1" />
                            {search.alertFrequency === "instant" ? "Instant" : search.alertFrequency === "daily" ? "Daily" : "Weekly"} alerts
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs text-muted-foreground">
                            <BellOff className="h-3 w-3 mr-1" />
                            Alerts off
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {search.searchQuery && (
                          <Badge variant="outline">
                            <Search className="h-3 w-3 mr-1" />
                            {search.searchQuery}
                          </Badge>
                        )}
                        {search.vesselType && (
                          <Badge variant="outline">
                            <Ship className="h-3 w-3 mr-1" />
                            {search.vesselType}
                          </Badge>
                        )}
                        {search.location && (
                          <Badge variant="outline">
                            <MapPin className="h-3 w-3 mr-1" />
                            {search.location}
                          </Badge>
                        )}
                        {search.jobType && (
                          <Badge variant="outline">
                            {search.jobType.replace("_", " ")}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        <Clock className="h-3 w-3 inline mr-1" />
                        Created {search.createdAt ? formatDistanceToNow(new Date(search.createdAt), { addSuffix: true }) : "recently"}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <Label htmlFor={`alerts-${search.id}`} className="text-sm">Alerts</Label>
                        <Switch
                          id={`alerts-${search.id}`}
                          checked={search.alertsEnabled || false}
                          onCheckedChange={() => toggleAlertsMutation.mutate(search.id)}
                          data-testid={`switch-alerts-${search.id}`}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-4 border-t">
                    <Link href={buildSearchUrl(search)} asChild>
                      <Button variant="outline" size="sm" data-testid={`button-view-jobs-${search.id}`}>
                        View Jobs
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(search.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-search-${search.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg">How Job Alerts Work</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              When you create a saved search with alerts enabled, we'll notify you when new jobs matching your criteria are posted.
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li><strong>Instant:</strong> Get notified as soon as a matching job is posted</li>
              <li><strong>Daily:</strong> Receive a daily digest of new matching jobs</li>
              <li><strong>Weekly:</strong> Get a weekly summary of new opportunities</li>
            </ul>
            <p>
              Make sure email notifications are enabled in your <Link href="/settings" className="text-primary hover:underline">settings</Link>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
