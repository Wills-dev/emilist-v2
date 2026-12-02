"use client";
import { useState } from "react";
import { useStore } from "@/store/authStore";
import PromoteBtn from "@/components/atoms/PromoteBtn/PromoteBtn";
import { canPromote, type PromotionType } from "../../helpers/promotion";
import PromoteListingModal from "../PromoteListingModal/PromoteListingModal";
import type { Promotion } from "../../types";

export default function PromotionAction({ id, type, ownerId, label }: { id: string; type: PromotionType; ownerId?: string; label?: string }) {
  const userId = useStore((state) => state.currentUser?._id);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<{ id: string; type: PromotionType; userId: string; promotion: Promotion } | null>(null);
  if (!id || !canPromote(userId, ownerId)) return null;
  return <>
    <PromoteBtn label={label} onClick={() => setOpen(true)} />
    {open && <PromoteListingModal key={`${type}:${id}:${userId}`} id={id} type={type} ownerId={ownerId!} initialPromotion={pending?.id === id && pending.type === type && pending.userId === userId ? pending.promotion : undefined} onCreated={(promotion) => setPending({ id, type, userId: userId!, promotion })} onFinished={() => setPending(null)} onClose={() => setOpen(false)} />}
  </>;
}
