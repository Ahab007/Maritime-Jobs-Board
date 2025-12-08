import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  User,
  FileText,
  Upload,
  Save,
  ArrowLeft,
  Ship,
  Award,
  MapPin,
  Briefcase,
  DollarSign,
  Phone,
  Calendar,
  Loader2,
  Star,
  Trash2,
  Plus,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  VESSEL_TYPES,
  MARITIME_RANKS,
  CERTIFICATIONS,
  insertJobSeekerProfileSchema,
  type JobSeekerProfile,
  type UserCv,
} from "@shared/schema";

const profileFormSchema = insertJobSeekerProfileSchema.extend({
  experienceYears: z.coerce.number().min(0).max(50).optional().nullable(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function Profile() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedVesselTypes, setSelectedVesselTypes] = useState<string[]>([]);
  const [selectedCertifications, setSelectedCertifications] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvTitle, setCvTitle] = useState("");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "Please log in to access your profile.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: profile, isLoading: profileLoading } = useQuery<JobSeekerProfile>({
    queryKey: ["/api/profile"],
    enabled: isAuthenticated,
  });

  const { data: userCvs = [], isLoading: cvsLoading } = useQuery<UserCv[]>({
    queryKey: ["/api/cvs"],
    enabled: isAuthenticated,
  });

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      userId: "",
      title: "",
      summary: "",
      experienceYears: null,
      currentRank: "",
      desiredRank: "",
      availability: "",
      expectedSalary: "",
      phone: "",
      vesselTypes: [],
      certifications: [],
      preferredLocations: [],
    },
  });

  useEffect(() => {
    if (profile) {
      form.reset({
        userId: profile.userId,
        title: profile.title || "",
        summary: profile.summary || "",
        experienceYears: profile.experienceYears,
        currentRank: profile.currentRank || "",
        desiredRank: profile.desiredRank || "",
        availability: profile.availability || "",
        expectedSalary: profile.expectedSalary || "",
        phone: profile.phone || "",
        vesselTypes: profile.vesselTypes || [],
        certifications: profile.certifications || [],
        preferredLocations: profile.preferredLocations || [],
      });
      setSelectedVesselTypes(profile.vesselTypes || []);
      setSelectedCertifications(profile.certifications || []);
      setSelectedLocations(profile.preferredLocations || []);
    }
  }, [profile, form]);

  const updateProfile = useMutation({
    mutationFn: async (data: ProfileFormValues) => {
      const response = await apiRequest("PUT", "/api/profile", {
        ...data,
        vesselTypes: selectedVesselTypes,
        certifications: selectedCertifications,
        preferredLocations: selectedLocations,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({
        title: "Profile Updated",
        description: "Your profile has been saved successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const uploadCv = useMutation({
    mutationFn: async ({ file, title }: { file: File; title: string }) => {
      const uploadUrlRes = await apiRequest("POST", "/api/objects/upload");
      const { uploadURL } = await uploadUrlRes.json();
      
      const uploadRes = await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      if (!uploadRes.ok) throw new Error("Failed to upload file");
      
      const cvUrl = uploadRes.url.split("?")[0];
      
      const response = await apiRequest("POST", "/api/cvs", {
        title,
        cvUrl,
        cvFileName: file.name,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cvs"] });
      setCvFile(null);
      setCvTitle("");
      toast({
        title: "CV Uploaded",
        description: "Your CV has been uploaded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to upload CV. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteCv = useMutation({
    mutationFn: async (cvId: string) => {
      const response = await apiRequest("DELETE", `/api/cvs/${cvId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cvs"] });
      toast({
        title: "CV Deleted",
        description: "Your CV has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete CV. Please try again.",
        variant: "destructive",
      });
    },
  });

  const setDefaultCv = useMutation({
    mutationFn: async (cvId: string) => {
      const response = await apiRequest("POST", `/api/cvs/${cvId}/default`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cvs"] });
      toast({
        title: "Default CV Updated",
        description: "This CV will be used by default for applications.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to set default CV. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProfileFormValues) => {
    updateProfile.mutate(data);
  };

  const handleCvUpload = () => {
    if (cvFile && cvTitle.trim()) {
      uploadCv.mutate({ file: cvFile, title: cvTitle.trim() });
    } else if (cvFile && !cvTitle.trim()) {
      toast({
        title: "Title Required",
        description: "Please enter a title for your CV.",
        variant: "destructive",
      });
    }
  };

  const toggleSelection = (
    item: string,
    selected: string[],
    setSelected: (items: string[]) => void
  ) => {
    if (selected.includes(item)) {
      setSelected(selected.filter((i) => i !== item));
    } else {
      setSelected([...selected, item]);
    }
  };

  const addLocation = (location: string) => {
    if (location && !selectedLocations.includes(location)) {
      setSelectedLocations([...selectedLocations, location]);
    }
  };

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Link href="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-4">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold" data-testid="text-profile-title">
            My Profile
          </h1>
          <p className="text-muted-foreground">
            Complete your profile to increase your visibility to employers
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Basic Information
                </CardTitle>
                <CardDescription>
                  Your professional headline and summary
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Professional Title</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Chief Engineer with 15 years experience"
                          {...field}
                          value={field.value || ""}
                          data-testid="input-profile-title"
                        />
                      </FormControl>
                      <FormDescription>
                        A brief headline describing your role and experience
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="summary"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Professional Summary</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe your maritime experience, skills, and career objectives..."
                          className="min-h-32"
                          {...field}
                          value={field.value || ""}
                          data-testid="input-profile-summary"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="+1 234 567 8900"
                              className="pl-10"
                              {...field}
                              value={field.value || ""}
                              data-testid="input-profile-phone"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="availability"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Availability</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-availability">
                              <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                              <SelectValue placeholder="Select availability" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="immediately">Immediately</SelectItem>
                            <SelectItem value="within_1_month">Within 1 Month</SelectItem>
                            <SelectItem value="within_3_months">Within 3 Months</SelectItem>
                            <SelectItem value="negotiable">Negotiable</SelectItem>
                          </SelectContent>
                        </Select>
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
                  <Briefcase className="h-5 w-5" />
                  Experience & Position
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="experienceYears"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Years of Experience</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            max="50"
                            {...field}
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                            data-testid="input-experience-years"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="currentRank"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Rank</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-current-rank">
                              <SelectValue placeholder="Select rank" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {MARITIME_RANKS.map((rank) => (
                              <SelectItem key={rank} value={rank}>
                                {rank}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="desiredRank"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Desired Rank</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-desired-rank">
                              <SelectValue placeholder="Select rank" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {MARITIME_RANKS.map((rank) => (
                              <SelectItem key={rank} value={rank}>
                                {rank}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="expectedSalary"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Expected Salary</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="e.g., $8,000 - $10,000 per month"
                            className="pl-10"
                            {...field}
                            value={field.value || ""}
                            data-testid="input-expected-salary"
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ship className="h-5 w-5" />
                  Vessel Types
                </CardTitle>
                <CardDescription>
                  Select the types of vessels you have experience with or are interested in
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {VESSEL_TYPES.map((type) => (
                    <Badge
                      key={type}
                      variant={selectedVesselTypes.includes(type) ? "default" : "outline"}
                      className="cursor-pointer toggle-elevate"
                      onClick={() => toggleSelection(type, selectedVesselTypes, setSelectedVesselTypes)}
                      data-testid={`badge-vessel-${type.toLowerCase().replace(" ", "-")}`}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Certifications
                </CardTitle>
                <CardDescription>
                  Select your maritime certifications and qualifications
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {CERTIFICATIONS.map((cert) => (
                    <Badge
                      key={cert}
                      variant={selectedCertifications.includes(cert) ? "default" : "outline"}
                      className="cursor-pointer toggle-elevate"
                      onClick={() => toggleSelection(cert, selectedCertifications, setSelectedCertifications)}
                      data-testid={`badge-cert-${cert.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      {cert}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Preferred Locations
                </CardTitle>
                <CardDescription>
                  Add regions or ports where you prefer to work
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a location (e.g., Singapore, Rotterdam)"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addLocation((e.target as HTMLInputElement).value);
                        (e.target as HTMLInputElement).value = "";
                      }
                    }}
                    data-testid="input-add-location"
                  />
                </div>
                {selectedLocations.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedLocations.map((location) => (
                      <Badge
                        key={location}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => setSelectedLocations(selectedLocations.filter((l) => l !== location))}
                      >
                        {location} ×
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  CV / Resume
                </CardTitle>
                <CardDescription>
                  Manage multiple CVs for different job applications (PDF, DOC, or DOCX up to 5MB)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {cvsLoading ? (
                  <div className="flex items-center justify-center p-4">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : userCvs.length > 0 ? (
                  <div className="space-y-2">
                    {userCvs.map((cv) => (
                      <div
                        key={cv.id}
                        className="flex items-center gap-3 p-3 bg-muted/50 rounded-md"
                        data-testid={`cv-item-${cv.id}`}
                      >
                        <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium truncate">{cv.title}</p>
                            {cv.isDefault && (
                              <Badge variant="secondary" className="flex-shrink-0">
                                <Star className="h-3 w-3 mr-1" />
                                Default
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground truncate">{cv.cvFileName}</p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button type="button" variant="ghost" size="sm" asChild>
                            <a
                              href={cv.cvUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`link-view-cv-${cv.id}`}
                            >
                              View
                            </a>
                          </Button>
                          {!cv.isDefault && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setDefaultCv.mutate(cv.id)}
                              disabled={setDefaultCv.isPending}
                              title="Set as default"
                              data-testid={`button-set-default-cv-${cv.id}`}
                            >
                              <Star className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteCv.mutate(cv.id)}
                            disabled={deleteCv.isPending}
                            title="Delete CV"
                            data-testid={`button-delete-cv-${cv.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No CVs uploaded yet. Add your first CV below.
                  </p>
                )}

                <div className="border-t pt-4 space-y-3">
                  <p className="text-sm font-medium">Upload New CV</p>
                  <Input
                    placeholder="CV title (e.g., Technical CV, Management Resume)"
                    value={cvTitle}
                    onChange={(e) => setCvTitle(e.target.value)}
                    data-testid="input-cv-title"
                  />
                  <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      id="cv-upload"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setCvFile(file);
                      }}
                      data-testid="input-cv-upload"
                    />
                    <label htmlFor="cv-upload" className="cursor-pointer">
                      <Button type="button" variant="outline" asChild>
                        <span>
                          {cvFile ? cvFile.name : "Choose File"}
                        </span>
                      </Button>
                    </label>
                    <p className="text-xs text-muted-foreground mt-2">
                      PDF, DOC, or DOCX up to 5MB
                    </p>
                  </div>

                  {cvFile && (
                    <Button
                      type="button"
                      onClick={handleCvUpload}
                      disabled={uploadCv.isPending || !cvTitle.trim()}
                      className="w-full"
                      data-testid="button-upload-cv"
                    >
                      {uploadCv.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          Add CV
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-4">
              <Link href="/dashboard">
                <Button type="button" variant="outline" data-testid="button-cancel">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={updateProfile.isPending} data-testid="button-save-profile">
                {updateProfile.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Profile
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
