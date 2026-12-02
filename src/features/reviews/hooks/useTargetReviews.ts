"use client";
import { useState } from "react";
import { useStore } from "@/store/authStore";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { fetchTargetReviews } from "../api/fetchTargetReviews";
import type { ReviewSort, ReviewTargetType } from "../types";

export const useTargetReviews = (type: ReviewTargetType, targetId: string) => {
  const userId = useStore((state) => state.currentUser?._id);
  const authReady = useStore((state) => state.isAuthInitialized);
  const [page, setPage] = useState(1);
  const [sortBy, setSort] = useState<ReviewSort>("newest");
  const query = useQuery({ queryKey: ["target-reviews", type, targetId, page, sortBy, userId], queryFn: ({ signal }) => fetchTargetReviews({ type, targetId, page, limit: 10, sortBy }, signal), enabled: authReady && Boolean(targetId), placeholderData: keepPreviousData, staleTime: 60_000, retry: (count, error) => isAxiosError(error) && error.response && error.response.status >= 400 && error.response.status < 500 ? false : count < 1 });
  const setSortBy = (sort: ReviewSort) => { setSort(sort); setPage(1); };
  return { ...query, page, setPage, sortBy, setSortBy };
};
