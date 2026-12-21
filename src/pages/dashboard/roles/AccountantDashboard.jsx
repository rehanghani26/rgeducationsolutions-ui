import React, { useState, useEffect } from "react";
import { CreditCard, AlertTriangle, Wallet, Receipt } from "lucide-react";
import StatCard from "../components/StatCard.jsx";
import api from "../../../services/api.js";
import { formatCurrency } from "../../../utils";
import { Skeleton } from "../../../components/ui/Loader.jsx";
import LatestNoticesWidget from "../../../components/notices/LatestNoticesWidget.jsx";
import BirthdaysWidget from "../components/BirthdaysWidget.jsx";

const AccountantDashboard = () => {
  const [finance, setFinance] = useState(null);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      api.get("/finance/fees").catch(() => null),
      api.get("/finance/expenses").catch(() => null),
    ]).then(([fRes, eRes]) => {
      if (isMounted) {
        setFinance({
          fees: fRes?.data || null,
          expenses: eRes?.data || null,
        });
      }
    }).finally(() => {
      if (isMounted) setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="space-y-4">
      {isLoading && !finance ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 md:gap-4" role="status" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" rounded="xl" accent={i === 0} />
          ))}
          <span className="sr-only">Loading finance overview…</span>
        </div>
      ) : (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 md:gap-4">
        <StatCard
          icon={CreditCard}
          label="Fee Collected (Month)"
          value={finance?.fees?.collected ? formatCurrency(finance.fees.collected) : "N/A"}
          sub="N/A"
          iconBg="bg-emerald-600/20"
          iconColor="text-emerald-400"
        />
        <StatCard
          icon={AlertTriangle}
          label="Pending Student Dues"
          value={finance?.fees?.pending ? formatCurrency(finance.fees.pending) : "N/A"}
          sub="N/A"
          iconBg="bg-rose-600/20"
          iconColor="text-rose-400"
        />
        <StatCard
          icon={Wallet}
          label="Monthly Expenses"
          value={finance?.expenses?.total ? formatCurrency(finance.expenses.total) : "N/A"}
          sub="N/A"
          iconBg="bg-indigo-600/20"
          iconColor="text-indigo-400"
        />
        <StatCard
          icon={Receipt}
          label="Invoices Issued"
          value={finance?.fees?.invoicesCount ? finance.fees.invoicesCount.toLocaleString() : "N/A"}
          sub="N/A"
          iconBg="bg-cyan-600/20"
          iconColor="text-cyan-400"
        />
      </div>
      )}

      <LatestNoticesWidget title="Accounts & School Notices" limit={4} />
      <BirthdaysWidget title="Campus Birthdays" />
    </div>
  );
};

export default AccountantDashboard;
