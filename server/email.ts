import nodemailer from "nodemailer";

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromEmail: string;
}

function getEmailConfig(): EmailConfig | null {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const fromEmail = process.env.SMTP_FROM_EMAIL;

  if (!host || !port || !user || !password || !fromEmail) {
    console.warn("Email configuration incomplete. Email notifications disabled.");
    return null;
  }

  return {
    host,
    port: parseInt(port, 10),
    secure: parseInt(port, 10) === 465,
    user,
    password,
    fromEmail,
  };
}

function createTransporter() {
  const config = getEmailConfig();
  if (!config) return null;

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.password,
    },
  });
}

export async function sendEmail(to: string, subject: string, html: string, text?: string): Promise<boolean> {
  const config = getEmailConfig();
  if (!config) {
    console.log("Email not configured, skipping send to:", to);
    return false;
  }

  const transporter = createTransporter();
  if (!transporter) return false;

  try {
    await transporter.sendMail({
      from: `"SeaNews Jobs" <${config.fromEmail}>`,
      to,
      subject,
      text: text || html.replace(/<[^>]*>/g, ""),
      html,
    });
    console.log("Email sent successfully to:", to);
    return true;
  } catch (error) {
    console.error("Failed to send email:", error);
    return false;
  }
}

export async function sendApplicationConfirmation(
  applicantEmail: string,
  applicantName: string,
  jobTitle: string,
  companyName: string
): Promise<boolean> {
  const subject = `Application Received: ${jobTitle} at ${companyName}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #0066CC, #004499); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0;">SeaNews Jobs</h1>
      </div>
      <div style="padding: 30px; background: #f8f9fa;">
        <h2 style="color: #333;">Application Submitted Successfully</h2>
        <p style="color: #666; font-size: 16px;">Dear ${applicantName},</p>
        <p style="color: #666; font-size: 16px;">
          Your application for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> has been received.
        </p>
        <p style="color: #666; font-size: 16px;">
          The employer will review your application and contact you if you're selected for the next steps.
        </p>
        <div style="margin: 30px 0; padding: 20px; background: white; border-radius: 8px; border: 1px solid #ddd;">
          <p style="margin: 0; color: #666;"><strong>Position:</strong> ${jobTitle}</p>
          <p style="margin: 10px 0 0 0; color: #666;"><strong>Company:</strong> ${companyName}</p>
        </div>
        <p style="color: #666; font-size: 14px;">
          You can track your application status in your dashboard.
        </p>
      </div>
      <div style="padding: 20px; background: #333; text-align: center;">
        <p style="color: #999; margin: 0; font-size: 12px;">SeaNews Jobs - Your Maritime Career Partner</p>
      </div>
    </div>
  `;
  return sendEmail(applicantEmail, subject, html);
}

export async function sendNewApplicationNotification(
  employerEmail: string,
  applicantName: string,
  jobTitle: string,
  applicantTitle?: string
): Promise<boolean> {
  const subject = `New Application: ${applicantName} applied for ${jobTitle}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #0066CC, #004499); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0;">SeaNews Jobs</h1>
      </div>
      <div style="padding: 30px; background: #f8f9fa;">
        <h2 style="color: #333;">New Application Received</h2>
        <p style="color: #666; font-size: 16px;">
          You have received a new application for <strong>${jobTitle}</strong>.
        </p>
        <div style="margin: 30px 0; padding: 20px; background: white; border-radius: 8px; border: 1px solid #ddd;">
          <p style="margin: 0; color: #666;"><strong>Applicant:</strong> ${applicantName}</p>
          ${applicantTitle ? `<p style="margin: 10px 0 0 0; color: #666;"><strong>Current Position:</strong> ${applicantTitle}</p>` : ""}
        </div>
        <p style="color: #666; font-size: 16px;">
          Log in to your employer dashboard to review this application.
        </p>
      </div>
      <div style="padding: 20px; background: #333; text-align: center;">
        <p style="color: #999; margin: 0; font-size: 12px;">SeaNews Jobs - Your Maritime Recruitment Partner</p>
      </div>
    </div>
  `;
  return sendEmail(employerEmail, subject, html);
}

export async function sendApplicationStatusUpdate(
  applicantEmail: string,
  applicantName: string,
  jobTitle: string,
  companyName: string,
  newStatus: string
): Promise<boolean> {
  const statusMessages: Record<string, { title: string; message: string }> = {
    reviewed: {
      title: "Application Reviewed",
      message: "The employer has reviewed your application and is evaluating candidates.",
    },
    shortlisted: {
      title: "You've Been Shortlisted!",
      message: "Congratulations! You've been shortlisted for this position. The employer may contact you soon.",
    },
    interviewed: {
      title: "Interview Scheduled",
      message: "You've been selected for an interview. Please check your email for further details.",
    },
    offered: {
      title: "Job Offer Extended!",
      message: "Congratulations! The employer has extended a job offer to you. Please respond at your earliest convenience.",
    },
    rejected: {
      title: "Application Update",
      message: "Thank you for your interest. Unfortunately, the employer has decided to proceed with other candidates.",
    },
  };

  const statusInfo = statusMessages[newStatus] || {
    title: "Application Status Update",
    message: `Your application status has been updated to: ${newStatus}`,
  };

  const subject = `${statusInfo.title}: ${jobTitle} at ${companyName}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #0066CC, #004499); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0;">SeaNews Jobs</h1>
      </div>
      <div style="padding: 30px; background: #f8f9fa;">
        <h2 style="color: #333;">${statusInfo.title}</h2>
        <p style="color: #666; font-size: 16px;">Dear ${applicantName},</p>
        <p style="color: #666; font-size: 16px;">${statusInfo.message}</p>
        <div style="margin: 30px 0; padding: 20px; background: white; border-radius: 8px; border: 1px solid #ddd;">
          <p style="margin: 0; color: #666;"><strong>Position:</strong> ${jobTitle}</p>
          <p style="margin: 10px 0 0 0; color: #666;"><strong>Company:</strong> ${companyName}</p>
          <p style="margin: 10px 0 0 0; color: #666;"><strong>Status:</strong> ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}</p>
        </div>
      </div>
      <div style="padding: 20px; background: #333; text-align: center;">
        <p style="color: #999; margin: 0; font-size: 12px;">SeaNews Jobs - Your Maritime Career Partner</p>
      </div>
    </div>
  `;
  return sendEmail(applicantEmail, subject, html);
}

export async function sendJobAlertEmail(
  userEmail: string,
  userName: string,
  jobs: Array<{ title: string; company: string; location: string; id: string }>,
  searchName: string
): Promise<boolean> {
  const subject = `New Job Matches: ${searchName}`;
  const jobsHtml = jobs.map(job => `
    <div style="padding: 15px; background: white; border-radius: 8px; border: 1px solid #ddd; margin-bottom: 10px;">
      <h3 style="margin: 0 0 5px 0; color: #333;">${job.title}</h3>
      <p style="margin: 0; color: #666; font-size: 14px;">${job.company} - ${job.location}</p>
    </div>
  `).join("");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #0066CC, #004499); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0;">SeaNews Jobs</h1>
      </div>
      <div style="padding: 30px; background: #f8f9fa;">
        <h2 style="color: #333;">New Jobs Matching "${searchName}"</h2>
        <p style="color: #666; font-size: 16px;">Hi ${userName},</p>
        <p style="color: #666; font-size: 16px;">
          We found ${jobs.length} new job${jobs.length > 1 ? "s" : ""} matching your saved search criteria.
        </p>
        <div style="margin: 20px 0;">
          ${jobsHtml}
        </div>
        <p style="color: #666; font-size: 14px;">
          Log in to your dashboard to apply or manage your job alerts.
        </p>
      </div>
      <div style="padding: 20px; background: #333; text-align: center;">
        <p style="color: #999; margin: 0; font-size: 12px;">SeaNews Jobs - Your Maritime Career Partner</p>
      </div>
    </div>
  `;
  return sendEmail(userEmail, subject, html);
}

export function isEmailConfigured(): boolean {
  return getEmailConfig() !== null;
}
