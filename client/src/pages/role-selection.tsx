import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Anchor, Briefcase, User, ArrowRight, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

type UserRole = "employer" | "jobseeker";

export default function RoleSelection() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const selectRole = useMutation({
    mutationFn: async (role: UserRole) => {
      const response = await apiRequest("POST", "/api/auth/role", { role });
      return response.json();
    },
    onSuccess: (_, role) => {
      toast({
        title: "Welcome aboard!",
        description: role === "employer" 
          ? "Your employer account is ready. Let's set up your company profile."
          : "Your job seeker account is ready. Complete your profile to get started.",
      });
      navigate(role === "employer" ? "/employer/dashboard" : "/dashboard");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to set up your account. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleContinue = () => {
    if (selectedRole) {
      selectRole.mutate(selectedRole);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Anchor className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold mb-2" data-testid="text-role-selection-title">
            Welcome to SeaNews Jobs
          </h1>
          <p className="text-muted-foreground">
            How would you like to use the platform?
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card
            className={`cursor-pointer transition-all ${
              selectedRole === "jobseeker"
                ? "border-primary ring-2 ring-primary/20"
                : "hover-elevate"
            }`}
            onClick={() => setSelectedRole("jobseeker")}
            data-testid="card-role-jobseeker"
          >
            <CardHeader className="text-center pb-2">
              <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <User className="h-7 w-7 text-primary" />
              </div>
              <CardTitle>I'm Looking for Work</CardTitle>
              <CardDescription>
                Find maritime jobs and apply to positions
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Browse and search maritime job listings
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Create your professional profile
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Upload your CV and certifications
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Apply to jobs and track applications
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card
            className={`cursor-pointer transition-all ${
              selectedRole === "employer"
                ? "border-primary ring-2 ring-primary/20"
                : "hover-elevate"
            }`}
            onClick={() => setSelectedRole("employer")}
            data-testid="card-role-employer"
          >
            <CardHeader className="text-center pb-2">
              <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <Briefcase className="h-7 w-7 text-primary" />
              </div>
              <CardTitle>I'm Hiring</CardTitle>
              <CardDescription>
                Post jobs and find maritime professionals
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Create your company profile
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Post job listings for maritime positions
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Receive and manage applications
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-0.5">•</span>
                  Connect with qualified seafarers
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="text-center">
          <Button
            size="lg"
            disabled={!selectedRole || selectRole.isPending}
            onClick={handleContinue}
            data-testid="button-continue-role"
          >
            {selectRole.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Setting up...
              </>
            ) : (
              <>
                Continue
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground mt-4">
            You can change your role later in your account settings
          </p>
        </div>
      </div>
    </div>
  );
}
