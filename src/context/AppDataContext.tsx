import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/dashboardSeed';
import type {
  AuditLogEntry,
  Booking,
  BookingMode,
  BookingStatus,
  BookingType,
  Coupon,
  CustomerAddress,
  CustomerAppliance,
  DemoAccount,
  DispatchOffer,
  NotificationItem,
  PaymentMethod,
  PayoutRequest,
  PendingVerification,
  PlatformSettings,
  QuoteLineItem,
  ShopPartItem,
  SupportTicket,
  WarrantyClaim,
} from '../types/dashboard';
import type { UserRole } from '../types/models';
import { apiRequest } from '../services/apiClient';
import { directoryService } from '../services/directoryService';
import { useAuth } from './AuthContext';

interface OpsStoreState {
  bookings: Booking[];
  offers: DispatchOffer[];
  addresses: CustomerAddress[];
  appliances: CustomerAppliance[];
  coupons: Coupon[];
  payouts: PayoutRequest[];
  warrantyClaims: WarrantyClaim[];
  tickets: SupportTicket[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  shopParts: ShopPartItem[];
  pendingVerifications: PendingVerification[];
  platformSettings: PlatformSettings;
  techOnlineOverrides: Record<string, boolean>;
  techAreaOverrides: Record<string, string[]>;
  techPriceOverrides: Record<string, Record<string, number>>;
  shopExtraStaff: Record<
    string,
    Array<{ id: string; name: string; phone: string; specialty: string; active: boolean }>
  >;
  hiddenReviewIds: string[];
  reviewReplies: Record<string, string>;
  servicePriceLimits: Record<string, { minPrice: number; maxPrice: number; visitFee: number }>;
  users: DemoAccount[];
}

function createEmptyStore(): OpsStoreState {
  return {
    bookings: [],
    offers: [],
    addresses: [],
    appliances: [],
    coupons: [],
    payouts: [],
    warrantyClaims: [],
    tickets: [],
    notifications: [],
    auditLogs: [],
    shopParts: [],
    pendingVerifications: [],
    platformSettings: DEFAULT_PLATFORM_SETTINGS,
    techOnlineOverrides: {},
    techAreaOverrides: {},
    techPriceOverrides: {},
    shopExtraStaff: {},
    hiddenReviewIds: [],
    reviewReplies: {},
    servicePriceLimits: {},
    users: [],
  };
}

export interface CreateBookingPayload {
  customerId: string;
  customerName: string;
  customerPhone: string;
  serviceId: string;
  applianceLabel: string;
  problem: string;
  address: Booking['address'];
  mode: BookingMode;
  type: BookingType;
  scheduledAt: string;
  technicianId?: string;
  shopId?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
}

interface AppDataContextValue extends OpsStoreState {
  loadingData: boolean;
  refreshData: () => Promise<void>;
  createBooking: (payload: CreateBookingPayload) => Promise<Booking>;
  acceptOffer: (offerId: string, technicianName: string) => Promise<void>;
  declineOffer: (offerId: string) => Promise<void>;
  advanceBookingStatus: (
    bookingId: string,
    nextStatus: BookingStatus,
    actorName: string,
    note?: string,
  ) => Promise<boolean>;
  sendBookingQuote: (
    bookingId: string,
    labor: number,
    parts: QuoteLineItem[],
    techName: string,
  ) => Promise<void>;
  approveBookingQuote: (bookingId: string, customerName: string) => Promise<void>;
  payBooking: (bookingId: string, method: PaymentMethod, customerName: string) => Promise<void>;
  cancelBooking: (bookingId: string, actorName: string, reason?: string) => Promise<void>;
  sendChatMessage: (
    bookingId: string,
    senderId: string,
    senderName: string,
    senderRole: UserRole,
    text: string,
  ) => Promise<void>;
  manualAssignBooking: (bookingId: string, technicianId: string, adminName: string) => Promise<void>;
  assignShopJobToStaff: (bookingId: string, technicianId: string, shopName: string) => Promise<void>;
  addAddress: (address: Omit<CustomerAddress, 'id'>) => Promise<void>;
  deleteAddress: (addressId: string) => Promise<void>;
  addAppliance: (appliance: Omit<CustomerAppliance, 'id'>) => Promise<void>;
  toggleApplianceAmc: (applianceId: string) => Promise<void>;
  createWarrantyClaim: (
    claim: Omit<WarrantyClaim, 'id' | 'createdAt' | 'status'>,
  ) => Promise<void>;
  updateWarrantyClaimStatus: (
    claimId: string,
    status: WarrantyClaim['status'],
    adminName: string,
  ) => Promise<void>;
  createSupportTicket: (
    ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>,
  ) => Promise<void>;
  resolveSupportTicket: (ticketId: string, adminName: string) => Promise<void>;
  requestPayout: (
    payload: Omit<PayoutRequest, 'id' | 'status' | 'requestedAt'>,
  ) => Promise<void>;
  updatePayoutStatus: (
    payoutId: string,
    status: PayoutRequest['status'],
    adminName: string,
  ) => Promise<void>;
  isTechnicianOnline: (techId: string, fallback: boolean) => boolean;
  toggleTechOnline: (techId: string, currentValue: boolean) => Promise<void>;
  updateTechAreas: (techId: string, areaIds: string[]) => Promise<void>;
  updateTechPriceOverride: (techId: string, serviceId: string, price: number) => Promise<void>;
  updateShopPartStock: (partId: string, delta: number) => Promise<void>;
  addShopPart: (part: Omit<ShopPartItem, 'id'>) => Promise<void>;
  addShopStaffMember: (
    shopId: string,
    member: { name: string; phone: string; specialty: string },
  ) => Promise<void>;
  toggleShopStaffActive: (shopId: string, staffId: string) => Promise<void>;
  resolveVerification: (
    verId: string,
    decision: 'approved' | 'rejected',
    adminName: string,
  ) => Promise<void>;
  updatePlatformSettings: (patch: Partial<PlatformSettings>, adminName: string) => Promise<void>;
  updateServicePriceLimit: (
    serviceId: string,
    limits: { minPrice: number; maxPrice: number; visitFee: number },
    adminName: string,
  ) => Promise<void>;
  toggleCoupon: (couponId: string, adminName: string) => Promise<void>;
  createCoupon: (coupon: Omit<Coupon, 'id' | 'usedCount'>, adminName: string) => Promise<void>;
  toggleReviewHidden: (reviewId: string, adminName: string) => Promise<void>;
  toggleTechnicianVerified: (techId: string) => Promise<void>;
  adminUpdateUserProfile: (
    uid: string,
    patch: { name?: string; phone?: string; areaId?: string; photoUrl?: string },
  ) => Promise<void>;
  adminUpdateTechnicianProfile: (
    techId: string,
    patch: { name?: string; photoUrl?: string; specialty?: string },
  ) => Promise<void>;
  replyToReview: (reviewId: string, replyText: string) => Promise<void>;
  markNotificationsRead: (role: UserRole) => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [store, setStore] = useState<OpsStoreState>(() => createEmptyStore());
  const [loadingData, setLoadingData] = useState(false);

  const refreshData = useCallback(async () => {
    if (!user) {
      setStore(createEmptyStore());
      return;
    }
    setLoadingData(true);
    try {
      const data = await apiRequest<Partial<OpsStoreState>>('/api/ops/bootstrap');
      setStore({
        ...createEmptyStore(),
        ...data,
      });
    } catch {
      // Keep current store if request fails
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const createBooking: AppDataContextValue['createBooking'] = async (payload) => {
    const res = await apiRequest<{ booking: Booking; offers: DispatchOffer[] }>(
      '/api/ops/bookings',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
    setStore((prev) => ({
      ...prev,
      bookings: [res.booking, ...prev.bookings],
      offers: [...(res.offers || []), ...prev.offers],
    }));
    return res.booking;
  };

  const acceptOffer: AppDataContextValue['acceptOffer'] = async (offerId, technicianName) => {
    await apiRequest(`/api/ops/offers/${offerId}/accept`, {
      method: 'POST',
      body: JSON.stringify({ technicianName }),
    });
    await refreshData();
  };

  const declineOffer: AppDataContextValue['declineOffer'] = async (offerId) => {
    await apiRequest(`/api/ops/offers/${offerId}/decline`, { method: 'POST' });
    setStore((prev) => ({
      ...prev,
      offers: prev.offers.filter((o) => o.id !== offerId),
    }));
  };

  const advanceBookingStatus: AppDataContextValue['advanceBookingStatus'] = async (
    bookingId,
    nextStatus,
    _actorName,
    note,
  ) => {
    const res = await apiRequest<{ booking: Booking }>(`/api/ops/bookings/${bookingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ nextStatus, note }),
    });
    setStore((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? res.booking : b)),
    }));
    return true;
  };

  const sendBookingQuote: AppDataContextValue['sendBookingQuote'] = async (
    bookingId,
    labor,
    parts,
  ) => {
    const res = await apiRequest<{ booking: Booking }>(`/api/ops/bookings/${bookingId}/quote`, {
      method: 'POST',
      body: JSON.stringify({ labor, parts }),
    });
    setStore((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? res.booking : b)),
    }));
  };

  const approveBookingQuote: AppDataContextValue['approveBookingQuote'] = async (bookingId) => {
    const res = await apiRequest<{ booking: Booking }>(
      `/api/ops/bookings/${bookingId}/quote/approve`,
      { method: 'POST' },
    );
    setStore((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? res.booking : b)),
    }));
  };

  const payBooking: AppDataContextValue['payBooking'] = async (bookingId, method) => {
    const res = await apiRequest<{ booking: Booking }>(`/api/ops/bookings/${bookingId}/pay`, {
      method: 'POST',
      body: JSON.stringify({ method }),
    });
    setStore((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? res.booking : b)),
    }));
  };

  const cancelBooking: AppDataContextValue['cancelBooking'] = async (
    bookingId,
    _actorName,
    reason,
  ) => {
    const res = await apiRequest<{ booking: Booking }>(`/api/ops/bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    setStore((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? res.booking : b)),
    }));
  };

  const sendChatMessage: AppDataContextValue['sendChatMessage'] = async (
    bookingId,
    _senderId,
    _senderName,
    _senderRole,
    text,
  ) => {
    if (!text.trim()) return;
    const res = await apiRequest<{ booking: Booking }>(`/api/ops/bookings/${bookingId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text: text.trim() }),
    });
    setStore((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? res.booking : b)),
    }));
  };

  const manualAssignBooking: AppDataContextValue['manualAssignBooking'] = async (
    bookingId,
    technicianId,
  ) => {
    await apiRequest('/api/ops/admin/assign', {
      method: 'POST',
      body: JSON.stringify({ bookingId, technicianId }),
    });
    await refreshData();
  };

  const assignShopJobToStaff: AppDataContextValue['assignShopJobToStaff'] = async (
    bookingId,
    technicianId,
  ) => {
    await apiRequest('/api/ops/shop/assign', {
      method: 'POST',
      body: JSON.stringify({ bookingId, technicianId }),
    });
    await refreshData();
  };

  const addAddress: AppDataContextValue['addAddress'] = async (address) => {
    const res = await apiRequest<{ address: CustomerAddress }>('/api/ops/addresses', {
      method: 'POST',
      body: JSON.stringify(address),
    });
    setStore((prev) => ({
      ...prev,
      addresses: [...prev.addresses, res.address],
    }));
  };

  const deleteAddress: AppDataContextValue['deleteAddress'] = async (addressId) => {
    await apiRequest(`/api/ops/addresses/${addressId}`, { method: 'DELETE' });
    setStore((prev) => ({
      ...prev,
      addresses: prev.addresses.filter((a) => a.id !== addressId),
    }));
  };

  const addAppliance: AppDataContextValue['addAppliance'] = async (appliance) => {
    const res = await apiRequest<{ appliance: CustomerAppliance }>('/api/ops/appliances', {
      method: 'POST',
      body: JSON.stringify(appliance),
    });
    setStore((prev) => ({
      ...prev,
      appliances: [res.appliance, ...prev.appliances],
    }));
  };

  const toggleApplianceAmc: AppDataContextValue['toggleApplianceAmc'] = async (applianceId) => {
    const res = await apiRequest<{ appliance: CustomerAppliance }>(
      `/api/ops/appliances/${applianceId}/amc`,
      { method: 'PATCH' },
    );
    setStore((prev) => ({
      ...prev,
      appliances: prev.appliances.map((a) => (a.id === applianceId ? res.appliance : a)),
    }));
  };

  const createWarrantyClaim: AppDataContextValue['createWarrantyClaim'] = async (claim) => {
    const res = await apiRequest<{ claim: WarrantyClaim }>('/api/ops/warranty-claims', {
      method: 'POST',
      body: JSON.stringify(claim),
    });
    setStore((prev) => ({
      ...prev,
      warrantyClaims: [res.claim, ...prev.warrantyClaims],
    }));
  };

  const updateWarrantyClaimStatus: AppDataContextValue['updateWarrantyClaimStatus'] = async (
    claimId,
    status,
  ) => {
    await apiRequest(`/api/ops/admin/warranty-claims/${claimId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await refreshData();
  };

  const createSupportTicket: AppDataContextValue['createSupportTicket'] = async (ticket) => {
    const res = await apiRequest<{ ticket: SupportTicket }>('/api/ops/tickets', {
      method: 'POST',
      body: JSON.stringify(ticket),
    });
    setStore((prev) => ({
      ...prev,
      tickets: [res.ticket, ...prev.tickets],
    }));
  };

  const resolveSupportTicket: AppDataContextValue['resolveSupportTicket'] = async (ticketId) => {
    await apiRequest(`/api/ops/admin/tickets/${ticketId}/resolve`, { method: 'PATCH' });
    await refreshData();
  };

  const requestPayout: AppDataContextValue['requestPayout'] = async (payload) => {
    const res = await apiRequest<{ payout: PayoutRequest }>('/api/ops/payouts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStore((prev) => ({
      ...prev,
      payouts: [res.payout, ...prev.payouts],
    }));
  };

  const updatePayoutStatus: AppDataContextValue['updatePayoutStatus'] = async (
    payoutId,
    status,
  ) => {
    await apiRequest(`/api/ops/admin/payouts/${payoutId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await refreshData();
  };

  const isTechnicianOnline: AppDataContextValue['isTechnicianOnline'] = (techId, fallback) =>
    store.techOnlineOverrides[techId] ?? fallback;

  const toggleTechOnline: AppDataContextValue['toggleTechOnline'] = async (
    techId,
    currentValue,
  ) => {
    const nextVal = !currentValue;
    setStore((prev) => ({
      ...prev,
      techOnlineOverrides: { ...prev.techOnlineOverrides, [techId]: nextVal },
    }));
    await apiRequest('/api/ops/technician/online', {
      method: 'PATCH',
      body: JSON.stringify({ techId, isOnline: nextVal }),
    });
    await directoryService.refreshFromApi();
  };

  const updateTechAreas: AppDataContextValue['updateTechAreas'] = async (techId, areaIds) => {
    setStore((prev) => ({
      ...prev,
      techAreaOverrides: { ...prev.techAreaOverrides, [techId]: areaIds },
    }));
    await apiRequest('/api/ops/technician/areas', {
      method: 'PATCH',
      body: JSON.stringify({ techId, areaIds }),
    });
    await directoryService.refreshFromApi();
  };

  const updateTechPriceOverride: AppDataContextValue['updateTechPriceOverride'] = async (
    techId,
    serviceId,
    price,
  ) => {
    setStore((prev) => ({
      ...prev,
      techPriceOverrides: {
        ...prev.techPriceOverrides,
        [techId]: { ...(prev.techPriceOverrides[techId] ?? {}), [serviceId]: price },
      },
    }));
    await apiRequest('/api/ops/technician/price', {
      method: 'PATCH',
      body: JSON.stringify({ techId, serviceId, price }),
    });
  };

  const updateShopPartStock: AppDataContextValue['updateShopPartStock'] = async (partId, delta) => {
    const res = await apiRequest<{ part: ShopPartItem }>(`/api/ops/shop/parts/${partId}`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
    });
    setStore((prev) => ({
      ...prev,
      shopParts: prev.shopParts.map((p) => (p.id === partId ? res.part : p)),
    }));
  };

  const addShopPart: AppDataContextValue['addShopPart'] = async (part) => {
    const res = await apiRequest<{ part: ShopPartItem }>('/api/ops/shop/parts', {
      method: 'POST',
      body: JSON.stringify(part),
    });
    setStore((prev) => ({
      ...prev,
      shopParts: [res.part, ...prev.shopParts],
    }));
  };

  const addShopStaffMember: AppDataContextValue['addShopStaffMember'] = async (shopId, member) => {
    const res = await apiRequest<{
      member: { id: string; name: string; phone: string; specialty: string; active: boolean };
    }>('/api/ops/shop/staff', {
      method: 'POST',
      body: JSON.stringify({ shopId, ...member }),
    });
    setStore((prev) => ({
      ...prev,
      shopExtraStaff: {
        ...prev.shopExtraStaff,
        [shopId]: [...(prev.shopExtraStaff[shopId] ?? []), res.member],
      },
    }));
  };

  const toggleShopStaffActive: AppDataContextValue['toggleShopStaffActive'] = async (
    shopId,
    staffId,
  ) => {
    const res = await apiRequest<{
      extraStaff: Array<{ id: string; name: string; phone: string; specialty: string; active: boolean }>;
    }>(`/api/ops/shop/staff/${staffId}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ shopId }),
    });
    setStore((prev) => ({
      ...prev,
      shopExtraStaff: { ...prev.shopExtraStaff, [shopId]: res.extraStaff },
    }));
  };

  const resolveVerification: AppDataContextValue['resolveVerification'] = async (
    verId,
    decision,
  ) => {
    await apiRequest(`/api/ops/admin/verifications/${verId}`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    });
    await Promise.all([refreshData(), directoryService.refreshFromApi()]);
  };

  const updatePlatformSettings: AppDataContextValue['updatePlatformSettings'] = async (patch) => {
    setStore((prev) => ({
      ...prev,
      platformSettings: { ...prev.platformSettings, ...patch },
    }));
    await apiRequest('/api/ops/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  };

  const updateServicePriceLimit: AppDataContextValue['updateServicePriceLimit'] = async (
    serviceId,
    limits,
  ) => {
    setStore((prev) => ({
      ...prev,
      servicePriceLimits: { ...prev.servicePriceLimits, [serviceId]: limits },
    }));
    await apiRequest(`/api/ops/admin/service-limits/${serviceId}`, {
      method: 'PATCH',
      body: JSON.stringify(limits),
    });
    await directoryService.refreshFromApi();
  };

  const toggleCoupon: AppDataContextValue['toggleCoupon'] = async (couponId) => {
    await apiRequest(`/api/ops/admin/coupons/${couponId}/toggle`, { method: 'PATCH' });
    await refreshData();
  };

  const createCoupon: AppDataContextValue['createCoupon'] = async (coupon) => {
    await apiRequest('/api/ops/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(coupon),
    });
    await refreshData();
  };

  const toggleReviewHidden: AppDataContextValue['toggleReviewHidden'] = async (reviewId) => {
    await apiRequest(`/api/ops/admin/reviews/${reviewId}/toggle-hide`, { method: 'PATCH' });
    await Promise.all([refreshData(), directoryService.refreshFromApi()]);
  };

  const toggleTechnicianVerified: AppDataContextValue['toggleTechnicianVerified'] = async (
    techId,
  ) => {
    await apiRequest(`/api/ops/admin/technicians/${techId}/toggle-verify`, { method: 'PATCH' });
    await Promise.all([refreshData(), directoryService.refreshFromApi()]);
  };

  const adminUpdateUserProfile: AppDataContextValue['adminUpdateUserProfile'] = async (
    uid,
    patch,
  ) => {
    await apiRequest(`/api/ops/admin/users/${uid}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await Promise.all([refreshData(), directoryService.refreshFromApi()]);
  };

  const adminUpdateTechnicianProfile: AppDataContextValue['adminUpdateTechnicianProfile'] = async (
    techId,
    patch,
  ) => {
    await apiRequest(`/api/ops/admin/technicians/${techId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await Promise.all([refreshData(), directoryService.refreshFromApi()]);
  };

  const replyToReview: AppDataContextValue['replyToReview'] = async (reviewId, replyText) => {
    if (!replyText.trim()) return;
    await apiRequest(`/api/ops/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ replyText: replyText.trim() }),
    });
    setStore((prev) => ({
      ...prev,
      reviewReplies: { ...prev.reviewReplies, [reviewId]: replyText.trim() },
    }));
    await directoryService.refreshFromApi();
  };

  const markNotificationsRead: AppDataContextValue['markNotificationsRead'] = async () => {
    await apiRequest('/api/ops/notifications/read', { method: 'POST' });
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoData: AppDataContextValue['resetDemoData'] = async () => {
    await apiRequest('/api/ops/admin/reset-demo', { method: 'POST' });
    await Promise.all([refreshData(), directoryService.refreshFromApi()]);
  };

  const value = useMemo<AppDataContextValue>(
    () => ({
      ...store,
      loadingData,
      refreshData,
      createBooking,
      acceptOffer,
      declineOffer,
      advanceBookingStatus,
      sendBookingQuote,
      approveBookingQuote,
      payBooking,
      cancelBooking,
      sendChatMessage,
      manualAssignBooking,
      assignShopJobToStaff,
      addAddress,
      deleteAddress,
      addAppliance,
      toggleApplianceAmc,
      createWarrantyClaim,
      updateWarrantyClaimStatus,
      createSupportTicket,
      resolveSupportTicket,
      requestPayout,
      updatePayoutStatus,
      isTechnicianOnline,
      toggleTechOnline,
      updateTechAreas,
      updateTechPriceOverride,
      updateShopPartStock,
      addShopPart,
      addShopStaffMember,
      toggleShopStaffActive,
      resolveVerification,
      updatePlatformSettings,
      updateServicePriceLimit,
      toggleCoupon,
      createCoupon,
      toggleReviewHidden,
      toggleTechnicianVerified,
      adminUpdateUserProfile,
      adminUpdateTechnicianProfile,
      replyToReview,
      markNotificationsRead,
      resetDemoData,
    }),
    [store, loadingData, refreshData],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
