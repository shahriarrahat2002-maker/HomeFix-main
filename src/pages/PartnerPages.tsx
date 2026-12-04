import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search } from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { useDirectory } from '../context/DirectoryContext';
import { validateBdPhone } from '../utils/directoryFilters';

export function JoinTechnicianPage() {
  const { pushToast } = useDirectory();
  const services = directoryService.getServices();
  const areas = directoryService.getAreas();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [primaryService, setPrimaryService] = useState(services[0]?.id ?? 'ac-repair');
  const [primaryArea, setPrimaryArea] = useState(areas[0]?.id ?? 'dhanmondi');
  const [experienceYears, setExperienceYears] = useState('3');
  const [nidLast4, setNidLast4] = useState('');
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!validateBdPhone(phone)) {
      setError('Enter a valid Bangladesh phone number (e.g. 01712345678).');
      return;
    }
    if (nidLast4.trim().length < 4) {
      setError('Enter the last 4 digits of your National ID (NID) for verification pre-check.');
      return;
    }
    setError('');
    const record = directoryService.recordDemoSubmission('technician_application', {
      fullName: fullName.trim(),
      phone: phone.trim(),
      primaryService,
      primaryArea,
      experienceYears,
    });
    setSubmittedRef(record.id);
    pushToast(`Application ${record.id} submitted`, 'success');
  };

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container max-w-3xl">
        <p className="text-xs font-semibold text-[#2563EB] mb-2">FOR INDEPENDENT TECHNICIANS</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">Join HomeFix as a Technician</h1>
        <p className="text-base text-[#475569] mt-2 leading-relaxed">
          Receive direct bookings and instant nearby jobs in your chosen Dhaka neighborhoods with clear weekly payouts via bKash, Nagad, or bank transfer.
        </p>

        <div className="mt-5 p-4 rounded-2xl bg-[#EEF2F7]/70 border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#0F172A] font-medium">
            Want to start receiving jobs right away with your own Technician Dashboard?
          </p>
          <Link
            to="/login?role=technician&mode=register"
            className="px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] whitespace-nowrap"
          >
            Create Technician Account →
          </Link>
        </div>

        <div className="mt-8 hf-card p-6 sm:p-8">
          {submittedRef ? (
            <div className="py-6 text-center">
              <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">Application Received</h2>
              <p className="text-sm text-[#475569] mt-2">
                Your reference ID is <strong className="text-[#0F172A] tabular-nums">{submittedRef}</strong>. Our Dhaka onboarding team will call you within 24–48 hours to complete NID and tool verification.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tech-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Full Name (as on NID)
                  </label>
                  <input
                    id="tech-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Md. Rakibul Hasan"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="tech-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Mobile Number (BD)
                  </label>
                  <input
                    id="tech-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tech-service" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Primary Specialty
                  </label>
                  <select
                    id="tech-service"
                    value={primaryService}
                    onChange={(e) => setPrimaryService(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="tech-area" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Primary Dhaka Area
                  </label>
                  <select
                    id="tech-area"
                    value={primaryArea}
                    onChange={(e) => setPrimaryArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tech-exp" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Years of Experience
                  </label>
                  <input
                    id="tech-exp"
                    type="number"
                    min={0}
                    max={40}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="tech-nid" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Last 4 Digits of NID
                  </label>
                  <input
                    id="tech-nid"
                    type="text"
                    maxLength={4}
                    value={nidLast4}
                    onChange={(e) => setNidLast4(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 4829"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="px-7 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
              >
                Submit Technician Application
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function RegisterShopPage() {
  const { pushToast } = useDirectory();
  const areas = directoryService.getAreas();

  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [areaId, setAreaId] = useState(areas[0]?.id ?? 'dhanmondi');
  const [staffCount, setStaffCount] = useState('4');
  const [tradeLicense, setTradeLicense] = useState('');
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !ownerName.trim()) {
      setError('Please enter both shop name and owner name.');
      return;
    }
    if (!validateBdPhone(phone)) {
      setError('Enter a valid Bangladesh mobile number (e.g. 01812345678).');
      return;
    }
    if (!tradeLicense.trim()) {
      setError('Please enter your DNCC/DSCC trade license number.');
      return;
    }
    setError('');
    const record = directoryService.recordDemoSubmission('shop_registration', {
      shopName: shopName.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      areaId,
      staffCount,
      tradeLicense: tradeLicense.trim(),
    });
    setSubmittedRef(record.id);
    pushToast(`Shop registration ${record.id} submitted`, 'success');
  };

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container max-w-3xl">
        <p className="text-xs font-semibold text-[#2563EB] mb-2">FOR REPAIR SHOPS & COMPANIES</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">Register Your Repair Shop</h1>
        <p className="text-base text-[#475569] mt-2 leading-relaxed">
          List your Dhaka repair center, manage staff technicians from one Shop Dashboard, assign incoming bookings, and build verified neighborhood reviews.
        </p>

        <div className="mt-8 hf-card p-6 sm:p-8">
          {submittedRef ? (
            <div className="py-6 text-center">
              <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">Shop Registration Submitted</h2>
              <p className="text-sm text-[#475569] mt-2">
                Reference <strong className="text-[#0F172A] tabular-nums">{submittedRef}</strong> is queued for trade license verification.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="shop-name" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Shop / Company Name
                  </label>
                  <input
                    id="shop-name"
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Uttara Cool Tech Care"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="shop-owner" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Owner / Manager Name
                  </label>
                  <input
                    id="shop-owner"
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Rezaul Karim"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="shop-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Business Mobile (BD)
                  </label>
                  <input
                    id="shop-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="shop-area" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Main Dhaka Location
                  </label>
                  <select
                    id="shop-area"
                    value={areaId}
                    onChange={(e) => setAreaId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  >
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="shop-staff" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Number of Staff Technicians
                  </label>
                  <input
                    id="shop-staff"
                    type="number"
                    min={1}
                    max={100}
                    value={staffCount}
                    onChange={(e) => setStaffCount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="shop-license" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    Trade License Number (DNCC/DSCC)
                  </label>
                  <input
                    id="shop-license"
                    type="text"
                    value={tradeLicense}
                    onChange={(e) => setTradeLicense(e.target.value)}
                    placeholder="e.g. TRAD/DNCC/045218/2025"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="px-7 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
              >
                Submit Shop Registration
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function ClaimProfilePage() {
  const { pushToast } = useDirectory();
  const listings = directoryService.getAllListings();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [claimedRef, setClaimedRef] = useState<string | null>(null);

  const matches = search.trim()
    ? listings
        .filter((l) => l.name.toLowerCase().includes(search.trim().toLowerCase()))
        .slice(0, 6)
    : listings.slice(0, 6);

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) {
      setError('Select the listing you want to claim.');
      return;
    }
    if (!validateBdPhone(phone)) {
      setError('Enter a valid Bangladesh phone number to verify ownership.');
      return;
    }
    setError('');
    const record = directoryService.recordDemoSubmission('profile_claim', {
      listingId: selectedId,
      phone: phone.trim(),
    });
    setClaimedRef(record.id);
    pushToast(`Claim request ${record.id} received`, 'success');
  };

  return (
    <div className="py-10 lg:py-14">
      <div className="hf-container max-w-3xl">
        <p className="text-xs font-semibold text-[#2563EB] mb-2">OWNERSHIP VERIFICATION</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A]">Claim Your Directory Profile</h1>
        <p className="text-base text-[#475569] mt-2 leading-relaxed">
          Already listed in the HomeFix Dhaka directory? Claim your technician or repair shop profile to update services, pricing, photos, and receive direct bookings.
        </p>

        <div className="mt-8 hf-card p-6 sm:p-8">
          {claimedRef ? (
            <div className="py-6 text-center">
              <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A]">Ownership Verification Started</h2>
              <p className="text-sm text-[#475569] mt-2">
                Claim <strong className="text-[#0F172A] tabular-nums">{claimedRef}</strong> has been logged. Our team will verify ownership via OTP call.
              </p>
            </div>
          ) : (
            <form onSubmit={handleClaim} className="space-y-5">
              <div>
                <label htmlFor="claim-search" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Find your listing
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="claim-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Type technician or shop name..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                {matches.map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      selectedId === item.id
                        ? 'border-[#2563EB] bg-[#F8FAFC]'
                        : 'border-[#E2E8F0] hover:border-[#0F172A]/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="claim-listing"
                        value={item.id}
                        checked={selectedId === item.id}
                        onChange={() => setSelectedId(item.id)}
                        className="accent-[#2563EB]"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A]">{item.name}</div>
                        <div className="text-xs text-[#475569]">{item.specialty}</div>
                      </div>
                    </div>
                    <span className="text-xs text-[#475569] capitalize">{item.kind}</span>
                  </label>
                ))}
              </div>

              <div>
                <label htmlFor="claim-phone" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Your Mobile Number for Verification
                </label>
                <input
                  id="claim-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="px-7 py-3 rounded-full text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
              >
                Request Profile Claim
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
