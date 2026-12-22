import React, { useState } from "react";
import { useSelector } from "react-redux";
import { useOutletContext } from "react-router-dom";
import { LayoutDashboard, Megaphone } from "lucide-react";
import { BirthdayProvider, useBirthdays } from "./context/BirthdayContext.jsx";
import BirthdayCelebrationBanner from "./components/BirthdayCelebrationBanner.jsx";
import GreetingBanner from "./components/GreetingBanner.jsx";
import DashboardTabBar from "./components/DashboardTabBar.jsx";
import AdminDashboard from "./roles/AdminDashboard.jsx";
import TeacherDashboard from "./roles/TeacherDashboard.jsx";
import StudentDashboard from "./roles/StudentDashboard.jsx";
import AccountantDashboard from "./roles/AccountantDashboard.jsx";
import ParentDashboard from "./roles/ParentDashboard.jsx";
import StaffDashboard from "./roles/StaffDashboard.jsx";
import NoticeBoardTab from "./tabs/NoticeBoardTab.jsx";
import { getUserFromStorage, getUserRole, useRoleAccess } from "../../config/access.jsx";
import { ROLES, ADMIN_ROLES } from "../../constants/roles.js";

const DashboardContent = () => {
  const authUser = useSelector((state) => state.auth?.user);
  const { data: birthdays } = useBirthdays();
  const user =
    authUser ||
    getUserFromStorage() || { name: "Administrator", role: "super-admin" };
  const role = (getUserRole(user) || "").toLowerCase();
  const { hasModule, can } = useRoleAccess();

  const outletContext = useOutletContext();
  const [localTab, setLocalTab] = useState("home");
  const activeTab = outletContext?.activeDashboardTab || localTab;
  const setActiveTab = outletContext?.setActiveDashboardTab || setLocalTab;

  const isAdminRole =
    role === ROLES.SUPER_ADMIN ||
    role === "superadmin" ||
    role === "super-admin" ||
    role === ROLES.SCHOOL_ADMIN ||
    role === "school-admin" ||
    role === ROLES.PRINCIPAL ||
    role === "principal" ||
    role === ROLES.DIRECTOR ||
    role === "director" ||
    role === "admin" ||
    ADMIN_ROLES.includes(role);

  const canViewNotices = hasModule("notifications");

  const renderDashboardByRole = () => {
    if (!isAdminRole && activeTab === "notices" && canViewNotices) {
      return <NoticeBoardTab />;
    }

    switch (role) {
      case ROLES.STUDENT:
      case "student":
        return <StudentDashboard />;
      case ROLES.PARENT:
      case "parent":
        return <ParentDashboard />;
      case ROLES.TEACHER:
      case ROLES.HEAD_TEACHER:
      case ROLES.HOD:
      case ROLES.COORDINATOR:
      case "teacher":
      case "tg":
        return <TeacherDashboard />;
      case ROLES.ACCOUNTANT:
      case "accountant":
        return <AccountantDashboard />;
      case ROLES.LIBRARIAN:
      case "librarian":
      case ROLES.PEON:
      case "peon":
      case "staff":
      case "support":
        return <StaffDashboard />;
      case ROLES.SUPER_ADMIN:
      case ROLES.SCHOOL_ADMIN:
      case ROLES.PRINCIPAL:
      case ROLES.DIRECTOR:
      case "super-admin":
      case "superadmin":
      case "school-admin":
      case "principal":
      case "director":
        return <AdminDashboard activeTab={activeTab} />;
      default:
        return can("VIEW_CAMPUS_DASHBOARD") ? (
          <AdminDashboard activeTab={activeTab} />
        ) : (
          <StaffDashboard />
        );
    }
  };

  return (
    <div className="space-y-2 sm:space-y-4 pb-4 sm:pb-8 font-sans text-slate-900 dark:text-slate-100">
      {/* 1. Welcome Card */}
      <GreetingBanner user={user} />
      <BirthdayCelebrationBanner birthday={birthdays?.myBirthday} />

      {/* 2. Dashboard Navigation Tabs */}
      {isAdminRole ? (
        <DashboardTabBar activeTab={activeTab} onTabChange={setActiveTab} />
      ) : (
        canViewNotices && (
          <div className="inline-flex items-center gap-1 rounded-2xl border border-[#EFE8DD] bg-white/95 p-1 shadow-xs dark:border-[#2C2927] dark:bg-[#181615]/95">
            <button
              type="button"
              onClick={() => setActiveTab("home")}
              className={`flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition cursor-pointer ${
                activeTab !== "notices"
                  ? "bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white shadow-sm shadow-orange-500/25"
                  : "text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800/60"
              }`}
            >
              <LayoutDashboard size={13} />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("notices")}
              className={`flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition cursor-pointer ${
                activeTab === "notices"
                  ? "bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white shadow-sm shadow-orange-500/25"
                  : "text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800/60"
              }`}
            >
              <Megaphone size={13} />
              <span>Notice Board</span>
            </button>
          </div>
        )
      )}

      {/* 3. Role-based Dashboard Content */}
      {renderDashboardByRole()}
    </div>
  );
};

const Dashboard = () => (
  <BirthdayProvider>
    <DashboardContent />
  </BirthdayProvider>
);

export default Dashboard;
