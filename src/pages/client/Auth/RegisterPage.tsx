import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock } from 'lucide-react';
import { BrandLogo } from '@/components/common';
import { authService } from '@/services';
import { toast } from '@/store';

type FieldName = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';
type FieldErrors = Partial<Record<FieldName, string>>;

const FULLNAME_MAX_LENGTH = 50;

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  const updateField = (field: FieldName, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const trimmedName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();
    const normalizedPhone = formData.phone.replace(/\s+/g, '');

    if (!trimmedName) {
      next.fullName = 'Vui lòng nhập họ và tên.';
    } else if (trimmedName.length < 2 || trimmedName.length > FULLNAME_MAX_LENGTH) {
      next.fullName = `Họ và tên phải từ 2 đến ${FULLNAME_MAX_LENGTH} ký tự.`;
    } else if (!/^[\p{L}\s'.-]+$/u.test(trimmedName)) {
      next.fullName = 'Họ và tên chỉ được chứa chữ cái và khoảng trắng.';
    }

    if (!trimmedEmail) {
      next.email = 'Vui lòng nhập email.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Email không đúng định dạng.';
    }

    if (!normalizedPhone) {
      next.phone = 'Vui lòng nhập số điện thoại.';
    } else if (!/^0\d{9}$/.test(normalizedPhone)) {
      next.phone = 'Số điện thoại phải gồm đúng 10 chữ số bắt đầu bằng 0.';
    }

    if (!formData.password) {
      next.password = 'Vui lòng nhập mật khẩu.';
    } else if (formData.password.length < 6 || formData.password.length > 50) {
      next.password = 'Mật khẩu phải từ 6 đến 50 ký tự.';
    }

    if (!formData.confirmPassword) {
      next.confirmPassword = 'Vui lòng nhập lại mật khẩu.';
    } else if (formData.password !== formData.confirmPassword) {
      next.confirmPassword = 'Mật khẩu xác nhận không khớp.';
    }

    return next;
  };

  const mapServerErrorToField = (msg: string): FieldErrors => {
    const lower = msg.toLowerCase();
    if (lower.includes('điện thoại') || lower.includes('phone')) {
      return { phone: msg };
    }
    if (lower.includes('họ') || lower.includes('tên') || lower.includes('fullname')) {
      return { fullName: msg };
    }
    if (lower.includes('khớp') || lower.includes('nhập lại')) {
      return { confirmPassword: msg };
    }
    if (lower.includes('mật khẩu') || lower.includes('password')) {
      return { password: msg };
    }
    if (lower.includes('email')) {
      return { email: msg };
    }
    return {};
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.register({
        fullname: formData.fullName.trim(),
        phone_number: formData.phone.replace(/\s+/g, ''),
        password: formData.password,
        retype_password: formData.confirmPassword,
      });
      toast.success(res.message || 'Đăng ký tài khoản thành công!');
      navigate('/login');
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || 'Đăng ký thất bại, vui lòng kiểm tra lại thông tin.';
      const mapped = mapServerErrorToField(msg);
      if (Object.keys(mapped).length > 0) {
        setErrors(mapped);
      } else {
        toast.error(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = (hasError: boolean) =>
    `w-full rounded-xl border p-2.5 pl-9 focus:outline-none transition ${
      hasError
        ? 'border-rose-500 bg-rose-50/50 text-rose-900 placeholder:text-rose-300 focus:border-rose-600'
        : 'border-slate-200 focus:border-blue-600'
    }`;

  const iconClass = (hasError: boolean) =>
    `absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${
      hasError ? 'text-rose-500' : 'text-slate-400'
    }`;

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2 flex flex-col items-center">
          <BrandLogo variant="light" size="lg" showText={false} />
          <h2 className="text-2xl font-black text-slate-900">Đăng ký tài khoản</h2>
          <p className="text-xs text-slate-400">Trở thành thành viên FashionStore nhận ngàn ưu đãi</p>
        </div>

        <form onSubmit={handleRegister} noValidate className="space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between">
              <label
                className={`block font-semibold ${
                  errors.fullName ? 'text-rose-600' : 'text-slate-700'
                }`}
              >
                Họ và tên *
              </label>
              <span
                className={`text-[11px] ${
                  formData.fullName.length >= FULLNAME_MAX_LENGTH
                    ? 'text-rose-600 font-semibold'
                    : 'text-slate-400'
                }`}
              >
                {formData.fullName.length}/{FULLNAME_MAX_LENGTH}
              </span>
            </div>
            <div className="relative mt-1">
              <User className={iconClass(!!errors.fullName)} />
              <input
                type="text"
                maxLength={FULLNAME_MAX_LENGTH}
                value={formData.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A"
                className={inputClass(!!errors.fullName)}
              />
            </div>
            {errors.fullName && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label
              className={`block font-semibold ${
                errors.email ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              Email *
            </label>
            <div className="relative mt-1">
              <Mail className={iconClass(!!errors.email)} />
              <input
                type="email"
                value={formData.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="name@example.com"
                className={inputClass(!!errors.email)}
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              className={`block font-semibold ${
                errors.phone ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              Số điện thoại *
            </label>
            <div className="relative mt-1">
              <Phone className={iconClass(!!errors.phone)} />
              <input
                type="text"
                maxLength={12}
                value={formData.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="0901234567"
                className={inputClass(!!errors.phone)}
              />
            </div>
            {errors.phone && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.phone}</p>
            )}
          </div>

          <div>
            <label
              className={`block font-semibold ${
                errors.password ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              Mật khẩu *
            </label>
            <div className="relative mt-1">
              <Lock className={iconClass(!!errors.password)} />
              <input
                type="password"
                maxLength={50}
                value={formData.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className={inputClass(!!errors.password)}
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.password}</p>
            )}
          </div>

          <div>
            <label
              className={`block font-semibold ${
                errors.confirmPassword ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              Xác nhận mật khẩu *
            </label>
            <div className="relative mt-1">
              <Lock className={iconClass(!!errors.confirmPassword)} />
              <input
                type="password"
                maxLength={50}
                value={formData.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                placeholder="Nhập lại mật khẩu"
                className={inputClass(!!errors.confirmPassword)}
              />
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-xl bg-blue-600 py-3 font-bold text-white shadow-xl hover:bg-blue-700 disabled:opacity-60 transition"
          >
            {isLoading ? 'ĐANG ĐĂNG KÝ...' : 'ĐĂNG KÝ TÀI KHOẢN'}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-bold text-blue-600 hover:underline">
            Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
};
