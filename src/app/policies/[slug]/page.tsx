import { notFound } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const POLICIES: Record<string, { title: string; body: string[] }> = {
  privacy: {
    title: "Privacy Policy",
    body: [
      "Buraq Academy respects student privacy. Your mobile number, email address, exam scores, progress charts, and uploaded payment receipts are stored securely and used solely to deliver your educational services.",
      "Payment receipts are stored in private encrypted object storage and are visible exclusively to authorized Buraq Academy administration and finance staff.",
      "No student can ever view another student's exam performance, payment history, or personal contact details. Student testimonials are published only with explicit student consent.",
    ],
  },
  terms: {
    title: "Terms of Service",
    body: [
      "Each Buraq Academy account is licensed strictly to one individual student. Only one active session is allowed at a time; logging in from a new device ends any previous session automatically.",
      "Account sharing, copying exam questions, or attempting to bypass exam security controls may result in session termination or account suspension following administrative review.",
      "Buraq Academy is an independent educational preparation platform and is not officially affiliated with ETEA or any Government department.",
    ],
  },
  refund: {
    title: "Refund Policy",
    body: [
      "Enrollment fees are verified manually via uploaded bank or mobile-wallet receipts before portal access is activated. Approved enrollments receive an official sequential receipt number.",
      "If a duplicate payment is transferred by mistake, contact Buraq Academy support on WhatsApp with your transaction reference and receipt within 7 days for verification and refund processing.",
      "Once portal access and full-length CBT test series have been activated and used, batch fees are non-refundable except in verified duplicate-transfer cases.",
    ],
  },
};

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <Card>
          <CardHeader>
            <Badge variant="blue" className="mb-2 w-fit">
              Buraq Academy Official Policy
            </Badge>
            <CardTitle className="text-2xl">{policy.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-[#475569]">
            {policy.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <div className="pt-4">
              <Link
                href="/"
                className="font-semibold text-[#1D4ED8] hover:underline"
              >
                ← Back to Buraq Academy Home
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
