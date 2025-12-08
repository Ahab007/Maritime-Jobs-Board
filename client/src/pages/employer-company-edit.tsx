import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  ArrowLeft,
  Building2,
  Globe,
  MapPin,
  Mail,
  Phone,
  Calendar,
  Ship,
  Upload,
  Loader2,
  Save,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { VESSEL_TYPES, insertCompanySchema, type Company } from "@shared/schema";

const companyFormSchema = insertCompanySchema.extend({
  fleetSize: z.coerce.number().min(0).optional().nullable(),
  foundedYear: z.coerce.number().min(1800).max(new Date().getFullYear()).optional().nullable(),
});

type CompanyFormValues = z.infer<typeof companyFormSchema>;

export default function EmployerCompanyEdit() {
  const [, navigate] = useLocation();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedVesselTypes, setSelectedVesselTypes] = useState<string[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "Please log in to manage your company.",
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

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      userId: "",
      name: "",
      description: "",
      logoUrl: "",
      bannerUrl: "",
      website: "",
      location: "",
      fleetSize: null,
      foundedYear: null,
      contactEmail: "",
      contactPhone: "",
      vesselTypes: [],
    },
  });

  useEffect(() => {
    if (company) {
      form.reset({
        userId: company.userId,
        name: company.name,
        description: company.description || "",
        logoUrl: company.logoUrl || "",
        bannerUrl: company.bannerUrl || "",
        website: company.website || "",
        location: company.location || "",
        fleetSize: company.fleetSize,
        foundedYear: company.foundedYear,
        contactEmail: company.contactEmail || "",
        contactPhone: company.contactPhone || "",
        vesselTypes: company.vesselTypes || [],
      });
      setSelectedVesselTypes(company.vesselTypes || []);
      if (company.logoUrl) {
        setLogoPreview(company.logoUrl);
      }
    }
  }, [company, form]);

  const saveCompany = useMutation({
    mutationFn: async (data: CompanyFormValues) => {
      const method = company ? "PUT" : "POST";
      const response = await apiRequest(method, "/api/company", {
        ...data,
        vesselTypes: selectedVesselTypes,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company"] });
      toast({
        title: "Company Saved",
        description: "Your company profile has been updated.",
      });
      navigate("/employer/dashboard");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save company. Please try again.",
        variant: "destructive",
      });
    },
  });

  const uploadLogo = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("logo", file);
      const response = await fetch("/api/company/logo", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to upload logo");
      return response.json();
    },
    onSuccess: (data) => {
      form.setValue("logoUrl", data.logoUrl);
      setLogoPreview(data.logoUrl);
      queryClient.invalidateQueries({ queryKey: ["/api/company"] });
      setLogoFile(null);
      toast({
        title: "Logo Uploaded",
        description: "Your company logo has been uploaded.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to upload logo. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CompanyFormValues) => {
    saveCompany.mutate(data);
  };

  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoUpload = () => {
    if (logoFile) {
      uploadLogo.mutate(logoFile);
    }
  };

  const toggleVesselType = (type: string) => {
    if (selectedVesselTypes.includes(type)) {
      setSelectedVesselTypes(selectedVesselTypes.filter((t) => t !== type));
    } else {
      setSelectedVesselTypes([...selectedVesselTypes, type]);
    }
  };

  if (authLoading || companyLoading) {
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
        <div className="max-w-4xl mx-auto px-4">
          <Link
            href="/employer/dashboard"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold" data-testid="text-company-edit-title">
            {company ? "Edit Company Profile" : "Set Up Your Company"}
          </h1>
          <p className="text-muted-foreground">
            {company
              ? "Update your company information"
              : "Create your company profile to start posting jobs"}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Company Logo
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-6">
                  <Avatar className="h-24 w-24 rounded-md">
                    <AvatarImage
                      src={logoPreview || undefined}
                      className="object-cover rounded-md"
                    />
                    <AvatarFallback className="rounded-md text-2xl">
                      {form.watch("name")?.charAt(0) || "C"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      id="logo-upload"
                      onChange={handleLogoSelect}
                      data-testid="input-logo-upload"
                    />
                    <label htmlFor="logo-upload">
                      <Button type="button" variant="outline" asChild>
                        <span>
                          <Upload className="h-4 w-4 mr-2" />
                          {logoFile ? "Change Image" : "Upload Logo"}
                        </span>
                      </Button>
                    </label>
                    {logoFile && (
                      <Button
                        type="button"
                        className="ml-2"
                        onClick={handleLogoUpload}
                        disabled={uploadLogo.isPending}
                        data-testid="button-upload-logo"
                      >
                        {uploadLogo.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Save Logo"
                        )}
                      </Button>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      Recommended: 200x200px, PNG or JPG
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Maritime Shipping Ltd"
                          {...field}
                          data-testid="input-company-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Tell potential candidates about your company, its history, values, and what makes it a great place to work..."
                          className="min-h-32"
                          {...field}
                          value={field.value || ""}
                          data-testid="input-company-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="https://www.example.com"
                              className="pl-10"
                              {...field}
                              value={field.value || ""}
                              data-testid="input-company-website"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Headquarters Location</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="e.g., Singapore"
                              className="pl-10"
                              {...field}
                              value={field.value || ""}
                              data-testid="input-company-location"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="foundedYear"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Founded Year</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="number"
                              placeholder="e.g., 1995"
                              className="pl-10"
                              {...field}
                              value={field.value ?? ""}
                              onChange={(e) =>
                                field.onChange(e.target.value ? parseInt(e.target.value) : null)
                              }
                              data-testid="input-founded-year"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="fleetSize"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fleet Size</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Ship className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="number"
                              placeholder="Number of vessels"
                              className="pl-10"
                              {...field}
                              value={field.value ?? ""}
                              onChange={(e) =>
                                field.onChange(e.target.value ? parseInt(e.target.value) : null)
                              }
                              data-testid="input-fleet-size"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Contact Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="contactEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Email</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="email"
                              placeholder="hr@company.com"
                              className="pl-10"
                              {...field}
                              value={field.value || ""}
                              data-testid="input-contact-email"
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          This email will be used for application notifications
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contactPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Phone</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="+1 234 567 8900"
                              className="pl-10"
                              {...field}
                              value={field.value || ""}
                              data-testid="input-contact-phone"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ship className="h-5 w-5" />
                  Vessel Types
                </CardTitle>
                <CardDescription>
                  Select the types of vessels your company operates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {VESSEL_TYPES.map((type) => (
                    <Badge
                      key={type}
                      variant={selectedVesselTypes.includes(type) ? "default" : "outline"}
                      className="cursor-pointer toggle-elevate"
                      onClick={() => toggleVesselType(type)}
                      data-testid={`badge-vessel-${type.toLowerCase().replace(" ", "-")}`}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-4">
              <Link href="/employer/dashboard">
                <Button type="button" variant="outline" data-testid="button-cancel">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={saveCompany.isPending} data-testid="button-save-company">
                {saveCompany.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Company
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
