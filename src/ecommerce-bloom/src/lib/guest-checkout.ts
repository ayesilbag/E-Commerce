import type { CreateAddressRequest } from '@/types';

export const GUEST_ADDRESS_KEY = 'bizdenalbizdensat_guest_addresses';

export type GuestAddress = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

export const loadGuestAddresses = (): GuestAddress[] => {
  try {
    const raw = sessionStorage.getItem(GUEST_ADDRESS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveGuestAddresses = (addresses: GuestAddress[]) => {
  sessionStorage.setItem(GUEST_ADDRESS_KEY, JSON.stringify(addresses));
};

export const addGuestAddress = (data: CreateAddressRequest): GuestAddress => {
  const addresses = loadGuestAddresses();
  const willBeDefault = data.isDefault || addresses.length === 0;
  const newAddress: GuestAddress = {
    id: `guest-${crypto.randomUUID()}`,
    fullName: data.fullName,
    email: (data as CreateAddressRequest & { email?: string }).email?.trim() ?? '',
    phone: data.phone,
    address: data.address,
    city: data.city,
    district: data.district,
    postalCode: data.postalCode,
    country: data.country,
    isDefault: willBeDefault,
  };

  const updated = willBeDefault
    ? addresses.map((a) => ({ ...a, isDefault: false }))
    : addresses;

  saveGuestAddresses([...updated, newAddress]);
  return newAddress;
};

export const removeGuestAddress = (id: string): GuestAddress[] => {
  const next = loadGuestAddresses().filter((a) => a.id !== id);
  saveGuestAddresses(next);
  return next;
};

export const getGuestAddress = (id: string): GuestAddress | undefined =>
  loadGuestAddresses().find((a) => a.id === id);

const GUEST_ORDER_ACCESS_KEY = 'bizdenalbizdensat_guest_order_access';

export type GuestOrderAccess = {
  orderNumber: string;
  email: string;
};

const loadGuestOrderAccessMap = (): Record<string, GuestOrderAccess> => {
  try {
    const raw = sessionStorage.getItem(GUEST_ORDER_ACCESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const saveGuestOrderAccess = (
  orderId: string,
  orderNumber?: string,
  email?: string
): void => {
  if (!orderId || !orderNumber?.trim() || !email?.trim()) return;
  try {
    const map = loadGuestOrderAccessMap();
    map[orderId] = {
      orderNumber: orderNumber.trim(),
      email: email.trim(),
    };
    sessionStorage.setItem(GUEST_ORDER_ACCESS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
};

export const getGuestOrderAccess = (orderId: string): GuestOrderAccess | undefined =>
  loadGuestOrderAccessMap()[orderId];
