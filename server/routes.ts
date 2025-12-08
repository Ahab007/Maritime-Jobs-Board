import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { ObjectStorageService, ObjectNotFoundError, ObjectStorageNotConfiguredError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { insertJobSchema, insertCompanySchema, insertJobSeekerProfileSchema, insertApplicationSchema } from "@shared/schema";
import { z } from "zod";
import { sendApplicationConfirmation, sendNewApplicationNotification, sendApplicationStatusUpdate, isEmailConfigured } from "./email";

const roleSchema = z.object({
  role: z.enum(["employer", "jobseeker"]),
});

async function getUserRole(userId: string): Promise<string | null> {
  const user = await storage.getUser(userId);
  return user?.role || null;
}

function requireRole(role: "employer" | "jobseeker") {
  return async (req: any, res: any, next: any) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      const userRole = await getUserRole(userId);
      if (userRole !== role) {
        return res.status(403).json({ message: "Access denied" });
      }
      next();
    } catch (error) {
      console.error("Error checking role:", error);
      res.status(500).json({ message: "Failed to verify role" });
    }
  };
}

const companyCreateSchema = insertCompanySchema.omit({ userId: true });
const companyUpdateSchema = companyCreateSchema.partial();

const jobCreateSchema = insertJobSchema.omit({ companyId: true });
const jobUpdateSchema = jobCreateSchema.partial();

const profileSchema = insertJobSeekerProfileSchema.omit({ userId: true });

const applicationCreateSchema = z.object({
  jobId: z.string(),
  coverLetter: z.string().optional(),
  cvUrl: z.string().optional(),
  cvFileName: z.string().optional(),
});

const applicationStatusSchema = z.object({
  status: z.enum(["submitted", "reviewed", "shortlisted", "interviewed", "offered", "rejected", "withdrawn"]),
  notes: z.string().optional(),
});

const savedJobSchema = z.object({
  jobId: z.string(),
});

const cvUpdateSchema = z.object({
  cvUrl: z.string(),
  cvFileName: z.string(),
});

const userCvCreateSchema = z.object({
  title: z.string().min(1, "Title is required"),
  cvUrl: z.string().min(1, "CV URL is required"),
  cvFileName: z.string().min(1, "CV filename is required"),
});

const userCvUpdateSchema = z.object({
  title: z.string().min(1, "Title is required"),
});

const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean().optional(),
  emailApplicationUpdates: z.boolean().optional(),
  emailJobAlerts: z.boolean().optional(),
  emailNewApplications: z.boolean().optional(),
});

const savedSearchCreateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  searchQuery: z.string().optional(),
  vesselType: z.string().optional(),
  jobType: z.string().optional(),
  location: z.string().optional(),
  alertsEnabled: z.boolean().optional(),
  alertFrequency: z.enum(["daily", "weekly", "instant"]).optional(),
});

const savedSearchUpdateSchema = savedSearchCreateSchema.partial();

const logoUpdateSchema = z.object({
  logoUrl: z.string(),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/auth/role", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = roleSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid role", errors: parsed.error.flatten() });
      }
      const user = await storage.updateUserRole(userId, parsed.data.role);
      res.json(user);
    } catch (error) {
      console.error("Error updating role:", error);
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  // Profile routes
  app.get("/api/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getJobSeekerProfile(userId);
      res.json(profile || null);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.put("/api/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = profileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid profile data", errors: parsed.error.flatten() });
      }
      const profileData = { ...parsed.data, userId };
      const profile = await storage.upsertJobSeekerProfile(profileData);
      res.json(profile);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Company routes
  app.get("/api/company", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      res.json(company || null);
    } catch (error) {
      console.error("Error fetching company:", error);
      res.status(500).json({ message: "Failed to fetch company" });
    }
  });

  app.post("/api/company", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getCompanyByUserId(userId);
      if (existing) {
        return res.status(400).json({ message: "Company already exists" });
      }
      const parsed = companyCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid company data", errors: parsed.error.flatten() });
      }
      const companyData = { ...parsed.data, userId };
      const company = await storage.createCompany(companyData);
      res.json(company);
    } catch (error) {
      console.error("Error creating company:", error);
      res.status(500).json({ message: "Failed to create company" });
    }
  });

  app.put("/api/company", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getCompanyByUserId(userId);
      if (!existing) {
        return res.status(404).json({ message: "Company not found" });
      }
      const parsed = companyUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid company data", errors: parsed.error.flatten() });
      }
      const company = await storage.updateCompany(existing.id, parsed.data);
      res.json(company);
    } catch (error) {
      console.error("Error updating company:", error);
      res.status(500).json({ message: "Failed to update company" });
    }
  });

  app.get("/api/companies", async (req, res) => {
    try {
      const companies = await storage.getAllCompanies();
      res.json(companies);
    } catch (error) {
      console.error("Error fetching companies:", error);
      res.status(500).json({ message: "Failed to fetch companies" });
    }
  });

  app.get("/api/companies/:id", async (req, res) => {
    try {
      const company = await storage.getCompanyById(req.params.id);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      console.error("Error fetching company:", error);
      res.status(500).json({ message: "Failed to fetch company" });
    }
  });

  // Jobs routes
  app.get("/api/jobs", async (req, res) => {
    try {
      const filters = {
        search: req.query.search as string | undefined,
        vesselType: req.query.vesselType as string | undefined,
        jobType: req.query.jobType as string | undefined,
        location: req.query.location as string | undefined,
      };
      const jobs = await storage.getAllJobs(filters);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  app.get("/api/jobs/:id", async (req, res) => {
    try {
      const job = await storage.getJobById(req.params.id);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }
      res.json(job);
    } catch (error) {
      console.error("Error fetching job:", error);
      res.status(500).json({ message: "Failed to fetch job" });
    }
  });

  app.post("/api/jobs", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.status(400).json({ message: "You must create a company first" });
      }
      const parsed = jobCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid job data", errors: parsed.error.flatten() });
      }
      const jobData = { ...parsed.data, companyId: company.id };
      const job = await storage.createJob(jobData);
      res.json(job);
    } catch (error) {
      console.error("Error creating job:", error);
      res.status(500).json({ message: "Failed to create job" });
    }
  });

  app.put("/api/jobs/:id", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const existingJob = await storage.getJobById(req.params.id);
      if (!existingJob || existingJob.companyId !== company.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const parsed = jobUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid job data", errors: parsed.error.flatten() });
      }
      const job = await storage.updateJob(req.params.id, parsed.data);
      res.json(job);
    } catch (error) {
      console.error("Error updating job:", error);
      res.status(500).json({ message: "Failed to update job" });
    }
  });

  app.delete("/api/jobs/:id", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const existingJob = await storage.getJobById(req.params.id);
      if (!existingJob || existingJob.companyId !== company.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      await storage.deleteJob(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting job:", error);
      res.status(500).json({ message: "Failed to delete job" });
    }
  });

  app.patch("/api/jobs/:id/featured", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const existingJob = await storage.getJobById(req.params.id);
      if (!existingJob || existingJob.companyId !== company.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const job = await storage.updateJob(req.params.id, { isFeatured: !existingJob.isFeatured });
      res.json(job);
    } catch (error) {
      console.error("Error toggling featured status:", error);
      res.status(500).json({ message: "Failed to toggle featured status" });
    }
  });

  // Employer routes
  app.get("/api/employer/jobs", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.json([]);
      }
      const jobs = await storage.getJobsByCompanyId(company.id);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching employer jobs:", error);
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  app.get("/api/employer/applications", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.json([]);
      }
      const applications = await storage.getApplicationsByCompanyId(company.id);
      res.json(applications);
    } catch (error) {
      console.error("Error fetching employer applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  app.get("/api/employer/applications/recent", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.json([]);
      }
      const applications = await storage.getApplicationsByCompanyId(company.id);
      res.json(applications.slice(0, 5));
    } catch (error) {
      console.error("Error fetching recent applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  app.get("/api/employer/analytics", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.json({ totalViews: 0, totalApplications: 0, jobAnalytics: [], viewsByDay: [], applicationsByDay: [] });
      }
      const analytics = await storage.getAnalyticsByCompanyId(company.id);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.post("/api/jobs/:id/view", async (req, res) => {
    try {
      const jobId = req.params.id;
      const userId = (req as any).user?.claims?.sub;
      await storage.recordJobView(jobId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error recording job view:", error);
      res.status(500).json({ message: "Failed to record view" });
    }
  });

  // Application routes
  app.get("/api/applications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const applications = await storage.getApplicationsByUserId(userId);
      res.json(applications);
    } catch (error) {
      console.error("Error fetching applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  app.post("/api/applications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = applicationCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid application data", errors: parsed.error.flatten() });
      }
      const { jobId, coverLetter, cvUrl, cvFileName } = parsed.data;
      
      const existing = await storage.getApplicationByUserAndJob(userId, jobId);
      if (existing) {
        return res.status(400).json({ message: "You have already applied to this job" });
      }
      
      const application = await storage.createApplication({
        userId,
        jobId,
        coverLetter,
        cvUrl,
        cvFileName,
      });

      // Send email notifications (non-blocking)
      (async () => {
        try {
          const applicant = await storage.getUser(userId);
          const job = await storage.getJobById(jobId);
          if (!applicant || !job) return;
          
          const company = await storage.getCompanyById(job.companyId);
          if (!company) return;
          
          const employer = await storage.getUser(company.userId);
          const profile = await storage.getJobSeekerProfile(userId);

          // Send confirmation to applicant if they have notifications enabled (default true if undefined)
          const applicantNotifs = applicant.emailNotifications !== false;
          const applicantAppUpdates = applicant.emailApplicationUpdates !== false;
          if (applicantNotifs && applicantAppUpdates && applicant.email) {
            const applicantName = [applicant.firstName, applicant.lastName].filter(Boolean).join(" ") || "Applicant";
            await sendApplicationConfirmation(applicant.email, applicantName, job.title, company.name);
          }

          // Send notification to employer if they have notifications enabled (default true if undefined)
          if (employer && employer.email) {
            const employerNotifs = employer.emailNotifications !== false;
            const employerNewApps = employer.emailNewApplications !== false;
            if (employerNotifs && employerNewApps) {
              const applicantName = [applicant.firstName, applicant.lastName].filter(Boolean).join(" ") || "Applicant";
              await sendNewApplicationNotification(employer.email, applicantName, job.title, profile?.title || undefined);
            }
          }
        } catch (emailError) {
          console.error("Error sending application emails:", emailError);
        }
      })();

      res.json(application);
    } catch (error) {
      console.error("Error creating application:", error);
      res.status(500).json({ message: "Failed to create application" });
    }
  });

  app.patch("/api/applications/:id/status", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const parsed = applicationStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid status data", errors: parsed.error.flatten() });
      }
      const { status, notes } = parsed.data;
      const application = await storage.updateApplicationStatus(req.params.id, status, notes);
      
      if (!application) {
        return res.status(404).json({ message: "Application not found" });
      }

      // Send status update email to applicant (non-blocking)
      (async () => {
        try {
          const applicant = await storage.getUser(application.userId);
          const job = await storage.getJobById(application.jobId);

          if (applicant && job && applicant.email) {
            const applicantNotifs = applicant.emailNotifications !== false;
            const applicantAppUpdates = applicant.emailApplicationUpdates !== false;
            if (applicantNotifs && applicantAppUpdates) {
              const applicantName = [applicant.firstName, applicant.lastName].filter(Boolean).join(" ") || "Applicant";
              await sendApplicationStatusUpdate(applicant.email, applicantName, job.title, company.name, status);
            }
          }
        } catch (emailError) {
          console.error("Error sending status update email:", emailError);
        }
      })();

      res.json(application);
    } catch (error) {
      console.error("Error updating application:", error);
      res.status(500).json({ message: "Failed to update application" });
    }
  });

  // Saved jobs routes
  app.get("/api/saved-jobs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const savedJobs = await storage.getSavedJobsByUserId(userId);
      res.json(savedJobs);
    } catch (error) {
      console.error("Error fetching saved jobs:", error);
      res.status(500).json({ message: "Failed to fetch saved jobs" });
    }
  });

  app.post("/api/saved-jobs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = savedJobSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
      }
      const { jobId } = parsed.data;
      const exists = await storage.isSavedJob(userId, jobId);
      if (exists) {
        return res.status(400).json({ message: "Job already saved" });
      }
      const savedJob = await storage.createSavedJob({ userId, jobId });
      res.json(savedJob);
    } catch (error) {
      console.error("Error saving job:", error);
      res.status(500).json({ message: "Failed to save job" });
    }
  });

  app.delete("/api/saved-jobs/:jobId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteSavedJob(userId, req.params.jobId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing saved job:", error);
      res.status(500).json({ message: "Failed to remove saved job" });
    }
  });

  app.get("/api/saved-jobs/check/:jobId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const isSaved = await storage.isSavedJob(userId, req.params.jobId);
      res.json({ isSaved });
    } catch (error) {
      console.error("Error checking saved job:", error);
      res.status(500).json({ message: "Failed to check saved job" });
    }
  });

  // Settings routes
  app.put("/api/settings/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = notificationSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid settings", errors: parsed.error.flatten() });
      }
      const user = await storage.updateUserNotificationSettings(userId, parsed.data);
      res.json(user);
    } catch (error) {
      console.error("Error updating notification settings:", error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  app.put("/api/company/logo", isAuthenticated, requireRole("employer"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const company = await storage.getCompanyByUserId(userId);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      const parsed = logoUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid logo data", errors: parsed.error.flatten() });
      }
      const updatedCompany = await storage.updateCompany(company.id, { logoUrl: parsed.data.logoUrl });
      res.json(updatedCompany);
    } catch (error) {
      console.error("Error updating company logo:", error);
      res.status(500).json({ message: "Failed to update logo" });
    }
  });

  app.get("/api/email/status", isAuthenticated, async (req, res) => {
    res.json({ configured: isEmailConfigured() });
  });

  // Object storage routes
  app.post("/api/objects/upload", isAuthenticated, async (req: any, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      if (error instanceof ObjectStorageNotConfiguredError) {
        return res.status(503).json({ message: "File storage is not currently available. Please try again later." });
      }
      res.status(500).json({ message: "Failed to get upload URL" });
    }
  });

  app.put("/api/profile/cv", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = cvUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid CV data", errors: parsed.error.flatten() });
      }
      const { cvUrl, cvFileName } = parsed.data;
      
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(cvUrl, {
        owner: userId,
        visibility: "private",
      });
      
      const profile = await storage.updateProfileCv(userId, objectPath, cvFileName);
      res.json(profile);
    } catch (error) {
      console.error("Error updating CV:", error);
      if (error instanceof ObjectStorageNotConfiguredError) {
        return res.status(503).json({ message: "File storage is not currently available. Please try again later." });
      }
      res.status(500).json({ message: "Failed to update CV" });
    }
  });

  app.get("/objects/:objectPath(*)", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      if (error instanceof ObjectStorageNotConfiguredError) {
        return res.status(503).json({ message: "File storage is not currently available" });
      }
      return res.sendStatus(500);
    }
  });

  app.get("/public-objects/:filePath(*)", async (req, res) => {
    try {
      const filePath = req.params.filePath;
      const objectStorageService = new ObjectStorageService();
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error fetching public object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // Multi-CV routes
  app.get("/api/cvs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cvs = await storage.getCvsByUserId(userId);
      res.json(cvs);
    } catch (error) {
      console.error("Error fetching CVs:", error);
      res.status(500).json({ message: "Failed to fetch CVs" });
    }
  });

  app.post("/api/cvs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = userCvCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid CV data", errors: parsed.error.flatten() });
      }
      const { title, cvUrl, cvFileName } = parsed.data;

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(cvUrl, {
        owner: userId,
        visibility: "private",
      });

      const cv = await storage.createCv({
        userId,
        title,
        cvUrl: objectPath,
        cvFileName,
      });
      res.json(cv);
    } catch (error) {
      console.error("Error creating CV:", error);
      if (error instanceof ObjectStorageNotConfiguredError) {
        return res.status(503).json({ message: "File storage is not currently available. Please try again later." });
      }
      res.status(500).json({ message: "Failed to create CV" });
    }
  });

  app.put("/api/cvs/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cvId = req.params.id;

      const existingCv = await storage.getCvById(cvId);
      if (!existingCv || existingCv.userId !== userId) {
        return res.status(404).json({ message: "CV not found" });
      }

      const parsed = userCvUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid CV data", errors: parsed.error.flatten() });
      }

      const cv = await storage.updateCv(cvId, { title: parsed.data.title });
      res.json(cv);
    } catch (error) {
      console.error("Error updating CV:", error);
      res.status(500).json({ message: "Failed to update CV" });
    }
  });

  app.delete("/api/cvs/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cvId = req.params.id;

      const existingCv = await storage.getCvById(cvId);
      if (!existingCv || existingCv.userId !== userId) {
        return res.status(404).json({ message: "CV not found" });
      }

      await storage.deleteCv(cvId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting CV:", error);
      res.status(500).json({ message: "Failed to delete CV" });
    }
  });

  app.post("/api/cvs/:id/default", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cvId = req.params.id;

      const existingCv = await storage.getCvById(cvId);
      if (!existingCv || existingCv.userId !== userId) {
        return res.status(404).json({ message: "CV not found" });
      }

      const cv = await storage.setDefaultCv(userId, cvId);
      res.json(cv);
    } catch (error) {
      console.error("Error setting default CV:", error);
      res.status(500).json({ message: "Failed to set default CV" });
    }
  });

  // Saved searches routes
  app.get("/api/saved-searches", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const searches = await storage.getSavedSearchesByUserId(userId);
      res.json(searches);
    } catch (error) {
      console.error("Error fetching saved searches:", error);
      res.status(500).json({ message: "Failed to fetch saved searches" });
    }
  });

  app.post("/api/saved-searches", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = savedSearchCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid search data", errors: parsed.error.flatten() });
      }
      const search = await storage.createSavedSearch({
        ...parsed.data,
        userId,
      });
      res.json(search);
    } catch (error) {
      console.error("Error creating saved search:", error);
      res.status(500).json({ message: "Failed to create saved search" });
    }
  });

  app.put("/api/saved-searches/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const searchId = req.params.id;

      const existingSearch = await storage.getSavedSearchById(searchId);
      if (!existingSearch || existingSearch.userId !== userId) {
        return res.status(404).json({ message: "Saved search not found" });
      }

      const parsed = savedSearchUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid search data", errors: parsed.error.flatten() });
      }

      const search = await storage.updateSavedSearch(searchId, parsed.data);
      res.json(search);
    } catch (error) {
      console.error("Error updating saved search:", error);
      res.status(500).json({ message: "Failed to update saved search" });
    }
  });

  app.delete("/api/saved-searches/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const searchId = req.params.id;

      const existingSearch = await storage.getSavedSearchById(searchId);
      if (!existingSearch || existingSearch.userId !== userId) {
        return res.status(404).json({ message: "Saved search not found" });
      }

      await storage.deleteSavedSearch(searchId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting saved search:", error);
      res.status(500).json({ message: "Failed to delete saved search" });
    }
  });

  app.patch("/api/saved-searches/:id/toggle-alerts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const searchId = req.params.id;

      const existingSearch = await storage.getSavedSearchById(searchId);
      if (!existingSearch || existingSearch.userId !== userId) {
        return res.status(404).json({ message: "Saved search not found" });
      }

      const search = await storage.updateSavedSearch(searchId, {
        alertsEnabled: !existingSearch.alertsEnabled,
      });
      res.json(search);
    } catch (error) {
      console.error("Error toggling alerts:", error);
      res.status(500).json({ message: "Failed to toggle alerts" });
    }
  });

  // Messaging routes
  const conversationCreateSchema = z.object({
    participantId: z.string(),
  });

  const messageCreateSchema = z.object({
    content: z.string().min(1, "Message cannot be empty"),
  });

  app.get("/api/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversations = await storage.getConversationsByUserId(userId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.post("/api/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = conversationCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
      }
      const { participantId } = parsed.data;
      
      if (participantId === userId) {
        return res.status(400).json({ message: "Cannot start a conversation with yourself" });
      }
      
      const conversation = await storage.getOrCreateConversation(userId, participantId);
      res.json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ message: "Failed to create conversation" });
    }
  });

  app.get("/api/conversations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      const conversation = await storage.getConversationById(conversationId);
      
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      if (conversation.participantOneId !== userId && conversation.participantTwoId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      res.json(conversation);
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  app.get("/api/conversations/:id/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      const conversation = await storage.getConversationById(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      if (conversation.participantOneId !== userId && conversation.participantTwoId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const messages = await storage.getMessagesByConversationId(conversationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/conversations/:id/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      const conversation = await storage.getConversationById(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      if (conversation.participantOneId !== userId && conversation.participantTwoId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const parsed = messageCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid message", errors: parsed.error.flatten() });
      }
      
      const message = await storage.createMessage({
        conversationId,
        senderId: userId,
        content: parsed.data.content,
      });
      
      res.json(message);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  app.patch("/api/conversations/:id/read", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversationId = req.params.id;
      
      const conversation = await storage.getConversationById(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      if (conversation.participantOneId !== userId && conversation.participantTwoId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      await storage.markConversationMessagesAsRead(conversationId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking messages as read:", error);
      res.status(500).json({ message: "Failed to mark messages as read" });
    }
  });

  app.get("/api/messages/unread-count", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const count = await storage.getUnreadMessageCount(userId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ message: "Failed to fetch unread count" });
    }
  });

  return httpServer;
}
