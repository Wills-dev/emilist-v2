export const routes = {
  home: "/",
  joinExpert: "/become-expert",
  congrats: "/become-expert/congratulations",
  postJob: "/post-job",
  hireExpert: (expertId: string) => `/post-job?expertId=${encodeURIComponent(expertId)}`,
  postJobCongrats: "/post-job/congratulations",
  postMaterial: "/post-material",
  cart: "/cart",
  checkout: "/checkout",
  postMaterialCongrats: "/post-material/congratulations",
  marketplace: {
    jobs: "/marketplace/jobs",
    jobInfo: (jobId: string) => `/marketplace/jobs/${jobId}`,
    experts: "/marketplace/experts",
    expertInfo: (expertId: string) => `/marketplace/experts/${expertId}`,
    expertInfoReviews: (expertId: string) =>
      `/marketplace/experts/${expertId}/reviews`,
    materials: "/marketplace/materials",
    savedMaterials: "/marketplace/materials/saved",
    materialInfo: (materialId: string) =>
      `/marketplace/materials/${materialId}`,
    materialInfoReviews: (materialId: string) =>
      `/marketplace/materials/${materialId}/reviews`,
    similarMaterials: (materialId: string) =>
      `/marketplace/materials/similar/${materialId}`,
    sellerMaterials: (sellerId: string, sellerName?: string) =>
      `/marketplace/materials/seller/${sellerId}${
        sellerName ? `?sellerName=${encodeURIComponent(sellerName)}` : ""
      }`,
  },
  profile: (userId: string) => `/profile/${encodeURIComponent(userId)}`,
  profiles: {
    artisan: (id: string) => `/profiles/artisan/${encodeURIComponent(id)}`,
    artisanReviews: (id: string) =>
      `/profiles/artisan/${encodeURIComponent(id)}/reviews`,
    employer: (id: string, jobId?: string) =>
      `/profiles/employer/${encodeURIComponent(id)}${jobId ? `?jobId=${encodeURIComponent(jobId)}` : ""}`,
    merchant: (id: string, materialId?: string) =>
      `/profiles/merchant/${encodeURIComponent(id)}${materialId ? `?materialId=${encodeURIComponent(materialId)}` : ""}`,
  },
  login: "/auth/login",
  signUp: "/auth/register",
  verifyEmail: "/auth/verify-email",

  dashboard: "/dashboard/overview",
  dashboardLinks: {
    marketplace: "/dashboard/marketplace/jobs",
    payments: "/dashboard/payments",
    jobs: "/dashboard/jobs",
    postJob: "/dashboard/jobs/post",
    employerProfile: (
      id: string,
      jobId: string,
      tab = "listed",
      reviews = false,
    ) =>
      `/dashboard/profiles/employer/${encodeURIComponent(id)}${reviews ? "/reviews" : ""}?jobId=${encodeURIComponent(jobId)}${tab === "listed" ? "" : `&tab=${encodeURIComponent(tab)}`}`,
    merchantProfile: (id: string, materialId: string) =>
      `/dashboard/profiles/merchant/${encodeURIComponent(id)}?materialId=${encodeURIComponent(materialId)}`,
    jobInfo: (jobId: string, tab = "listed") =>
      `/dashboard/jobs/${encodeURIComponent(jobId)}${tab === "listed" ? "" : `?tab=${encodeURIComponent(tab)}`}`,
    editJob: (jobId: string) =>
      `/dashboard/jobs/${encodeURIComponent(jobId)}/edit`,
    jobApplicants: (jobId: string, tab = "listed") =>
      `/dashboard/jobs/${encodeURIComponent(jobId)}?section=applicants${tab === "listed" ? "" : `&tab=${encodeURIComponent(tab)}`}`,
    jobApplicantInfo: (jobId: string, expertId: string, tab = "listed") =>
      `/dashboard/jobs/${encodeURIComponent(jobId)}/applicants/${encodeURIComponent(expertId)}${tab === "listed" ? "" : `?tab=${encodeURIComponent(tab)}`}`,
    jobApplicantReviews: (jobId: string, expertId: string, tab = "listed") =>
      `/dashboard/jobs/${encodeURIComponent(jobId)}/applicants/${encodeURIComponent(expertId)}/reviews${tab === "listed" ? "" : `?tab=${encodeURIComponent(tab)}`}`,
    jobsTab: (tab = "listed") =>
      `/dashboard/jobs${tab === "listed" ? "" : `?tab=${encodeURIComponent(tab)}`}`,
    marketplaceJobs: "/dashboard/marketplace/jobs",
    marketplaceJobInfo: (jobId: string) =>
      `/dashboard/marketplace/jobs/${jobId}`,
    marketplaceJobReviews: (jobId: string, ownerId?: string) =>
      `/dashboard/marketplace/jobs/${encodeURIComponent(jobId)}/reviews${ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : ""}`,
    savedJobs: "/dashboard/marketplace/jobs/saved",
    compareJobs: "/dashboard/marketplace/jobs/compare",
    experts: "/dashboard/marketplace/experts",
    savedExperts: "/dashboard/marketplace/experts/saved",
    marketplaceExpertInfo: (expertId: string) =>
      `/dashboard/marketplace/experts/${expertId}`,
    marketplaceExpertReviews: (expertId: string) =>
      `/dashboard/marketplace/experts/${expertId}/reviews`,
    compareExperts: "/dashboard/marketplace/experts/compare",
    offerService: "/dashboard/offer-service",
    settings: "/dashboard/settings",
    materials: "/dashboard/marketplace/materials",
    postMaterial: "/dashboard/marketplace/materials/post",
    materialInfo: (materialId: string) =>
      `/dashboard/marketplace/materials/${materialId}`,
    materialInfoReviews: (materialId: string) =>
      `/dashboard/marketplace/materials/${materialId}/reviews`,
    similarMaterials: (materialId: string) =>
      `/dashboard/marketplace/materials/similar/${materialId}`,
    sellerMaterials: (sellerId: string, sellerName?: string) =>
      `/dashboard/marketplace/materials/seller/${sellerId}${
        sellerName ? `?sellerName=${encodeURIComponent(sellerName)}` : ""
      }`,
    savedMaterials: "/dashboard/marketplace/materials/saved",
    dashboardCart: "/dashboard/marketplace/cart",
    dashboardCheckout: "/dashboard/marketplace/checkout",
    orders: "/dashboard/marketplace/orders",
    paymentCallback: "/dashboard/orders/payment-callback",
    listedMaterials: "/dashboard/marketplace/materials/listed",
    materialsCompare: "/dashboard/marketplace/materials/compare",
    reports: "/dashboard/reports",
    messages: "/dashboard/messages",
    support: "/dashboard/support",
  },
  enterprise: {
    bookService: "/enterprise/book-service",
    bookMaintenance: "/enterprise/book-maintenance",
    bookMeeting: "/enterprise/book-meeting",
    success: "/enterprise/success",
  },

  aboutUs: "/about-us",
  policy: "/policy",
  terms: "/terms",
  cookiePolicy: "/cookie-policy",
  how: "/how-it-works",
  faq: "/faq",
  guides: "/guides",
  helpCenter: "/help-center",
  blog: "/blog",
  news: "/news",
  tips: "/tips",
  testimonial: "/testimonial",
  completeProfile: "/dashboard/profile/complete",
};
