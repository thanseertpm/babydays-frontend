import {
  Droplets,
  Leaf,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck,
  ZoomIn,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import Toast from "../../../components/Toast";
import { useAuth } from "../../../context/AuthContext";
import { useCart } from "../../../context/CartContext";
import api from "../../../services/api";

// ------------------------------------------------------------
// Helper functions
// ------------------------------------------------------------

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(price ?? 0));

const getProductPayload = (response) => {
  const payload = response?.data?.data ?? response?.data;
  return payload?.product ?? payload;
};

const getMediaUrl = (item) =>
  item?.file || item?.image_url || item?.image || "";

const getStock = (variant) => Number(variant?.stock ?? 0);

const isVariantAvailable = (variant) =>
  Boolean(variant?.is_available) && getStock(variant) > 0;

const getInitials = (value = "") =>
  value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

// ------------------------------------------------------------
// Product detail page
// ------------------------------------------------------------

export default function ProductDetailPage() {
  const { slug } = useParams();

  const { addToCart, toggleWishlist, isWishlisted, cartItems } = useCart();

  const { isAuthenticated, loading: authLoading } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  // Product state
  const [product, setProduct] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [selectedImage, setSelectedImage] = useState("");
  const [quantity, setQuantity] = useState(1);

  // Loading and action states
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [updatingWishlist, setUpdatingWishlist] = useState(false);

  // UI states
  const [error, setError] = useState("");
  const [showZoom, setShowZoom] = useState(false);
  const [toast, setToast] = useState(null);

  const pendingActionHandled = useRef(false);

  // ----------------------------------------------------------
  // Common handlers
  // ----------------------------------------------------------

  const showToast = useCallback((message, type = "success") => {
    setToast({
      id: Date.now(),
      message,
      type,
      duration: 3000,
    });
  }, []);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  const requireAuthentication = (action) => {
    if (authLoading) {
      showToast("Please wait while we verify your account.", "warning");
      return false;
    }

    if (!isAuthenticated) {
      navigate("/auth", {
        state: {
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
          resumeAction: action,
        },
      });

      return false;
    }

    return true;
  };

  // ----------------------------------------------------------
  // Fetch product
  // ----------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    const fetchProduct = async () => {
      setLoading(true);
      setError("");
      setProduct(null);
      setSelectedImage("");
      setSelectedVariantId("");

      try {
        const response = await api.get(
          `/catalog/products/${encodeURIComponent(slug)}/`,
        );

        const productData = getProductPayload(response);

        if (!productData?.id) {
          throw new Error("Product not found.");
        }

        if (cancelled) return;

        setProduct(productData);

        const variants = Array.isArray(productData.variants)
          ? productData.variants
          : [];

        const firstAvailable = variants.find(isVariantAvailable);

        // Main image must always come from the selected variant.
        setSelectedVariantId(firstAvailable ? String(firstAvailable.id) : "");

        setSelectedImage(firstAvailable?.image || "");

        setQuantity(1);
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              err.message ||
              "Unable to load this product. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // ----------------------------------------------------------
  // Product data
  // ----------------------------------------------------------

  const variants = product?.variants ?? [];

  const selectedVariant = variants.find(
    (variant) => String(variant.id) === selectedVariantId,
  );

  const stock = getStock(selectedVariant);
  const isAvailable = isVariantAvailable(selectedVariant);

  const currentPrice = Number(selectedVariant?.price ?? 0);
  const mrp = Number(selectedVariant?.mrp ?? 0);

  const discount =
    mrp > currentPrice && mrp > 0
      ? Math.round(((mrp - currentPrice) / mrp) * 100)
      : 0;

  const rating = Number(product?.rating ?? 0);
  const reviews = Array.isArray(product?.reviews) ? product.reviews : [];

  const wishlisted = selectedVariant ? isWishlisted(selectedVariant.id) : false;

  const isVariantInCart = cartItems?.some(
    (item) => String(item.variant_id) === String(selectedVariant?.id),
  );

  // ----------------------------------------------------------
  // Product gallery
  // ----------------------------------------------------------

  const mediaItems = useMemo(() => {
    if (!product) return [];

    const files = Array.isArray(product.files)
      ? product.files
      : Array.isArray(product.images)
        ? product.images
        : [];

    const result = files
      .filter((item) => item.is_available !== false)
      .map((item, index) => ({
        key: item.id ?? index,
        url: getMediaUrl(item),
      }))
      .filter((item) => item.url);

    if (
      product.main_image &&
      !result.some((item) => item.url === product.main_image)
    ) {
      result.unshift({
        key: "main-image",
        url: product.main_image,
      });
    }

    return result;
  }, [product]);

  // ----------------------------------------------------------
  // Variant types
  // ----------------------------------------------------------

  const variantTypes = useMemo(
    () => [...new Set(variants.map((variant) => variant.type || "Option"))],
    [variants],
  );

  const selectedVariantType = selectedVariant?.type || variantTypes[0] || "";

  const availableTypeVariants = variants.filter(
    (variant) => (variant.type || "Option") === selectedVariantType,
  );

  // ----------------------------------------------------------
  // Select variant
  // ----------------------------------------------------------

  const handleVariantSelect = (variant) => {
    if (!isVariantAvailable(variant)) return;

    setSelectedVariantId(String(variant.id));
    setSelectedImage(variant.image || "");
    setQuantity(1);
  };

  // ----------------------------------------------------------
  // Add to cart
  // ----------------------------------------------------------

  const handleAddToCart = async () => {
    if (!selectedVariant || !isAvailable) {
      showToast("Please select an available option.", "error");
      return;
    }

    if (quantity < 1 || quantity > stock) {
      showToast(`Only ${stock} items are available.`, "error");
      return;
    }

    if (
      !requireAuthentication({
        type: "add_to_cart",
        variantId: selectedVariant.id,
        quantity,
      })
    ) {
      return;
    }

    setAddingToCart(true);

    try {
      await addToCart(selectedVariant.id, quantity);
      showToast("Added to cart", "success");
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          err?.response?.data?.detail ||
          "Unable to add this item to your cart.",
        "error",
      );
    } finally {
      setAddingToCart(false);
    }
  };

  // ----------------------------------------------------------
  // Wishlist
  // ----------------------------------------------------------

  const handleWishlist = async () => {
    if (!selectedVariant || !isAvailable) {
      showToast("Please select an available option.", "error");
      return;
    }

    if (
      !requireAuthentication({
        type: "wishlist",
        variantId: selectedVariant.id,
      })
    ) {
      return;
    }

    setUpdatingWishlist(true);

    try {
      await toggleWishlist(selectedVariant.id);

      showToast(
        wishlisted ? "Removed from wishlist" : "Added to wishlist",
        "success",
      );
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          err?.response?.data?.detail ||
          "Unable to update your wishlist.",
        "error",
      );
    } finally {
      setUpdatingWishlist(false);
    }
  };

  // ----------------------------------------------------------
  // Buy now
  // ----------------------------------------------------------

  const handleBuyNow = async () => {
    if (!selectedVariant || !isAvailable) {
      showToast("Please select an available option.", "error");
      return;
    }

    if (quantity < 1 || quantity > stock) {
      showToast(`Only ${stock} items are available.`, "error");
      return;
    }

    if (
      !requireAuthentication({
        type: "buy_now",
        variantId: selectedVariant.id,
        quantity,
      })
    ) {
      return;
    }

    setBuyingNow(true);

    try {
      const response = await api.post("/user/checkout-sessions/", {
        mode: "buy_now",
        variant_id: selectedVariant.id,
        quantity,
      });

      const session = response?.data?.data;

      if (!session?.id) {
        throw new Error("Unable to start checkout.");
      }

      navigate(`/checkout?session_id=${encodeURIComponent(session.id)}`);
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err.message ||
          "Unable to start checkout.",
        "error",
      );
    } finally {
      setBuyingNow(false);
    }
  };

  // ----------------------------------------------------------
  // Resume action after login
  // ----------------------------------------------------------

  useEffect(() => {
    const resumeAction = location.state?.resumeAction;

    if (
      authLoading ||
      !isAuthenticated ||
      !product ||
      !resumeAction ||
      pendingActionHandled.current
    ) {
      return;
    }

    pendingActionHandled.current = true;

    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: null,
    });

    const completeAction = async () => {
      try {
        const variant = variants.find(
          (item) => String(item.id) === String(resumeAction.variantId),
        );

        if (!variant || !isVariantAvailable(variant)) {
          showToast("This product option is no longer available.", "error");
          return;
        }

        const requestedQuantity = Number(resumeAction.quantity || 1);

        if (
          resumeAction.type !== "wishlist" &&
          (requestedQuantity < 1 || requestedQuantity > getStock(variant))
        ) {
          showToast(`Only ${getStock(variant)} items are available.`, "error");
          return;
        }

        setSelectedVariantId(String(variant.id));

        if (variant.image) {
          setSelectedImage(variant.image);
        }

        setQuantity(requestedQuantity);

        if (resumeAction.type === "wishlist") {
          await toggleWishlist(variant.id);
          showToast("Wishlist updated", "success");
          return;
        }

        if (resumeAction.type === "add_to_cart") {
          await addToCart(variant.id, requestedQuantity);
          showToast("Added to cart", "success");
          return;
        }

        if (resumeAction.type === "buy_now") {
          const response = await api.post("/user/checkout-sessions/", {
            mode: "buy_now",
            variant_id: variant.id,
            quantity: requestedQuantity,
          });

          const session = response?.data?.data;

          if (!session?.id) {
            throw new Error("Unable to start checkout.");
          }

          navigate(`/checkout?session_id=${encodeURIComponent(session.id)}`);
        }
      } catch (err) {
        showToast(
          err?.response?.data?.message ||
            err?.response?.data?.detail ||
            err.message ||
            "Unable to complete your action.",
          "error",
        );
      }
    };

    completeAction();
  }, [
    authLoading,
    isAuthenticated,
    product,
    location.state,
    location.pathname,
    location.search,
    location.hash,
    variants,
    navigate,
    addToCart,
    toggleWishlist,
    showToast,
  ]);

  useEffect(() => {
    pendingActionHandled.current = false;
  }, [slug]);

  // ----------------------------------------------------------
  // Loading and error states
  // ----------------------------------------------------------

  
if (loading) {
  return (
    <main className="min-h-screen bg-white px-4 py-5 text-[#292929] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1450px]">
        {/* Breadcrumb skeleton */}
        <div className="mb-5 flex items-center gap-2">
          <div className="h-3 w-10 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-3 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-32 animate-pulse rounded bg-gray-200" />
        </div>

        <section className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">

          {/* Product image skeleton */}
          <div className="relative aspect-[5/5] min-h-[320px] animate-pulse overflow-hidden rounded-md bg-gray-100 sm:min-h-[450px] lg:min-h-[540px]">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-[shimmer_1.5s_infinite]" />
          </div>

          {/* Product information skeleton */}
          <div className="space-y-5">

            {/* Category */}
            <div className="h-3 w-24 animate-pulse rounded bg-gray-200" />

            {/* Title */}
            <div className="space-y-2">
              <div className="h-6 w-3/4 animate-pulse rounded bg-gray-200" />
              <div className="h-6 w-1/2 animate-pulse rounded bg-gray-200" />
            </div>

            {/* Rating */}
            <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />

            {/* Price */}
            <div className="h-8 w-36 animate-pulse rounded bg-gray-200" />

            {/* Description */}
            <div className="space-y-2">
              <div className="h-3 w-full animate-pulse rounded bg-gray-200" />
              <div className="h-3 w-5/6 animate-pulse rounded bg-gray-200" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-gray-200" />
            </div>

            <div className="h-px bg-gray-200" />

            {/* Variant heading */}
            <div className="h-4 w-28 animate-pulse rounded bg-gray-200" />

            {/* Variant images */}
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-[55px] w-[55px] animate-pulse rounded-md bg-gray-200 sm:h-[62px] sm:w-[62px]"
                />
              ))}
            </div>

            {/* Stock */}
            <div className="h-3 w-28 animate-pulse rounded bg-gray-200" />

            {/* Purchase controls */}
            <div className="grid grid-cols-[105px_minmax(0,1fr)] gap-2 sm:grid-cols-3">
              <div className="h-11 animate-pulse rounded bg-gray-200" />
              <div className="h-11 animate-pulse rounded bg-gray-200" />
              <div className="col-span-2 h-11 animate-pulse rounded bg-gray-200 sm:col-span-1" />
            </div>

            {/* Benefits */}
            <div className="grid grid-cols-3 gap-3 border-t border-gray-200 pt-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded bg-gray-100"
                />
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}


  if (error || !product) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-white px-4">
        <p className="text-sm text-red-600">{error || "Product not found."}</p>

        <Link
          to="/collections"
          className="text-sm font-semibold text-[#809b89] underline"
        >
          Back to collection
        </Link>
      </main>
    );
  }

  // ----------------------------------------------------------
  // Feature and care information
  // ----------------------------------------------------------

  const features = Array.isArray(product.features) ? product.features : [];

  const careInstructions = Array.isArray(product.care_instructions)
    ? product.care_instructions
    : [];

  const featureIcons = [Leaf, RefreshCw, Ruler, Droplets];

  // ----------------------------------------------------------
  // Main UI
  // ----------------------------------------------------------

  return (
    <main className="min-h-screen bg-white px-4 py-5 text-[#292929] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1450px]">
        {/* Breadcrumb */}
        <nav className="mb-5 flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
          <Link to="/" className="hover:text-black">
            Home
          </Link>

          {/* <span>/</span> */}

          {/* <Link
            to={`/categories/${product.category_detail?.slug || ""}`}
            className="hover:text-black"
          >
            {product.category_detail?.title || "Collection"}
          </Link> */}

          <span>/</span>

          <span className="max-w-[220px] truncate text-gray-800">
            {product.title}
          </span>
        </nav>

        {/* ====================================================
            PRODUCT TOP SECTION
        ==================================================== */}

        <section className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
          {/* LEFT: PRODUCT GALLERY */}

          <div className="">
            {/* Thumbnail images */}

            {/* <div className="flex max-h-[520px] flex-col gap-2 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {mediaItems.map((item, index) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedImage(item.url)}
                  aria-label={`View image ${index + 1}`}
                  aria-pressed={selectedImage === item.url}
                  className={`aspect-square w-full shrink-0 overflow-hidden rounded-md border bg-[#f4f5f1] transition ${
                    selectedImage === item.url
                      ? "border-[#8fa99a]"
                      : "border-gray-200 hover:border-gray-400"
                  }`}
                >
                  <img
                    src={item.url}
                    alt={`${product.title} ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-contain p-1"
                  />
                </button>
              ))}

     

              {variants
                .filter((variant) => variant.image)
                .map((variant) => (
                  <button
                    key={`variant-${variant.id}`}
                    type="button"
                    onClick={() => handleVariantSelect(variant)}
                    disabled={!isVariantAvailable(variant)}
                    aria-label={`Select ${variant.value}`}
                    aria-pressed={
                      String(variant.id) === selectedVariantId
                    }
                    className={`aspect-square w-full shrink-0 overflow-hidden rounded-md border bg-[#f4f5f1] transition ${
                      String(variant.id) === selectedVariantId
                        ? "border-[#8fa99a]"
                        : "border-gray-200 hover:border-gray-400"
                    } disabled:opacity-40`}
                  >
                    <img
                      src={variant.image}
                      alt={variant.value || "Product option"}
                      loading="lazy"
                      className="h-full w-full object-contain p-1"
                    />
                  </button>
                ))}
            </div> */}

            {/* Main image */}

            <div className="relative aspect-[5/5] min-h-[320px] overflow-hidden rounded-md bg-[#f4f5f1] sm:min-h-[450px] lg:min-h-[540px]">
              {selectedImage ? (
                <img
                  src={selectedImage}
                  alt={product.title}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  No product image available
                </div>
              )}

              {discount > 0 && (
                <span className="absolute left-3 top-3 rounded bg-[#8fa99a] px-2.5 py-1 text-[10px] font-semibold text-white">
                  {discount}% OFF
                </span>
              )}

              <button
                type="button"
                onClick={() => setShowZoom(true)}
                disabled={!selectedImage}
                aria-label="Zoom product image"
                className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-gray-700 transition hover:bg-white"
              >
                <ZoomIn size={18} />
              </button>
            </div>
          </div>

          {/* RIGHT: PRODUCT INFORMATION */}

          <div className="min-w-0">
            {/* Product title */}

            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#91a99a]">
              {product.category_detail?.title || "Baby Care"}
            </p>

            <h1 className="text-xl font-bold leading-snug text-[#252525] sm:text-2xl">
              {product.title}
            </h1>

            {/* Rating */}

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div
                className="flex items-center gap-0.5 text-[#d6aa42]"
                aria-label={`${rating.toFixed(1)} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    className={
                      star <= Math.round(rating)
                        ? "text-[#d6aa42]"
                        : "text-gray-300"
                    }
                  >
                    ★
                  </span>
                ))}
              </div>

              <span className="text-[11px] font-medium text-gray-600">
                {rating.toFixed(1)} ({reviews.length} reviews)
              </span>
            </div>

            {/* Price */}

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {selectedVariant ? (
                <>
                  <strong className="text-2xl font-bold text-[#292929]">
                    {formatPrice(currentPrice)}
                  </strong>

                  {mrp > currentPrice && (
                    <del className="text-sm text-gray-400">
                      {formatPrice(mrp)}
                    </del>
                  )}

                  {discount > 0 && (
                    <span className="text-[11px] font-semibold text-[#9a6d4d]">
                      {discount}% OFF
                    </span>
                  )}
                </>
              ) : (
                <span className="text-sm text-gray-500">Price unavailable</span>
              )}
            </div>

            {/* Description */}

            {product.description && (
              <p className="mt-3 text-xs leading-6 text-gray-600">
                {product.description}
              </p>
            )}

            <div className="my-5 h-px bg-gray-200" />

            {/* Variant selection */}

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#333]">
                  Available Options
                </h2>

                {selectedVariant && (
                  <span className="text-[11px] text-gray-500">
                    Selected: {selectedVariant.value}
                  </span>
                )}
              </div>

              {variantTypes.length > 1 && (
                <div className="mb-3">
                  <label
                    htmlFor="variant-type"
                    className="mb-1.5 block text-[11px] text-gray-500"
                  >
                    Option type
                  </label>

                  <select
                    id="variant-type"
                    value={selectedVariantType}
                    onChange={(event) => {
                      const newType = event.target.value;

                      const nextVariant = variants.find(
                        (variant) =>
                          (variant.type || "Option") === newType &&
                          isVariantAvailable(variant),
                      );

                      setSelectedVariantId(
                        nextVariant ? String(nextVariant.id) : "",
                      );

                      setSelectedImage(nextVariant?.image || "");
                      setQuantity(1);
                    }}
                    className="w-full max-w-[220px] rounded-md border border-gray-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#8fa99a]"
                  >
                    {variantTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Image swatches */}

              <div className="flex flex-wrap gap-2">
                {availableTypeVariants.map((variant) => {
                  const available = isVariantAvailable(variant);
                  const active = String(variant.id) === selectedVariantId;

                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => handleVariantSelect(variant)}
                      disabled={!available}
                      title={`${variant.value || "Option"}${
                        available ? "" : " - Out of stock"
                      }`}
                      aria-label={`Select ${variant.value}`}
                      aria-pressed={active}
                      className={`relative flex h-[55px] w-[55px] items-center justify-center overflow-hidden rounded-md border bg-[#f5f6f2] transition sm:h-[62px] sm:w-[62px] ${
                        active
                          ? "border-[#809e8d] ring-1 ring-[#809e8d]"
                          : "border-gray-200 hover:border-gray-400"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {variant.image ? (
                        <img
                          src={variant.image}
                          alt={variant.value || "Variant"}
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span className="px-1 text-center text-[10px] font-medium text-gray-700">
                          {variant.value || "Option"}
                        </span>
                      )}

                      {!available && (
                        <span className="absolute left-1 right-1 top-1/2 h-px -rotate-45 bg-red-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stock */}

            {selectedVariant && (
              <p
                className={`mt-3 text-[11px] font-medium ${
                  isAvailable ? "text-[#658a70]" : "text-red-600"
                }`}
              >
                {isAvailable
                  ? stock <= 5
                    ? `Only ${stock} left in stock`
                    : "Available in stock"
                  : "Currently unavailable"}
              </p>
            )}

            {/* Purchase controls */}

            <div className="mt-5 grid grid-cols-[105px_minmax(0,1fr)] gap-2 sm:grid-cols-[110px_minmax(0,1fr)_minmax(0,1fr)]">
              {/* Quantity */}

              <div className="flex h-11 items-center justify-between rounded border border-gray-300 bg-white">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  disabled={!isAvailable || quantity <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-full w-8 items-center justify-center text-gray-600 disabled:opacity-30"
                >
                  <Minus size={14} />
                </button>

                <span className="text-xs font-semibold">{quantity}</span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) => Math.min(stock, current + 1))
                  }
                  disabled={!isAvailable || quantity >= stock}
                  aria-label="Increase quantity"
                  className="flex h-full w-8 items-center justify-center text-gray-600 disabled:opacity-30"
                >
                  <Plus size={14} />
                </button>
              </div>

              {/* Add to cart */}

              <button
                type="button"
                onClick={() =>
                  isVariantInCart ? navigate("/cart") : handleAddToCart()
                }
                disabled={
                  addingToCart ||
                  (!isVariantInCart &&
                    (!selectedVariant || !isAvailable || quantity > stock))
                }
                className="flex h-11 items-center justify-center gap-2 rounded bg-[#8fa99a] px-3 text-[11px] font-semibold uppercase tracking-wide text-white transition hover:bg-[#789583] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingBag size={15} />

                {addingToCart
                  ? "Adding..."
                  : isVariantInCart
                    ? "Go to Cart"
                    : "Add to Cart"}
              </button>

              {/* Buy now */}

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={
                  buyingNow ||
                  addingToCart ||
                  !selectedVariant ||
                  !isAvailable ||
                  quantity > stock
                }
                className="col-span-2 flex h-11 items-center justify-center rounded bg-[#292929] px-3 text-[11px] font-semibold uppercase tracking-wide text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-1"
              >
                {buyingNow ? "Processing..." : "Buy Now"}
              </button>
            </div>

            {/* Wishlist */}

            {/* Store benefits */}

            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-gray-200 pt-4">
              <div className="flex flex-col items-center gap-1 text-center">
                <Truck size={19} className="text-[#789583]" />
                <span className="text-[10px] font-medium text-gray-600">
                  Free Delivery
                </span>
              </div>

              <div className="flex flex-col items-center gap-1 text-center">
                <RotateCcw size={19} className="text-[#789583]" />
                <span className="text-[10px] font-medium text-gray-600">
                  Easy Returns
                </span>
              </div>

              <div className="flex flex-col items-center gap-1 text-center">
                <ShieldCheck size={19} className="text-[#789583]" />
                <span className="text-[10px] font-medium text-gray-600">
                  Secure Payment
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================
            DESCRIPTION, FEATURES AND CARE
        ==================================================== */}

        <section className="mt-10 grid gap-8 border-t border-gray-200 py-7 md:grid-cols-2">
          {/* Description */}

          <div>
            <h2 className="mb-3 text-sm font-bold text-[#292929]">
              Description
            </h2>

            <p className="whitespace-pre-line text-xs leading-6 text-gray-600">
              {product.description ||
                "Product description will be available soon."}
            </p>
          </div>

          {/* Features and care */}

          <div className="grid gap-7">
            {/* Features */}

            {features.length > 0 && (
              <div>
                <h2 className="mb-4 text-sm font-bold text-[#292929]">
                  Features
                </h2>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {features.map((feature, index) => {
                    const Icon = featureIcons[index % featureIcons.length];

                    const label =
                      typeof feature === "string"
                        ? feature
                        : feature.title || feature.name || feature.label;

                    return (
                      <div
                        key={feature.id ?? index}
                        className="flex flex-col items-center gap-2 text-center"
                      >
                        <Icon
                          size={23}
                          strokeWidth={1.5}
                          className="text-[#789583]"
                        />

                        <span className="text-[10px] leading-4 text-gray-600">
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Care instructions */}

            {careInstructions.length > 0 && (
              <div>
                <h2 className="mb-4 text-sm font-bold text-[#292929]">
                  Care Instructions
                </h2>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {careInstructions.map((instruction, index) => {
                    const label =
                      typeof instruction === "string"
                        ? instruction
                        : instruction.title ||
                          instruction.name ||
                          instruction.label;

                    return (
                      <div
                        key={instruction.id ?? index}
                        className="flex flex-col items-center gap-2 text-center"
                      >
                        <Droplets
                          size={22}
                          strokeWidth={1.5}
                          className="text-[#789583]"
                        />

                        <span className="text-[10px] leading-4 text-gray-600">
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Image zoom */}

      {showZoom && selectedImage && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Product image preview"
          onClick={() => setShowZoom(false)}
        >
          <button
            type="button"
            onClick={() => setShowZoom(false)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 text-3xl text-white"
          >
            ×
          </button>

          <img
            src={selectedImage}
            alt={product.title}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] max-w-[95vw] object-contain"
          />
        </div>
      )}

      {/* Toast */}

      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          onClose={hideToast}
        />
      )}
    </main>
  );
}
