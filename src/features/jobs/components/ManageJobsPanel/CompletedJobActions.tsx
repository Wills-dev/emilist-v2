"use client";

import { useState } from "react";
import { useStore } from "@/store/authStore";
import { routes } from "@/lib/helpers/routes";
import { completedJobActions, type CompletedJobAction } from "../../helpers/completedJobActions";
import { jobActionLabels } from "../../helpers/jobManagement";
import type { CompletedJobRow } from "../../types/manageJobs";
import JobActionsMenu from "../JobActionsMenu/JobActionsMenu";
import CompletedJobActionModal from "./CompletedJobActionModal";

export default function CompletedJobActions({ row }: { row: CompletedJobRow }) {
  const userId = useStore((state) => state.currentUser?._id);
  const [action, setAction] = useState<CompletedJobAction | null>(null);
  const actions = completedJobActions(row.job, userId);
  return <>
    <JobActionsMenu jobTitle={row.jobTitle} viewHref={routes.dashboardLinks.jobInfo(row.id, "completed")} actions={actions.map((item) => ({
      label: item === "review" ? "Leave a Review" : jobActionLabels[item],
      onSelect: () => setAction(item),
    }))} />
    {action && <CompletedJobActionModal jobId={row.id} action={action} onClose={() => setAction(null)} />}
  </>;
}
