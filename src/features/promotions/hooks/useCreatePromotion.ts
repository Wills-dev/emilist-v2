"use client";
import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { promiseErrorFunction } from "@/lib/helpers/promiseError";
import { createPromotion } from "../api/createPromotion";

export const useCreatePromotion = () => {
  return useMutation({
    mutationFn: createPromotion,
    retry: false,
    onError: (error) => {
      if (isAxiosError(error)) promiseErrorFunction(error);
      else toast.error(error instanceof Error ? error.message : "Unable to create campaign.");
    },
  });
};
