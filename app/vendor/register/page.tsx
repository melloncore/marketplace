"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { vendorApi } from "@/lib/api/vendor";

const fieldLabel = "mb-1 block text-xs font-semibold text-ink/70";

export default function VendorRegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    businessName: "",
    contactName: "",
    email: "",
    phone: "",
    password: "",
    description: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const { password } = form;
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      setError("Password must be at least 8 characters and include a letter, a number, and a special character.");
      return;
    }

    setIsSubmitting(true);
    try {
      await vendorApi.register({
        businessName: form.businessName.trim(),
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password,
        description: form.description.trim() || undefined,
      });
      toast.success("Vendor account created.");
      router.replace("/vendor");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create your account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <Link href="/" className="text-sm font-semibold text-brand hover:underline">← Back to marketplace</Link>
      <div className="mt-4 rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Become a vendor</p>
        <h1 className="mt-1 text-2xl font-extrabold">Register your business</h1>
        <p className="mt-1 text-sm text-ink/60">
          Create a vendor account to upload your products to the Mellon Strata Core Marketplace.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={fieldLabel} htmlFor="vendor-register-business">Business name</label>
              <input
                id="vendor-register-business"
                className="input"
                required
                minLength={2}
                maxLength={120}
                value={form.businessName}
                onChange={(event) => setForm({ ...form, businessName: event.target.value })}
              />
            </div>
            <div>
              <label className={fieldLabel} htmlFor="vendor-register-contact">Contact name</label>
              <input
                id="vendor-register-contact"
                className="input"
                required
                minLength={2}
                maxLength={120}
                value={form.contactName}
                onChange={(event) => setForm({ ...form, contactName: event.target.value })}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={fieldLabel} htmlFor="vendor-register-email">Email</label>
              <input
                id="vendor-register-email"
                className="input"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </div>
            <div>
              <label className={fieldLabel} htmlFor="vendor-register-phone">Phone</label>
              <input
                id="vendor-register-phone"
                className="input"
                type="tel"
                autoComplete="tel"
                required
                minLength={7}
                maxLength={30}
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={fieldLabel} htmlFor="vendor-register-password">Password</label>
            <input
              id="vendor-register-password"
              className="input"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            <p className="mt-1 text-xs text-ink/50">
              At least 8 characters with a letter, a number, and a special character.
            </p>
          </div>
          <div>
            <label className={fieldLabel} htmlFor="vendor-register-description">What do you sell? (optional)</label>
            <textarea
              id="vendor-register-description"
              className="input"
              rows={3}
              maxLength={1000}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
          )}
          <button type="submit" className="btn w-full" disabled={isSubmitting}>
            {isSubmitting ? "Creating account…" : "Create vendor account"}
          </button>
        </form>

        <p className="mt-5 text-sm text-ink/60">
          Already registered?{" "}
          <Link href="/vendor/login" className="font-semibold text-brand hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
