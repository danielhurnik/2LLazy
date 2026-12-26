import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import type { Application } from "@/types";

const APPLICATION_INCLUDE = { job: true, interview: true } satisfies Prisma.ApplicationInclude;

type ApplicationWithRelations = Prisma.ApplicationGetPayload<{ include: typeof APPLICATION_INCLUDE }>;

const APPLICATIONS_TAG = "applications";
export const applicationTag = (userId: string) => `${APPLICATIONS_TAG}:${userId}`;

function toApplicationInterview(
  interview: ApplicationWithRelations["interview"],
): Application["interview"] {
  if (!interview) return null;
  return {
    id: interview.id,
    scheduledAt: interview.scheduledAt.toISOString(),
    durationMinutes: interview.durationMinutes,
    notes: interview.notes,
  };
}

function toApplication(application: ApplicationWithRelations): Application {
  const { job } = application;
  return {
    id: application.id,
    status: application.status,
    appliedAt: application.appliedAt?.toISOString() ?? null,
    notes: application.notes,
    errorMessage: application.errorMessage,
    appliedVia: application.appliedVia,
    evidencePath: application.evidencePath,
    job: {
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location ?? "",
      description: job.description,
      source: job.source,
      sourceUrl: job.sourceUrl,
      salary: job.salary,
    },
    interview: toApplicationInterview(application.interview),
  };
}

export async function getApplications(userId: string): Promise<Application[]> {
  const applications = await prisma.application.findMany({
    where: { userId },
    include: APPLICATION_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
  return applications.map(toApplication);
}
