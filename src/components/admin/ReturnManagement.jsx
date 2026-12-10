import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  LoaderCircle,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";

import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";

const RETURN_ENDPOINTS = {
  returns: "/admin/controls/returns/",
  refunds: "/admin/controls/refunds/",

  manage: (orderNumber, itemId) =>
    `/admin/controls/returns/${encodeURIComponent(
      orderNumber,
    )}/items/${itemId}/manage/`,
};

const PAGE_SIZE = 10;

const RETURN_FILTERS = [
  { label: "All Returns", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Completed", value: "completed" },
  { label: "Rejected", value: "rejected" },
];

const returnStyles = {
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-green-50 text-green-700",
  completed: "bg-blue-50 text-blue-700",
  rejected: "bg-red-50 text-red-700",
};

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getError(error) {
  const data = error?.response?.data;

  if (data?.message) return data.message;
  if (data?.detail) return data.detail;

  if (data && typeof data === "object") {
    return Object.values(data)
      .flat()
      .map((value) =>
        typeof value === "string" ? value : JSON.stringify(value),
      )
      .join(" ");
  }

  return error.message || "Something went wrong.";
}

function readList(response) {
  const payload = response?.data?.data ?? response?.data ?? {};

  return {
    results: Array.isArray(payload.results) ? payload.results : [],
    count: Number(payload.count ?? 0),
    statusCounts: payload.status_counts ?? {},
  };
}

export default function ReturnManagement() {
  // Active section
  const [activeTab, setActiveTab] = useState("returns");

  // Return requests
  const [returns, setReturns] = useState([]);
  const [returnTotal, setReturnTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState({});

  // Refund requests
  const [refunds, setRefunds] = useState([]);
  const [refundTotal, setRefundTotal] = useState(0);

  // Filters and pagination
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [returnPage, setReturnPage] = useState(1);
  const [refundPage, setRefundPage] = useState(1);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Details modal
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [selectedRefund, setSelectedRefund] = useState(null);

  const [adminNote, setAdminNote] = useState("");

  // Errors
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // --------------------------------------------------
  // LOAD RETURN REQUESTS
  // --------------------------------------------------

  const loadReturns = useCallback(async () => {
    if (activeTab !== "returns") return;

    setLoading(true);
    setError("");

    try {
      const response = await api.get(RETURN_ENDPOINTS.returns, {
        params: {
          page: returnPage,
          page_size: PAGE_SIZE,
          search: search.trim(),
          return_status: statusFilter,
        },
      });

      const result = readList(response);

      setReturns(result.results);
      setReturnTotal(result.count);
      setStatusCounts(result.statusCounts);
    } catch (err) {
      console.error("Failed to load returns:", err);

      setReturns([]);
      setReturnTotal(0);
      setStatusCounts({});
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [activeTab, returnPage, search, statusFilter]);

  // --------------------------------------------------
  // LOAD REFUND REQUESTS
  // --------------------------------------------------

  const loadRefunds = useCallback(async () => {
    if (activeTab !== "refunds") return;

    setLoading(true);
    setError("");

    try {
      const response = await api.get(RETURN_ENDPOINTS.refunds, {
        params: {
          page: refundPage,
          page_size: PAGE_SIZE,
          search: search.trim(),
        },
      });

      const result = readList(response);

      setRefunds(result.results);
      setRefundTotal(result.count);
    } catch (err) {
      console.error("Failed to load refunds:", err);

      setRefunds([]);
      setRefundTotal(0);
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [activeTab, refundPage, search]);

  // --------------------------------------------------
  // LOAD ACTIVE TAB
  // --------------------------------------------------

  useEffect(() => {
    if (activeTab === "returns") {
      loadReturns();
    } else {
      loadRefunds();
    }
  }, [activeTab, loadReturns, loadRefunds]);

  function handleTabChange(tab) {
    setActiveTab(tab);
    setSearch("");
    setStatusFilter("all");
    setReturnPage(1);
    setRefundPage(1);
    setError("");
    setActionError("");
  }

  function handleSearchChange(value) {
    setSearch(value);
    setReturnPage(1);
    setRefundPage(1);
  }

  function refreshCurrentTab() {
    if (activeTab === "returns") {
      loadReturns();
    } else {
      loadRefunds();
    }
  }

  // --------------------------------------------------
  // OPEN DETAILS
  // --------------------------------------------------

  function openReturnDetails(item) {
    setSelectedReturn(item);
    setAdminNote(item.return_admin_note || "");
    setActionError("");
  }

  function openRefundDetails(item) {
    setSelectedRefund(item);
    setActionError("");
  }

  function closeDetails() {
    if (saving) return;

    setSelectedReturn(null);
    setSelectedRefund(null);
    setAdminNote("");
    setActionError("");
  }

  // --------------------------------------------------
  // RETURN ACTIONS
  // --------------------------------------------------

  async function handleReturnAction(action) {
    if (!selectedReturn || saving) return;

    setSaving(true);
    setActionError("");

    try {
      await api.patch(
        RETURN_ENDPOINTS.manage(selectedReturn.order_number, selectedReturn.id),
        {
          action,
          return_admin_note: adminNote,
        },
      );

      setSelectedReturn(null);
      setAdminNote("");

      await loadReturns();
    } catch (err) {
      console.error("Failed to update return:", err);
      setActionError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------------------------
  // PAGINATION
  // --------------------------------------------------

  const total = activeTab === "returns" ? returnTotal : refundTotal;

  const page = activeTab === "returns" ? returnPage : refundPage;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function changePage(nextPage) {
    if (activeTab === "returns") {
      setReturnPage(nextPage);
    } else {
      setRefundPage(nextPage);
    }
  }

  const totalReturnCount = Object.values(statusCounts).reduce(
    (sum, value) => sum + Number(value),
    0,
  );

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <section className="space-y-5">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Return & Refund Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Review product returns and manage prepaid cancellation refunds.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshCurrentTab}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* TABS */}

      <div className="flex gap-2 overflow-x-auto border-b border-gray-200">
        <button
          type="button"
          onClick={() => handleTabChange("returns")}
          className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeTab === "returns"
              ? "border-[#8c704d] text-[#8c704d]"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          Return Requests
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("refunds")}
          className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeTab === "refunds"
              ? "border-[#8c704d] text-[#8c704d]"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          Cancelled Refund
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={17} />
            {error}
          </div>

          <button type="button" onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* RETURN STATUS CARDS */}

      {activeTab === "returns" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: "Total Returns",
              value: totalReturnCount,
            },
            {
              label: "Pending",
              value: statusCounts.pending ?? 0,
            },
            {
              label: "Approved",
              value: statusCounts.approved ?? 0,
            },
            {
              label: "Rejected",
              value: statusCounts.rejected ?? 0,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-gray-200 bg-white p-4"
            >
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* REFUND SUMMARY */}

      {activeTab === "refunds" && (
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="mt-2 text-2xl font-bold text-gray-900">{refundTotal}</p>

          <p className="mt-1 text-xs text-gray-500">
            Cancelled items from paid prepaid orders.
          </p>
        </div>
      )}

      {/* SEARCH AND FILTERS */}

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder={
                activeTab === "returns"
                  ? "Search order, customer, phone or return reason..."
                  : "Search order, customer, phone, product or UPI ID..."
              }
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#8c704d]"
            />
          </div>
        </div>

        {/* RETURN FILTERS */}

        {activeTab === "returns" && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {RETURN_FILTERS.map((filter) => {
              const active = statusFilter === filter.value;

              const count =
                filter.value === "all"
                  ? totalReturnCount
                  : Number(statusCounts[filter.value] ?? 0);

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(filter.value);
                    setReturnPage(1);
                  }}
                  className={`flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-[#8c704d] bg-[#8c704d] text-white"
                      : "border-gray-200 bg-white text-gray-600 hover:border-[#8c704d]"
                  }`}
                >
                  {filter.label}

                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* RETURN REQUESTS TABLE */}

      {activeTab === "returns" && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Return Requests</h2>

            <p className="text-xs text-gray-500">{returnTotal} requests</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    "Action",
                    "Order / Item",
                    "Customer",
                    "Product",
                    "Return Reason",
                    "Requested On",
                    "Return Status",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase text-gray-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center">
                      <LoaderCircle
                        size={25}
                        className="mx-auto animate-spin text-[#8c704d]"
                      />
                      <p className="mt-3 text-sm text-gray-500">
                        Loading return requests...
                      </p>
                    </td>
                  </tr>
                ) : returns.length ? (
                  returns.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => openReturnDetails(item)}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#e5dfd3] px-3 py-2 text-xs font-bold text-[#8c704d] hover:bg-[#f8f5ef]"
                        >
                          <Eye size={14} />
                          Review
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="text-sm font-semibold text-gray-900">
                          {item.order_number}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          Item ID: #{item.id}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-sm font-medium text-gray-800">
                          {item.full_name || item.customer_username || "—"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.customer_email || "—"}
                        </p>
                      </td>

                      <td className="max-w-[190px] px-4 py-4">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {item.product_title}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.variant_label || "No variant"} · Qty:{" "}
                          {item.quantity}
                        </p>
                      </td>

                      <td className="max-w-[200px] px-4 py-4">
                        <p className="truncate text-sm text-gray-600">
                          {item.return_reason || "No reason provided"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-500">
                        {formatDate(item.return_requested_at)}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            item.status === "returned"
                              ? "bg-green-50 text-green-700"
                              : returnStyles[item.return_status] ||
                                "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {item.status === "returned"
                            ? "Received"
                            : item.return_status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-14 text-center text-sm text-gray-500"
                    >
                      No return requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* RETURN PAGINATION */}

          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
            <p className="text-xs text-gray-500">
              Page {returnPage} of{" "}
              {Math.max(1, Math.ceil(returnTotal / PAGE_SIZE))}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={returnPage <= 1 || loading}
                onClick={() =>
                  setReturnPage((current) => Math.max(1, current - 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#eae8e0] px-3 py-2 text-sm text-[#555247] transition hover:bg-[#f7f6f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <button
                type="button"
                disabled={
                  returnPage >=
                    Math.max(1, Math.ceil(returnTotal / PAGE_SIZE)) || loading
                }
                onClick={() =>
                  setReturnPage((current) =>
                    Math.min(
                      Math.max(1, Math.ceil(returnTotal / PAGE_SIZE)),
                      current + 1,
                    ),
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#eae8e0] px-3 py-2 text-sm text-[#555247] transition hover:bg-[#f7f6f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REFUND REQUESTS TABLE */}

      {activeTab === "refunds" && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Refund Requests</h2>

            <p className="text-xs text-gray-500">{refundTotal} requests</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    "Action",
                    "Order / Item",
                    "Customer",
                    "Product",
                    "Cancelled On",
                    "Refund Amount",
                    "UPI ID",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase text-gray-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center">
                      <LoaderCircle
                        size={25}
                        className="mx-auto animate-spin text-[#8c704d]"
                      />
                      <p className="mt-3 text-sm text-gray-500">
                        Loading refund requests...
                      </p>
                    </td>
                  </tr>
                ) : refunds.length ? (
                  refunds.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => openRefundDetails(item)}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#e5dfd3] px-3 py-2 text-xs font-bold text-[#8c704d] hover:bg-[#f8f5ef]"
                        >
                          <Eye size={14} />
                          View
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="text-sm font-semibold text-gray-900">
                          {item.order_number}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          Item ID: #{item.id}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-sm font-medium text-gray-800">
                          {item.full_name || item.customer_username || "—"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.customer_email || "—"}
                        </p>
                      </td>

                      <td className="max-w-[190px] px-4 py-4">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {item.product_title}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.variant_label || "No variant"} · Qty:{" "}
                          {item.quantity}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-500">
                        {formatDate(item.cancelled_at)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm font-bold text-gray-900">
                        {money(item.line_total)}
                      </td>

                      <td className="px-4 py-4">
                        {item.refund_upi_id ? (
                          <span className="whitespace-nowrap text-sm font-medium text-gray-800">
                            {item.refund_upi_id}
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-red-600">
                            UPI ID not provided
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-14 text-center text-sm text-gray-500"
                    >
                      No refund requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* REFUND PAGINATION */}

          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
            <p className="text-xs text-gray-500">
              Page {refundPage} of{" "}
              {Math.max(1, Math.ceil(refundTotal / PAGE_SIZE))}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={refundPage <= 1 || loading}
                onClick={() =>
                  setRefundPage((current) => Math.max(1, current - 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#eae8e0] px-3 py-2 text-sm text-[#555247] transition hover:bg-[#f7f6f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <button
                type="button"
                disabled={
                  refundPage >=
                    Math.max(1, Math.ceil(refundTotal / PAGE_SIZE)) || loading
                }
                onClick={() =>
                  setRefundPage((current) =>
                    Math.min(
                      Math.max(1, Math.ceil(refundTotal / PAGE_SIZE)),
                      current + 1,
                    ),
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#eae8e0] px-3 py-2 text-sm text-[#555247] transition hover:bg-[#f7f6f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RETURN DETAILS MODAL */}

      {selectedReturn && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <p className="text-[10px] font-bold tracking-widest text-[#8c704d]">
                  RETURN REQUEST
                </p>

                <h2 className="mt-1 text-lg font-bold text-gray-900">
                  {selectedReturn.order_number}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeDetails}
                disabled={saving}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL BODY */}

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* CUSTOMER */}

              <section className="rounded-xl border border-gray-200 p-4">
                <h3 className="mb-3 text-sm font-bold text-gray-900">
                  Customer Information
                </h3>

                <p className="text-sm font-semibold text-gray-800">
                  {selectedReturn.full_name ||
                    selectedReturn.customer_username ||
                    "—"}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {selectedReturn.customer_email || "—"}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {selectedReturn.phone || "—"}
                </p>
              </section>

              {/* REQUEST DETAILS */}

              <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <div className="flex items-center gap-2">
                  <RotateCcw size={17} className="text-amber-700" />

                  <h3 className="text-sm font-bold text-gray-900">
                    Customer Return Reason
                  </h3>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                  {selectedReturn.return_reason || "No reason provided."}
                </p>

                <p className="mt-3 text-xs text-gray-500">
                  Requested on: {formatDate(selectedReturn.return_requested_at)}
                </p>

                {selectedReturn.return_reason_proof && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-gray-700">
                      Customer Proof
                    </p>

                    <a
                      href={selectedReturn.return_reason_proof}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-[#8c704d] hover:bg-gray-50"
                    >
                      <Eye size={14} />
                      View Uploaded Proof
                    </a>
                  </div>
                )}
              </section>

              {/* RETURNED ITEM */}

              <section>
                <h3 className="mb-3 text-sm font-bold text-gray-900">
                  Returned Product
                </h3>

                <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-3">
                  {selectedReturn.product_image ? (
                    <img
                      src={selectedReturn.product_image}
                      alt={selectedReturn.product_title}
                      className="h-14 w-14 rounded-lg border border-gray-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-100">
                      <Package size={20} className="text-gray-400" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-800">
                      {selectedReturn.product_title}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {selectedReturn.variant_label || "No variant"} · Qty:{" "}
                      {selectedReturn.quantity}
                    </p>
                  </div>

                  <p className="text-sm font-bold text-gray-800">
                    {money(selectedReturn.line_total)}
                  </p>
                </div>
              </section>

              {/* REFUND UPI */}

              <section className="rounded-xl border border-gray-200 p-4">
                <h3 className="text-sm font-bold text-gray-900">
                  Refund UPI Details
                </h3>

                <p className="mt-2 text-sm font-semibold text-gray-800">
                  {selectedReturn.refund_upi_id || "UPI ID not provided"}
                </p>
              </section>

              {/* CURRENT STATUS */}

              <section className="rounded-xl border border-gray-200 p-4">
                <h3 className="text-sm font-bold text-gray-900">
                  Return Status
                </h3>

                <p className="mt-2 text-sm capitalize text-gray-600">
                  {selectedReturn.status === "returned"
                    ? "Product received and return completed"
                    : selectedReturn.return_status}
                </p>
              </section>

              {/* ADMIN NOTE */}

              <section>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Admin Note
                </label>

                <textarea
                  rows={3}
                  value={adminNote}
                  onChange={(event) => setAdminNote(event.target.value)}
                  disabled={
                    saving ||
                    selectedReturn.return_status === "rejected" ||
                    selectedReturn.status === "returned"
                  }
                  placeholder="Enter approval, rejection or inspection notes..."
                  className="w-full resize-none rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#8c704d] disabled:bg-gray-50"
                />
              </section>

              {actionError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {actionError}
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}

            <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50 px-5 py-4 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={closeDetails}
                disabled={saving}
                className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600"
              >
                Close
              </button>

              <div className="flex flex-wrap gap-2">
                {selectedReturn.return_status === "pending" && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleReturnAction("reject")}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle size={15} />
                      Reject
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleReturnAction("approve")}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      {saving ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      Approve
                    </button>
                  </>
                )}

                {selectedReturn.return_status === "approved" &&
                  selectedReturn.status !== "returned" && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleReturnAction("received")}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#8c704d] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#765d3e] disabled:opacity-50"
                    >
                      {saving ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        <Package size={15} />
                      )}
                      Mark as Received
                    </button>
                  )}

                {selectedReturn.status === "returned" && (
                  <span className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700">
                    <CheckCircle2 size={16} />
                    Return Completed
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REFUND DETAILS MODAL */}

      {selectedRefund && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]">
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <p className="text-[10px] font-bold tracking-widest text-[#8c704d]">
                  REFUND REQUEST
                </p>

                <h2 className="mt-1 text-lg font-bold text-gray-900">
                  {selectedRefund.order_number}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeDetails}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL BODY */}

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <section className="rounded-xl border border-gray-200 p-4">
                <h3 className="mb-3 text-sm font-bold text-gray-900">
                  Customer Information
                </h3>

                <p className="text-sm font-semibold text-gray-800">
                  {selectedRefund.full_name ||
                    selectedRefund.customer_username ||
                    "—"}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {selectedRefund.customer_email || "—"}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {selectedRefund.phone || "—"}
                </p>
              </section>

              <section className="rounded-xl border border-gray-200 p-4">
                <h3 className="mb-3 text-sm font-bold text-gray-900">
                  Cancelled Product
                </h3>

                <div className="flex items-center gap-3">
                  {selectedRefund.product_image ? (
                    <img
                      src={selectedRefund.product_image}
                      alt={selectedRefund.product_title}
                      className="h-14 w-14 rounded-lg border border-gray-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-100">
                      <Package size={20} className="text-gray-400" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-800">
                      {selectedRefund.product_title}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {selectedRefund.variant_label || "No variant"} · Qty:{" "}
                      {selectedRefund.quantity}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex justify-between border-t border-gray-100 pt-3">
                  <span className="text-sm font-semibold text-gray-600">
                    Item Amount
                  </span>

                  <span className="text-sm font-bold text-gray-900">
                    {money(selectedRefund.line_total)}
                  </span>
                </div>
              </section>

              <section className="rounded-xl border border-gray-200 p-4">
                <h3 className="text-sm font-bold text-gray-900">
                  Payment Information
                </h3>

                <div className="mt-3 space-y-2">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-gray-500">Payment Method</span>
                    <span className="font-semibold capitalize text-gray-800">
                      {selectedRefund.payment_method || "—"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-gray-500">Payment Status</span>
                    <span className="font-semibold capitalize text-green-700">
                      {selectedRefund.payment_status || "—"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-gray-500">Cancelled On</span>
                    <span className="text-right font-medium text-gray-800">
                      {formatDate(selectedRefund.cancelled_at)}
                    </span>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <h3 className="text-sm font-bold text-gray-900">
                  Refund UPI Details
                </h3>

                <p className="mt-2 break-all text-sm font-semibold text-gray-800">
                  {selectedRefund.refund_upi_id || "UPI ID not provided"}
                </p>
              </section>

              <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-800">
                This request is listed because the item belongs to a paid
                prepaid order. Its appearance here does not mean the refund has
                been processed.
              </div>
            </div>

            {/* MODAL FOOTER */}

            <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-5 py-4">
              <button
                type="button"
                onClick={closeDetails}
                className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
