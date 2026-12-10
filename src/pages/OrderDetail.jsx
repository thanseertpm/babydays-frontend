import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  LoaderCircle,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  XCircle,
} from "lucide-react";

import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import Toast from "../components/Toast";
import api from "../services/api";

/* =========================================
   HELPERS
========================================= */

const getPayload = (response) => response?.data?.data ?? response?.data ?? {};

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(price || 0));

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatStatus = (status = "") =>
  status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const getStatusStyle = (status) => {
  const styles = {
    placed: "bg-blue-50 text-blue-700 border-blue-200",
    shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
    delivered: "bg-green-50 text-green-700 border-green-200",
    cancelled: "bg-red-50 text-red-700 border-red-200",
    return_requested: "bg-amber-50 text-amber-700 border-amber-200",
    returned: "bg-purple-50 text-purple-700 border-purple-200",
  };

  return styles[status] || "bg-gray-50 text-gray-700 border-gray-200";
};

const getReturnStatusStyle = (status) => {
  const styles = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-green-50 text-green-700",
    rejected: "bg-red-50 text-red-700",
  };

  return styles[status] || "bg-gray-50 text-gray-600";
};

const getPaymentStatusStyle = (status) => {
  if (status === "paid") {
    return "bg-green-50 text-green-700";
  }

  if (status === "failed") {
    return "bg-red-50 text-red-700";
  }

  return "bg-amber-50 text-amber-700";
};

/* =========================================
   ITEM TRACKING
========================================= */

const ITEM_TRACKING_FLOWS = {
  placed: [
    { status: "placed", label: "Product Ordered", icon: Package },
    { status: "shipped", label: "Shipped", icon: Truck },
    { status: "delivered", label: "Delivered", icon: CheckCircle2 },
  ],

  shipped: [
    { status: "placed", label: "Product Ordered", icon: Package },
    { status: "shipped", label: "Shipped", icon: Truck },
    { status: "delivered", label: "Delivered", icon: CheckCircle2 },
  ],

  delivered: [
    { status: "placed", label: "Product Ordered", icon: Package },
    { status: "shipped", label: "Shipped", icon: Truck },
    { status: "delivered", label: "Delivered", icon: CheckCircle2 },
  ],

  cancelled: [
    { status: "placed", label: "Product Ordered", icon: Package },
    { status: "cancelled", label: "Cancelled", icon: XCircle },
  ],

  return_requested: [
    { status: "placed", label: "Product Ordered", icon: Package },
    { status: "shipped", label: "Shipped", icon: Truck },
    { status: "delivered", label: "Delivered", icon: CheckCircle2 },
    {
      status: "return_requested",
      label: "Return Requested",
      icon: RotateCcw,
    },
  ],

  returned: [
    { status: "placed", label: "Product Ordered", icon: Package },
    { status: "shipped", label: "Shipped", icon: Truck },
    { status: "delivered", label: "Delivered", icon: CheckCircle2 },
    {
      status: "return_requested",
      label: "Return Requested",
      icon: RotateCcw,
    },
    { status: "returned", label: "Returned", icon: CheckCircle2 },
  ],
};

const getItemTrackingFlow = (item) => {
  return ITEM_TRACKING_FLOWS[item.status] || ITEM_TRACKING_FLOWS.placed;
};

const getItemTrackingDate = (status, item, order) => {
  const dates = {
    placed: order.created_at,
    shipped: item.shipped_at,
    delivered: item.delivered_at,
    cancelled: item.cancelled_at,
    return_requested: item.return_requested_at,
    returned: item.returned_at,
  };

  return dates[status] || null;
};

/* =========================================
   ORDER DETAIL
========================================= */

const OrderDetail = () => {
  const [searchParams] = useSearchParams();

  const orderNumber = searchParams.get("order_number");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [actionLoading, setActionLoading] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  // Selected item for each action/modal
  const [selectedCancelItem, setSelectedCancelItem] = useState(null);
  const [selectedReturnItem, setSelectedReturnItem] = useState(null);
  const [selectedTrackingItem, setSelectedTrackingItem] = useState(null);
  const [selectedReviewItem, setSelectedReviewItem] = useState(null);

  // Return form
  const [returnReason, setReturnReason] = useState("");
  const [proofFile, setProofFile] = useState(null);
  const [returnUpiId, setReturnUpiId] = useState("");

  // Cancellation form
  const [cancelUpiId, setCancelUpiId] = useState("");

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  // Toast
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({
      id: Date.now(),
      message,
      type,
      duration: 3000,
    });
  };

  const hideToast = () => {
    setToast(null);
  };

  /* =========================================
     FETCH ORDER
  ========================================= */

  const fetchOrder = useCallback(async () => {
    if (!orderNumber) {
      setPageError("Order number is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setPageError("");

      const response = await api.get(
        `/user/orders/${encodeURIComponent(orderNumber)}/`,
      );

      setOrder(getPayload(response));
    } catch (error) {
      setPageError(
        error?.response?.data?.message ||
          "Unable to load order details. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  /* =========================================
     CANCEL INDIVIDUAL PRODUCT
  ========================================= */

  const handleCancelItem = async () => {
    if (!selectedCancelItem || actionLoading) return;

    if (!selectedCancelItem.can_cancel) {
      showToast("This product cannot be cancelled.", "error");
      setSelectedCancelItem(null);
      return;
    }

    const refundUpiId = cancelUpiId.trim();

    if (isPrepaidOrder(order) && !refundUpiId) {
      showToast("Please enter your UPI ID for the refund.", "error");
      return;
    }

    try {
      setActionLoading(true);

      await api.post(
        `/user/orders/${encodeURIComponent(orderNumber)}/items/${selectedCancelItem.id}/cancel/`,
        {
          refund_upi_id: isPrepaidOrder(order) ? refundUpiId : "",
        },
      );

      setSelectedCancelItem(null);
      setCancelUpiId("");

      showToast("Product cancelled successfully.");

      await fetchOrder();
    } catch (error) {
      showToast(
        error?.response?.data?.message || "Unable to cancel this product.",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  /* =========================================
     RETURN INDIVIDUAL PRODUCT
  ========================================= */

  const openReturnForm = (item) => {
    if (!item.can_return) {
      showToast("This product is not eligible for return.", "error");
      return;
    }

    setSelectedReturnItem(item);
    setReturnReason("");
    setProofFile(null);
    setReturnUpiId("");
  };

  const closeReturnForm = () => {
    if (actionLoading) return;

    setSelectedReturnItem(null);
    setReturnReason("");
    setProofFile(null);
    setReturnUpiId("");
  };
  const isPrepaidOrder = (order) =>
    String(order?.payment_method || "").toLowerCase() !== "cod";

  const handleReturnRequest = async (event) => {
    event.preventDefault();

    if (!selectedReturnItem || actionLoading) return;

    if (!selectedReturnItem.can_return) {
      showToast("This product is not eligible for return.", "error");
      return;
    }

    const reason = returnReason.trim();

    const refundUpiId = returnUpiId.trim();

    if (!refundUpiId) {
      showToast("Please enter your UPI ID for refund processing.", "error");
      return;
    }

    if (refundUpiId.length > 100) {
      showToast("UPI ID cannot exceed 100 characters.", "error");
      return;
    }

    if (!reason) {
      showToast("Please enter a reason for returning this product.", "error");
      return;
    }

    if (reason.length > 1000) {
      showToast("Return reason cannot exceed 1000 characters.", "error");
      return;
    }

    if (proofFile) {
      const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];

      const allowedExtensions = [".jpg", ".jpeg", ".png", ".pdf"];

      const fileName = proofFile.name.toLowerCase();

      if (
        !allowedTypes.includes(proofFile.type) ||
        !allowedExtensions.some((extension) => fileName.endsWith(extension))
      ) {
        showToast("Only JPG, JPEG, PNG and PDF files are allowed.", "error");
        return;
      }

      if (proofFile.size > 5 * 1024 * 1024) {
        showToast("Proof file size cannot exceed 5 MB.", "error");
        return;
      }
    }

    try {
      setActionLoading(true);

      const formData = new FormData();

      formData.append("reason", reason);
      formData.append("refund_upi_id", refundUpiId);

      if (proofFile) {
        formData.append("proof", proofFile);
      }

      await api.post(
        `/user/orders/${encodeURIComponent(orderNumber)}/items/${selectedReturnItem.id}/return/`,
        formData,
      );

      setSelectedReturnItem(null);
      setReturnReason("");
      setProofFile(null);

      showToast("Return request submitted successfully.");

      await fetchOrder();
    } catch (error) {
      showToast(
        error?.response?.data?.message ||
          "Unable to submit your return request.",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  /* =========================================
     PRODUCT REVIEW
  ========================================= */

  const openReviewForm = (item) => {
    setSelectedReviewItem(item);
    setReviewRating(5);
    setReviewText("");
  };

  const closeReviewForm = () => {
    if (actionLoading) return;

    setSelectedReviewItem(null);
    setReviewRating(5);
    setReviewText("");
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();

    if (!selectedReviewItem || actionLoading) return;

    const review = reviewText.trim();

    if (!review) {
      showToast("Please write your review.", "error");
      return;
    }

    if (review.length > 2000) {
      showToast("Review cannot exceed 2000 characters.", "error");
      return;
    }

    try {
      setActionLoading(true);

      await api.post(
        `/user/orders/${encodeURIComponent(orderNumber)}/items/${selectedReviewItem.id}/review/`,
        {
          rating: reviewRating,
          review,
        },
      );

      showToast("Your review has been submitted successfully.");

      setSelectedReviewItem(null);
      setReviewRating(5);
      setReviewText("");

      await fetchOrder();
    } catch (error) {
      showToast(
        error?.response?.data?.message || "Unable to submit your review.",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  /* =========================================
     INVOICE DOWNLOAD
  ========================================= */

  const handleDownloadInvoice = async () => {
    if (!orderNumber || invoiceLoading) return;

    try {
      setInvoiceLoading(true);

      const response = await api.get(
        `/user/orders/${encodeURIComponent(orderNumber)}/invoice/`,
        {
          responseType: "blob",
        },
      );

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `Invoice-${orderNumber}.pdf`;

      document.body.appendChild(link);
      link.click();

      link.remove();

      window.URL.revokeObjectURL(downloadUrl);

      showToast("Invoice downloaded successfully.");
    } catch (error) {
      console.error("Invoice download error:", error);

      let message = "Unable to download invoice. Please try again.";

      if (error.response?.data instanceof Blob) {
        try {
          const errorData = JSON.parse(await error.response.data.text());

          message = errorData.message || message;
        } catch {
          // Keep default message.
        }
      } else {
        message = error.response?.data?.message || message;
      }

      showToast(message, "error");
    } finally {
      setInvoiceLoading(false);
    }
  };

  /* =========================================
     LOADING
  ========================================= */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle className="h-8 w-8 animate-spin text-black" />
          <p className="text-sm text-gray-500">Loading order details...</p>
        </div>
      </div>
    );
  }

  /* =========================================
     ERROR
  ========================================= */

  if (pageError || !order) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <Package className="mb-4 h-12 w-12 text-gray-300" />

        <h2 className="text-xl font-semibold text-gray-900">
          Unable to load order
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          {pageError || "Order details could not be found."}
        </p>

        <div className="mt-6 flex gap-3">
          <button
            onClick={fetchOrder}
            className="rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white"
          >
            Try Again
          </button>

          <Link
            to="/dashboard"
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700"
          >
            Go Back
          </Link>
        </div>
      </div>
    );
  }

  /* =========================================
     ORDER DATA
  ========================================= */

  const items = Array.isArray(order.items) ? order.items : [];
  const address = order.delivery_address || {};

  const cancellationPreview = selectedCancelItem
    ? (() => {
        const remainingItems = items.filter(
          (item) =>
            item.id !== selectedCancelItem.id && item.status !== "cancelled",
        );

        const subtotal = remainingItems.reduce(
          (total, item) => total + Number(item.line_total || 0),
          0,
        );

        const shippingFee = subtotal > 999 ? 0 : 100;

        // The entire coupon benefit is removed after cancellation.
        const couponDiscount = 0;

        const total = subtotal + shippingFee;

        return {
          subtotal,
          shippingFee,
          couponDiscount,
          total,
          couponRemoved: Number(order.coupon_discount || 0) > 0,
          shippingAdded:
            Number(order.shipping_fee || 0) === 0 && shippingFee > 0,
        };
      })()
    : null;

  const allItemsCancelled =
    items.length > 0 && items.every((item) => item.status === "cancelled");

  const deliveredCount = items.filter(
    (item) => item.status === "delivered",
  ).length;

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-11">
      <div>
        {/* HEADER */}

        <div className="mb-7">
          <Link
            to="/dashboard"
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-black"
          >
            <ArrowLeft size={17} />
            Back to My Orders
          </Link>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                Order Details
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Order #{order.order_number}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* INVOICE */}

              {!allItemsCancelled && (
                <button
                  type="button"
                  onClick={handleDownloadInvoice}
                  disabled={invoiceLoading}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  {invoiceLoading ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      Download Invoice
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ORDER INFORMATION */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-gray-100 p-2.5">
                <CalendarDays className="h-5 w-5 text-gray-700" />
              </div>

              <div>
                <p className="text-xs text-gray-500">Order Date</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {formatDate(order.created_at)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-gray-100 p-2.5">
                <Package className="h-5 w-5 text-gray-700" />
              </div>

              <div>
                <p className="text-xs text-gray-500">Total Products</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {items.length} Products
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-gray-100 p-2.5">
                <Truck className="h-5 w-5 text-gray-700" />
              </div>

              <div>
                <p className="text-xs text-gray-500">Delivered Products</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {deliveredCount} of {items.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ORDER ITEMS */}

        <div className="mb-6 rounded-xl border border-gray-200 bg-white">
          <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
            <ShoppingBag className="h-5 w-5 text-gray-700" />

            <h2 className="font-semibold text-gray-900">
              Ordered Products ({items.length})
            </h2>
          </div>

          <div className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">
                No products found for this order.
              </p>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex flex-col gap-4 p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    {/* PRODUCT IMAGE */}

                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                      {item.product_image ? (
                        <img
                          src={item.product_image}
                          alt={item.product_title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Package className="h-8 w-8 text-gray-300" />
                        </div>
                      )}
                    </div>

                    {/* PRODUCT DETAILS */}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-gray-900">
                          {item.product_title}
                        </h3>
                      </div>

                      {item.variant_label && (
                        <p className="mt-1 text-sm text-gray-500">
                          {item.variant_label}
                        </p>
                      )}

                      <p className="mt-1 text-sm text-gray-500">
                        Quantity: {item.quantity}
                      </p>

                      <p className="mt-2 text-sm font-semibold text-gray-900">
                        {formatPrice(item.unit_price)} × {item.quantity}
                      </p>

                      {/* RETURN STATUS */}

                      {item.return_status && item.return_status !== "none" && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="text-xs text-gray-500">Return:</span>

                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getReturnStatusStyle(item.return_status)}`}
                          >
                            {formatStatus(item.return_status)}
                          </span>
                        </div>
                      )}

                      {/* ITEM REVIEW */}

                      {item.can_review &&
                        (item.has_reviewed ? (
                          <div className="mt-3 flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  size={15}
                                  className={
                                    star <= item.review_rating
                                      ? "fill-yellow-400 text-yellow-400"
                                      : "text-gray-300"
                                  }
                                />
                              ))}
                            </div>

                            <span className="text-xs text-gray-500">
                              Reviewed
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openReviewForm(item)}
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 transition hover:text-black"
                          >
                            <Star size={14} />
                            Write a Review
                          </button>
                        ))}
                    </div>

                    {/* ITEM PRICE */}

                    <div className="text-left sm:text-right">
                      <span
                        className={`block rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusStyle(item.status)}`}
                      >
                        {formatStatus(item.status)}
                      </span>
                      <p className="text-xs my-1 text-gray-500">Item Total</p>

                      <p className="font-bold text-gray-900">
                        {formatPrice(item.line_total)}
                      </p>
                    </div>
                  </div>

                  {/* ITEM ACTIONS */}

                  <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
                    {/* VIEW STATUS */}

                    <button
                      type="button"
                      onClick={() => setSelectedTrackingItem(item)}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                    >
                      <Truck size={15} />
                      View Status
                    </button>

                    {/* CANCEL ITEM */}

                    {item.can_cancel && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => {
                          setCancelUpiId("");
                          setSelectedCancelItem(item);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <XCircle size={15} />
                        Cancel Product
                      </button>
                    )}

                    {/* RETURN ITEM */}

                    {item.can_return && (
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => openReturnForm(item)}
                        className="inline-flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-xs font-semibold text-white transition hover:bg-gray-800 disabled:opacity-50"
                      >
                        <RotateCcw size={15} />
                        Return Product
                      </button>
                    )}

                    {/* RETURN DEADLINE */}

                    {item.can_return && item.return_deadline && (
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock size={13} />
                        Return before {formatDate(item.return_deadline)}
                      </span>
                    )}
                  </div>
                  {item.status === "cancelled" && isPrepaidOrder(order) && (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />

                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-green-800">
                            Refund Information
                          </p>

                          <p className="text-sm text-green-700">
                            Your prepaid cancellation refund of{" "}
                            <span className="font-bold">
                              {formatPrice(item.line_total)}
                            </span>{" "}
                            will be credited to your UPI ID{" "}
                            <span className="font-semibold underline">
                              {item.refund_upi_id || "Not available"}
                            </span>{" "}
                            within 24 hours.
                          </p>

                          <p className="text-xs text-green-700">
                            If you do not receive your refund within 24 hours,
                            please contact our support team.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ITEM RETURN INFORMATION */}

                  {item.status === "returned" && isPrepaidOrder(order) ? (
                    // Show only refund information after the item is returned
                    <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />

                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-green-800">
                            Return Refund Information
                          </p>

                          <p className="text-sm text-green-700">
                            Your return refund of{" "}
                            <span className="font-bold">
                              {formatPrice(item.line_total)}
                            </span>{" "}
                            will be credited to your UPI ID{" "}
                            <span className="font-semibold underline">
                              {item.refund_upi_id || "Not available"}
                            </span>{" "}
                            within 24 hours.
                          </p>

                          <p className="text-xs text-green-700">
                            If you do not receive your refund within 24 hours,
                            please contact our support team.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : item.return_status && item.return_status !== "none" ? (
                    // Show normal return information before completion
                    <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-gray-800">
                          Return Information
                        </h4>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getReturnStatusStyle(item.return_status)}`}
                        >
                          {formatStatus(item.return_status)}
                        </span>
                      </div>

                      {item.return_requested_at && (
                        <div className="mb-2 flex justify-between gap-3 text-xs">
                          <span className="text-gray-500">Requested On</span>
                          <span className="text-right text-gray-800">
                            {formatDate(item.return_requested_at)}
                          </span>
                        </div>
                      )}

                      {item.return_reason && (
                        <div className="mt-3">
                          <p className="mb-1 text-xs font-medium text-gray-500">
                            Your Reason
                          </p>
                          <p className="text-sm text-gray-700">
                            {item.return_reason}
                          </p>
                        </div>
                      )}

                      {item.return_admin_note && (
                        <div className="mt-3 rounded-lg border border-gray-200 bg-white p-3">
                          <p className="mb-1 text-xs font-semibold text-gray-700">
                            Admin Response
                          </p>
                          <p className="text-sm text-gray-600">
                            {item.return_admin_note}
                          </p>
                        </div>
                      )}

                      {item.return_status === "pending" && (
                        <p className="mt-3 flex items-center gap-2 text-xs text-amber-700">
                          <Clock size={14} />
                          Your return request is awaiting admin review.
                        </p>
                      )}

                      {item.return_status === "approved" && (
                        <p className="mt-3 flex items-center gap-2 text-xs text-green-700">
                          <CheckCircle2 size={14} />
                          Your return request has been approved.
                        </p>
                      )}

                      {item.return_status === "rejected" && (
                        <p className="mt-3 flex items-center gap-2 text-xs text-red-700">
                          <XCircle size={14} />
                          Your return request has been rejected.
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>

        {/* DELIVERY ADDRESS */}

        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-gray-700" />

            <h2 className="font-semibold text-gray-900">Delivery Address</h2>
          </div>

          <div className="space-y-1 text-sm text-gray-600">
            {address.full_name && (
              <p className="font-semibold text-gray-900">{address.full_name}</p>
            )}

            {address.name && (
              <p className="font-semibold text-gray-900">{address.name}</p>
            )}

            {address.phone && <p>{address.phone}</p>}
            {address.address_line_1 && <p>{address.address_line_1}</p>}
            {address.address_line_2 && <p>{address.address_line_2}</p>}

            <p>
              {[
                address.city,
                address.state,
                address.postal_code || address.pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>

            {address.country && <p>{address.country}</p>}
          </div>
        </div>

        {/* ORDER SUMMARY */}

        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-4 font-semibold text-gray-900">Order Summary</h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between gap-3 text-gray-600">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>

            <div className="flex justify-between gap-3 text-gray-600">
              <span>Shipping Fee</span>
              <span>{formatPrice(order.shipping_fee)}</span>
            </div>

            {Number(order.coupon_discount ?? 0) > 0 && (
              <>
                <div className="rounded-lg border border-green-100 bg-green-50 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
                        Coupon applied
                      </p>

                      <p className="mt-1 font-bold text-gray-900">
                        {order.coupon_code}
                      </p>

                      {order.discount_type && (
                        <p className="mt-1 text-xs text-gray-500">
                          {order.discount_type === "percentage"
                            ? `${Number(order.discount_value)}% discount`
                            : `${formatPrice(order.discount_value)} discount`}
                        </p>
                      )}
                    </div>

                    <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
                  </div>
                </div>

                <div className="flex justify-between gap-3 font-medium text-green-700">
                  <span>Coupon Discount</span>
                  <span>-{formatPrice(order.coupon_discount)}</span>
                </div>
              </>
            )}

            <div className="border-t border-gray-100 pt-3">
              <div className="flex justify-between gap-3 text-base font-bold text-gray-900">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>

            <div className="flex justify-between gap-3 pt-1 text-gray-600">
              <span>Payment Method</span>
              <span className="font-medium text-gray-900">
                {formatStatus(order.payment_method || "")}
              </span>
            </div>

            {/* {order.payment_status && (
              <div className="flex justify-between gap-3">
                <span className="text-gray-600">Payment Status</span>

                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getPaymentStatusStyle(order.payment_status)}`}
                >
                  {formatStatus(order.payment_status)}
                </span>
              </div>
            )} */}
          </div>
        </div>

        {/* FOOTER */}

        <div className="flex flex-wrap items-center justify-center gap-2 py-4 text-center text-xs text-gray-400">
          <ShieldCheck size={15} />
          Your order information is securely associated with your account.
        </div>
      </div>

      {/* =========================================
          ITEM TRACKING MODAL
      ========================================= */}

      {selectedTrackingItem &&
        (() => {
          const trackingItem = selectedTrackingItem;
          const trackingSteps = getItemTrackingFlow(trackingItem);

          const currentTrackingIndex = trackingSteps.findIndex(
            (step) => step.status === trackingItem.status,
          );

          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 px-4 py-6 backdrop-blur-sm"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  setSelectedTrackingItem(null);
                }
              }}
            >
              <div className="my-auto w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl sm:p-6">
                {/* MODAL HEADER */}

                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Truck className="h-5 w-5 text-gray-700" />

                      <h2 className="text-lg font-semibold text-gray-900">
                        Product Tracking
                      </h2>
                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                      {trackingItem.product_title}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedTrackingItem(null)}
                    className="rounded-lg p-1 text-gray-500 transition hover:bg-gray-100 hover:text-black"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* CURRENT STATUS */}

                <div className="mb-6 rounded-lg border border-gray-100 bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Current Product Status
                  </p>

                  <div className="mt-2">
                    <span
                      className={`inline-flex rounded-full border px-3 py-1 text-sm font-semibold ${getStatusStyle(trackingItem.status)}`}
                    >
                      {formatStatus(trackingItem.status)}
                    </span>
                  </div>

                  {trackingItem.delivered_at &&
                    trackingItem.status !== "cancelled" && (
                      <p className="mt-3 text-xs text-gray-500">
                        Delivered on: {formatDate(trackingItem.delivered_at)}
                      </p>
                    )}

                  {trackingItem.cancelled_at && (
                    <p className="mt-3 text-xs text-red-600">
                      Cancelled on: {formatDate(trackingItem.cancelled_at)}
                    </p>
                  )}
                </div>

                {/* TIMELINE */}

                <div>
                  <h3 className="mb-5 text-sm font-semibold text-gray-800">
                    Tracking Timeline
                  </h3>

                  <div className="space-y-0">
                    {trackingSteps.map((step, index) => {
                      const Icon = step.icon;

                      const completed =
                        currentTrackingIndex >= 0 &&
                        index <= currentTrackingIndex;

                      const isCurrent = index === currentTrackingIndex;
                      const isCancelled = step.status === "cancelled";

                      const stepDate = getItemTrackingDate(
                        step.status,
                        trackingItem,
                        order,
                      );

                      return (
                        <div
                          key={step.status}
                          className="relative flex gap-4 pb-7 last:pb-0"
                        >
                          {/* VERTICAL LINE */}

                          {index !== trackingSteps.length - 1 && (
                            <div
                              className={`absolute left-5 top-10 h-full w-[2px] ${
                                index < currentTrackingIndex
                                  ? "bg-black"
                                  : "bg-gray-200"
                              }`}
                            />
                          )}

                          {/* ICON */}

                          <div
                            className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${
                              isCancelled && completed
                                ? "border-red-500 bg-red-500 text-white"
                                : completed
                                  ? "border-black bg-black text-white"
                                  : "border-gray-200 bg-white text-gray-400"
                            }`}
                          >
                            {completed && !isCurrent ? (
                              <Check size={18} />
                            ) : (
                              <Icon size={18} />
                            )}
                          </div>

                          {/* STEP DETAILS */}

                          <div className="flex-1 pt-1">
                            <p
                              className={`text-sm font-semibold ${
                                completed
                                  ? isCancelled
                                    ? "text-red-600"
                                    : "text-gray-900"
                                  : "text-gray-400"
                              }`}
                            >
                              {step.label}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {stepDate
                                ? formatDate(stepDate)
                                : "Awaiting update"}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* RETURN DECISION */}

                {trackingItem.return_status &&
                  trackingItem.return_status !== "none" && (
                    <div className="mt-6 rounded-lg border border-gray-200 p-4">
                      <p className="text-sm font-semibold text-gray-800">
                        Return Request
                      </p>

                      <span
                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getReturnStatusStyle(trackingItem.return_status)}`}
                      >
                        {formatStatus(trackingItem.return_status)}
                      </span>

                      {trackingItem.return_requested_at && (
                        <p className="mt-2 text-xs text-gray-500">
                          Requested on:{" "}
                          {formatDate(trackingItem.return_requested_at)}
                        </p>
                      )}

                      {trackingItem.return_admin_note && (
                        <p className="mt-3 text-sm text-gray-600">
                          Admin response: {trackingItem.return_admin_note}
                        </p>
                      )}
                    </div>
                  )}

                {/* CLOSE */}

                {/* <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedTrackingItem(null)}
                  className="rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
                >
                  Close
                </button>
              </div> */}
              </div>
            </div>
          );
        })()}

      {/* =========================================
          RETURN REQUEST MODAL
      ========================================= */}

      {selectedReturnItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 px-4 py-6 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionLoading) {
              closeReturnForm();
            }
          }}
        >
          <div className="my-auto w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            {/* HEADER */}

            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-gray-100 p-2">
                  <RotateCcw size={19} className="text-gray-700" />
                </div>

                <h2 className="text-lg font-semibold text-gray-900">
                  Return Product
                </h2>
              </div>

              <button
                type="button"
                onClick={closeReturnForm}
                disabled={actionLoading}
                className="rounded-lg p-1 text-gray-500 transition hover:bg-gray-100 hover:text-black disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* SELECTED PRODUCT */}

            <div className="mb-5 rounded-lg border border-gray-100 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Product</p>

              <p className="mt-1 text-sm font-semibold text-gray-900">
                {selectedReturnItem.product_title}
              </p>

              {selectedReturnItem.variant_label && (
                <p className="mt-1 text-xs text-gray-500">
                  {selectedReturnItem.variant_label}
                </p>
              )}

              {selectedReturnItem.return_deadline && (
                <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                  <Clock size={13} />
                  Return deadline:{" "}
                  {formatDate(selectedReturnItem.return_deadline)}
                </p>
              )}
            </div>

            <p className="mb-4 text-sm leading-relaxed text-gray-500">
              Please provide a reason for returning this product. Your request
              will be submitted for review.
            </p>

            {/* FORM */}

            <form onSubmit={handleReturnRequest}>
              {/* REFUND UPI ID */}

              <label className="mb-2 mt-4 block text-sm font-medium text-gray-700">
                Refund UPI ID
              </label>

              <input
                type="text"
                value={returnUpiId}
                onChange={(event) => setReturnUpiId(event.target.value)}
                placeholder="Enter your UPI ID or number"
                maxLength={100}
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-black"
                required
              />

              <p className="mt-1 text-xs text-gray-400">
                Provide your UPI details for refund processing.
              </p>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Reason for Return
              </label>

              <textarea
                value={returnReason}
                onChange={(event) => setReturnReason(event.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Please explain why you want to return this product..."
                className="w-full resize-none rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-black"
                required
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {returnReason.length}/1000
              </p>

              {/* PROOF FILE */}

              <label className="mb-2 mt-4 block text-sm font-medium text-gray-700">
                Upload Proof <span className="text-gray-400">(Optional)</span>
              </label>

              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(event) =>
                  setProofFile(event.target.files?.[0] || null)
                }
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-gray-700"
              />

              <p className="mt-1 text-xs text-gray-400">
                JPG, JPEG, PNG or PDF. Maximum file size: 5 MB.
              </p>

              {proofFile && (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-gray-50 p-2">
                  <span className="truncate text-xs text-gray-600">
                    {proofFile.name}
                  </span>

                  <button
                    type="button"
                    onClick={() => setProofFile(null)}
                    className="shrink-0 text-xs font-semibold text-red-600"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* ACTIONS */}

              <div className="mt-5 flex gap-3">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-50"
                >
                  {actionLoading && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  Submit Return Request
                </button>

                <button
                  type="button"
                  onClick={closeReturnForm}
                  disabled={actionLoading}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================
          PRODUCT REVIEW MODAL
      ========================================= */}

      {selectedReviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-gray-900">
                Write a Review
              </h2>

              <button
                type="button"
                onClick={closeReviewForm}
                disabled={actionLoading}
                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <p className="mb-4 text-sm font-medium text-gray-700">
              {selectedReviewItem.product_title}
            </p>

            <form onSubmit={handleReviewSubmit}>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Your Rating
              </label>

              <div className="mb-5 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setReviewRating(rating)}
                    className="transition hover:scale-110"
                    aria-label={`Rate ${rating} out of 5`}
                  >
                    <Star
                      size={27}
                      className={
                        rating <= reviewRating
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }
                    />
                  </button>
                ))}
              </div>

              <label className="mb-2 block text-sm font-medium text-gray-700">
                Your Review
              </label>

              <textarea
                value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="Share your experience with this product..."
                className="w-full resize-none rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-black"
                required
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {reviewText.length}/2000
              </p>

              <div className="mt-5 flex gap-3">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {actionLoading && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  Submit Review
                </button>

                <button
                  type="button"
                  onClick={closeReviewForm}
                  disabled={actionLoading}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================
          TOAST
      ========================================= */}

      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          onClose={hideToast}
        />
      )}

      {/* =========================================
          ITEM CANCELLATION CONFIRMATION
      ========================================= */}

      {/* =========================================
    ITEM CANCELLATION MODAL
========================================= */}

      {selectedCancelItem && cancellationPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 px-4 py-6 backdrop-blur-sm">
          <div className="my-auto w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            {/* HEADER */}

            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Cancel Product
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Confirm cancellation and review the updated order amount.
                </p>
              </div>

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => {
                  setSelectedCancelItem(null);
                  setCancelUpiId("");
                }}
                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* SELECTED PRODUCT */}

            <div className="mb-4 rounded-lg border border-gray-100 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Product to cancel</p>

              <p className="mt-1 text-sm font-semibold text-gray-900">
                {selectedCancelItem.product_title}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Quantity: {selectedCancelItem.quantity}
              </p>
            </div>

            {/* PRICE PREVIEW */}

            <div className="rounded-lg border border-gray-200 p-4">
              <h3 className="mb-3 text-sm font-semibold text-gray-900">
                Updated Order Summary
              </h3>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-3 text-gray-600">
                  <span>New Subtotal</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(cancellationPreview.subtotal)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-gray-600">
                  <span>New Shipping Fee</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(cancellationPreview.shippingFee)}
                  </span>
                </div>

                {cancellationPreview.couponRemoved && (
                  <div className="flex justify-between gap-3 text-red-600">
                    <span>Coupon Discount</span>
                    <span>Removed (-{formatPrice(order.coupon_discount)})</span>
                  </div>
                )}

                <div className="border-t border-gray-100 pt-3">
                  <div className="flex justify-between gap-3 font-bold text-gray-900">
                    <span>New Order Total</span>
                    <span>{formatPrice(cancellationPreview.total)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SHIPPING WARNING */}

            {cancellationPreview.shippingFee > 0 && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs leading-relaxed text-amber-800">
                  Your remaining product subtotal is ₹999 or below. A shipping
                  fee of ₹100 will therefore be added to your order.
                </p>
              </div>
            )}

            {/* COUPON WARNING */}

            {cancellationPreview.couponRemoved && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-xs leading-relaxed text-red-700">
                  Your existing coupon benefit of{" "}
                  {formatPrice(order.coupon_discount)} will be removed
                  completely after cancellation.
                </p>
              </div>
            )}

            {/* PREPAID UPI FIELD */}

            {isPrepaidOrder(order) && (
              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Refund UPI ID
                </label>

                <input
                  type="text"
                  value={cancelUpiId}
                  onChange={(event) => setCancelUpiId(event.target.value)}
                  placeholder="Enter your UPI ID or number"
                  maxLength={100}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-black"
                />

                <p className="mt-1 text-xs text-gray-400">
                  Provide your UPI details for refund processing.
                </p>
              </div>
            )}

            {/* ACTIONS */}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={handleCancelItem}
                disabled={actionLoading}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {actionLoading && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                Confirm Cancellation
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => {
                  setSelectedCancelItem(null);
                  setCancelUpiId("");
                }}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetail;
