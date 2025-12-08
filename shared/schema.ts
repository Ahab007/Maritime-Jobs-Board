import { sql, relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const userRoleEnum = pgEnum("user_role", ["employer", "jobseeker"]);
export const jobTypeEnum = pgEnum("job_type", ["full_time", "contract", "temporary", "part_time"]);
export const experienceLevelEnum = pgEnum("experience_level", ["entry", "junior", "mid", "senior", "executive"]);
export const applicationStatusEnum = pgEnum("application_status", ["submitted", "reviewed", "shortlisted", "interviewed", "offered", "rejected", "withdrawn"]);

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").default("jobseeker"),
  emailNotifications: boolean("email_notifications").default(true),
  emailApplicationUpdates: boolean("email_application_updates").default(true),
  emailJobAlerts: boolean("email_job_alerts").default(true),
  emailNewApplications: boolean("email_new_applications").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Company profiles for employers
export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  description: text("description"),
  logoUrl: varchar("logo_url"),
  bannerUrl: varchar("banner_url"),
  website: varchar("website"),
  location: varchar("location"),
  fleetSize: integer("fleet_size"),
  foundedYear: integer("founded_year"),
  contactEmail: varchar("contact_email"),
  contactPhone: varchar("contact_phone"),
  vesselTypes: text("vessel_types").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Job seeker profiles
export const jobSeekerProfiles = pgTable("job_seeker_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title"),
  summary: text("summary"),
  cvUrl: varchar("cv_url"),
  cvFileName: varchar("cv_file_name"),
  experienceYears: integer("experience_years"),
  currentRank: varchar("current_rank"),
  desiredRank: varchar("desired_rank"),
  vesselTypes: text("vessel_types").array(),
  certifications: text("certifications").array(),
  availability: varchar("availability"),
  preferredLocations: text("preferred_locations").array(),
  expectedSalary: varchar("expected_salary"),
  phone: varchar("phone"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Job listings
export const jobs = pgTable("jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  requirements: text("requirements"),
  responsibilities: text("responsibilities"),
  vesselType: varchar("vessel_type"),
  rank: varchar("rank"),
  location: varchar("location"),
  jobType: jobTypeEnum("job_type").default("full_time"),
  experienceLevel: experienceLevelEnum("experience_level").default("mid"),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  salaryCurrency: varchar("salary_currency").default("USD"),
  certifications: text("certifications").array(),
  benefits: text("benefits"),
  isActive: boolean("is_active").default(true),
  isFeatured: boolean("is_featured").default(false),
  applicationDeadline: timestamp("application_deadline"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Job applications
export const applications = pgTable("applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  coverLetter: text("cover_letter"),
  cvUrl: varchar("cv_url"),
  cvFileName: varchar("cv_file_name"),
  status: applicationStatusEnum("status").default("submitted"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Saved jobs
export const savedJobs = pgTable("saved_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// User CVs (multiple CVs per user)
export const userCvs = pgTable("user_cvs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  cvUrl: varchar("cv_url").notNull(),
  cvFileName: varchar("cv_file_name").notNull(),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Alert frequency enum
export const alertFrequencyEnum = pgEnum("alert_frequency", ["daily", "weekly", "instant"]);

// Saved searches for job alerts
export const savedSearches = pgTable("saved_searches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  searchQuery: varchar("search_query"),
  vesselType: varchar("vessel_type"),
  jobType: varchar("job_type"),
  location: varchar("location"),
  alertsEnabled: boolean("alerts_enabled").default(true),
  alertFrequency: alertFrequencyEnum("alert_frequency").default("daily"),
  lastAlertSent: timestamp("last_alert_sent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Job views for analytics
export const jobViews = pgTable("job_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => jobs.id),
  viewerUserId: varchar("viewer_user_id"),
  viewedAt: timestamp("viewed_at").defaultNow(),
});

// Conversations for direct messaging
export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  participantOneId: varchar("participant_one_id").notNull().references(() => users.id),
  participantTwoId: varchar("participant_two_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Messages within conversations
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => conversations.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  sentAt: timestamp("sent_at").defaultNow(),
  readAt: timestamp("read_at"),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  company: one(companies, {
    fields: [users.id],
    references: [companies.userId],
  }),
  jobSeekerProfile: one(jobSeekerProfiles, {
    fields: [users.id],
    references: [jobSeekerProfiles.userId],
  }),
  applications: many(applications),
  savedJobs: many(savedJobs),
  cvs: many(userCvs),
  savedSearches: many(savedSearches),
  sentMessages: many(messages),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  participantOne: one(users, {
    fields: [conversations.participantOneId],
    references: [users.id],
    relationName: "participantOne",
  }),
  participantTwo: one(users, {
    fields: [conversations.participantTwoId],
    references: [users.id],
    relationName: "participantTwo",
  }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
  }),
}));

export const savedSearchesRelations = relations(savedSearches, ({ one }) => ({
  user: one(users, {
    fields: [savedSearches.userId],
    references: [users.id],
  }),
}));

export const userCvsRelations = relations(userCvs, ({ one }) => ({
  user: one(users, {
    fields: [userCvs.userId],
    references: [users.id],
  }),
}));

export const companiesRelations = relations(companies, ({ one, many }) => ({
  user: one(users, {
    fields: [companies.userId],
    references: [users.id],
  }),
  jobs: many(jobs),
}));

export const jobSeekerProfilesRelations = relations(jobSeekerProfiles, ({ one }) => ({
  user: one(users, {
    fields: [jobSeekerProfiles.userId],
    references: [users.id],
  }),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  company: one(companies, {
    fields: [jobs.companyId],
    references: [companies.id],
  }),
  applications: many(applications),
  savedJobs: many(savedJobs),
  views: many(jobViews),
}));

export const jobViewsRelations = relations(jobViews, ({ one }) => ({
  job: one(jobs, {
    fields: [jobViews.jobId],
    references: [jobs.id],
  }),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  job: one(jobs, {
    fields: [applications.jobId],
    references: [jobs.id],
  }),
  user: one(users, {
    fields: [applications.userId],
    references: [users.id],
  }),
}));

export const savedJobsRelations = relations(savedJobs, ({ one }) => ({
  user: one(users, {
    fields: [savedJobs.userId],
    references: [users.id],
  }),
  job: one(jobs, {
    fields: [savedJobs.jobId],
    references: [jobs.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCompanySchema = createInsertSchema(companies).omit({ id: true, createdAt: true, updatedAt: true });
export const insertJobSeekerProfileSchema = createInsertSchema(jobSeekerProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertJobSchema = createInsertSchema(jobs).omit({ id: true, createdAt: true, updatedAt: true });
export const insertApplicationSchema = createInsertSchema(applications).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSavedJobSchema = createInsertSchema(savedJobs).omit({ id: true, createdAt: true });
export const insertUserCvSchema = createInsertSchema(userCvs).omit({ id: true, createdAt: true });
export const insertSavedSearchSchema = createInsertSchema(savedSearches).omit({ id: true, createdAt: true, lastAlertSent: true });
export const insertJobViewSchema = createInsertSchema(jobViews).omit({ id: true, viewedAt: true });
export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, sentAt: true, readAt: true });

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;
export type InsertJobSeekerProfile = z.infer<typeof insertJobSeekerProfileSchema>;
export type JobSeekerProfile = typeof jobSeekerProfiles.$inferSelect;
export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobs.$inferSelect;
export type InsertApplication = z.infer<typeof insertApplicationSchema>;
export type Application = typeof applications.$inferSelect;
export type InsertSavedJob = z.infer<typeof insertSavedJobSchema>;
export type SavedJob = typeof savedJobs.$inferSelect;
export type InsertUserCv = z.infer<typeof insertUserCvSchema>;
export type UserCv = typeof userCvs.$inferSelect;
export type InsertSavedSearch = z.infer<typeof insertSavedSearchSchema>;
export type SavedSearch = typeof savedSearches.$inferSelect;
export type InsertJobView = z.infer<typeof insertJobViewSchema>;
export type JobView = typeof jobViews.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Analytics types
export type JobAnalytics = {
  jobId: string;
  jobTitle: string;
  views: number;
  applications: number;
  conversionRate: number;
};

export type AnalyticsData = {
  totalViews: number;
  totalApplications: number;
  jobAnalytics: JobAnalytics[];
  viewsByDay: { date: string; views: number }[];
  applicationsByDay: { date: string; applications: number }[];
};

// Extended types for frontend use
export type JobWithCompany = Job & { company: Company };
export type ApplicationWithJob = Application & { job: JobWithCompany };
export type ApplicationWithUser = Application & { user: User; jobSeekerProfile?: JobSeekerProfile };
export type MessageWithSender = Message & { sender: User };
export type ConversationWithParticipant = Conversation & { 
  otherParticipant: User; 
  lastMessage?: Message;
  unreadCount: number;
};

// Vessel types constant
export const VESSEL_TYPES = [
  "Tanker",
  "Container Ship",
  "Bulk Carrier",
  "Cruise Ship",
  "Offshore",
  "Yacht",
  "Cargo Ship",
  "LNG Carrier",
  "Passenger Ferry",
  "Tugboat",
  "Research Vessel",
  "Fishing Vessel",
] as const;

// Maritime ranks/positions constant
export const MARITIME_RANKS = [
  "Captain",
  "Chief Officer",
  "Second Officer",
  "Third Officer",
  "Deck Cadet",
  "Chief Engineer",
  "Second Engineer",
  "Third Engineer",
  "Fourth Engineer",
  "Engine Cadet",
  "Electrical Officer",
  "Bosun",
  "Able Seaman",
  "Ordinary Seaman",
  "Fitter",
  "Oiler",
  "Wiper",
  "Chief Cook",
  "Steward",
  "Messman",
] as const;

// Certifications constant
export const CERTIFICATIONS = [
  "STCW",
  "COC",
  "GMDSS",
  "Medical Certificate",
  "Passport",
  "Seaman's Book",
  "Basic Safety Training",
  "Advanced Fire Fighting",
  "Medical First Aid",
  "Survival Craft",
  "Ship Security Officer",
  "Tanker Familiarization",
  "Oil Tanker Training",
  "Chemical Tanker Training",
  "LNG Tanker Training",
  "Dynamic Positioning",
] as const;
