"use client";

import { Suspense, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import ProfileAvatar from "@/components/atoms/ProfileAvatar/ProfileAvatar";
import ItemName from "@/components/atoms/ItemName/ItemName";
import BackButton from "@/components/atoms/BackButton/BackButton";
import Container from "@/components/atoms/Container/Container";
import FilterSectionWrapper from "@/components/atoms/FilterSectionWrapper/FilterSectionWrapper";
import FilterTitle from "@/components/atoms/FilterTilte/FilterTilte";
import FlagActionBtn from "@/components/atoms/FlagActionBtn/FlagActionBtn";
import EmptyState from "@/components/molecules/EmptyState/EmptyState";
import CommentWrapper from "@/components/molecules/CommentWrapper/CommentWrapper";
import ReviewBreakdown from "@/components/molecules/ReviewBreakdown/ReviewBreakdown";
import RatingSummary from "@/components/molecules/RatingSummary/RatingSummary";
import UserRatingCard from "@/components/molecules/UserRatingCard/UserRatingCard";
import BusinessFlagButton from "@/features/businesses/components/BusinessFlagButton/BusinessFlagButton";
import ProfileSkeleton from "@/features/profiles/components/ProfileSkeleton/ProfileSkeleton";
import MaterialReviewModal, { ReviewModal } from "@/features/materials/components/MaterialReviewModal/MaterialReviewModal";
import { useExpertReviewsPage } from "@/features/experts/hooks/useExpertReviewsPage";
import { useStore } from "@/store/authStore";
import { useTargetReviews } from "../hooks/useTargetReviews";
import type { ReviewTargetType } from "../types";

interface Props { type: ReviewTargetType; targetId: string; dashboard?: boolean; profileHref?: string; backHref?: string; }

// Keep the established expert, material, and person review layouts; only their data source is shared.
function TargetReviewsContent({ type, targetId, dashboard = false, profileHref, backHref }: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = useTargetReviews(type, targetId);
  const userId = useStore((state) => state.currentUser?._id);
  const [search, setSearch] = useState("");
  const [writing, setWriting] = useState(false);
  const expertForm = useExpertReviewsPage(targetId, [], true);
  const href = profileHref ?? `${pathname.replace(/\/reviews\/?$/, "")}${params.size ? `?${params}` : ""}`;
  if (query.isPending) return <ProfileSkeleton dashboard={dashboard} reviewsPage artisan={type === "expert"} />;
  if (query.isError || !query.data) return <Container variant={dashboard ? "small" : "center"} className="space-y-5 py-6"><BackButton href={backHref ?? href} /><EmptyState title="Unable to load reviews" description="Please try again." actionLabel="Try again" onAction={() => void query.refetch()} /></Container>;
  const data = query.data;
  const target = data.target;
  const jobOwner = pathname.startsWith("/dashboard/marketplace/jobs/");
  const person = type === "user" && !jobOwner;
  const material = type === "material";
  const role = pathname.includes("/employer/") || pathname.includes("/jobs/") ? "Employer" : pathname.includes("/merchant/") ? "Merchant" : "Profile";
  const variant = person || dashboard ? "tertiary" : "primary";
  const filtered = data.reviews.filter((review) => `${review.comment ?? ""} ${review.user?.fullName ?? ""} ${review.user?.firstName ?? ""} ${review.user?.lastName ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const owner = target.ownerId ?? target.userId ?? target.merchantId;
  const ownerId = typeof owner === "string" ? owner : owner && typeof owner === "object" && "_id" in owner ? owner._id : undefined;
  const activityCount = person || jobOwner ? target.activityCount ?? (role === "Merchant" ? target.productsListed : target.jobsPosted) : material ? target.totalUnitsSold ?? target.itemsSold : target.noOfCompletedJobs ?? target.completedJobs;
  const count = typeof activityCount === "number" ? activityCount : "N/A";
  const merchant = target.merchant && typeof target.merchant === "object" ? target.merchant as Record<string, unknown> : undefined;
  const merchantName = target.merchantName ?? target.storeName ?? merchant?.name;
  const merchantId = typeof ownerId === "string" ? ownerId : typeof merchant?.id === "string" ? merchant.id : "";
  const merchantHref = merchantId ? `${dashboard ? "/dashboard" : ""}/profiles/merchant/${encodeURIComponent(merchantId)}?materialId=${encodeURIComponent(targetId)}` : undefined;
  const breakdown = <ReviewBreakdown totalReviews={data.numberOfRatings ?? data.totalReviews} reviewBreakdown={data.ratingDistribution} variant={variant} {...(person ? { titleClassName: "text-base" } : {})} />;
  const statistics = person ? <div className="grid gap-3">
    <Link href={href} className="space-y-3 bg-white p-5"><p className="text-xs uppercase text-[#8A8D8B]">{role} profile</p><div className="flex items-center gap-3"><ProfileAvatar profileImage={target.image} /><ItemName title={target.name} isVerified={target.isVerified === true} /></div></Link>
    <div className="bg-white p-5 text-xs uppercase text-[#8A8D8B]">{count} {role === "Merchant" ? "Products listed" : "Jobs posted"}</div>
    <RatingSummary title={`${role} rating`} rating={data.averageRating} variant="tertiary" />
  </div> : <div className={`w-full min-w-72.5 ${material ? "space-y-6" : "space-y-3"} ${dashboard ? "max-w-109.75" : "max-w-96.75"}`}>
    <FilterSectionWrapper variant={variant}><FilterTitle title={material ? "Merchant profile" : jobOwner ? "Employer profile" : "Expert profile"} /><UserRatingCard id={material ? merchantId : targetId} profileHref={material ? merchantHref : href} imgUrl={material ? typeof merchant?.image === "string" ? merchant.image : undefined : target.image} fullName={material ? typeof merchantName === "string" ? merchantName : "N/A" : target.name} rating={data.averageRating} /></FilterSectionWrapper>
    <FilterSectionWrapper variant={variant}><FilterTitle title={material ? `${count} Items sold` : jobOwner ? `${count} jobs posted` : `${count} ${count === 1 ? "job" : "jobs"} completed`} /></FilterSectionWrapper>
    <RatingSummary title={material ? "Merchant Rating" : jobOwner ? "Employer Rating" : "Expert Rating"} rating={data.averageRating} variant={variant} />
  </div>;
  const header = <div className={person ? "mb-4 flex justify-between gap-4" : material ? "flex items-center justify-between space-y-4" : "flex items-center justify-between"}>
    <BackButton href={backHref ?? href} isDashboard={person ? dashboard : type === "expert" && pathname.includes("/applicants/")} />
    {type === "expert" ? <BusinessFlagButton businessId={targetId} muted={target.muted === true} /> : material || jobOwner ? <FlagActionBtn onClick={() => {}} actionTitle={jobOwner ? "Flag employer" : "Flag merchant"} /> : <button type="button" onClick={() => toast.info("Reporting profiles is not available yet.")} className="flex items-center gap-2 text-xs underline"><Flag className="size-4 text-[#FF547D]" />Flag {role.toLowerCase()}</button>}
  </div>;
  const panels = <div className={person ? "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,32%)]" : material ? "flex items-center justify-between flex-wrap gap-4" : pathname.includes("/applicants/") ? "grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_32%]" : "flex flex-wrap items-start justify-between gap-4"}>
    <div className={person ? "bg-white p-5 sm:p-6" : material ? `w-full min-w-72.5 ${dashboard ? "max-w-160" : "max-w-197.75"}` : `w-full min-w-72.5 bg-[#F9F9F9] p-6 ${dashboard ? "max-w-160" : "max-w-197.75"}`}>{breakdown}</div>{statistics}
  </div>;
  const comments = <CommentWrapper variant="large" totalComments={data.totalReviews} reviews={filtered} setSearch={setSearch} onSubmit={(value) => setSearch(value.trim())} emptyDescription={type === "expert" ? "No reviews have been shared for this expert yet." : type === "user" ? "No reviews have been shared for this user yet." : "No reviews have been shared for this material yet."} canAddComment={!material || !userId || userId !== ownerId} onAddComment={material ? () => setWriting(true) : person ? () => toast.info("Submitting profile reviews is not available yet.") : expertForm.onAddComment} sectionVariant={variant} isLoading={query.isFetching} canRateHelpfulness={material} pagination={data.pagination.pages > 1 ? { page: data.pagination.page, hasMore: data.pagination.hasNextPage, onNext: () => { if (!query.isPlaceholderData && data.pagination.hasNextPage) query.setPage(data.pagination.page + 1); }, onPrev: () => { if (!query.isPlaceholderData && data.pagination.hasPreviousPage) query.setPage(data.pagination.page - 1); } } : undefined} />;
  const content = person ? <>{header}<div className="space-y-5">{panels}{comments}</div></> : material ? <div className="space-y-6"><div className="space-y-4">{header}{panels}</div>{comments}</div> : <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: "easeOut" }} className="space-y-6 pb-20 pt-4">{header}{panels}{comments}</motion.div>;
  return <div className={material ? "pt-6 pb-15" : undefined}>
    <Container variant={dashboard ? "small" : "center"} className={person ? "py-4 sm:py-6" : undefined}>{content}</Container>
    {material && writing && <MaterialReviewModal productId={targetId} open onClose={setWriting} />}
    {(type === "expert" || jobOwner) && <ReviewModal open={expertForm.isModalOpen} onClose={expertForm.setIsModalOpen} title={jobOwner ? "Review employer" : "Review expert"} description={jobOwner ? "Share your experience working with this job owner." : "Share your experience working with this expert."} submitLabel="Add review" form={{ rating: expertForm.rating, comment: expertForm.comment, setRating: expertForm.setRating, setComment: expertForm.setComment, handleSubmit: jobOwner ? (event) => { event.preventDefault(); toast.info("Submitting profile reviews is not available yet."); } : expertForm.handleAddReview, resetForm: expertForm.resetForm, isPending: false }} />}
  </div>;
}
export default function TargetReviewsPage(props: Props) {
  return <Suspense fallback={<ProfileSkeleton dashboard={props.dashboard} reviewsPage artisan={props.type === "expert"} />}><TargetReviewsContent key={`${props.type}:${props.targetId}`} {...props} /></Suspense>;
}
