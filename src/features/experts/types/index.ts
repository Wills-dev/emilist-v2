import { CompleteProfileForm } from "@/features/auth/types";
import type { BusinessLevel } from "../constants/businessLevels";

export type NoticePeriodType = "day(s)" | "week(s)" | "month(s)";

export interface BusinessProfileState {
  level: BusinessLevel | "";
  services: string[];
  coverageArea: string[];

  businessName: string;
  yearFounded: string;
  numberOfEmployee: string;

  businessAddress: string;
  businessState: string;
  businessCountry: string;

  startingPrice: string;
  currency: string;
  rateUnit: string;
  noticePeriod: string;

  businessDescription: string;
}

export interface Certification {
  issuingOrganisation: string;
  verificationNumber: string;
  issuingDate: string;
  expiringDate: string;
  isVerified: boolean;
  isCertificateExpire: boolean;

  image?: File | null;
  preview?: string;
}

export interface Membership {
  organisation: string;
  positionHeld: string;
  startDate: string;
  endDate: string;
  isMembershipExpire: boolean;
}

export interface Insurance {
  issuingOrganisation: string;
  coverage: string;
  description: string;
}

export interface BusinessPayloadType {
  level: BusinessLevel;
  services: string[];
  coverageArea: string[];
  businessName: string;
  yearFounded: string;
  numberOfEmployee: string;
  businessAddress: string;
  businessState: string;
  businessCountry: string;
  startingPrice: string;
  currency: string;
  rateUnit: string;
  noticePeriod: string;
  businessDescription: string;
  certifications?: Certification[];
  memberships?: Membership[];
  insurances?: Insurance[];
}

export interface NewExpertFormType {
  profile: CompleteProfileForm;
  displayImage?: File;
  businessImages: File[];
  certificate?: (File | null | undefined)[] | [];
  business: BusinessPayloadType;
}
export interface DashboardExpertFixture {
  id: string;
  imgUrl: string;
  businessName: string;
  isVerified: boolean;
  rating: number;
  noOfReviews: number;
  price: number;
  period: string;
  currency: string;
  location: string;
  state: string;
  noOfCompletedJobs: number;
  serviceType: string;
  level: string;
  isLiked: boolean;
}

export interface CompareExpertItem {
  image?: string;
  id: string;
  name: string;
  price: number;
  currency: string;
  period: string;
  rating: number;
  reviewCount: number;
  credentials: string[];
  about: string;
  experience: string;
  serviceCategory: string;
  jobsCompleted: number;
  noticePeriod: string;
  location: string;
  languages: string;
  insurance: string;
}
