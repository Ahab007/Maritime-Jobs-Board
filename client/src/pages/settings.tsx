import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Bell, Mail, Upload, Building2, User as UserIcon, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { User, Company } from "@shared/schema";

export default function Settings() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const { data: company, isLoading: companyLoading } = useQuery<Company>({
    queryKey: ["/api/company"],
    enabled: isAuthenticated && user?.role === "employer",
  });

  const emailSettingsMutation = useMutation({
    mutationFn: async (settings: Partial<User>) => {
      return apiRequest("/api/settings/notifications", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({ title: "Settings saved", description: "Your notification preferences have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save settings.", variant: "destructive" });
    },
  });

  const logoUploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const uploadRes = await apiRequest("/api/objects/upload", { method: "POST" });
      const { uploadURL } = uploadRes;
      
      await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      
      const objectPath = new URL(uploadURL).pathname;
      return apiRequest("/api/company/logo", {
        method: "PUT",
        body: JSON.stringify({ logoUrl: objectPath }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company"] });
      setLogoFile(null);
      setLogoPreview(null);
      toast({ title: "Logo updated", description: "Your company logo has been updated successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to upload logo.", variant: "destructive" });
    },
  });

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setLogoPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleLogoUpload = () => {
    if (logoFile) {
      logoUploadMutation.mutate(logoFile);
    }
  };

  const handleNotificationToggle = (key: string, value: boolean) => {
    emailSettingsMutation.mutate({ [key]: value });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = "/api/login";
    return null;
  }

  const isEmployer = user?.role === "employer";

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="max-w-3xl mx-auto px-4">
          <h1 className="text-2xl font-bold" data-testid="text-settings-title">Settings</h1>
          <p className="text-muted-foreground">Manage your account preferences</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Email Notifications
            </CardTitle>
            <CardDescription>
              Choose which email notifications you'd like to receive
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="email-notifications">All Email Notifications</Label>
                <p className="text-sm text-muted-foreground">Master toggle for all emails</p>
              </div>
              <Switch
                id="email-notifications"
                checked={user?.emailNotifications ?? true}
                onCheckedChange={(checked) => handleNotificationToggle("emailNotifications", checked)}
                disabled={emailSettingsMutation.isPending}
                data-testid="switch-email-notifications"
              />
            </div>
            
            <Separator />
            
            {isEmployer ? (
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="new-applications">New Application Alerts</Label>
                  <p className="text-sm text-muted-foreground">Get notified when someone applies to your jobs</p>
                </div>
                <Switch
                  id="new-applications"
                  checked={user?.emailNewApplications ?? true}
                  onCheckedChange={(checked) => handleNotificationToggle("emailNewApplications", checked)}
                  disabled={emailSettingsMutation.isPending || !user?.emailNotifications}
                  data-testid="switch-new-applications"
                />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="application-updates">Application Status Updates</Label>
                    <p className="text-sm text-muted-foreground">Get notified when your application status changes</p>
                  </div>
                  <Switch
                    id="application-updates"
                    checked={user?.emailApplicationUpdates ?? true}
                    onCheckedChange={(checked) => handleNotificationToggle("emailApplicationUpdates", checked)}
                    disabled={emailSettingsMutation.isPending || !user?.emailNotifications}
                    data-testid="switch-application-updates"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="job-alerts">Job Alerts</Label>
                    <p className="text-sm text-muted-foreground">Get notified about new jobs matching your saved searches</p>
                  </div>
                  <Switch
                    id="job-alerts"
                    checked={user?.emailJobAlerts ?? true}
                    onCheckedChange={(checked) => handleNotificationToggle("emailJobAlerts", checked)}
                    disabled={emailSettingsMutation.isPending || !user?.emailNotifications}
                    data-testid="switch-job-alerts"
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {isEmployer && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Company Logo
              </CardTitle>
              <CardDescription>
                Update your company logo displayed on job listings
              </CardDescription>
            </CardHeader>
            <CardContent>
              {companyLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : !company ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">You need to create a company profile first.</p>
                  <Button asChild>
                    <a href="/employer/company/edit">Create Company Profile</a>
                  </Button>
                </div>
              ) : (
                <div className="flex items-start gap-6">
                  <div className="flex-shrink-0">
                    <Avatar className="h-24 w-24 rounded-md">
                      <AvatarImage 
                        src={logoPreview || company.logoUrl || undefined} 
                        className="object-cover"
                      />
                      <AvatarFallback className="rounded-md text-2xl">
                        {company.name?.charAt(0) || "C"}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="flex-1 space-y-4">
                    <div>
                      <Label htmlFor="logo-upload">Upload New Logo</Label>
                      <p className="text-sm text-muted-foreground mb-2">
                        Recommended: Square image, at least 200x200px
                      </p>
                      <Input
                        id="logo-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleLogoChange}
                        className="cursor-pointer"
                        data-testid="input-logo-upload"
                      />
                    </div>
                    {logoFile && (
                      <Button 
                        onClick={handleLogoUpload}
                        disabled={logoUploadMutation.isPending}
                        data-testid="button-upload-logo"
                      >
                        {logoUploadMutation.isPending ? (
                          "Uploading..."
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-2" />
                            Upload Logo
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserIcon className="h-5 w-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground text-sm">Name</Label>
                <p className="font-medium">{user?.firstName} {user?.lastName}</p>
              </div>
              <div>
                <Label className="text-muted-foreground text-sm">Email</Label>
                <p className="font-medium">{user?.email || "Not provided"}</p>
              </div>
              <div>
                <Label className="text-muted-foreground text-sm">Account Type</Label>
                <p className="font-medium capitalize">{user?.role}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
