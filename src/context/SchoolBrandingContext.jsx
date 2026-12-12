import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import api from "../services/api.js";
import { getUserFromStorage, hasModuleAccess } from "../config/access.jsx";
import { getGlobalCampusAddress, setGlobalCampusAddress } from "../utils/globalAddress.js";

const BRANDING_STORAGE_KEY = "rg_school_branding";

const defaultBranding = {
  schoolLogo: "",
  schoolName: "RGES",
  schoolMotto: "School ERP",
  schoolAddress: "",
};

const getStoredBranding = () => {
  if (typeof window === "undefined") return defaultBranding;
  try {
    const rawSchool = window.localStorage.getItem("rges_school_info");
    if (rawSchool) {
      const parsedSchool = JSON.parse(rawSchool);
      if (parsedSchool?.schoolName) {
        return {
          schoolLogo: parsedSchool.schoolLogo || "",
          schoolName: parsedSchool.schoolName,
          schoolMotto: parsedSchool.schoolMotto || defaultBranding.schoolMotto,
          schoolAddress: getGlobalCampusAddress()?.label || "",
        };
      }
    }

    const raw = window.localStorage.getItem(BRANDING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const isLegacyDefault = parsed.schoolName === "RG EduCore" &&
        !parsed.schoolLogo && parsed.schoolMotto === defaultBranding.schoolMotto;
      return {
        schoolLogo: parsed.schoolLogo || "",
        schoolName: isLegacyDefault ? defaultBranding.schoolName : parsed.schoolName || defaultBranding.schoolName,
        schoolMotto: parsed.schoolMotto || defaultBranding.schoolMotto,
        schoolAddress: getGlobalCampusAddress()?.label || "",
      };
    }
  } catch (err) {
    // ignore parse error
  }
  return defaultBranding;
};

const SchoolBrandingContext = createContext(null);

export const SchoolBrandingProvider = ({ children }) => {
  const [branding, setBranding] = useState(getStoredBranding);

  const updateBranding = useCallback((newValues) => {
    setBranding((prev) => {
      const updated = {
        schoolLogo:
          newValues.schoolLogo !== undefined
            ? newValues.schoolLogo
            : newValues.companyLogo !== undefined
            ? newValues.companyLogo
            : prev.schoolLogo,
        schoolName:
          newValues.schoolName !== undefined
            ? newValues.schoolName
            : newValues.companyName !== undefined
            ? newValues.companyName
            : prev.schoolName,
        schoolMotto:
          newValues.schoolMotto !== undefined
            ? newValues.schoolMotto
            : prev.schoolMotto,
        schoolAddress: newValues.schoolAddress ?? prev.schoolAddress,
      };

      try {
        window.localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        // ignore storage quota errors
      }

      window.dispatchEvent(
        new CustomEvent("school_branding_updated", { detail: updated })
      );

      return updated;
    });
  }, []);

  const refreshBranding = useCallback(async () => {
    // Never hit any API if user is not logged in
    const token = localStorage.getItem("token");
    if (!token || token === "undefined" || token === "null") {
      return;
    }

    try {
      const user = getUserFromStorage();
      const endpoint = user && hasModuleAccess(user, "settings") ? "/erp/settings" : "/erp/school";
      const res = await api.get(endpoint).catch(() => null);
      if (res?.data) {
        const s = res.data.settings || {};
        const sch = res.data.school || {};
        const logo = sch.schoolLogo || s.schoolLogo || s.companyLogo || "";
        const name = sch.schoolName || s.schoolName || defaultBranding.schoolName;
        const motto = sch.schoolMotto || s.schoolMotto || defaultBranding.schoolMotto;
        const campus = setGlobalCampusAddress({ ...s, schoolName: name });
        updateBranding({ schoolLogo: logo, schoolName: name, schoolMotto: motto, schoolAddress: campus?.label || "" });
      }
    } catch {
      // ignore
    }
  }, [updateBranding]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token && token !== "undefined" && token !== "null") {
      refreshBranding();
    }

    const handleSync = (e) => {
      if (e?.detail) {
        setBranding((prev) => ({ ...prev, ...e.detail }));
      }
    };

    window.addEventListener("school_branding_updated", handleSync);
    return () => window.removeEventListener("school_branding_updated", handleSync);
  }, [refreshBranding]);

  const value = useMemo(
    () => ({
      ...branding,
      updateBranding,
      refreshBranding,
    }),
    [branding, updateBranding, refreshBranding]
  );

  return (
    <SchoolBrandingContext.Provider value={value}>
      {children}
    </SchoolBrandingContext.Provider>
  );
};

export const useSchoolBranding = () => {
  const context = useContext(SchoolBrandingContext);
  if (!context) {
    return {
      ...getStoredBranding(),
      updateBranding: () => {},
      refreshBranding: () => {},
    };
  }
  return context;
};

export default SchoolBrandingContext;
