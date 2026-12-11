import apiClient from '@/lib/axios';

export interface BackendPageResponse<T> {
  data: T[];
  total_pages: number;
  current_page: number;
  total_elements: number;
}

export interface BackendResponseObject<T = unknown> {
  message?: string;
  status?: string;
  data: T;
}

export interface LoginPayload {
  phone_number: string;
  password: string;
}

export interface RegisterPayload {
  fullname: string;
  phone_number: string;
  address?: string;
  password: string;
  retype_password: string;
  date_of_birth?: string;
}

export interface LoginApiResponse {
  message: string;
  token: string;
  user_name: string;
  user_id: number;
  phone_number: string;
  address?: string;
  date?: string;
}

export interface UserApiResponse {
  id: number;
  fullname: string;
  phone_number: string;
  address?: string;
  is_active: boolean;
  date_of_birth?: string;
  role?: {
    id: number;
    name: string;
  };
  roles?: {
    id: number;
    name: string;
  }[];
  created_at?: string;
  updated_at?: string;
}

export interface UpdateUserPayload {
  fullname?: string;
  phone_number?: string;
  address?: string;
  password?: string;
  retype_password?: string;
  date_of_birth?: string;
  role_id?: number;
}

export interface UserAddressApiResponse {
  id: number;
  recipient_name: string;
  phone_number: string;
  address_detail: string;
  address_type: string;
  is_default: boolean;
}

export interface UserAddressPayload {
  recipient_name: string;
  phone_number: string;
  address_detail: string;
  address_type?: string;
  is_default?: boolean;
}

export const authService = {
  login: (payload: LoginPayload): Promise<LoginApiResponse> =>
    apiClient.post('/users/login', payload),

  register: (payload: RegisterPayload): Promise<{ message: string; user: UserApiResponse }> =>
    apiClient.post('/users/register', payload),

  verifyPassword: (phoneNumber: string, password: string): Promise<LoginApiResponse> =>
    apiClient.post('/users/user/verify-password', null, {
      params: { phoneNumber, password },
    }),

  getProfile: (): Promise<UserApiResponse> =>
    apiClient.get('/users/user/detail-self'),

  updateProfile: (userId: number | string, payload: UpdateUserPayload): Promise<UserApiResponse> =>
    apiClient.patch(`/users/user/details/${userId}`, payload),

  getAddresses: (): Promise<UserAddressApiResponse[]> =>
    apiClient.get('/users/user/addresses'),

  createAddress: (payload: UserAddressPayload): Promise<UserAddressApiResponse> =>
    apiClient.post('/users/user/addresses', payload),

  updateAddress: (
    addressId: number | string,
    payload: UserAddressPayload
  ): Promise<UserAddressApiResponse> =>
    apiClient.put(`/users/user/addresses/${addressId}`, payload),

  setDefaultAddress: (addressId: number | string): Promise<UserAddressApiResponse> =>
    apiClient.patch(`/users/user/addresses/${addressId}/default`),

  deleteAddress: (addressId: number | string): Promise<unknown> =>
    apiClient.delete(`/users/user/addresses/${addressId}`),

  getAllUsers: (params?: {
    keyword?: string;
    active?: boolean;
    page?: number;
    limit?: number;
  }): Promise<BackendPageResponse<UserApiResponse>> =>
    apiClient.get('/users/admin/get-all-user', { params }),

  toggleUserBlock: (userId: number | string, active: 0 | 1): Promise<UserApiResponse> =>
    apiClient.put(`/users/admin/block/${userId}/${active}`),
};
