import type { Job } from "./jobs";

function formatGoogleDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export function buildGoogleCalendarUrl(job: Job): string {
  if (!job.started_at) {
    throw new Error("Job has no scheduled start date.");
  }

  const start = new Date(job.started_at);

  // Default duration: 1 hour
  const end = new Date(start);
  end.setHours(end.getHours() + 1);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: job.title,
    details: job.description ?? "",
    dates: `${formatGoogleDate(start)}/${formatGoogleDate(end)}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}