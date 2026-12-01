import type { ExpertCertification } from "../types/expertService";

export const appendCertificationFields = (formData: FormData, certifications: ExpertCertification[]) => {
  const records = certifications.map((item, index) => {
    if (item.imageFile) formData.append(`certificate_${index}`, item.imageFile);
    const id = item.id || item._id;
    return {
      ...(id ? { id } : {}),
      issuingOrganisation: item.issuingOrganisation,
      verificationNumber: item.verificationNumber,
      issuingDate: item.issuingDate,
      expiringDate: item.isCertificateExpire ? "" : item.expiringDate,
      isCertificateExpire: item.isCertificateExpire,
    };
  });
  formData.append("certification", JSON.stringify(records));
};
