import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star,
  Heart,
  ShoppingBag,
  Truck,
  RotateCcw,
  ShieldCheck,
  Check,
  Share2,
  Lock,
  Trash2,
} from 'lucide-react';
import { useCart, useUser } from '@/context';
import { ClientProduct } from '@/types';
import { CommentApiResponse, commentService, productService } from '@/services';
import { mapProductToClient } from '@/lib/mappers';
import { isImageUrl } from '@/lib/utils';
import { toast } from '@/store';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user } = useUser();

  const [product, setProduct] = useState<ClientProduct | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedSizeId, setSelectedSizeId] = useState<number | undefined>(undefined);
  const [selectedSize, setSelectedSize] = useState('L');
  const [selectedColor, setSelectedColor] = useState('Đen');
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'guide' | 'reviews'>('desc');

  // Reviews state
  const [reviews, setReviews] = useState<CommentApiResponse[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [myExistingReview, setMyExistingReview] = useState<CommentApiResponse | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadReviews = useCallback(async () => {
    if (!id) return;
    try {
      const res = await commentService.getAll(id);
      const list = Array.isArray(res.data) ? res.data : [];
      setReviews(list);
    } catch {
      setReviews([]);
    }
    if (user?.id) {
      try {
        const perm = await commentService.canReview(id);
        setCanReview(Boolean(perm.data?.can_review));
        const mine = perm.data?.my_reviews?.[0] || null;
        setMyExistingReview(mine);
        if (mine) {
          setReviewRating(mine.rating || 5);
          setReviewContent(mine.content || '');
        }
      } catch {
        setCanReview(false);
        setMyExistingReview(null);
      }
    } else {
      setCanReview(false);
      setMyExistingReview(null);
    }
  }, [id, user?.id]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    productService
      .getById(id)
      .then((res) => {
        const mapped = mapProductToClient(res);
        setProduct(mapped);
        const firstColor = mapped.color?.split(',')[0]?.trim() || '';
        if (firstColor) {
          setSelectedColor(firstColor);
        }
        const firstColorImgs = (mapped.colorImages || [])
          .filter((ci) => ci.color && ci.color.toLowerCase() === firstColor.toLowerCase())
          .map((ci) => ci.url);
        setSelectedImage(firstColorImgs[0] || mapped.thumbnail);
        if (mapped.sizes && mapped.sizes.length > 0) {
          const defaultSize = mapped.sizes.find((s) => s.total > 0) || mapped.sizes[0];
          setSelectedSizeId(defaultSize.id);
          setSelectedSize(defaultSize.name);
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center text-sm text-slate-400">
        Đang tải chi tiết sản phẩm...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center space-y-4">
        <p className="text-lg font-bold text-slate-900">Không tìm thấy sản phẩm</p>
        <p className="text-xs text-slate-500">Sản phẩm không tồn tại hoặc chưa kết nối tới máy chủ.</p>
        <Link to="/products" className="inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white">
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  const realSizes = product.sizes && product.sizes.length > 0 ? product.sizes : null;
  const fallbackSizes = ['S', 'M', 'L', 'XL', 'XXL'];
  const colors = product.color
    ? product.color.split(',').map((c) => c.trim()).filter(Boolean)
    : ['Đen', 'Trắng', 'Xanh Navy', 'Be Vintage'];

  const colorMatchedImages = (product.colorImages || [])
    .filter((ci) => ci.color && ci.color.toLowerCase() === selectedColor.toLowerCase())
    .map((ci) => ci.url)
    .filter(Boolean);

  const galleryImages =
    colorMatchedImages.length > 0
      ? colorMatchedImages
      : [
          product.thumbnail,
          ...(product.images || []).filter((img) => img !== product.thumbnail),
        ].filter(Boolean);

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    const nextColorImgs = (product.colorImages || [])
      .filter((ci) => ci.color && ci.color.toLowerCase() === color.toLowerCase())
      .map((ci) => ci.url)
      .filter(Boolean);
    if (nextColorImgs.length > 0) {
      setSelectedImage(nextColorImgs[0]);
    }
  };
  const activeSizeStock = realSizes
    ? realSizes.find((s) => s.id === selectedSizeId)?.total ?? product.stock
    : product.stock;

  const handleAddToCart = () => {
    addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      originalPrice: product.originalPrice,
      quantity,
      sizeId: selectedSizeId,
      size: selectedSize,
      color: selectedColor,
      thumbnail: product.thumbnail,
    });
    toast.success(`Đã thêm ${quantity} sản phẩm vào giỏ hàng!`);
  };

  const handleBuyNow = () => {
    addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      originalPrice: product.originalPrice,
      quantity,
      sizeId: selectedSizeId,
      size: selectedSize,
      color: selectedColor,
      thumbnail: product.thumbnail,
    });
    navigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-blue-600">Trang chủ</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-blue-600">Sản phẩm</Link>
        <span>/</span>
        <span className="font-semibold text-slate-900">{product.name}</span>
      </nav>

      {/* Main Product Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Left: Product Image */}
        <div className="space-y-4">
          <div className="rounded-3xl bg-slate-100 aspect-square flex items-center justify-center text-9xl shadow-inner border border-slate-200 overflow-hidden">
            {isImageUrl(selectedImage || product.thumbnail) ? (
              <img
                src={selectedImage || product.thumbnail}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{selectedImage || product.thumbnail}</span>
            )}
          </div>
          {galleryImages.length > 0 && (
            <div className="grid grid-cols-4 gap-3">
              {galleryImages.slice(0, 4).map((img, i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => setSelectedImage(img)}
                  className={`rounded-xl bg-slate-100 aspect-square flex items-center justify-center text-3xl border overflow-hidden cursor-pointer transition ${
                    (selectedImage || product.thumbnail) === img
                      ? 'border-blue-600 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:border-blue-600'
                  }`}
                >
                  {isImageUrl(img) ? (
                    <img src={img} alt={`${product.name} ${i + 1}`} className="h-full w-full object-cover" />
                  ) : (
                    <span>{img}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info & Actions */}
        <div className="space-y-6">
          <div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
              {product.category}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              {product.name}
            </h1>
            <p className="text-xs text-slate-400 mt-1">Mã sản phẩm: {product.sku}</p>

            <div className="flex items-center gap-3 mt-3">
              <div className="flex items-center text-amber-500 text-xs">
                {[1, 2, 3, 4, 5].map((s) => {
                  const avg =
                    reviews.length > 0
                      ? reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / reviews.length
                      : 5;
                  return (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${
                        s <= Math.round(avg) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  );
                })}
                <span className="ml-1.5 font-bold text-slate-800">
                  {reviews.length > 0
                    ? (
                        reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / reviews.length
                      ).toFixed(1)
                    : '5.0'}
                </span>
              </div>
              <span className="text-xs text-slate-400">|</span>
              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className="text-xs text-slate-600 hover:text-blue-600 hover:underline"
              >
                {reviews.length} đánh giá
              </button>
              <span className="text-xs text-slate-400">|</span>
              <span className="text-xs font-semibold text-emerald-600">Chính hãng 100%</span>
            </div>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <span className="text-3xl font-black text-slate-900">
              {product.price.toLocaleString('vi-VN')}đ
            </span>
            {product.originalPrice > product.price && (
              <>
                <span className="text-sm text-slate-400 line-through">
                  {product.originalPrice.toLocaleString('vi-VN')}đ
                </span>
                <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                  -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                </span>
              </>
            )}
          </div>

          {/* Color Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase">
              Màu sắc: <span className="text-blue-600">{selectedColor}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => handleSelectColor(c)}
                  className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${selectedColor === c
                    ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm'
                    : 'border-slate-200 hover:border-slate-400'
                    }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 uppercase">
                Kích thước: <span className="text-blue-600">{selectedSize}</span>
              </label>
              <button
                onClick={() => setActiveTab('guide')}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Bảng quy đổi size 📏
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {realSizes
                ? realSizes.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => {
                        setSelectedSizeId(s.id);
                        setSelectedSize(s.name);
                      }}
                      className={`h-10 min-w-[3rem] px-3 rounded-xl border flex items-center justify-center text-xs font-bold transition ${
                        selectedSizeId === s.id
                          ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-500/30'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {s.name}
                    </button>
                  ))
                : fallbackSizes.map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setSelectedSize(s)}
                      className={`h-10 w-12 rounded-xl border flex items-center justify-center text-xs font-bold transition ${
                        selectedSize === s
                          ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-500/30'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
            </div>
          </div>

          {/* Quantity */}
          <div className="flex items-center gap-4">
            <span className="text-xs font-bold text-slate-700 uppercase">Số lượng:</span>
            <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 font-bold"
              >
                -
              </button>
              <span className="px-4 py-1.5 text-xs font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(quantity + 1)}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 font-bold"
              >
                +
              </button>
            </div>
            <span className="text-xs text-slate-500">Còn {activeSizeStock} sản phẩm</span>
          </div>

          {/* CTA Buttons */}
          <div className="flex gap-4 pt-2">
            <button
              onClick={handleAddToCart}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl border-2 border-slate-900 bg-white py-3.5 text-xs font-bold text-slate-900 hover:bg-slate-100 transition"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Thêm vào giỏ</span>
            </button>
            <button
              onClick={handleBuyNow}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-xs font-bold text-white shadow-xl hover:bg-blue-600 transition"
            >
              <span>Mua ngay</span>
            </button>
          </div>

          {/* Policies */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-[11px] text-slate-600">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-blue-600" />
              <span>Giao 2-3 ngày</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-emerald-600" />
              <span>Đổi trả 30 ngày</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-600" />
              <span>Chính hãng 100%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Description / Size Guide / Reviews */}
      <div className="border-t border-slate-200 pt-8 space-y-6">
        <div className="flex gap-8 border-b border-slate-200 pb-3 text-sm font-bold">
          <button
            onClick={() => setActiveTab('desc')}
            className={`pb-3 transition ${activeTab === 'desc' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}
          >
            Mô tả sản phẩm
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`pb-3 transition ${activeTab === 'guide' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}
          >
            Bảng quy đổi Size
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 transition ${activeTab === 'reviews' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}
          >
            Đánh giá từ khách hàng ({reviews.length})
          </button>
        </div>

        {activeTab === 'desc' && (
          <div className="prose text-xs text-slate-600 max-w-none space-y-3 leading-relaxed">
            {product.description ? (
              <p className="whitespace-pre-line">{product.description}</p>
            ) : (
              <>
                <p>
                  Sản phẩm {product.name} thuộc bộ sưu tập mới của FashionStore, thiết kế hiện đại, thoải mái và dễ phối đồ.
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Chất liệu: Bền nhẹ, thoáng khí.</li>
                  <li>Form dáng: Chuẩn người Việt Nam, tôn dáng lịch sự.</li>
                  <li>Đường chỉ may tỉ mỉ, độ hoàn thiện cao cấp.</li>
                </ul>
              </>
            )}
          </div>
        )}

        {activeTab === 'guide' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-700 uppercase">
                <tr>
                  <th className="p-3 border-b">Size</th>
                  <th className="p-3 border-b">Chiều cao (cm)</th>
                  <th className="p-3 border-b">Cân nặng (kg)</th>
                  <th className="p-3 border-b">Vòng ngực (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                <tr><td className="p-3 font-bold text-slate-900">S</td><td className="p-3">155 - 165</td><td className="p-3">48 - 56</td><td className="p-3">84 - 88</td></tr>
                <tr><td className="p-3 font-bold text-slate-900">M</td><td className="p-3">160 - 170</td><td className="p-3">56 - 65</td><td className="p-3">88 - 92</td></tr>
                <tr><td className="p-3 font-bold text-slate-900">L</td><td className="p-3">168 - 176</td><td className="p-3">65 - 73</td><td className="p-3">92 - 96</td></tr>
                <tr><td className="p-3 font-bold text-slate-900">XL</td><td className="p-3">174 - 182</td><td className="p-3">73 - 82</td><td className="p-3">96 - 102</td></tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="space-y-6">
            {canReview ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!id) return;
                  const trimmed = reviewContent.trim();
                  if (!trimmed) {
                    toast.warning('Vui lòng nhập nội dung đánh giá.');
                    return;
                  }
                  setSubmittingReview(true);
                  try {
                    if (myExistingReview) {
                      await commentService.update(myExistingReview.id, id, trimmed, reviewRating);
                      toast.success('Đã cập nhật đánh giá của bạn!');
                    } else {
                      await commentService.create(id, trimmed, reviewRating);
                      toast.success('Cảm ơn bạn đã gửi đánh giá!');
                    }
                    await loadReviews();
                  } catch (err: any) {
                    toast.error(err?.response?.data?.message || 'Không thể gửi đánh giá.');
                  } finally {
                    setSubmittingReview(false);
                  }
                }}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900">
                      {myExistingReview ? 'Đánh giá của bạn (Đã mua hàng)' : 'Viết đánh giá của bạn'}
                    </h4>
                    <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                      Đã xác nhận mua và giao hàng thành công sản phẩm này
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-0.5 transition hover:scale-110"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= reviewRating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={3}
                  maxLength={1000}
                  value={reviewContent}
                  onChange={(e) => setReviewContent(e.target.value)}
                  placeholder="Chia sẻ trải nghiệm thực tế của bạn về sản phẩm..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 focus:border-blue-600 focus:outline-none"
                />

                <div className="flex justify-end gap-2">
                  {myExistingReview && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await commentService.deleteByUser(myExistingReview.id);
                          setReviewContent('');
                          setReviewRating(5);
                          toast.success('Đã xóa đánh giá của bạn.');
                          await loadReviews();
                        } catch {
                          toast.error('Không thể xóa đánh giá.');
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3.5 py-2 font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Xóa</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="rounded-xl bg-slate-900 px-5 py-2 font-bold text-white hover:bg-blue-600 transition disabled:opacity-50"
                  >
                    {submittingReview
                      ? 'Đang gửi...'
                      : myExistingReview
                      ? 'Cập nhật đánh giá'
                      : 'Gửi đánh giá'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Lock className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>
                    Chỉ khách hàng đã mua và <strong>giao hàng thành công</strong> mới có thể đánh giá sản phẩm này.
                  </span>
                </div>
                {user ? (
                  <Link to="/orders" className="font-bold text-blue-600 hover:underline">
                    Kiểm tra đơn hàng →
                  </Link>
                ) : (
                  <Link to="/login" className="font-bold text-blue-600 hover:underline">
                    Đăng nhập →
                  </Link>
                )}
              </div>
            )}

            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
                Chưa có đánh giá nào cho sản phẩm này. Hãy là người đầu tiên đánh giá sau khi nhận hàng!
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => {
                  const authorName =
                    r.user_name || r.user?.fullname || 'Khách hàng đã mua';
                  const stars = Math.max(1, Math.min(5, r.rating || 5));
                  const dateText = r.created_at
                    ? String(r.created_at).slice(0, 10)
                    : 'Đã mua hàng';
                  return (
                    <div
                      key={r.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{authorName}</span>
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Đã mua hàng
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">{dateText}</span>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-slate-600 whitespace-pre-line">{r.content}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

