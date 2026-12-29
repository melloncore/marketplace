import { ApiError, apiRequest } from "./http";
import type { Category } from "../types";

export interface VendorProfile {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  description: string | null;
}

export interface RegisterVendorInput {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  password: string;
  description?: string;
}

export interface VendorProductInput {
  category: Category;
  brand: string;
  name: string;
  price: number;
  stock: number;
  specs: Record<string, string>;
  imageUrl: string | null;
  imageAlt: string | null;
}

export interface VendorProduct extends VendorProductInput {
  id: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshVendorSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = apiRequest<{ success: boolean }>("/vendors/auth/refresh", { method: "POST" })
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function vendorRequest<T>(path: string, init?: RequestInit, canRetry = true): Promise<T> {
  try {
    return await apiRequest<T>(path, init);
  } catch (error) {
    if (canRetry && error instanceof ApiError && error.status === 401) {
      if (await refreshVendorSession()) return vendorRequest<T>(path, init, false);
    }
    throw error;
  }
}

export const vendorApi = {
  async register(input: RegisterVendorInput): Promise<VendorProfile> {
    const response = await apiRequest<{ success: boolean; vendor: VendorProfile }>(
      "/vendors/auth/register",
      { method: "POST", body: JSON.stringify(input) },
    );
    return response.vendor;
  },

  async login(input: { email: string; password: string }): Promise<void> {
    await apiRequest("/vendors/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async logout(): Promise<void> {
    try {
      await apiRequest("/vendors/auth/logout", { method: "POST" });
    } catch {
      // The session is already gone server-side; clearing local state is enough.
    }
  },

  async me(): Promise<VendorProfile> {
    const response = await vendorRequest<{ vendor: VendorProfile }>("/vendors/auth/me");
    return response.vendor;
  },

  async listProducts(): Promise<VendorProduct[]> {
    const response = await vendorRequest<ApiResponse<VendorProduct[]>>("/vendors/products");
    return response.data;
  },

  async createProduct(input: VendorProductInput): Promise<VendorProduct> {
    const response = await vendorRequest<ApiResponse<VendorProduct>>("/vendors/products", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return response.data;
  },

  async updateProduct(
    id: number,
    input: Partial<VendorProductInput>,
  ): Promise<VendorProduct> {
    const response = await vendorRequest<ApiResponse<VendorProduct>>(
      `/vendors/products/${encodeURIComponent(String(id))}`,
      { method: "PATCH", body: JSON.stringify(input) },
    );
    return response.data;
  },

  async removeProduct(id: number): Promise<void> {
    await vendorRequest<void>(`/vendors/products/${encodeURIComponent(String(id))}`, {
      method: "DELETE",
    });
  },

  async uploadImage(file: File): Promise<{ url: string; publicId: string }> {
    const response = await vendorRequest<ApiResponse<{ url: string; publicId: string }>>(
      "/vendors/products/uploads",
      {
        method: "POST",
        body: file,
        headers: { "Content-Type": file.type },
      },
    );
    return response.data;
  },
};
