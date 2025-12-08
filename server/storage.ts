import {
  users,
  companies,
  jobSeekerProfiles,
  jobs,
  applications,
  savedJobs,
  userCvs,
  savedSearches,
  jobViews,
  conversations,
  messages,
  type User,
  type UpsertUser,
  type Company,
  type InsertCompany,
  type JobSeekerProfile,
  type InsertJobSeekerProfile,
  type Job,
  type InsertJob,
  type Application,
  type InsertApplication,
  type SavedJob,
  type InsertSavedJob,
  type UserCv,
  type InsertUserCv,
  type SavedSearch,
  type InsertSavedSearch,
  type JobWithCompany,
  type ApplicationWithJob,
  type ApplicationWithUser,
  type AnalyticsData,
  type JobView,
  type Conversation,
  type InsertConversation,
  type Message,
  type InsertMessage,
  type ConversationWithParticipant,
  type MessageWithSender,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, ilike, or, inArray, sql, isNull, ne } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserRole(id: string, role: "employer" | "jobseeker"): Promise<User | undefined>;
  updateUserNotificationSettings(id: string, settings: { emailNotifications?: boolean; emailApplicationUpdates?: boolean; emailJobAlerts?: boolean; emailNewApplications?: boolean }): Promise<User | undefined>;

  getJobSeekerProfile(userId: string): Promise<JobSeekerProfile | undefined>;
  upsertJobSeekerProfile(profile: InsertJobSeekerProfile): Promise<JobSeekerProfile>;
  updateProfileCv(userId: string, cvUrl: string, cvFileName: string): Promise<JobSeekerProfile | undefined>;

  getCompanyByUserId(userId: string): Promise<Company | undefined>;
  getCompanyById(id: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, company: Partial<InsertCompany>): Promise<Company | undefined>;
  getAllCompanies(): Promise<Company[]>;

  getAllJobs(filters?: { search?: string; vesselType?: string; jobType?: string; location?: string }): Promise<JobWithCompany[]>;
  getJobById(id: string): Promise<JobWithCompany | undefined>;
  getJobsByCompanyId(companyId: string): Promise<Job[]>;
  createJob(job: InsertJob): Promise<Job>;
  updateJob(id: string, job: Partial<InsertJob>): Promise<Job | undefined>;
  deleteJob(id: string): Promise<boolean>;

  getApplicationsByUserId(userId: string): Promise<ApplicationWithJob[]>;
  getApplicationsByJobId(jobId: string): Promise<ApplicationWithUser[]>;
  getApplicationsByCompanyId(companyId: string): Promise<ApplicationWithUser[]>;
  createApplication(application: InsertApplication): Promise<Application>;
  updateApplicationStatus(id: string, status: string, notes?: string): Promise<Application | undefined>;
  getApplicationByUserAndJob(userId: string, jobId: string): Promise<Application | undefined>;

  getSavedJobsByUserId(userId: string): Promise<JobWithCompany[]>;
  createSavedJob(savedJob: InsertSavedJob): Promise<SavedJob>;
  deleteSavedJob(userId: string, jobId: string): Promise<boolean>;
  isSavedJob(userId: string, jobId: string): Promise<boolean>;

  getCvsByUserId(userId: string): Promise<UserCv[]>;
  getCvById(id: string): Promise<UserCv | undefined>;
  createCv(cv: InsertUserCv): Promise<UserCv>;
  updateCv(id: string, cv: Partial<InsertUserCv>): Promise<UserCv | undefined>;
  deleteCv(id: string): Promise<boolean>;
  setDefaultCv(userId: string, cvId: string): Promise<UserCv | undefined>;
  getDefaultCv(userId: string): Promise<UserCv | undefined>;

  getSavedSearchesByUserId(userId: string): Promise<SavedSearch[]>;
  getSavedSearchById(id: string): Promise<SavedSearch | undefined>;
  createSavedSearch(search: InsertSavedSearch): Promise<SavedSearch>;
  updateSavedSearch(id: string, search: Partial<InsertSavedSearch>): Promise<SavedSearch | undefined>;
  deleteSavedSearch(id: string): Promise<boolean>;
  updateSavedSearchLastAlert(id: string): Promise<SavedSearch | undefined>;
  getSavedSearchesWithAlerts(): Promise<(SavedSearch & { user: User })[]>;

  recordJobView(jobId: string, viewerUserId?: string): Promise<JobView>;
  getAnalyticsByCompanyId(companyId: string): Promise<AnalyticsData>;

  getConversationsByUserId(userId: string): Promise<ConversationWithParticipant[]>;
  getConversationById(id: string): Promise<Conversation | undefined>;
  getOrCreateConversation(userOneId: string, userTwoId: string): Promise<Conversation>;
  getMessagesByConversationId(conversationId: string): Promise<MessageWithSender[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: string): Promise<Message | undefined>;
  markConversationMessagesAsRead(conversationId: string, userId: string): Promise<void>;
  getUnreadMessageCount(userId: string): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserRole(id: string, role: "employer" | "jobseeker"): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserNotificationSettings(id: string, settings: { emailNotifications?: boolean; emailApplicationUpdates?: boolean; emailJobAlerts?: boolean; emailNewApplications?: boolean }): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...settings, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getJobSeekerProfile(userId: string): Promise<JobSeekerProfile | undefined> {
    const [profile] = await db
      .select()
      .from(jobSeekerProfiles)
      .where(eq(jobSeekerProfiles.userId, userId));
    return profile;
  }

  async upsertJobSeekerProfile(profileData: InsertJobSeekerProfile): Promise<JobSeekerProfile> {
    const existing = await this.getJobSeekerProfile(profileData.userId);
    if (existing) {
      const [profile] = await db
        .update(jobSeekerProfiles)
        .set({ ...profileData, updatedAt: new Date() })
        .where(eq(jobSeekerProfiles.userId, profileData.userId))
        .returning();
      return profile;
    }
    const [profile] = await db
      .insert(jobSeekerProfiles)
      .values(profileData)
      .returning();
    return profile;
  }

  async updateProfileCv(userId: string, cvUrl: string, cvFileName: string): Promise<JobSeekerProfile | undefined> {
    const existing = await this.getJobSeekerProfile(userId);
    if (existing) {
      const [profile] = await db
        .update(jobSeekerProfiles)
        .set({ cvUrl, cvFileName, updatedAt: new Date() })
        .where(eq(jobSeekerProfiles.userId, userId))
        .returning();
      return profile;
    }
    const [profile] = await db
      .insert(jobSeekerProfiles)
      .values({ userId, cvUrl, cvFileName })
      .returning();
    return profile;
  }

  async getCompanyByUserId(userId: string): Promise<Company | undefined> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.userId, userId));
    return company;
  }

  async getCompanyById(id: string): Promise<Company | undefined> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, id));
    return company;
  }

  async createCompany(companyData: InsertCompany): Promise<Company> {
    const [company] = await db
      .insert(companies)
      .values(companyData)
      .returning();
    return company;
  }

  async updateCompany(id: string, companyData: Partial<InsertCompany>): Promise<Company | undefined> {
    const [company] = await db
      .update(companies)
      .set({ ...companyData, updatedAt: new Date() })
      .where(eq(companies.id, id))
      .returning();
    return company;
  }

  async getAllCompanies(): Promise<Company[]> {
    return db.select().from(companies).orderBy(desc(companies.createdAt));
  }

  async getAllJobs(filters?: { search?: string; vesselType?: string; jobType?: string; location?: string }): Promise<JobWithCompany[]> {
    let query = db
      .select({
        id: jobs.id,
        companyId: jobs.companyId,
        title: jobs.title,
        description: jobs.description,
        requirements: jobs.requirements,
        responsibilities: jobs.responsibilities,
        vesselType: jobs.vesselType,
        rank: jobs.rank,
        location: jobs.location,
        jobType: jobs.jobType,
        experienceLevel: jobs.experienceLevel,
        salaryMin: jobs.salaryMin,
        salaryMax: jobs.salaryMax,
        salaryCurrency: jobs.salaryCurrency,
        certifications: jobs.certifications,
        benefits: jobs.benefits,
        isActive: jobs.isActive,
        isFeatured: jobs.isFeatured,
        applicationDeadline: jobs.applicationDeadline,
        createdAt: jobs.createdAt,
        updatedAt: jobs.updatedAt,
        company: companies,
      })
      .from(jobs)
      .innerJoin(companies, eq(jobs.companyId, companies.id))
      .where(eq(jobs.isActive, true))
      .orderBy(desc(jobs.isFeatured), desc(jobs.createdAt));

    const results = await query;
    
    let filteredResults = results;
    
    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      filteredResults = filteredResults.filter(job => 
        job.title.toLowerCase().includes(searchLower) ||
        job.description.toLowerCase().includes(searchLower) ||
        job.company.name.toLowerCase().includes(searchLower)
      );
    }
    
    if (filters?.vesselType) {
      filteredResults = filteredResults.filter(job => job.vesselType === filters.vesselType);
    }
    
    if (filters?.jobType) {
      filteredResults = filteredResults.filter(job => job.jobType === filters.jobType);
    }
    
    if (filters?.location) {
      const locationLower = filters.location.toLowerCase();
      filteredResults = filteredResults.filter(job => 
        job.location?.toLowerCase().includes(locationLower)
      );
    }

    return filteredResults as JobWithCompany[];
  }

  async getJobById(id: string): Promise<JobWithCompany | undefined> {
    const [result] = await db
      .select({
        id: jobs.id,
        companyId: jobs.companyId,
        title: jobs.title,
        description: jobs.description,
        requirements: jobs.requirements,
        responsibilities: jobs.responsibilities,
        vesselType: jobs.vesselType,
        rank: jobs.rank,
        location: jobs.location,
        jobType: jobs.jobType,
        experienceLevel: jobs.experienceLevel,
        salaryMin: jobs.salaryMin,
        salaryMax: jobs.salaryMax,
        salaryCurrency: jobs.salaryCurrency,
        certifications: jobs.certifications,
        benefits: jobs.benefits,
        isActive: jobs.isActive,
        isFeatured: jobs.isFeatured,
        applicationDeadline: jobs.applicationDeadline,
        createdAt: jobs.createdAt,
        updatedAt: jobs.updatedAt,
        company: companies,
      })
      .from(jobs)
      .innerJoin(companies, eq(jobs.companyId, companies.id))
      .where(eq(jobs.id, id));

    return result as JobWithCompany | undefined;
  }

  async getJobsByCompanyId(companyId: string): Promise<Job[]> {
    return db
      .select()
      .from(jobs)
      .where(eq(jobs.companyId, companyId))
      .orderBy(desc(jobs.createdAt));
  }

  async createJob(jobData: InsertJob): Promise<Job> {
    const [job] = await db.insert(jobs).values(jobData).returning();
    return job;
  }

  async updateJob(id: string, jobData: Partial<InsertJob>): Promise<Job | undefined> {
    const [job] = await db
      .update(jobs)
      .set({ ...jobData, updatedAt: new Date() })
      .where(eq(jobs.id, id))
      .returning();
    return job;
  }

  async deleteJob(id: string): Promise<boolean> {
    const result = await db.delete(jobs).where(eq(jobs.id, id));
    return true;
  }

  async getApplicationsByUserId(userId: string): Promise<ApplicationWithJob[]> {
    const results = await db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        userId: applications.userId,
        coverLetter: applications.coverLetter,
        cvUrl: applications.cvUrl,
        cvFileName: applications.cvFileName,
        status: applications.status,
        notes: applications.notes,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
        job: {
          id: jobs.id,
          companyId: jobs.companyId,
          title: jobs.title,
          description: jobs.description,
          requirements: jobs.requirements,
          responsibilities: jobs.responsibilities,
          vesselType: jobs.vesselType,
          rank: jobs.rank,
          location: jobs.location,
          jobType: jobs.jobType,
          experienceLevel: jobs.experienceLevel,
          salaryMin: jobs.salaryMin,
          salaryMax: jobs.salaryMax,
          salaryCurrency: jobs.salaryCurrency,
          certifications: jobs.certifications,
          benefits: jobs.benefits,
          isActive: jobs.isActive,
          isFeatured: jobs.isFeatured,
          applicationDeadline: jobs.applicationDeadline,
          createdAt: jobs.createdAt,
          updatedAt: jobs.updatedAt,
          company: companies,
        },
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .innerJoin(companies, eq(jobs.companyId, companies.id))
      .where(eq(applications.userId, userId))
      .orderBy(desc(applications.createdAt));

    return results as ApplicationWithJob[];
  }

  async getApplicationsByJobId(jobId: string): Promise<ApplicationWithUser[]> {
    const results = await db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        userId: applications.userId,
        coverLetter: applications.coverLetter,
        cvUrl: applications.cvUrl,
        cvFileName: applications.cvFileName,
        status: applications.status,
        notes: applications.notes,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
        user: users,
      })
      .from(applications)
      .innerJoin(users, eq(applications.userId, users.id))
      .where(eq(applications.jobId, jobId))
      .orderBy(desc(applications.createdAt));

    const applicationsWithProfiles = await Promise.all(
      results.map(async (app) => {
        const [profile] = await db
          .select()
          .from(jobSeekerProfiles)
          .where(eq(jobSeekerProfiles.userId, app.userId));
        return { ...app, jobSeekerProfile: profile };
      })
    );

    return applicationsWithProfiles as ApplicationWithUser[];
  }

  async getApplicationsByCompanyId(companyId: string): Promise<ApplicationWithUser[]> {
    const companyJobs = await db
      .select({ id: jobs.id })
      .from(jobs)
      .where(eq(jobs.companyId, companyId));

    if (companyJobs.length === 0) return [];

    const jobIds = companyJobs.map((j) => j.id);

    const results = await db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        userId: applications.userId,
        coverLetter: applications.coverLetter,
        cvUrl: applications.cvUrl,
        cvFileName: applications.cvFileName,
        status: applications.status,
        notes: applications.notes,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
        user: users,
        job: jobs,
      })
      .from(applications)
      .innerJoin(users, eq(applications.userId, users.id))
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(sql`${applications.jobId} IN ${jobIds}`)
      .orderBy(desc(applications.createdAt));

    const applicationsWithProfiles = await Promise.all(
      results.map(async (app) => {
        const [profile] = await db
          .select()
          .from(jobSeekerProfiles)
          .where(eq(jobSeekerProfiles.userId, app.userId));
        return { ...app, jobSeekerProfile: profile };
      })
    );

    return applicationsWithProfiles as ApplicationWithUser[];
  }

  async createApplication(applicationData: InsertApplication): Promise<Application> {
    const [application] = await db
      .insert(applications)
      .values(applicationData)
      .returning();
    return application;
  }

  async updateApplicationStatus(id: string, status: string, notes?: string): Promise<Application | undefined> {
    const updateData: any = { status, updatedAt: new Date() };
    if (notes !== undefined) {
      updateData.notes = notes;
    }
    const [application] = await db
      .update(applications)
      .set(updateData)
      .where(eq(applications.id, id))
      .returning();
    return application;
  }

  async getApplicationByUserAndJob(userId: string, jobId: string): Promise<Application | undefined> {
    const [application] = await db
      .select()
      .from(applications)
      .where(and(eq(applications.userId, userId), eq(applications.jobId, jobId)));
    return application;
  }

  async getSavedJobsByUserId(userId: string): Promise<JobWithCompany[]> {
    const results = await db
      .select({
        id: jobs.id,
        companyId: jobs.companyId,
        title: jobs.title,
        description: jobs.description,
        requirements: jobs.requirements,
        responsibilities: jobs.responsibilities,
        vesselType: jobs.vesselType,
        rank: jobs.rank,
        location: jobs.location,
        jobType: jobs.jobType,
        experienceLevel: jobs.experienceLevel,
        salaryMin: jobs.salaryMin,
        salaryMax: jobs.salaryMax,
        salaryCurrency: jobs.salaryCurrency,
        certifications: jobs.certifications,
        benefits: jobs.benefits,
        isActive: jobs.isActive,
        isFeatured: jobs.isFeatured,
        applicationDeadline: jobs.applicationDeadline,
        createdAt: jobs.createdAt,
        updatedAt: jobs.updatedAt,
        company: companies,
      })
      .from(savedJobs)
      .innerJoin(jobs, eq(savedJobs.jobId, jobs.id))
      .innerJoin(companies, eq(jobs.companyId, companies.id))
      .where(eq(savedJobs.userId, userId))
      .orderBy(desc(savedJobs.createdAt));

    return results as JobWithCompany[];
  }

  async createSavedJob(savedJobData: InsertSavedJob): Promise<SavedJob> {
    const [savedJob] = await db
      .insert(savedJobs)
      .values(savedJobData)
      .returning();
    return savedJob;
  }

  async deleteSavedJob(userId: string, jobId: string): Promise<boolean> {
    await db
      .delete(savedJobs)
      .where(and(eq(savedJobs.userId, userId), eq(savedJobs.jobId, jobId)));
    return true;
  }

  async isSavedJob(userId: string, jobId: string): Promise<boolean> {
    const [result] = await db
      .select()
      .from(savedJobs)
      .where(and(eq(savedJobs.userId, userId), eq(savedJobs.jobId, jobId)));
    return !!result;
  }

  async getCvsByUserId(userId: string): Promise<UserCv[]> {
    return db
      .select()
      .from(userCvs)
      .where(eq(userCvs.userId, userId))
      .orderBy(desc(userCvs.createdAt));
  }

  async getCvById(id: string): Promise<UserCv | undefined> {
    const [cv] = await db.select().from(userCvs).where(eq(userCvs.id, id));
    return cv;
  }

  async createCv(cvData: InsertUserCv): Promise<UserCv> {
    const existingCvs = await this.getCvsByUserId(cvData.userId);
    const isFirstCv = existingCvs.length === 0;
    const [cv] = await db
      .insert(userCvs)
      .values({ ...cvData, isDefault: isFirstCv ? true : cvData.isDefault })
      .returning();
    return cv;
  }

  async updateCv(id: string, cvData: Partial<InsertUserCv>): Promise<UserCv | undefined> {
    const [cv] = await db
      .update(userCvs)
      .set(cvData)
      .where(eq(userCvs.id, id))
      .returning();
    return cv;
  }

  async deleteCv(id: string): Promise<boolean> {
    const cv = await this.getCvById(id);
    if (!cv) return false;
    
    await db.delete(userCvs).where(eq(userCvs.id, id));
    
    if (cv.isDefault) {
      const remainingCvs = await this.getCvsByUserId(cv.userId);
      if (remainingCvs.length > 0) {
        await db
          .update(userCvs)
          .set({ isDefault: true })
          .where(eq(userCvs.id, remainingCvs[0].id));
      }
    }
    return true;
  }

  async setDefaultCv(userId: string, cvId: string): Promise<UserCv | undefined> {
    await db
      .update(userCvs)
      .set({ isDefault: false })
      .where(eq(userCvs.userId, userId));
    
    const [cv] = await db
      .update(userCvs)
      .set({ isDefault: true })
      .where(and(eq(userCvs.id, cvId), eq(userCvs.userId, userId)))
      .returning();
    return cv;
  }

  async getDefaultCv(userId: string): Promise<UserCv | undefined> {
    const [cv] = await db
      .select()
      .from(userCvs)
      .where(and(eq(userCvs.userId, userId), eq(userCvs.isDefault, true)));
    return cv;
  }

  async getSavedSearchesByUserId(userId: string): Promise<SavedSearch[]> {
    return db
      .select()
      .from(savedSearches)
      .where(eq(savedSearches.userId, userId))
      .orderBy(desc(savedSearches.createdAt));
  }

  async getSavedSearchById(id: string): Promise<SavedSearch | undefined> {
    const [search] = await db
      .select()
      .from(savedSearches)
      .where(eq(savedSearches.id, id));
    return search;
  }

  async createSavedSearch(searchData: InsertSavedSearch): Promise<SavedSearch> {
    const [search] = await db
      .insert(savedSearches)
      .values(searchData)
      .returning();
    return search;
  }

  async updateSavedSearch(id: string, searchData: Partial<InsertSavedSearch>): Promise<SavedSearch | undefined> {
    const [search] = await db
      .update(savedSearches)
      .set(searchData)
      .where(eq(savedSearches.id, id))
      .returning();
    return search;
  }

  async deleteSavedSearch(id: string): Promise<boolean> {
    await db.delete(savedSearches).where(eq(savedSearches.id, id));
    return true;
  }

  async updateSavedSearchLastAlert(id: string): Promise<SavedSearch | undefined> {
    const [search] = await db
      .update(savedSearches)
      .set({ lastAlertSent: new Date() })
      .where(eq(savedSearches.id, id))
      .returning();
    return search;
  }

  async getSavedSearchesWithAlerts(): Promise<(SavedSearch & { user: User })[]> {
    const results = await db
      .select({
        id: savedSearches.id,
        userId: savedSearches.userId,
        name: savedSearches.name,
        searchQuery: savedSearches.searchQuery,
        vesselType: savedSearches.vesselType,
        jobType: savedSearches.jobType,
        location: savedSearches.location,
        alertsEnabled: savedSearches.alertsEnabled,
        alertFrequency: savedSearches.alertFrequency,
        lastAlertSent: savedSearches.lastAlertSent,
        createdAt: savedSearches.createdAt,
        user: users,
      })
      .from(savedSearches)
      .innerJoin(users, eq(savedSearches.userId, users.id))
      .where(eq(savedSearches.alertsEnabled, true));
    return results as (SavedSearch & { user: User })[];
  }

  async recordJobView(jobId: string, viewerUserId?: string): Promise<JobView> {
    const [view] = await db
      .insert(jobViews)
      .values({ jobId, viewerUserId: viewerUserId || null })
      .returning();
    return view;
  }

  async getAnalyticsByCompanyId(companyId: string): Promise<AnalyticsData> {
    const companyJobs = await db
      .select({ id: jobs.id, title: jobs.title })
      .from(jobs)
      .where(eq(jobs.companyId, companyId));

    if (companyJobs.length === 0) {
      return {
        totalViews: 0,
        totalApplications: 0,
        jobAnalytics: [],
        viewsByDay: [],
        applicationsByDay: [],
      };
    }

    const jobIds = companyJobs.map((j) => j.id);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const allViews = await db
      .select()
      .from(jobViews)
      .where(inArray(jobViews.jobId, jobIds));

    const allApplications = await db
      .select()
      .from(applications)
      .where(inArray(applications.jobId, jobIds));

    const jobAnalytics = companyJobs.map((job) => {
      const jobViewCount = allViews.filter((v) => v.jobId === job.id).length;
      const jobAppCount = allApplications.filter((a) => a.jobId === job.id).length;
      return {
        jobId: job.id,
        jobTitle: job.title,
        views: jobViewCount,
        applications: jobAppCount,
        conversionRate: jobViewCount > 0 ? (jobAppCount / jobViewCount) * 100 : 0,
      };
    });

    const viewsByDayMap: Record<string, number> = {};
    const applicationsByDayMap: Record<string, number> = {};

    allViews.forEach((view) => {
      if (view.viewedAt && view.viewedAt >= thirtyDaysAgo) {
        const dateKey = view.viewedAt.toISOString().split("T")[0];
        viewsByDayMap[dateKey] = (viewsByDayMap[dateKey] || 0) + 1;
      }
    });

    allApplications.forEach((app) => {
      if (app.createdAt && app.createdAt >= thirtyDaysAgo) {
        const dateKey = app.createdAt.toISOString().split("T")[0];
        applicationsByDayMap[dateKey] = (applicationsByDayMap[dateKey] || 0) + 1;
      }
    });

    const viewsByDay = Object.entries(viewsByDayMap)
      .map(([date, views]) => ({ date, views }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const applicationsByDay = Object.entries(applicationsByDayMap)
      .map(([date, applications]) => ({ date, applications }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalViews: allViews.length,
      totalApplications: allApplications.length,
      jobAnalytics,
      viewsByDay,
      applicationsByDay,
    };
  }

  async getConversationsByUserId(userId: string): Promise<ConversationWithParticipant[]> {
    const allConversations = await db
      .select()
      .from(conversations)
      .where(
        or(
          eq(conversations.participantOneId, userId),
          eq(conversations.participantTwoId, userId)
        )
      )
      .orderBy(desc(conversations.updatedAt));

    const result: ConversationWithParticipant[] = [];

    for (const conv of allConversations) {
      const otherUserId = conv.participantOneId === userId ? conv.participantTwoId : conv.participantOneId;
      const [otherUser] = await db.select().from(users).where(eq(users.id, otherUserId));
      
      if (!otherUser) continue;

      const [lastMessage] = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, conv.id))
        .orderBy(desc(messages.sentAt))
        .limit(1);

      const unreadMessages = await db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conv.id),
            ne(messages.senderId, userId),
            isNull(messages.readAt)
          )
        );

      result.push({
        ...conv,
        otherParticipant: otherUser,
        lastMessage: lastMessage || undefined,
        unreadCount: unreadMessages.length,
      });
    }

    return result;
  }

  async getConversationById(id: string): Promise<Conversation | undefined> {
    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id));
    return conversation;
  }

  async getOrCreateConversation(userOneId: string, userTwoId: string): Promise<Conversation> {
    const existing = await db
      .select()
      .from(conversations)
      .where(
        or(
          and(
            eq(conversations.participantOneId, userOneId),
            eq(conversations.participantTwoId, userTwoId)
          ),
          and(
            eq(conversations.participantOneId, userTwoId),
            eq(conversations.participantTwoId, userOneId)
          )
        )
      );

    if (existing.length > 0) {
      return existing[0];
    }

    const [conversation] = await db
      .insert(conversations)
      .values({ participantOneId: userOneId, participantTwoId: userTwoId })
      .returning();
    return conversation;
  }

  async getMessagesByConversationId(conversationId: string): Promise<MessageWithSender[]> {
    const result = await db
      .select({
        id: messages.id,
        conversationId: messages.conversationId,
        senderId: messages.senderId,
        content: messages.content,
        sentAt: messages.sentAt,
        readAt: messages.readAt,
        sender: users,
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.sentAt);

    return result as MessageWithSender[];
  }

  async createMessage(messageData: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(messageData)
      .returning();

    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, messageData.conversationId));

    return message;
  }

  async markMessageAsRead(id: string): Promise<Message | undefined> {
    const [message] = await db
      .update(messages)
      .set({ readAt: new Date() })
      .where(eq(messages.id, id))
      .returning();
    return message;
  }

  async markConversationMessagesAsRead(conversationId: string, userId: string): Promise<void> {
    await db
      .update(messages)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(messages.conversationId, conversationId),
          ne(messages.senderId, userId),
          isNull(messages.readAt)
        )
      );
  }

  async getUnreadMessageCount(userId: string): Promise<number> {
    const userConversations = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(
        or(
          eq(conversations.participantOneId, userId),
          eq(conversations.participantTwoId, userId)
        )
      );

    if (userConversations.length === 0) return 0;

    const conversationIds = userConversations.map(c => c.id);
    const unreadMessages = await db
      .select()
      .from(messages)
      .where(
        and(
          inArray(messages.conversationId, conversationIds),
          ne(messages.senderId, userId),
          isNull(messages.readAt)
        )
      );

    return unreadMessages.length;
  }
}

export const storage = new DatabaseStorage();
