"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEMO_COURSES } from "@/lib/demo-content";

interface FieldErrors {
  fullName?: string[];
  phone?: string[];
  email?: string[];
  password?: string[];
}

export function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCourse =
    searchParams.get("course") || DEMO_COURSES[0]?.slug || "";

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [courseSlug, setCourseSlug] = useState(initialCourse);
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          password,
          courseSlug: courseSlug || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || "Could not create account.");
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        return;
      }

      router.push(data.redirectTo || "/payment-status");
      router.refresh();
    } catch {
      setFormError("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="fullName"
          className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
        >
          Full Name
        </label>
        <Input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          placeholder="e.g., Ahmad Khan"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          disabled={isSubmitting}
        />
        {fieldErrors.fullName?.[0] && (
          <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.fullName[0]}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="phone"
          className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
        >
          Contact Number (Unique Login ID)
        </label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="0300 1234567 or +923001234567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
          disabled={isSubmitting}
        />
        <p className="mt-1 text-xs text-[#475569]">
          Used as your unique login identifier. Duplicate numbers are blocked.
        </p>
        {fieldErrors.phone?.[0] && (
          <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.phone[0]}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
        >
          Email Address
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="ahmad@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={isSubmitting}
        />
        {fieldErrors.email?.[0] && (
          <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.email[0]}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
        >
          Password
        </label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isSubmitting}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#475569] hover:text-[#0B1F3A]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {fieldErrors.password?.[0] && (
          <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.password[0]}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="courseSlug"
          className="mb-1.5 block text-sm font-semibold text-[#0F172A]"
        >
          Select Course / Test Series
        </label>
        <select
          id="courseSlug"
          name="courseSlug"
          value={courseSlug}
          onChange={(e) => setCourseSlug(e.target.value)}
          disabled={isSubmitting}
          className="flex min-h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus-visible:border-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]/30"
        >
          {DEMO_COURSES.map((course) => (
            <option key={course.slug} value={course.slug}>
              {course.title} ({course.feeLabel})
            </option>
          ))}
        </select>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating account...
          </>
        ) : (
          "Create Account & View Payment Details"
        )}
      </Button>

      <p className="text-center text-sm text-[#475569]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#1D4ED8] hover:underline"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
