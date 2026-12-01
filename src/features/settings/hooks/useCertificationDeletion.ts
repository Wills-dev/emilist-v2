"use client";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deleteBusinessItem } from "@/features/businesses/api/deleteBusinessItem";
import { promiseErrorFunction } from "@/lib/helpers/promiseError";
import type { UserExpertService, ExpertCertification } from "../types/expertService";

export const useCertificationDeletion = (businessId: string, setDraft: Dispatch<SetStateAction<UserExpertService>>, onDeleted?: (id: string, imageOnly: boolean) => void) => {
  const client = useQueryClient();
  const [target, setTarget] = useState<{ id: string; imageOnly: boolean } | null>(null);
  const pending = useRef(false);
  const mutation = useMutation({
    mutationFn: deleteBusinessItem,
    retry: false,
    onSuccess: async (_, variables) => {
      const imageOnly = variables.itemType === "certificateImage";
      setDraft((current) => ({ ...current, certifications: imageOnly ? current.certifications.map((item) => (item.id || item._id) === variables.itemId ? { ...item, certificate: undefined, imageFile: undefined } : item) : current.certifications.filter((item) => (item.id || item._id) !== variables.itemId) }));
      onDeleted?.(variables.itemId, imageOnly);
      setTarget(null);
      await Promise.all([client.invalidateQueries({ queryKey: ["user-businesses"] }), client.invalidateQueries({ queryKey: ["businesses"] })]);
      toast.success(imageOnly ? "Certificate image deleted. The certification was retained." : "Certification deleted.");
    },
    onError: promiseErrorFunction,
    onSettled: () => { pending.current = false; },
  });
  const request = (item: ExpertCertification, imageOnly: boolean) => { if (!pending.current && (item.id || item._id)) setTarget({ id: item.id || item._id!, imageOnly }); };
  const close = (open: boolean) => { if (!open && !pending.current) setTarget(null); };
  const confirm = () => { if (!target || pending.current) return; pending.current = true; mutation.mutate({ businessId, itemId: target.id, itemType: target.imageOnly ? "certificateImage" : "certification" }); };
  return { target, request, close, confirm, busy: mutation.isPending };
};
