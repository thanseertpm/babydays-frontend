
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

import api from "../../../services/api";
import { useCart } from "../../../context/CartContext";
import Toast from "../../../components/Toast";

export default function Variants() {
  const carouselRef = useRef(null);

  const { addToCart, loading: cartLoading } = useCart();

  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({
      id: Date.now(),
      message,
      type,
      duration: 3000,
    });
  };

  const hideToast = () => setToast(null);

  useEffect(() => {
    const fetchFeaturedVariants = async () => {
      try {
        setLoading(true);

        const response = await api.get("/catalog/products/");
        const products = response.data?.data?.results || [];

        if (products.length > 0) {
          const firstProduct = products[0];

          setProduct(firstProduct);

          const availableVariants = (
            firstProduct.variants || []
          ).filter(
            (variant) =>
              variant.is_available &&
              Number(variant.stock) > 0
          );

          setVariants(availableVariants);
        }
      } catch (error) {
        console.error(
          "Failed to fetch featured diaper styles:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedVariants();
  }, []);

  const slide = (direction) => {
    if (!carouselRef.current) return;

    carouselRef.current.scrollBy({
      left: direction * 220,
      behavior: "smooth",
    });
  };

  const formatPrice = (price) => {
    return `₹${Number(price).toLocaleString("en-IN", {
      maximumFractionDigits: 0,
    })}`;
  };

  const handleAddToCart = async (variant) => {
    if (!Number.isInteger(Number(variant.id))) {
      showToast(
        "This product option is currently unavailable.",
        "warning"
      );
      return;
    }

    try {
      await addToCart(Number(variant.id), 1);

      showToast("Product added to cart.", "success");
    } catch (error) {
      showToast(
        error.response?.data?.message ||
          error.response?.data?.detail ||
          error.message ||
          "Unable to add product to cart. Please try again.",
        "error"
      );
    }
  };

  if (loading) return null;
  if (!product || variants.length === 0) return null;

  return (
    <section className="w-full bg-[#f2faf8] px-4 py-8 sm:py-10">
      <div className="mx-auto max-w-6xl">

        <div className="relative mb-6 flex items-center justify-center">
          <h2 className="text-xl font-bold text-[#252525] sm:text-2xl">
            Featured Diaper Styles
          </h2>

          {variants.length > 3 && (
            <div className="hidden absolute right-0 sm:flex items-center gap-1">
              <button
                type="button"
                onClick={() => slide(-1)}
                aria-label="Previous styles"
                className="rounded-full p-1 text-gray-500 transition hover:bg-white hover:text-black"
              >
                <ChevronLeft size={22} />
              </button>

              <button
                type="button"
                onClick={() => slide(1)}
                aria-label="Next styles"
                className="rounded-full p-1 text-gray-500 transition hover:bg-white hover:text-black"
              >
                <ChevronRight size={22} />
              </button>
            </div>
          )}
        </div>

        <div
          ref={carouselRef}
          className="
            flex gap-3 overflow-x-auto
            snap-x snap-mandatory
            scroll-smooth pb-2
            [scrollbar-width:none]
            [-ms-overflow-style:none]
            [&::-webkit-scrollbar]:hidden
          "
        >
          {variants.map((variant) => (
            <div
              key={variant.id}
              className="
                group flex shrink-0 snap-start flex-col
                items-center
                w-[calc(50%-6px)]
                sm:w-[calc(25%-10px)]
                lg:w-[calc(16.666%-10px)]
              "
            >
              {/* Only the image navigates to product details */}
              <Link
                to={`/category/${product.category_detail.slug}/product/${product.slug}`}
                className="
                  aspect-square w-full overflow-hidden
                  rounded-xl bg-[#e5eeec]
                "
                aria-label={`View ${product.title} details`}
              >
                <img
                  src={variant.image}
                  alt={`${variant.type} ${variant.value}`}
                  loading="lazy"
                  className="
                    h-full w-full object-contain p-2
                    transition-transform duration-300
                    group-hover:scale-105
                  "
                />
              </Link>

              {/* <h3 className="
                mt-2 w-full truncate text-center
                text-xs font-semibold text-[#292824]
                sm:text-sm
              ">
                {variant.value}
              </h3> */}

              <div className="mt-1 flex items-center justify-center gap-1.5">
                <span className="text-xs font-bold text-[#292824]">
                  {formatPrice(variant.price)}
                </span>

                {Number(variant.mrp) > Number(variant.price) && (
                  <span className="text-[10px] text-gray-400 line-through">
                    {formatPrice(variant.mrp)}
                  </span>
                )}
              </div>

              {/* Add to Cart */}
              <button
                type="button"
                disabled={cartLoading}
                onClick={() => handleAddToCart(variant)}
                className="
                  mt-2 rounded-full bg-[#f4c5a7]
                  px-4 py-1.5 text-[10px]
                  font-semibold text-[#352a24]
                  transition-colors duration-200
                  hover:bg-[#e9ae89]
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                  sm:text-xs
                "
              >
                {cartLoading ? "Adding..." : "Add to Cart"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          onClose={hideToast}
        />
      )}
    </section>
  );
}
