import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import { ClientOrder } from '@/types';
import { useUser } from '@/context';
import { CommentApiResponse, commentService, orderService, paymentService } from '@/services';
import { mapOrderToClient } from '@/lib/mappers';
import { toast } from '@/store';

export const OrderHistoryPage: React.FC = () => {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState('all');
  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [rebuyOrder, setRebuyOrder] = useState<ClientOrder | null>(null);

  // Verified-purchase review modal state
  const [reviewOrder, setReviewOrder] = useState<ClientOrder | null>(null);
  const [existingReviews, setExistingReviews] = useState<Record<string, CommentApiResponse | null>>({});
  const [reviewRatings, setReviewRatings] = useState<Record<string, number>>({});
  const [reviewContents, setReviewContents] = useState<Record<string, string>>({});
  const [submittingProductId, setSubmittingProductId] = useState<string | null>(null);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const openReviewModal = async (order: ClientOrder) => {
    setReviewOrder(order);
    if (!user?.id || !order.items.length) return;
    setLoadingReviews(true);
    try {
      const uniqueIds = Array.from(new Set(order.items.map((it) => it.productId)));
      const pairs = await Promise.all(
        uniqueIds.map(async (pid) => {
          try {
            const res = await commentService.getAll(pid, user.id);
            const list = res.data || [];
            return [pid, list[0] || null] as const;
          } catch {
            return [pid, null] as const;
          }
        })
      );
      const nextExisting: Record<string, CommentApiResponse | null> = {};
      const nextRatings: Record<string, number> = {};
      const nextContents: Record<string, string> = {};
      for (const [pid, rev] of pairs) {
        nextExisting[pid] = rev;
        nextRatings[pid] = rev?.rating || 5;
        nextContents[pid] = rev?.content || '';
      }
      setExistingReviews(nextExisting);
      setReviewRatings(nextRatings);
      setReviewContents(nextContents);
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleSubmitOrderReview = async (productId: string) => {
    const content = (reviewContents[productId] || '').trim();
    const rating = reviewRatings[productId] || 5;
    if (!content) {
      toast.warning('Vui lòng nhập nhận xét của bạn về sản phẩm.');
      return;
    }
    setSubmittingProductId(productId);
    try {
      const prev = existingReviews[productId];
      const res = prev
        ? await commentService.update(prev.id, productId, content, rating)
        : await commentService.create(productId, content, rating);
      setExistingReviews((p) => ({ ...p, [productId]: res.data }));
      toast.success(prev ? 'Đã cập nhật đánh giá của bạn!' : 'Cảm ơn bạn đã đánh giá sản phẩm!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể gửi đánh giá sản phẩm.');
    } finally {
      setSubmittingProductId(null);
    }
  };

  const handlePayWithVnPay = async (orderId: string) => {
    setPayingOrderId(orderId);
    try {
      const payRes = await paymentService.createPayment(orderId, 'VNPAY');
      const paymentUrl = payRes.data?.payment_url;
      if (paymentUrl) {
        window.location.href = paymentUrl;
        return;
      }
      toast.error('Không lấy được đường dẫn thanh toán VNPay.');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể khởi tạo thanh toán VNPay.');
    } finally {
      setPayingOrderId(null);
    }
  };

  const fetchMyOrders = useCallback(() => {
    if (!user?.id) return;
    setLoading(true);
    orderService
      .getByUser(user.id, { page: 0, limit: 20 })
      .then((res) => setOrders((res.data || []).map(mapOrderToClient)))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [user?.id]);

  useEffect(() => {
    fetchMyOrders();
  }, [fetchMyOrders]);

  useEffect(() => {
    const onFocus = () => fetchMyOrders();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchMyOrders]);

  const formatOrderDate = (val: unknown) => {
    if (Array.isArray(val) && val.length >= 3) {
      return `${String(val[2]).padStart(2, '0')}/${String(val[1]).padStart(2, '0')}/${val[0]}`;
    }
    if (typeof val === 'string' && val.includes('-')) {
      const [y, m, d] = val.split('T')[0].split('-');
      if (y && m && d) return `${d}/${m}/${y}`;
    }
    return String(val || '');
  };

  const getStatusMeta = (status: ClientOrder['status']) => {
    switch (status) {
      case 'pending':
        return {
          badgeClass: 'bg-amber-50 text-amber-700',
          label: 'Chờ người bán xác nhận',
          trackText: 'Đơn hàng đang chờ người bán xác nhận',
          icon: <Clock className="h-3.5 w-3.5" />,
        };
      case 'processing':
        return {
          badgeClass: 'bg-indigo-50 text-indigo-700',
          label: 'Đã xác nhận / Đang chuẩn bị hàng',
          trackText: 'Shop đã xác nhận và đang đóng gói đơn hàng',
          icon: <Package className="h-3.5 w-3.5" />,
        };
      case 'shipping':
        return {
          badgeClass: 'bg-blue-50 text-blue-700',
          label: 'Đang giao hàng',
          trackText: 'Đơn hàng đang trên đường giao tới bạn',
          icon: <Truck className="h-3.5 w-3.5" />,
        };
      case 'completed':
        return {
          badgeClass: 'bg-emerald-50 text-emerald-700',
          label: 'Giao hàng thành công',
          trackText: 'Đơn hàng đã được giao thành công',
          icon: <CheckCircle className="h-3.5 w-3.5" />,
        };
      case 'cancelled':
        return {
          badgeClass: 'bg-rose-50 text-rose-700',
          label: 'Đã hủy',
          trackText: 'Đơn hàng đã bị hủy',
          icon: <RotateCcw className="h-3.5 w-3.5" />,
        };
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'shipping' && o.status !== 'shipping') return false;
    if (activeTab === 'processing' && o.status !== 'processing') return false;
    if (activeTab === 'pending' && o.status !== 'pending') return false;
    if (activeTab === 'completed' && o.status !== 'completed') return false;
    if (activeTab === 'cancelled' && o.status !== 'cancelled') return false;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Lịch sử đơn hàng của tôi</h1>
          <p className="text-xs text-slate-500 mt-1">Theo dõi quá trình vận chuyển và lịch sử mua sắm</p>
        </div>
        <button
          type="button"
          onClick={fetchMyOrders}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-slate-200 text-xs font-bold">
        {[
          { key: 'all', label: `Tất cả đơn (${orders.length})` },
          { key: 'pending', label: `Chờ xác nhận (${orders.filter((o) => o.status === 'pending').length})` },
          { key: 'processing', label: `Đang xử lý (${orders.filter((o) => o.status === 'processing').length})` },
          { key: 'shipping', label: `Đang vận chuyển (${orders.filter((o) => o.status === 'shipping').length})` },
          { key: 'completed', label: `Đã hoàn tất (${orders.filter((o) => o.status === 'completed').length})` },
          { key: 'cancelled', label: `Đã hủy (${orders.filter((o) => o.status === 'cancelled').length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`pb-3 transition ${
              activeTab === tab.key
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-4">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Đang tải đơn hàng...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Không có đơn hàng nào trong mục này.
          </div>
        ) : (
          filteredOrders.map((o) => {
            const meta = getStatusMeta(o.status);
            const uniqueItems = Array.from(
              new Map(o.items.map((it) => [it.productId, it])).values()
            );

            return (
              <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-900">Mã đơn: #{o.orderCode}</span>
                    <span className="text-slate-400 ml-3">Đặt ngày: {formatOrderDate(o.createdAt)}</span>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${meta.badgeClass}`}>
                    {meta.icon}
                    <span>{meta.label}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs py-2">
                  <div>
                    {o.items.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 font-semibold text-slate-900">
                        {o.items.map((item, idx) => (
                          <React.Fragment key={item.id}>
                            <Link
                              to={`/products/${item.productId}`}
                              className="hover:text-blue-600 hover:underline transition"
                            >
                              {item.productName} ×{item.quantity}
                            </Link>
                            {idx < o.items.length - 1 && <span className="text-slate-400">,</span>}
                          </React.Fragment>
                        ))}
                      </div>
                    ) : (
                      <p className="font-semibold text-slate-900">{o.itemsSummary}</p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1">
                      Phương thức: {o.paymentMethod} •{' '}
                      <span
                        className={
                          o.paymentStatus === 'PAID'
                            ? 'font-bold text-emerald-600'
                            : 'font-semibold text-amber-600'
                        }
                      >
                        {o.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Địa chỉ: {o.shippingAddress}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Tổng thanh toán:</p>
                    <p className="text-base font-black text-slate-900 mt-0.5">
                      {o.totalAmount.toLocaleString('vi-VN')}đ
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-3 border-t border-slate-100 pt-3 text-xs">
                  {o.status !== 'cancelled' && o.paymentStatus !== 'PAID' && (
                    <button
                      onClick={() => handlePayWithVnPay(o.id)}
                      disabled={payingOrderId === o.id}
                      className="rounded-xl bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700 transition disabled:opacity-60"
                    >
                      {payingOrderId === o.id ? 'Đang chuyển VNPay...' : 'Thanh toán VNPay'}
                    </button>
                  )}
                  {o.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => openReviewModal(o)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 font-bold text-white hover:bg-amber-600 transition"
                    >
                      <Star className="h-3.5 w-3.5 fill-white" />
                      <span>Đánh giá sản phẩm</span>
                    </button>
                  )}
                  <button
                    onClick={() => toast.info(`Đơn #${o.orderCode}: ${meta.trackText}`)}
                    className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Theo dõi đơn
                  </button>
                  {uniqueItems.length === 1 ? (
                    <Link
                      to={`/products/${uniqueItems[0].productId}`}
                      className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-blue-600 transition"
                    >
                      Mua lại
                    </Link>
                  ) : uniqueItems.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setRebuyOrder(o)}
                      className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-blue-600 transition"
                    >
                      Mua lại
                    </button>
                  ) : (
                    <Link
                      to="/products"
                      className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-blue-600 transition"
                    >
                      Mua lại
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Rebuy Product Picker Modal (for orders with multiple distinct products) */}
      {rebuyOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4 py-6">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Chọn sản phẩm muốn mua lại
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Đơn hàng #{rebuyOrder.orderCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRebuyOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto text-xs">
              {Array.from(new Map(rebuyOrder.items.map((it) => [it.productId, it])).values()).map(
                (item) => (
                  <Link
                    key={item.productId}
                    to={`/products/${item.productId}`}
                    onClick={() => setRebuyOrder(null)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:border-blue-600 hover:bg-blue-50/30 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.productImage ? (
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="h-12 w-12 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                          <Package className="h-5 w-5 text-slate-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 line-clamp-1">{item.productName}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {item.price.toLocaleString('vi-VN')}đ
                          {item.size ? ` · Size ${item.size}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white">
                      Xem SP
                    </span>
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Review Modal for Delivered / Completed Orders */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4 py-6">
          <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Đánh giá sản phẩm — Đơn #{reviewOrder.orderCode}
                </h3>
                <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                  Đơn hàng đã giao thành công • Đánh giá của bạn sẽ hiển thị trên trang sản phẩm
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {loadingReviews ? (
                <div className="py-8 text-center text-slate-400">Đang tải thông tin đánh giá...</div>
              ) : reviewOrder.items.length === 0 ? (
                <div className="py-8 text-center text-slate-400">Không tìm thấy chi tiết sản phẩm trong đơn này.</div>
              ) : (
                Array.from(new Map(reviewOrder.items.map((it) => [it.productId, it])).values()).map((item) => {
                  const currentRating = reviewRatings[item.productId] || 5;
                  const existing = existingReviews[item.productId];
                  const isBusy = submittingProductId === item.productId;
                  return (
                    <div
                      key={item.productId}
                      className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50"
                    >
                      <div className="flex items-center gap-3">
                        {item.productImage ? (
                          <img
                            src={item.productImage}
                            alt={item.productName}
                            className="h-14 w-14 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                          />
                        ) : (
                          <div className="h-14 w-14 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                            <Package className="h-5 w-5 text-slate-400" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/products/${item.productId}`}
                            onClick={() => setReviewOrder(null)}
                            className="font-bold text-slate-900 hover:text-blue-600 line-clamp-1"
                          >
                            {item.productName}
                          </Link>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            SL: {item.quantity}
                            {item.size ? ` · Size ${item.size}` : ''}
                            {item.color ? ` · Màu ${item.color}` : ''}
                          </p>
                          {existing && (
                            <span className="inline-block mt-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              Đã đánh giá
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-700">Chất lượng:</span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() =>
                                setReviewRatings((prev) => ({ ...prev, [item.productId]: star }))
                              }
                              className="p-0.5 transition hover:scale-110"
                              title={`${star} sao`}
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  star <= currentRating
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <span className="text-[11px] font-semibold text-amber-600 ml-1">
                          {currentRating}/5 sao
                        </span>
                      </div>

                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={reviewContents[item.productId] || ''}
                        onChange={(e) =>
                          setReviewContents((prev) => ({ ...prev, [item.productId]: e.target.value }))
                        }
                        placeholder="Chia sẻ cảm nhận về chất liệu, form dáng, độ vừa vặn..."
                        className="w-full rounded-xl border border-slate-200 bg-white p-2.5 focus:border-blue-600 focus:outline-none"
                      />

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSubmitOrderReview(item.productId)}
                          className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-blue-600 transition disabled:opacity-50"
                        >
                          {isBusy
                            ? 'Đang gửi...'
                            : existing
                            ? 'Cập nhật đánh giá'
                            : 'Gửi đánh giá'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

