import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import Landing from "@/pages/landing";
import Jobs from "@/pages/jobs";
import JobDetail from "@/pages/job-detail";
import Companies from "@/pages/companies";
import CompanyDetail from "@/pages/company-detail";
import Dashboard from "@/pages/dashboard";
import Profile from "@/pages/profile";
import RoleSelection from "@/pages/role-selection";
import EmployerDashboard from "@/pages/employer-dashboard";
import EmployerJobForm from "@/pages/employer-job-form";
import EmployerApplications from "@/pages/employer-applications";
import EmployerCompanyEdit from "@/pages/employer-company-edit";
import Settings from "@/pages/settings";
import SavedSearches from "@/pages/saved-searches";
import EmployerAnalytics from "@/pages/employer-analytics";
import Messages from "@/pages/messages";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/jobs" component={Jobs} />
      <Route path="/jobs/:id" component={JobDetail} />
      <Route path="/companies" component={Companies} />
      <Route path="/companies/:id" component={CompanyDetail} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/profile" component={Profile} />
      <Route path="/saved-searches" component={SavedSearches} />
      <Route path="/role-selection" component={RoleSelection} />
      <Route path="/employer/dashboard" component={EmployerDashboard} />
      <Route path="/employer/jobs/new" component={EmployerJobForm} />
      <Route path="/employer/jobs/:id/edit" component={EmployerJobForm} />
      <Route path="/employer/applications" component={EmployerApplications} />
      <Route path="/employer/company/edit" component={EmployerCompanyEdit} />
      <Route path="/employer/analytics" component={EmployerAnalytics} />
      <Route path="/settings" component={Settings} />
      <Route path="/messages" component={Messages} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="seanews-ui-theme">
        <TooltipProvider>
          <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1">
              <Router />
            </main>
            <Footer />
          </div>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
