import apiClient from '@/lib/axios';
import { BackendResponseObject } from './authService';

export interface PermissionApiResponse {
  id: number;
  name: string;
  description?: string;
}

export interface RoleApiResponse {
  id: number;
  name: string;
  permissions: PermissionApiResponse[];
}

export const roleService = {
  getAllRoles: (): Promise<RoleApiResponse[]> =>
    apiClient.get('/roles'),

  getAllPermissions: (): Promise<PermissionApiResponse[]> =>
    apiClient.get('/roles/admin/permissions'),

  createRole: (payload: {
    name: string;
    permissionNames?: string[];
  }): Promise<BackendResponseObject<RoleApiResponse>> =>
    apiClient.post('/roles/admin/create', payload),

  updateRolePermissions: (
    roleId: number | string,
    permissionNames: string[]
  ): Promise<BackendResponseObject<RoleApiResponse>> =>
    apiClient.put(`/roles/admin/${roleId}/permissions`, permissionNames),

  assignRolesToUser: (
    userId: number | string,
    roleNames: string[]
  ): Promise<BackendResponseObject<unknown>> =>
    apiClient.put(`/roles/admin/users/${userId}/roles`, { roleNames }),

  deleteRole: (roleId: number | string): Promise<BackendResponseObject<unknown>> =>
    apiClient.delete(`/roles/admin/${roleId}`),
};
