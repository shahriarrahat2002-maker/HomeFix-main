import { Link } from 'react-router-dom';

function PolicyShell({
  kicker,
  title,
  updated,
  sections,
}: {
  kicker: string;
  title: string;
  updated: string;
  sections: Array<{ heading: string; body: string }>;
}) {
  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container max-w-3xl">
        <p className="text-xs font-semibold text-[#2563EB] mb-2">{kicker}</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">{title}</h1>
        <p className="text-xs text-[#475569] mt-2">Last updated: {updated}</p>

        <div className="mt-8 hf-card p-6 sm:p-9 space-y-7">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-lg font-bold text-[#0F172A]">{s.heading}</h2>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <PolicyShell
      kicker="LEGAL"
      title="Privacy Policy"
      updated="November 2026"
      sections={[
        {
          heading: '1. Data We Collect',
          body: 'HomeFix Dhaka collects only the contact details, Dhaka service addresses, appliance notes, and verification documents (NID/trade licenses for partners) needed to fulfill and protect home repair bookings.',
        },
        {
          heading: '2. Masked Contact Before Acceptance',
          body: 'A customer’s exact street address and mobile phone number are never publicly listed and remain hidden from technicians until a booking is formally accepted.',
        },
        {
          heading: '3. Data Access, Export & Deletion',
          body: 'You may request a full export or permanent deletion of your account data at any time through Dashboard Settings or by emailing support@homefixdhaka.com.',
        },
        {
          heading: '4. Google Maps Platform & Location Consent',
          body: 'HomeFix Dhaka integrates Google Maps Platform features for address pin picking, service coverage maps, and dispatch visualization. Location sharing is explicit and revocable, and use of embedded Google Maps features is governed by the Google Privacy Policy (https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio).',
        },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <PolicyShell
      kicker="LEGAL"
      title="Terms of Service"
      updated="November 2026"
      sections={[
        {
          heading: '1. Marketplace Role',
          body: 'HomeFix Dhaka connects households with independent verified technicians and licensed repair shops across Dhaka. All technicians must stay within platform-approved price ranges and follow OTP job protocols.',
        },
        {
          heading: '2. Quotes & Payment Integrity',
          body: 'Technicians diagnose on-site and submit an itemized quote in BDT (৳). Extra parts or additional work discovered mid-job require fresh customer approval before billing.',
        },
        {
          heading: '3. Cancellations & Rescheduling',
          body: 'Canceling before technician assignment is free. Once a verified technician is en route to your Dhaka address, a standard visit/convenience fee may apply.',
        },
        {
          heading: '4. Google Maps Features & End User Terms',
          body: 'Interactive map views and address pin selection use Google Maps Platform services. By using map features in HomeFix Dhaka, you agree to the Google Maps/Google Earth Additional Terms of Service (https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio).',
        },
      ]}
    />
  );
}

export function WarrantyPolicyPage() {
  return (
    <PolicyShell
      kicker="CONSUMER PROTECTION"
      title="Refund & Service Warranty Policy"
      updated="November 2026"
      sections={[
        {
          heading: '1. 15–60 Day Workmanship Warranty',
          body: 'Every HomeFix service lists its exact warranty window upfront (15 days for plumbing/electrical/Wi-Fi, 30 days for AC & home appliances, 45 days for AC gas refill, and 60 days for interior painting).',
        },
        {
          heading: '2. Free Warranty Revisit',
          body: 'If the same repaired fault returns within the covered window, submit a one-tap Warranty Claim from your booking receipt. HomeFix dispatches the original technician or a senior replacement at zero visit charge.',
        },
        {
          heading: '3. Refunds & Dispute Resolution',
          body: 'Disputes with photo evidence are reviewed by our Dhaka Trust & Safety team within 24 hours. Approved partial or full refunds can be credited to your original payment method or HomeFix wallet.',
        },
      ]}
    />
  );
}

export function NotFoundPage() {
  return (
    <div className="py-20">
      <div className="hf-container max-w-xl text-center">
        <p className="text-sm font-bold text-[#2563EB] tabular-nums">404</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] mt-2">Page not found</h1>
        <p className="text-sm sm:text-base text-[#475569] mt-3">
          The technician profile, service, or page you’re looking for may have moved. Explore our verified Dhaka directory instead.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="px-6 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8]"
          >
            Back to Home
          </Link>
          <Link
            to="/explore"
            className="px-6 py-3 rounded-full text-sm font-semibold text-[#0F172A] border border-[#E2E8F0] bg-white hover:border-[#0F172A]/40"
          >
            Explore Experts
          </Link>
        </div>
      </div>
    </div>
  );
}
