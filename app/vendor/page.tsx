"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { FiLogOut } from "react-icons/fi";
import VendorProductManager from "@/components/VendorProductManager";
import { ApiError } from "@/lib/api/http";
import { vendorApi } from "@/lib/api/vendor";

export default function VendorPortalPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const meQuery = useQuery({
    queryKey: ["vendor", "me"],
    queryFn: vendorApi.me,
    retry: false,
  });

  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      router.replace("/vendor/login");
    }
  }, [meQuery.error, router]);

  async function logout() {
    await vendorApi.logout();
    queryClient.removeQueries({ queryKey: ["vendor"] });
    toast.info("Signed out.");
    router.replace("/vendor/login");
  }

  if (meQuery.isLoading) {
    return <p role="status" className="py-16 text-center text-ink/60">Loading your vendor portal…</p>;
  }

  if (meQuery.error || !meQuery.data) {
    return (
      <div className="py-16 text-center">
        <p role="alert" className="text-red-700">Please sign in to manage your products.</p>
        <Link href="/vendor/login" className="mt-4 inline-block font-semibold text-brand hover:underline">
          Go to vendor sign in
        </Link>
      </div>
    );
  }

  const vendor = meQuery.data;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">Vendor portal</p>
          <h1 className="mt-1 break-words text-2xl font-extrabold sm:text-3xl">{vendor.businessName}</h1>
          <p className="mt-1 break-words text-sm text-ink/60">
            {vendor.contactName} · {vendor.email} · {vendor.phone}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-lg border border-ink/20 bg-white px-4 py-2.5 text-sm font-semibold hover:border-ink"
        >
          <FiLogOut /> Sign out
        </button>
      </div>
      <VendorProductManager />
    </div>
  );
}
