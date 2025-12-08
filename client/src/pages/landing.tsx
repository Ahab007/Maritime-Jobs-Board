import { Link, useLocation } from "wouter";
import { Search, Ship, Anchor, Globe, Users, Briefcase, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useState } from "react";
import { VESSEL_TYPES } from "@shared/schema";

export default function Landing() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setLocation(`/jobs?search=${encodeURIComponent(searchQuery)}`);
  };

  const featuredVesselTypes = VESSEL_TYPES.slice(0, 8);

  const stats = [
    { value: "500+", label: "Active Jobs", icon: Briefcase },
    { value: "200+", label: "Companies", icon: Ship },
    { value: "50+", label: "Countries", icon: Globe },
    { value: "10K+", label: "Seafarers", icon: Users },
  ];

  const howItWorks = [
    {
      step: "1",
      title: "Create Your Profile",
      description: "Sign up and build your maritime career profile with certifications and experience.",
    },
    {
      step: "2",
      title: "Browse Opportunities",
      description: "Search through hundreds of jobs from top shipping companies worldwide.",
    },
    {
      step: "3",
      title: "Apply & Get Hired",
      description: "Submit applications directly and get connected with employers.",
    },
  ];

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-primary/5 py-20 md:py-32">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgwLDAsMCwwLjAzKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-50" />
        
        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Anchor className="h-4 w-4" />
              The #1 Maritime Jobs Platform
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight" data-testid="text-hero-title">
              Find Your Next
              <span className="text-primary block">Maritime Career</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto" data-testid="text-hero-subtitle">
              Connect with top shipping companies worldwide. Browse thousands of seafarer positions from Captain to Cadet.
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Job title, position, or company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 h-12 text-base"
                  data-testid="input-hero-search"
                />
              </div>
              <Button type="submit" size="lg" className="h-12" data-testid="button-hero-search">
                Search Jobs
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm text-muted-foreground">
              <span>Popular:</span>
              <Link href="/jobs?rank=Captain" className="hover:text-primary transition-colors">Captain</Link>
              <span>&middot;</span>
              <Link href="/jobs?rank=Chief+Engineer" className="hover:text-primary transition-colors">Chief Engineer</Link>
              <span>&middot;</span>
              <Link href="/jobs?vessel=Tanker" className="hover:text-primary transition-colors">Tanker Jobs</Link>
              <span>&middot;</span>
              <Link href="/jobs?vessel=Cruise+Ship" className="hover:text-primary transition-colors">Cruise Ship</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 border-b bg-card">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <stat.icon className="h-8 w-8 mx-auto mb-3 text-primary" />
                <div className="text-3xl font-bold" data-testid={`text-stat-${stat.label.toLowerCase().replace(" ", "-")}`}>
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Browse by Vessel Type</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Find jobs matching your experience and specialization
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {featuredVesselTypes.map((type) => (
              <Link key={type} href={`/jobs?vessel=${encodeURIComponent(type)}`}>
                <Card className="hover-elevate transition-all cursor-pointer h-full">
                  <CardContent className="p-6 text-center">
                    <Ship className="h-10 w-10 mx-auto mb-3 text-primary" />
                    <h3 className="font-semibold">{type}</h3>
                    <p className="text-sm text-muted-foreground mt-1">View jobs</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          <div className="text-center mt-8">
            <Link href="/jobs">
              <Button variant="outline" data-testid="button-view-all-jobs">
                View All Jobs
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-card">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Get started in minutes and land your dream maritime job
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {howItWorks.map((item) => (
              <div key={item.step} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary text-primary-foreground font-bold text-lg mb-4">
                  {item.step}
                </div>
                <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <a href="/api/login">
              <Button size="lg" data-testid="button-get-started-cta">
                Get Started - It's Free
              </Button>
            </a>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold mb-4">For Employers</h2>
              <p className="text-muted-foreground mb-6">
                Find qualified maritime professionals for your fleet. Post jobs, manage applications, and hire the best talent in the industry.
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <ChevronRight className="h-4 w-4 text-primary" />
                  </div>
                  <span>Access thousands of qualified seafarers</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <ChevronRight className="h-4 w-4 text-primary" />
                  </div>
                  <span>Easy application management dashboard</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <ChevronRight className="h-4 w-4 text-primary" />
                  </div>
                  <span>Featured job listings for maximum visibility</span>
                </li>
              </ul>
              <a href="/api/login">
                <Button data-testid="button-post-job-cta">
                  Post a Job
                </Button>
              </a>
            </div>

            <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-8">
              <div className="bg-card rounded-lg shadow-lg p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Ship className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold">Chief Engineer</h4>
                    <p className="text-sm text-muted-foreground">Pacific Shipping Co.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="text-xs bg-secondary px-2 py-1 rounded">Tanker</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">Full Time</span>
                  <span className="text-xs bg-secondary px-2 py-1 rounded">Singapore</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  45 applicants in the first week
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
