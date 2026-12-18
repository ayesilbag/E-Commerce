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
