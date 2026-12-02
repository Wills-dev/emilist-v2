import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { rateReviewHelpfulness } from "../api";
import { updateReviewHelpfulness } from "../helpers/updateReviewHelpfulness";
import { promiseErrorFunction } from "@/lib/helpers/promiseError";
import { useStore } from "@/store/authStore";

interface VoteRequest { reviewId: string; userId: string; isHelpful: boolean; }

export const useRateReviewHelpfulness = (reviewId: string) => {
  const queryClient = useQueryClient();
  const currentUser = useStore((state) => state.currentUser);
  const openModal = useStore((state) => state.openModal);
  const setIsModalFlow = useStore((state) => state.setIsModalFlow);
  const pending = useRef(false);
  const mutation = useMutation({
    mutationFn: ({ reviewId, isHelpful }: VoteRequest) => rateReviewHelpfulness({ reviewId, isHelpful }),
    retry: false, // This endpoint toggles votes; retrying could undo a successful request.
    onSuccess: (vote, request) => {
      for (const queryKey of [["target-reviews", "material"], ["material reviews"], ["material info"]]) {
        queryClient.setQueriesData({ queryKey, predicate: (query) => query.queryKey.at(-1) === request.userId },
          (data: unknown) => updateReviewHelpfulness(data, request.reviewId, vote));
      }
      toast.success(vote.isHelpful ? "Marked as helpful." : vote.isNotHelpful ? "Marked as not helpful." : "Vote removed.");
    },
    onError: (error) => {
      if (isAxiosError(error)) promiseErrorFunction(error);
      else toast.error(error instanceof Error ? error.message : "Unable to update this vote.");
    },
    onSettled: () => { pending.current = false; },
  });
  const rateHelpfulness = (isHelpful: boolean) => {
    if (!reviewId || pending.current || mutation.isPending) return;
    if (!currentUser?._id) {
      setIsModalFlow(true);
      openModal("login");
      return;
    }
    pending.current = true;
    mutation.mutate({ reviewId, userId: currentUser._id, isHelpful });
  };
  const sameTarget = mutation.variables?.reviewId === reviewId && mutation.variables.userId === currentUser?._id;
  return {
    rateHelpfulness,
    isPending: mutation.isPending,
    pendingValue: mutation.isPending ? mutation.variables?.isHelpful : undefined,
    vote: sameTarget ? mutation.data : undefined,
  };
};
