import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import {
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Edit3,
  FileBadge2,
  Globe,
  Hash,
  Image as ImageIcon,
  Info,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  School,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
} from "lucide-react";
import { toast } from "react-toastify";
import api from "../../services/api.js";
import { useSchoolBranding } from "../../context/SchoolBrandingContext.jsx";
import { CanButton, getUserFromStorage } from "../../config/access.jsx";
import { Input, SelectInput } from "../../components/ui/FormControls.jsx";
import AddressPicker from "../../components/ui/AddressPicker.jsx";
import { postalSelection } from "../../utils/addressReference.js";
import { notifyApiError } from "../../services/apiErrors.js";
import { SpinnerLoader } from "../../components/ui/Loader.jsx";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const SCHOOL_TYPE_LABELS = {
  primary: "Primary School",
  secondary: "Secondary School",
  senior: "Senior Secondary",
  college: "College",
  university: "University",
};

function SectionCard({ icon: Icon, title, subtitle, badge, children }) {
  return (
    <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-2)]/45 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-color)] pb-4">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400">
            <Icon size={17} aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>
            )}
          </div>
        </div>
        {badge}
      </div>
      {children}
    </section>
  );
}

function ReadOnlyField({ icon: Icon, label, value, mono = false, isLink = false }) {
  const display = value === 0 ? "0" : value ? String(value).trim() : "";

  return (
    <div className="flex items-start gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5">
      {Icon && (
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] text-orange-500">
          <Icon size={14} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {label}
        </p>
        {display ? (
          isLink ? (
            <a
              href={display.startsWith("http") ? display : `https://${display}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate text-xs font-bold text-orange-500 hover:underline font-mono"
            >
              {display}
            </a>
          ) : (
            <p
              className={`break-words text-xs font-bold text-[var(--text-primary)] ${
                mono ? "font-mono" : ""
              }`}
            >
              {display}
            </p>
          )
        ) : (
          <p className="text-xs italic text-[var(--text-secondary)] opacity-75">
            Not specified
          </p>
        )}
      </div>
    </div>
  );
}

function MediaAssetCard({
  inputId,
  title,
  hint,
  recommendedSpec,
  previewUrl,
  fileName,
  emptyTitle,
  isUploading,
  progress,
  isDragging,
  loadError,
  isBanner = false,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileSelect,
  onRemove,
  onImageError,
}) {
  const hasPreview = Boolean(previewUrl) && !loadError;

  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
        isDragging
          ? "border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/20"
          : "border-[var(--border-color)] bg-[var(--surface-1)]"
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="text-xs font-extrabold text-[var(--text-primary)]">{title}</h4>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{hint}</p>
          </div>
          {hasPreview && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={11} aria-hidden="true" /> Active
            </span>
          )}
        </div>

        <input
          type="file"
          id={inputId}
          accept="image/*"
          onChange={onFileSelect}
          className="hidden"
          disabled={isUploading}
        />

        {isUploading ? (
          <div className="flex h-36 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-orange-500/40 bg-orange-500/5 px-5 text-center">
            <div className="w-full max-w-xs space-y-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <SpinnerLoader size="xs" /> Uploading… {progress}%
              </p>
            </div>
          </div>
        ) : hasPreview ? (
          <div
            className={`group relative overflow-hidden rounded-xl border border-[var(--border-color)] ${
              isBanner
                ? "h-36 bg-[var(--surface-2)]"
                : "flex h-36 items-center justify-center bg-slate-50 p-3 dark:bg-stone-900/90"
            }`}
          >
            <img
              src={previewUrl}
              alt={`${title} preview`}
              onError={onImageError}
              className={
                isBanner
                  ? "h-full w-full object-cover"
                  : "max-h-28 max-w-full rounded-lg object-contain"
              }
            />
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-color)] bg-[var(--surface-2)]/50 px-4 text-center transition hover:border-orange-500/70 hover:bg-orange-500/5"
          >
            <span className="grid size-10 place-items-center rounded-xl border border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400">
              <Upload size={18} aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-[var(--text-primary)]">{emptyTitle}</p>
              <p className="text-[11px] text-[var(--text-secondary)]">{recommendedSpec}</p>
            </div>
          </label>
        )}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
          <ImageIcon size={13} className="shrink-0 text-orange-500" aria-hidden="true" />
          <span className="truncate font-medium">
            {hasPreview ? fileName || `${title} uploaded` : recommendedSpec}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <label
            htmlFor={inputId}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-primary)] transition hover:border-orange-500/50 hover:text-orange-600 dark:hover:text-orange-400 ${
              isUploading ? "pointer-events-none opacity-50" : "cursor-pointer"
            }`}
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>{hasPreview ? "Replace" : "Choose File"}</span>
          </label>

          {hasPreview && (
            <CanButton id="UPDATE_SETTINGS">
              <button
                type="button"
                onClick={onRemove}
                disabled={isUploading}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-400 cursor-pointer"
                title={`Remove ${title.toLowerCase()}`}
              >
                <Trash2 size={12} aria-hidden="true" />
                <span>Remove</span>
              </button>
            </CanButton>
          )}
        </div>
      </div>
    </div>
  );
}

const SchoolProfileSettings = ({
  settings = {},
  setSettings,
  handleChange,
  isEditing = false,
  canEdit = false,
  onStartEdit,
  syncSavedSettings,
}) => {
  const { updateBranding } = useSchoolBranding();
  const authUser = useSelector((state) => state.auth?.user);
  const userRole = (authUser?.role || getUserFromStorage()?.role || "")
    .toLowerCase()
    .replace(/_/g, "-");
  const isStudent = userRole === "student";

  const logoPreview = settings?.schoolLogo || settings?.companyLogo || "";
  const bannerPreview = settings?.schoolBanner || "";

  const [isLogoUploading, setLogoUploading] = useState(false);
  const [isBannerUploading, setBannerUploading] = useState(false);
  const [logoProgress, setLogoProgress] = useState(0);
  const [bannerProgress, setBannerProgress] = useState(0);
  const [isLogoDragging, setLogoDragging] = useState(false);
  const [isBannerDragging, setBannerDragging] = useState(false);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const [bannerLoadError, setBannerLoadError] = useState(false);

  useEffect(() => {
    setLogoLoadError(false);
  }, [logoPreview]);

  useEffect(() => {
    setBannerLoadError(false);
  }, [bannerPreview]);

  const applyFields = (fields) => {
    if (typeof setSettings === "function") {
      setSettings((prev) => ({ ...prev, ...fields }));
      return;
    }
    Object.entries(fields).forEach(([name, value]) => {
      handleChange?.({
        target: { name, value: value ?? "", type: "text" },
      });
    });
  };

  const validateImageFile = (file) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (JPG, PNG, GIF, SVG, or WEBP).");
      return false;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("File size must be less than 5MB.");
      return false;
    }
    return true;
  };

  const uploadProfileImage = async (file, type) => {
    if (!file || !validateImageFile(file)) return;

    const formData = new FormData();
    formData.append("image", file);
    formData.append("type", type);

    const setUploading = type === "logo" ? setLogoUploading : setBannerUploading;
    const setProgress = type === "logo" ? setLogoProgress : setBannerProgress;

    try {
      setUploading(true);
      setProgress(0);

      const res = await api.post("/erp/uploads/profile-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (!e.total) return;
          setProgress(Math.round((e.loaded / e.total) * 100));
        },
      });

      const image = res.data?.image || {};
      const imageUrl = image.url || "";
      const fileName = image.name || file.name;

      if (type === "logo") {
        const logoFields = {
          schoolLogo: imageUrl,
          companyLogo: imageUrl,
          schoolLogoPublicId: image.publicId || "",
          schoolLogoAssetId: image.assetId || "",
          schoolLogoName: fileName,
        };
        applyFields(logoFields);
        syncSavedSettings?.(logoFields);
        setLogoLoadError(false);
        updateBranding({ schoolLogo: imageUrl });
        toast.success("School logo uploaded successfully!");
      } else {
        const bannerFields = {
          schoolBanner: imageUrl,
          schoolBannerPublicId: image.publicId || "",
          schoolBannerAssetId: image.assetId || "",
          schoolBannerName: fileName,
        };
        applyFields(bannerFields);
        syncSavedSettings?.(bannerFields);
        setBannerLoadError(false);
        toast.success("School banner uploaded successfully!");
      }
    } catch (error) {
      console.error(error);
      notifyApiError(error, `Failed to upload ${type}`);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleFileSelect = (e, type) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) uploadProfileImage(file, type);
  };

  const handleDragOver = (e, type) => {
    e.preventDefault();
    e.stopPropagation();
    if (type === "logo") setLogoDragging(true);
    else setBannerDragging(true);
  };

  const handleDragLeave = (e, type) => {
    e.preventDefault();
    e.stopPropagation();
    if (type === "logo") setLogoDragging(false);
    else setBannerDragging(false);
  };

  const handleDrop = (e, type) => {
    e.preventDefault();
    e.stopPropagation();
    if (type === "logo") setLogoDragging(false);
    else setBannerDragging(false);

    const file = e.dataTransfer?.files?.[0];
    if (file) uploadProfileImage(file, type);
  };

  const deleteLogo = () => {
    applyFields({
      schoolLogo: "",
      companyLogo: "",
      schoolLogoPublicId: "",
      schoolLogoAssetId: "",
      schoolLogoName: "",
    });
    updateBranding({ schoolLogo: "" });
    toast.success("Logo removed. Click Save Configuration to confirm.");
  };

  const deleteBanner = () => {
    applyFields({
      schoolBanner: "",
      schoolBannerPublicId: "",
      schoolBannerAssetId: "",
      schoolBannerName: "",
    });
    toast.success("Banner removed. Click Save Configuration to confirm.");
  };

  const campusLocationText = [settings?.city, settings?.state, settings?.country]
    .filter(Boolean)
    .join(", ");

  const HeroCard = (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] shadow-sm">
      <div className="relative h-32 w-full overflow-hidden sm:h-44">
        {bannerPreview && !bannerLoadError ? (
          <>
            <img
              src={bannerPreview}
              alt="School banner preview"
              onError={() => setBannerLoadError(true)}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/15" />
          </>
        ) : (
          <div className="relative h-full w-full bg-gradient-to-r from-stone-900 via-orange-950/80 to-stone-900">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fb923c_1px,transparent_1px)] [background-size:16px_16px]" />
            {isEditing && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1 text-[11px] font-semibold text-white/75 backdrop-blur-sm">
                  Upload a campus banner below to personalize your header
                </span>
              </div>
            )}
          </div>
        )}

        <div className="absolute right-3 top-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
            {isEditing ? (
              <>
                <Sparkles size={11} className="text-orange-400" aria-hidden="true" />
                Live Identity Preview
              </>
            ) : isStudent ? (
              <>
                <Info size={11} className="text-orange-400" aria-hidden="true" />
                Student Reference View
              </>
            ) : (
              <>
                <ShieldCheck size={11} className="text-emerald-400" aria-hidden="true" />
                Institutional Profile
              </>
            )}
          </span>
        </div>
      </div>

      <div className="relative z-10 -mt-10 flex flex-col gap-4 px-5 pb-5 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-[var(--surface-1)] bg-white p-2 shadow-lg dark:bg-[#242220] sm:size-24">
            {logoPreview && !logoLoadError ? (
              <img
                src={logoPreview}
                alt="School logo preview"
                onError={() => setLogoLoadError(true)}
                className="h-full w-full object-contain"
              />
            ) : (
              <School size={32} className="text-orange-500" aria-hidden="true" />
            )}
          </div>

          <div className="space-y-1 pt-1 sm:pb-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-[var(--text-primary)] sm:text-xl">
                {settings?.schoolName?.trim() || "Institutional Profile"}
              </h2>
              {settings?.schoolCode && (
                <span className="rounded-md border border-orange-500/25 bg-orange-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-orange-600 dark:text-orange-400">
                  {settings.schoolCode}
                </span>
              )}
              {settings?.schoolType && SCHOOL_TYPE_LABELS[settings.schoolType] && (
                <span className="rounded-md border border-[var(--border-color)] bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                  {SCHOOL_TYPE_LABELS[settings.schoolType]}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
              {settings?.schoolMotto ? (
                <span className="italic">"{settings.schoolMotto}"</span>
              ) : (
                <span className="opacity-75">
                  {isEditing ? "Add your school motto & details below" : "Empowering minds, transforming futures"}
                </span>
              )}
              {campusLocationText && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} className="text-orange-500" aria-hidden="true" />
                  {campusLocationText}
                </span>
              )}
            </div>
          </div>
        </div>

        {settings?.principalName && (
          <div className="inline-flex items-center gap-2 self-start rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] px-3 py-1.5 text-xs sm:self-end">
            <UserCheck size={14} className="text-orange-500" aria-hidden="true" />
            <span className="text-[var(--text-secondary)]">Principal:</span>
            <span className="font-bold text-[var(--text-primary)]">
              {settings.principalName}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  // View Mode (for both Student read-only & Admin before clicking Edit)
  if (isStudent || !isEditing) {
    return (
      <div className="space-y-6">
        {HeroCard}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SectionCard
            icon={Building2}
            title="School Information"
            subtitle="Institutional registration, code, and board affiliation."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ReadOnlyField icon={Building2} label="School Name" value={settings?.schoolName} />
              <ReadOnlyField icon={Hash} label="School Code" value={settings?.schoolCode} mono />
              <ReadOnlyField
                icon={FileBadge2}
                label="Registration Number"
                value={settings?.registrationNumber}
                mono
              />
              <ReadOnlyField
                icon={Award}
                label="Affiliation Number"
                value={settings?.affiliationNumber}
                mono
              />
              <ReadOnlyField
                icon={School}
                label="School Type"
                value={SCHOOL_TYPE_LABELS[settings?.schoolType] || settings?.schoolType}
              />
              <ReadOnlyField
                icon={Calendar}
                label="Established Year"
                value={settings?.establishedYear}
                mono
              />
            </div>
          </SectionCard>

          <SectionCard
            icon={Phone}
            title="Official Communication"
            subtitle="Primary contact channels and institutional website."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ReadOnlyField
                icon={Mail}
                label="Email Address"
                value={settings?.contactEmail}
                mono
              />
              <ReadOnlyField
                icon={Phone}
                label="Phone Number"
                value={settings?.schoolPhone}
                mono
              />
              <ReadOnlyField
                icon={Phone}
                label="Alternate Phone"
                value={settings?.alternatePhone}
                mono
              />
              <ReadOnlyField
                icon={Globe}
                label="Website URL"
                value={settings?.websiteUrl}
                isLink
              />
            </div>
          </SectionCard>

          <SectionCard
            icon={MapPin}
            title="Campus Location & Postal Address"
            subtitle="Primary campus address synced across transport and official records."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <ReadOnlyField
                  icon={MapPin}
                  label="Street & Premises Address"
                  value={[settings?.addressLine1, settings?.addressLine2]
                    .filter(Boolean)
                    .join(", ")}
                />
              </div>
              <ReadOnlyField label="City" value={settings?.city} />
              <ReadOnlyField label="State / Province" value={settings?.state} />
              <ReadOnlyField label="Country" value={settings?.country} />
              <ReadOnlyField label="Postal Code" value={settings?.postalCode} mono />
            </div>
          </SectionCard>

          <SectionCard
            icon={Sparkles}
            title="Branding & Visual Assets"
            subtitle="Institution motto, leadership, logo, and campus banner."
            badge={
              !isStudent && canEdit && onStartEdit ? (
                <button
                  type="button"
                  onClick={onStartEdit}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] hover:border-orange-500/50 hover:text-orange-500 transition cursor-pointer"
                >
                  <Edit3 size={11} /> Edit Assets
                </button>
              ) : null
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ReadOnlyField icon={Sparkles} label="School Motto" value={settings?.schoolMotto} />
              <ReadOnlyField icon={UserCheck} label="Principal Name" value={settings?.principalName} />
            </div>

            {!isStudent && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[var(--text-primary)]">
                      School Logo
                    </span>
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                      {logoPreview && !logoLoadError ? "Uploaded" : "Not set"}
                    </span>
                  </div>
                  {logoPreview && !logoLoadError ? (
                    <div className="flex h-24 items-center justify-center rounded-lg border border-[var(--border-color)] bg-slate-50 p-2 dark:bg-stone-900/90">
                      <img
                        src={logoPreview}
                        alt="School logo"
                        onError={() => setLogoLoadError(true)}
                        className="max-h-20 max-w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                      No logo uploaded
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[var(--text-primary)]">
                      Campus Banner
                    </span>
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                      {bannerPreview && !bannerLoadError ? "Uploaded" : "Not set"}
                    </span>
                  </div>
                  {bannerPreview && !bannerLoadError ? (
                    <div className="h-24 overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)]">
                      <img
                        src={bannerPreview}
                        alt="Campus banner"
                        onError={() => setBannerLoadError(true)}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                      No banner uploaded
                    </div>
                  )}
                </div>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    );
  }

  // Edit Mode
  return (
    <div className="space-y-6">
      {HeroCard}

      {/* School Information */}
      <SectionCard
        icon={Building2}
        title="School Information"
        subtitle="Core institutional identity displayed across ID cards, reports, and portals."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="School Name"
            required
            type="text"
            name="schoolName"
            icon={<Building2 size={14} />}
            value={settings.schoolName || ""}
            onChange={handleChange}
            placeholder="e.g. St. Mary's Academy"
          />

          <Input
            label="School Code"
            type="text"
            name="schoolCode"
            icon={<Hash size={14} />}
            value={settings.schoolCode || ""}
            onChange={handleChange}
            placeholder="e.g. SMA-001"
          />

          <Input
            label="Registration Number"
            type="text"
            name="registrationNumber"
            icon={<FileBadge2 size={14} />}
            value={settings.registrationNumber || ""}
            onChange={handleChange}
            placeholder="e.g. REG-2024-001"
          />

          <Input
            label="Affiliation Number"
            type="text"
            name="affiliationNumber"
            icon={<Award size={14} />}
            value={settings.affiliationNumber || ""}
            onChange={handleChange}
            placeholder="e.g. AFF-2024-001"
          />

          <SelectInput
            label="School Type"
            name="schoolType"
            value={settings.schoolType || ""}
            onChange={handleChange}
          >
            <option value="">Select School Type</option>
            <option value="primary">Primary School</option>
            <option value="secondary">Secondary School</option>
            <option value="senior">Senior Secondary</option>
            <option value="college">College</option>
            <option value="university">University</option>
          </SelectInput>

          <Input
            label="Established Year"
            type="number"
            name="establishedYear"
            icon={<Calendar size={14} />}
            value={settings.establishedYear || ""}
            onChange={handleChange}
            placeholder="e.g. 2010"
            min="1800"
            max={new Date().getFullYear()}
          />
        </div>
      </SectionCard>

      {/* Contact Information */}
      <SectionCard
        icon={Phone}
        title="Contact Information"
        subtitle="Official communication channels for parents, students, and staff."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="Email Address"
            required
            type="email"
            name="contactEmail"
            icon={<Mail size={14} />}
            value={settings.contactEmail || ""}
            onChange={handleChange}
            placeholder="info@school.com"
          />

          <Input
            label="Phone Number"
            required
            type="tel"
            name="schoolPhone"
            icon={<Phone size={14} />}
            value={settings.schoolPhone || ""}
            onChange={handleChange}
            placeholder="+91 98765 43210"
          />

          <Input
            label="Alternate Phone"
            type="tel"
            name="alternatePhone"
            icon={<Phone size={14} />}
            value={settings.alternatePhone || ""}
            onChange={handleChange}
            placeholder="+91 98765 43211"
          />

          <Input
            label="Website URL"
            type="url"
            name="websiteUrl"
            icon={<Globe size={14} />}
            value={settings.websiteUrl || ""}
            onChange={handleChange}
            placeholder="https://www.school.com"
          />
        </div>
      </SectionCard>

      {/* Campus Location & Address */}
      <SectionCard
        icon={MapPin}
        title="Campus Location & Address"
        subtitle="Canonical school address synced across transport routing and certificates."
      >
        <div className="space-y-4">
          <AddressPicker
            label="Address Line 1"
            required
            name="addressLine1"
            value={settings.addressLine1 || ""}
            onSelectAddress={(picked) =>
              setSettings((current) => ({ ...current, ...postalSelection(picked) }))
            }
            placeholder="Search campus street address, landmark, or city..."
          />

          <Input
            label="Address Line 2"
            type="text"
            name="addressLine2"
            value={settings.addressLine2 || ""}
            onChange={handleChange}
            placeholder="Building, campus wing, landmark (optional)"
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label="City"
              required
              type="text"
              name="city"
              value={settings.city || ""}
              onChange={handleChange}
              placeholder="e.g. Mumbai"
            />

            <Input
              label="State / Province"
              required
              type="text"
              name="state"
              value={settings.state || ""}
              onChange={handleChange}
              placeholder="e.g. Maharashtra"
            />

            <Input
              label="Country"
              required
              type="text"
              name="country"
              value={settings.country || ""}
              onChange={handleChange}
              placeholder="e.g. India"
            />

            <Input
              label="Postal Code"
              required
              type="text"
              name="postalCode"
              value={settings.postalCode || ""}
              onChange={handleChange}
              placeholder="e.g. 400001"
            />
          </div>
        </div>
      </SectionCard>

      {/* Branding & Media Assets */}
      <SectionCard
        icon={Sparkles}
        title="Branding & Visual Assets"
        subtitle="Customize your motto, leadership signature, official logo, and campus banner."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="School Motto"
            type="text"
            name="schoolMotto"
            icon={<Sparkles size={14} />}
            value={settings.schoolMotto || ""}
            onChange={handleChange}
            placeholder="e.g. Excellence in Education"
          />

          <Input
            label="Principal Name"
            type="text"
            name="principalName"
            icon={<UserCheck size={14} />}
            value={settings.principalName || ""}
            onChange={handleChange}
            placeholder="e.g. Dr. John Smith"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <MediaAssetCard
              inputId="logoInput"
              title="School Logo"
              hint="Shown in sidebar, login, ID cards, and receipts"
              recommendedSpec="Square PNG, SVG, JPG or WEBP • Max 5MB"
              emptyTitle="Drop your logo here or click to browse"
              previewUrl={logoPreview}
              fileName={settings.schoolLogoName}
              isUploading={isLogoUploading}
              progress={logoProgress}
              isDragging={isLogoDragging}
              loadError={logoLoadError}
              onDragOver={(e) => handleDragOver(e, "logo")}
              onDragLeave={(e) => handleDragLeave(e, "logo")}
              onDrop={(e) => handleDrop(e, "logo")}
              onFileSelect={(e) => handleFileSelect(e, "logo")}
              onRemove={deleteLogo}
              onImageError={() => setLogoLoadError(true)}
            />
          </div>

          <div className="lg:col-span-7">
            <MediaAssetCard
              inputId="bannerInput"
              title="Campus Banner"
              hint="Displayed on public portal and student school profile"
              recommendedSpec="Wide 16:5 JPG, PNG, GIF or WEBP • Max 5MB"
              emptyTitle="Drop your campus banner here or click to browse"
              previewUrl={bannerPreview}
              fileName={settings.schoolBannerName}
              isUploading={isBannerUploading}
              progress={bannerProgress}
              isDragging={isBannerDragging}
              loadError={bannerLoadError}
              isBanner
              onDragOver={(e) => handleDragOver(e, "banner")}
              onDragLeave={(e) => handleDragLeave(e, "banner")}
              onDrop={(e) => handleDrop(e, "banner")}
              onFileSelect={(e) => handleFileSelect(e, "banner")}
              onRemove={deleteBanner}
              onImageError={() => setBannerLoadError(true)}
            />
          </div>
        </div>
      </SectionCard>
    </div>
  );
};

export default SchoolProfileSettings;
