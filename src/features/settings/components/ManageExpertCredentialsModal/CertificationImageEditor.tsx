"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { validateImage } from "@/lib/helpers/imageValidation";
import { credentialDocumentUrl } from "../../helpers/credentialForm";

export default function CertificationImageEditor({ certificate, file, name, inputId, onSelect, onDelete }: {
  certificate?: string; file?: File; name: string; inputId: string;
  onSelect?: (file?: File) => void; onDelete?: () => void;
}) {
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  const document = credentialDocumentUrl(certificate);
  const source = file && preview?.file === file ? preview.url : document;
  return <div className="col-span-full space-y-3">
    <p className="text-sm text-[#474C48]">Certificate</p>
    {source ? <>
      {(file || /\.(png|jpe?g|webp|gif|avif)(?:[?#]|$)/i.test(source)) && <div className="relative h-48 overflow-hidden rounded-lg border border-[#E4E7EC] bg-[#F9F9F9]"><Image src={source} alt={`Certificate from ${name || "issuing organisation"}`} fill sizes="(max-width: 640px) 100vw, 640px" className="object-contain" unoptimized /></div>}
      <a href={source} target="_blank" rel="noopener noreferrer" className="text-sm text-[#6667FF] underline">View certificate</a>
    </> : <p className="text-sm text-[#737774]">No certificate uploaded.</p>}
    {onSelect && <label className="block space-y-2 text-sm text-[#474C48]" htmlFor={inputId}><span>{document ? "Replace certificate image" : "Upload certificate image"}</span><input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-[#F0FDF5] file:px-3 file:py-2 file:text-[#18A154]" onChange={(event) => {
      const selected = event.target.files?.[0];
      event.target.value = "";
      if (!selected) return;
      const error = validateImage(selected);
      if (error) { toast.error(error); return; }
      setPreview({ file: selected, url: URL.createObjectURL(selected) });
      onSelect(selected);
    }} /></label>}
    {file && <button type="button" onClick={() => { setPreview(null); onSelect?.(undefined); }} className="text-xs text-[#737774] underline">Discard replacement</button>}
    {document && onDelete && <button type="button" onClick={onDelete} className="block text-sm text-[#FF5D7A] underline">Delete image only</button>}
  </div>;
}
