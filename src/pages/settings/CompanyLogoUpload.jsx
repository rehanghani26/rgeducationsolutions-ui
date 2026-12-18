import { uploadFiles } from '../../services/fileService.js';
import FileImage from '../../components/ui/FileImage.jsx';
import React, { useEffect, useMemo, useState } from "react";
import { ImagePlus, Trash2, UploadCloud, X } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../services/api.js";
import { useSchoolBranding } from "../../context/SchoolBrandingContext.jsx";
import { Input } from '../../components/ui/FormControls.jsx';
import { notifyApiError } from "../../services/apiErrors.js";
import { SpinnerLoader } from "../../components/ui/Loader.jsx";

const allowedTypes = ["image/jpeg", "image/png", "image/svg+xml", "image/webp"];
const maxFileSize = 5 * 1024 * 1024;

const CompanyLogoUpload = ({ companyLogo, onLogoChange }) => {
  const { updateBranding } = useSchoolBranding();
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(companyLogo || "");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setUploading] = useState(false);
  const [isRemoving, setRemoving] = useState(false);
  const [progress, setProgress] = useState(0);

  const isLocalPreview = useMemo(
    () => previewUrl && previewUrl !== companyLogo,
    [companyLogo, previewUrl]
  );

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(companyLogo || "");
    }
  }, [companyLogo, selectedFile]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const validateFile = (file) => {
    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPG, PNG, SVG, and WEBP images are allowed.");
      return false;
    }

    if (file.size > maxFileSize) {
      toast.error("File size must be less than 5MB.");
      return false;
    }

    return true;
  };

  const chooseFile = (file) => {
    if (!file || !validateFile(file)) return;

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setProgress(0);
  };

  const handleFileInput = (event) => {
    chooseFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    chooseFile(event.dataTransfer.files?.[0]);
  };

  const cancelSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(companyLogo || "");
    setProgress(0);
  };

  const uploadLogo = async () => {
    if (!selectedFile) {
      toast.error("Please select a logo first.");
      return;
    }

    try {
      setUploading(true);
      setProgress(0);

      const response = await uploadFiles("/company/upload-logo", selectedFile, {
        field: "logo",
        onUploadProgress: (event) => {
          if (!event.total) return;
          setProgress(Math.round((event.loaded / event.total) * 100));
        },
      });

      const uploadedLogo = response.id;
      if (!uploadedLogo) throw new Error("The upload did not return a file ID.");
      await api.patch("/company/logo", { id: uploadedLogo, originalName: response.originalName });
      onLogoChange(uploadedLogo);
      updateBranding({ schoolLogo: uploadedLogo });
      setSelectedFile(null);
      setPreviewUrl(uploadedLogo);
      toast.success(response.message || "Company logo uploaded successfully.");
    } catch (err) {
      notifyApiError(err, "Failed to upload company logo.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const removeLogo = async () => {
    try {
      setRemoving(true);
      const res = await api.delete("/company/logo");
      onLogoChange("");
      updateBranding({ schoolLogo: "" });
      setSelectedFile(null);
      setPreviewUrl("");
      toast.success(res.data.message || "Company logo removed successfully.");
    } catch (err) {
      notifyApiError(err, "Failed to remove company logo.");
    } finally {
      setRemoving(false);
    }
  };

  const handleIsDraggingChange = (event) => {
    event.preventDefault();
    setIsDragging(true);
  };

  return (
    <div className="bg-[var(--surface-1)] border border-[var(--border-color)] rounded-2xl p-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h4 className="font-extrabold text-sm text-[var(--text-primary)]">
            Company Logo
          </h4>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            JPG, PNG, SVG, WEBP up to 5MB
          </p>
        </div>

        {previewUrl && (
          <button
            type="button"
            onClick={selectedFile ? cancelSelection : removeLogo}
            disabled={isUploading || isRemoving}
            className="p-2 rounded-lg hover:bg-red-500/10 text-red-500 disabled:opacity-50"
            title={selectedFile ? "Cancel selection" : "Remove logo"}
          >
            {selectedFile ? <X size={16} /> : <Trash2 size={16} />}
          </button>
        )}
      </div>

      <div
        onDragOver={handleIsDraggingChange}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-5 text-center transition ${
          isDragging
            ? "border-orange-500 bg-orange-500/10"
            : "border-[var(--border-color)] bg-[var(--surface-2)]/40"
        }`}
      >
        {previewUrl ? (
          <div className="flex flex-col items-center gap-3">
            <FileImage
              src={previewUrl}
              alt="Company logo preview"
              className="h-20 max-w-[220px] object-contain rounded-lg bg-white dark:bg-stone-900 border border-[var(--border-color)] p-2"
            />
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {isLocalPreview ? "Preview ready to upload" : "Current company logo"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <ImagePlus size={26} className="mx-auto text-orange-500" />
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Drop your company logo here
            </p>
          </div>
        )}

        <label className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-[var(--surface-2)] border border-[var(--border-color)] hover:border-orange-500/50 text-xs font-bold text-[var(--text-primary)] cursor-pointer">
          <UploadCloud size={15} />
          Choose Logo
          <Input
            type="file"
            accept=".jpg,.jpeg,.png,.svg,.webp,image/jpeg,image/png,image/svg+xml,image/webp"
            onChange={handleFileInput}
            className="hidden"
          />
        </label>
      </div>

      {isUploading && (
        <div className="space-y-2">
          <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] inline-flex items-center gap-1.5">
            <SpinnerLoader size="xs" /> Uploading... {progress}%
          </p>
        </div>
      )}

      <div className="flex justify-end gap-2">
        {selectedFile && (
          <button
            type="button"
            onClick={uploadLogo}
            disabled={isUploading}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold py-2.5 px-4 rounded-lg text-xs shadow-sm shadow-orange-500/25 disabled:opacity-50"
          >
            {isUploading ? <SpinnerLoader size="xs" tone="white" /> : <UploadCloud size={15} />}
            Upload Logo
          </button>
        )}

        {companyLogo && !selectedFile && (
          <button
            type="button"
            onClick={removeLogo}
            disabled={isRemoving}
            className="inline-flex items-center gap-2 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 font-bold py-2.5 px-4 rounded-lg text-xs disabled:opacity-50"
          >
            {isRemoving ? <SpinnerLoader size="xs" /> : <Trash2 size={15} />}
            Remove Logo
          </button>
        )}
      </div>
    </div>
  );
};

export default CompanyLogoUpload;
