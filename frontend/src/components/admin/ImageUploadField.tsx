import React, { useRef, useState } from "react";
import { Loader2, Upload, X, Image as ImageIcon } from "lucide-react";
import axios from "@/lib/axios";
import { useToast } from "@/hooks/use-toast";
import { compressImageForUpload } from "@/lib/compressImage";

interface ImageUploadFieldProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label = "Image",
  value,
  onChange,
  placeholder = "Or paste image URL (Cloudinary)",
}) => {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please select an image file", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const optimized = await compressImageForUpload(file);
      const fd = new FormData();
      fd.append("file", optimized);
      fd.append("alt", file.name.replace(/\.[^.]+$/, ""));
      const res = await axios.post("/admin/media/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });
      const url = res.data?.asset?.cloudinaryUrl;
      if (url) {
        onChange(url);
        toast({ title: "Image uploaded to Cloudinary" });
      } else {
        throw new Error("No URL returned");
      }
    } catch (err: any) {
      toast({
        title: "Image upload failed",
        description: err?.response?.data?.message || "Could not upload image.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <ImageIcon size={14} className="text-brand-600" /> {label}
        </span>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60 transition"
        >
          {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
          {uploading ? "Uploading..." : value ? "Change Image (PC)" : "Upload from PC"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {value && (
        <div className="relative rounded-lg border border-slate-200 bg-white p-2 flex items-center justify-center">
          <img
            src={value}
            alt="Uploaded preview"
            className="max-h-40 rounded-md object-contain"
          />
          <button
            type="button"
            onClick={() => onChange("")}
            title="Remove image"
            className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-brand-600"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-600"
      />
    </div>
  );
};

export default ImageUploadField;
