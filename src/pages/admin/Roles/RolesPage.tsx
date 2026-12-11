import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Save,
  Users,
  KeyRound,
  Search,
  RefreshCw,
  Check,
  X,
  Trash2,
} from 'lucide-react';
import {
  authService,
  PermissionApiResponse,
  RoleApiResponse,
  roleService,
  UserApiResponse,
} from '@/services';
import { toast } from '@/store';

const PERMISSION_GROUPS: { title: string; prefixes: string[] }[] = [
  { title: 'Sản phẩm & Danh mục', prefixes: ['PRODUCT_', 'CATEGORY_'] },
  { title: 'Đơn hàng & Thanh toán', prefixes: ['ORDER_', 'PAYMENT_', 'REVENUE_'] },
  { title: 'Khuyến mãi & Bình luận', prefixes: ['COUPON_', 'COMMENT_'] },
  { title: 'Người dùng & Phân quyền RBAC', prefixes: ['USER_', 'ROLE_'] },
];

export const RolesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'roles' | 'users'>('roles');
  const [roles, setRoles] = useState<RoleApiResponse[]>([]);
  const [permissions, setPermissions] = useState<PermissionApiResponse[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [draftPermissions, setDraftPermissions] = useState<string[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [savingPerms, setSavingPerms] = useState(false);

  // Create role modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRolePerms, setNewRolePerms] = useState<string[]>([]);
  const [creatingRole, setCreatingRole] = useState(false);

  // Users role assignment state
  const [users, setUsers] = useState<UserApiResponse[]>([]);
  const [userKeyword, setUserKeyword] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [editingUser, setEditingUser] = useState<UserApiResponse | null>(null);
  const [userDraftRoles, setUserDraftRoles] = useState<string[]>([]);
  const [savingUserRoles, setSavingUserRoles] = useState(false);

  const loadRbacData = useCallback(async () => {
    setLoadingRoles(true);
    try {
      const [rolesRes, permsRes] = await Promise.all([
        roleService.getAllRoles(),
        roleService.getAllPermissions(),
      ]);
      const roleList = Array.isArray(rolesRes) ? rolesRes : [];
      const permList = Array.isArray(permsRes) ? permsRes : [];
      setRoles(roleList);
      setPermissions(permList);
      if (roleList.length > 0) {
        const current = roleList.find((r) => r.id === selectedRoleId) || roleList[0];
        setSelectedRoleId(current.id);
        setDraftPermissions((current.permissions || []).map((p) => p.name));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Bạn không có quyền truy cập cấu hình RBAC.');
    } finally {
      setLoadingRoles(false);
    }
  }, [selectedRoleId]);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const res = await authService.getAllUsers({
        keyword: userKeyword.trim() || undefined,
        page: 0,
        limit: 50,
      });
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch {
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  }, [userKeyword]);

  useEffect(() => {
    loadRbacData();
  }, [loadRbacData]);

  useEffect(() => {
    if (activeTab === 'users') {
      loadUsers();
    }
  }, [activeTab, loadUsers]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || null,
    [roles, selectedRoleId]
  );

  const handleSelectRole = (role: RoleApiResponse) => {
    setSelectedRoleId(role.id);
    setDraftPermissions((role.permissions || []).map((p) => p.name));
  };

  const toggleDraftPermission = (permName: string) => {
    setDraftPermissions((prev) =>
      prev.includes(permName) ? prev.filter((p) => p !== permName) : [...prev, permName]
    );
  };

  const handleSaveRolePermissions = async () => {
    if (!selectedRole) return;
    setSavingPerms(true);
    try {
      await roleService.updateRolePermissions(selectedRole.id, draftPermissions);
      toast.success(`Đã cập nhật ${draftPermissions.length} quyền cho vai trò ${selectedRole.name}`);
      await loadRbacData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể cập nhật quyền cho vai trò.');
    } finally {
      setSavingPerms(false);
    }
  };

  const isCoreRole = (name?: string) =>
    ['ADMIN', 'ROLE_ADMIN', 'USER', 'ROLE_MEMBER'].includes((name || '').toUpperCase());

  const handleDeleteRole = async (role: RoleApiResponse) => {
    if (isCoreRole(role.name)) {
      toast.warning(`Không thể xóa vai trò mặc định ${role.name}.`);
      return;
    }
    try {
      await roleService.deleteRole(role.id);
      toast.success(`Đã xóa vai trò ${role.name}`);
      if (selectedRoleId === role.id) {
        setSelectedRoleId(null);
      }
      await loadRbacData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể xóa vai trò này.');
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newRoleName.trim().toUpperCase();
    if (!cleaned) {
      toast.warning('Vui lòng nhập tên vai trò (VD: MANAGER, WAREHOUSE).');
      return;
    }
    setCreatingRole(true);
    try {
      const res = await roleService.createRole({
        name: cleaned,
        permissionNames: newRolePerms,
      });
      toast.success(`Đã tạo vai trò ${cleaned}`);
      setCreateOpen(false);
      setNewRoleName('');
      setNewRolePerms([]);
      await loadRbacData();
      if (res.data?.id) {
        setSelectedRoleId(res.data.id);
        setDraftPermissions((res.data.permissions || []).map((p) => p.name));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tạo vai trò mới.');
    } finally {
      setCreatingRole(false);
    }
  };

  const openAssignRoles = (u: UserApiResponse) => {
    setEditingUser(u);
    const currentNames =
      u.roles && u.roles.length > 0
        ? u.roles.map((r) => r.name)
        : u.role?.name
        ? [u.role.name]
        : ['USER'];
    setUserDraftRoles(currentNames);
  };

  const handleSaveUserRoles = async () => {
    if (!editingUser) return;
    if (userDraftRoles.length === 0) {
      toast.warning('Tài khoản cần ít nhất 1 vai trò.');
      return;
    }
    setSavingUserRoles(true);
    try {
      await roleService.assignRolesToUser(editingUser.id, userDraftRoles);
      toast.success(`Đã gán vai trò [${userDraftRoles.join(', ')}] cho ${editingUser.fullname}`);
      setEditingUser(null);
      await loadUsers();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể gán vai trò.');
    } finally {
      setSavingUserRoles(false);
    }
  };

  const groupedPermissions = useMemo(() => {
    const used = new Set<string>();
    const groups = PERMISSION_GROUPS.map((g) => {
      const items = permissions.filter((p) => {
        const match = g.prefixes.some((pre) => p.name.startsWith(pre));
        if (match) used.add(p.name);
        return match;
      });
      return { title: g.title, items };
    }).filter((g) => g.items.length > 0);

    const others = permissions.filter((p) => !used.has(p.name));
    if (others.length > 0) {
      groups.push({ title: 'Quyền khác', items: others });
    }
    return groups;
  }, [permissions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-blue-600" />
            <span>Phân quyền RBAC (Role & Permission)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý vai trò, quyền hạn động và gán vai trò cho nhân sự theo mô hình RBAC
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (activeTab === 'roles' ? loadRbacData() : loadUsers())}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo Role mới</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            activeTab === 'roles'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <KeyRound className="h-4 w-4" />
          <span>Vai trò & Quyền hạn ({roles.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            activeTab === 'users'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Gán Role cho người dùng</span>
        </button>
      </div>

      {activeTab === 'roles' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Role selector list */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 px-2 pb-1">
              Danh sách Vai trò
            </h2>
            {loadingRoles ? (
              <div className="py-8 text-center text-xs text-slate-400">Đang tải...</div>
            ) : (
              roles.map((r) => {
                const isSelected = r.id === selectedRole?.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRole(r)}
                    className={`w-full flex items-center justify-between rounded-xl px-3.5 py-3 text-left text-xs transition border ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 text-blue-700 font-bold dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-transparent hover:bg-slate-50 text-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <p className="font-extrabold">{r.name}</p>
                      <p className="text-[11px] text-slate-400 font-normal mt-0.5">
                        {(r.permissions || []).length} quyền hạn
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      ID #{r.id}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Permissions Matrix */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
            {selectedRole ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                      Cấu hình quyền cho Role: <span className="text-blue-600">{selectedRole.name}</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Đã chọn {draftPermissions.length} / {permissions.length} quyền
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isCoreRole(selectedRole.name) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRole(selectedRole)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500 hover:text-white transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Xóa Role</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={savingPerms}
                      onClick={handleSaveRolePermissions}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 transition disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{savingPerms ? 'Đang lưu...' : 'Lưu phân quyền'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-5">
                  {groupedPermissions.map((group) => (
                    <div key={group.title} className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {group.title}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {group.items.map((perm) => {
                          const checked = draftPermissions.includes(perm.name);
                          return (
                            <label
                              key={perm.id}
                              className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition text-xs ${
                                checked
                                  ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/30'
                                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleDraftPermission(perm.name)}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              />
                              <div>
                                <p className="font-bold text-slate-800 dark:text-slate-200">
                                  {perm.name}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {perm.description || 'Quyền thao tác hệ thống'}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Chọn một vai trò bên trái để chỉnh sửa quyền hạn.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* User Role Assignment Tab */
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Danh sách tài khoản & Vai trò được gán
            </h2>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={userKeyword}
                onChange={(e) => setUserKeyword(e.target.value)}
                placeholder="Tìm tên hoặc SĐT..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-3">ID</th>
                  <th className="py-3 px-3">Họ tên</th>
                  <th className="py-3 px-3">Số điện thoại</th>
                  <th className="py-3 px-3">Vai trò hiện tại</th>
                  <th className="py-3 px-3 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loadingUsers ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Đang tải tài khoản...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Không tìm thấy tài khoản nào.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const userRoles =
                      u.roles && u.roles.length > 0
                        ? u.roles.map((r) => r.name)
                        : u.role?.name
                        ? [u.role.name]
                        : ['USER'];
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-3 font-semibold text-slate-500">#{u.id}</td>
                        <td className="py-3 px-3 font-bold text-slate-900 dark:text-slate-100">
                          {u.fullname}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                          {u.phone_number}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1.5">
                            {userRoles.map((rn) => (
                              <span
                                key={rn}
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  rn === 'ADMIN'
                                    ? 'bg-rose-100 text-rose-700'
                                    : rn === 'STAFF'
                                    ? 'bg-amber-100 text-amber-800'
                                    : rn === 'USER'
                                    ? 'bg-slate-100 text-slate-700'
                                    : 'bg-blue-100 text-blue-700'
                                }`}
                              >
                                {rn}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => openAssignRoles(u)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:border-blue-600 hover:text-blue-600 transition dark:border-slate-700 dark:text-slate-200"
                          >
                            Gán vai trò
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Role Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4 py-6">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                Tạo Role mới
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300">
                  Tên vai trò (VD: MANAGER, ORDER_STAFF) *
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="MANAGER"
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 uppercase focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Quyền ban đầu (tùy chọn)
                </label>
                <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 border border-slate-200 rounded-xl p-3 dark:border-slate-700">
                  {permissions.map((perm) => {
                    const checked = newRolePerms.includes(perm.name);
                    return (
                      <label key={perm.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewRolePerms((prev) =>
                              prev.includes(perm.name)
                                ? prev.filter((x) => x !== perm.name)
                                : [...prev, perm.name]
                            )
                          }
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {perm.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creatingRole}
                  className="rounded-xl bg-blue-600 px-5 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {creatingRole ? 'Đang tạo...' : 'Tạo Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign User Roles Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4 py-6">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                  Gán vai trò cho {editingUser.fullname}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{editingUser.phone_number}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {roles.map((r) => {
                const active = userDraftRoles.includes(r.name);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      setUserDraftRoles((prev) =>
                        prev.includes(r.name)
                          ? prev.filter((x) => x !== r.name)
                          : [...prev, r.name]
                      )
                    }
                    className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div>
                      <p className="font-bold">{r.name}</p>
                      <p className="text-[11px] font-normal text-slate-400">
                        {(r.permissions || []).length} quyền hạn
                      </p>
                    </div>
                    {active && <Check className="h-4 w-4 text-blue-600" />}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={savingUserRoles}
                onClick={handleSaveUserRoles}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {savingUserRoles ? 'Đang lưu...' : 'Lưu vai trò'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
