import type {
  ApiEnvelope,
  AdminUser,
  Category,
  Subcategory,
  ProductReview,
  ReviewCounts,
  ReviewStatus,
  Attribute,
  AttributeInput,
  Courier,
  SeoSetting,
  SeoSettingInput,
  OtherPage,
  OtherPageInput,
  Banner,
  Occasion,
  Testimonial,
  ShopByNote,
  Faq,
  FaqInput,
  Blog,
  ContactInquiry,
  DistributorRecord,
  Gender,
  Product,
  ProductAttributeRow,
  ProductAttributeInput,
  AdminOrder,
  DashboardStats,
  RazorpaySettings,
  ShiprocketSettings,
  ShiprocketTestResult,
  TestMailResult,
  WebhookEvent,
  SmtpSettings,
  PaymentReportData,
  CustomerReportRow,
  SalesReportData,
  StorefrontProductListData,
} from './types';

// Base URL of the Node API (unchanged in v9 — e.g. http://localhost:5000/api).
// API_ORIGIN strips the trailing "/api" so admin/site pages can build a full
// image URL out of a relative path the API returns (e.g. "/uploads/x.png"),
// exactly like the v7/v8 admin pages already did.
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

export function photoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return path.startsWith('http') ? path : `${API_ORIGIN}${path}`;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  isFormData?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, isFormData = false } = options;
  const headers: Record<string, string> = {};
  if (!isFormData) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: isFormData ? (body as BodyInit) : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Could not reach the API. Is the server running?');
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<ApiEnvelope<{ token: string; user: AdminUser }>>('/auth/login', { method: 'POST', body: { email, password } }),
  me: (token: string) => request<ApiEnvelope<{ user: AdminUser }>>('/auth/me', { token }),
  changePassword: (token: string, currentPassword: string, newPassword: string) =>
    request<ApiEnvelope<unknown>>('/auth/change-password', { method: 'PUT', token, body: { currentPassword, newPassword } }),

  // Dashboard
  getDashboardStats: (token: string) => request<ApiEnvelope<{ stats: DashboardStats }>>('/dashboard/stats', { token }),

  // Attribute Master
  listAttributes: (token: string) => request<ApiEnvelope<{ attributes: Attribute[] }>>('/attributes', { token }),
  createAttribute: (token: string, payload: AttributeInput) =>
    request<ApiEnvelope<{ attribute: Attribute }>>('/attributes', { method: 'POST', token, body: payload }),
  updateAttribute: (token: string, id: number, payload: AttributeInput) =>
    request<ApiEnvelope<{ attribute: Attribute }>>(`/attributes/${id}`, { method: 'PUT', token, body: payload }),
  deleteAttribute: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/attributes/${id}`, { method: 'DELETE', token }),

  // Category Master (photo upload uses multipart/form-data)
  listCategories: (token: string) => request<ApiEnvelope<{ categories: Category[] }>>('/categories', { token }),
  createCategory: (token: string, formData: FormData) =>
    request<ApiEnvelope<{ category: Category }>>('/categories', { method: 'POST', token, body: formData, isFormData: true }),
  updateCategory: (token: string, id: number, formData: FormData) =>
    request<ApiEnvelope<{ category: Category }>>(`/categories/${id}`, { method: 'PUT', token, body: formData, isFormData: true }),
  deleteCategory: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/categories/${id}`, { method: 'DELETE', token }),

  // v18: Subcategory Master (image upload uses multipart/form-data)
  listSubcategories: (token: string, categoryId?: number) =>
    request<ApiEnvelope<{ subcategories: Subcategory[] }>>(categoryId ? `/subcategories?categoryId=${categoryId}` : '/subcategories', { token }),
  createSubcategory: (token: string, formData: FormData) =>
    request<ApiEnvelope<{ subcategory: Subcategory }>>('/subcategories', { method: 'POST', token, body: formData, isFormData: true }),
  updateSubcategory: (token: string, id: number, formData: FormData) =>
    request<ApiEnvelope<{ subcategory: Subcategory }>>(`/subcategories/${id}`, { method: 'PUT', token, body: formData, isFormData: true }),
  deleteSubcategory: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/subcategories/${id}`, { method: 'DELETE', token }),

  // v18: product reviews (Product Master -> reviews icon). status: pending | approved | rejected
  listProductReviews: (token: string, payload: { product_id: number; status?: string; page?: number; pageSize?: number }) =>
    request<ApiEnvelope<{ reviews: ProductReview[]; counts?: ReviewCounts; pagination: { page: number; pageSize: number; totalItems: number; totalPages: number } }>>(
      '/product-reviews', { method: 'POST', token, body: payload }),
  updateProductReviewStatus: (token: string, id: number, status: ReviewStatus) =>
    request<ApiEnvelope<{ review: ProductReview }>>('/product-reviews/update-status', { method: 'POST', token, body: { id, status } }),

  // Courier Master (list / edit / delete only)
  listCouriers: (token: string) => request<ApiEnvelope<{ couriers: Courier[] }>>('/couriers', { token }),
  updateCourier: (token: string, id: number, payload: Partial<Courier>) =>
    request<ApiEnvelope<{ courier: Courier }>>(`/couriers/${id}`, { method: 'PUT', token, body: payload }),
  deleteCourier: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/couriers/${id}`, { method: 'DELETE', token }),

  // SEO Setting Master
  listSeoSettings: (token: string) => request<ApiEnvelope<{ seoSettings: SeoSetting[] }>>('/seo-settings', { token }),
  updateSeoSetting: (token: string, id: number, payload: SeoSettingInput) =>
    request<ApiEnvelope<{ seoSetting: SeoSetting }>>(`/seo-settings/${id}`, { method: 'PUT', token, body: payload }),
  deleteSeoSetting: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/seo-settings/${id}`, { method: 'DELETE', token }),

  // Product Master (multi-photo upload uses multipart/form-data)
  listProducts: (token: string) => request<ApiEnvelope<{ products: Product[] }>>('/products', { token }),
  getProduct: (token: string, id: number) => request<ApiEnvelope<{ product: Product }>>(`/products/${id}`, { token }),
  createProduct: (token: string, formData: FormData) =>
    request<ApiEnvelope<{ product: Product }>>('/products', { method: 'POST', token, body: formData, isFormData: true }),
  updateProduct: (token: string, id: number, formData: FormData) =>
    request<ApiEnvelope<{ product: Product }>>(`/products/${id}`, { method: 'PUT', token, body: formData, isFormData: true }),
  updateProductStatus: (token: string, id: number, status: string) =>
    request<ApiEnvelope<unknown>>(`/products/${id}/status`, { method: 'PATCH', token, body: { status } }),
  deleteProduct: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/products/${id}`, { method: 'DELETE', token }),
  deleteProductPhoto: (token: string, productId: number, photoId: number) =>
    request<ApiEnvelope<unknown>>(`/products/${productId}/photos/${photoId}`, { method: 'DELETE', token }),

  // Product Attribute (per-product variants)
  listProductAttributes: (token: string, productId: number) =>
    request<ApiEnvelope<{ attributes: ProductAttributeRow[] }>>(`/products/${productId}/attributes`, { token }),
  createProductAttribute: (token: string, productId: number, payload: ProductAttributeInput) =>
    request<ApiEnvelope<{ attribute: ProductAttributeRow }>>(`/products/${productId}/attributes`, { method: 'POST', token, body: payload }),
  updateProductAttribute: (token: string, productId: number, id: number, payload: ProductAttributeInput) =>
    request<ApiEnvelope<{ attribute: ProductAttributeRow }>>(`/products/${productId}/attributes/${id}`, { method: 'PUT', token, body: payload }),
  deleteProductAttribute: (token: string, productId: number, id: number) =>
    request<ApiEnvelope<unknown>>(`/products/${productId}/attributes/${id}`, { method: 'DELETE', token }),

  // Other Pages (edit/delete only) — list/detail response key is "pages"/"page"
  // (not "otherPages"/"otherPage") — matches otherPage.controller.js exactly.
  listOtherPages: (token: string) => request<ApiEnvelope<{ pages: OtherPage[] }>>('/other-pages', { token }),
  updateOtherPage: (token: string, id: number, payload: OtherPageInput) =>
    request<ApiEnvelope<{ page: OtherPage }>>(`/other-pages/${id}`, { method: 'PUT', token, body: payload }),
  deleteOtherPage: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/other-pages/${id}`, { method: 'DELETE', token }),

  // Banner Master
  listBanners: (token: string) => request<ApiEnvelope<{ banners: Banner[] }>>('/banners', { token }),
  createBanner: (token: string, formData: FormData) =>
    request<ApiEnvelope<{ banner: Banner }>>('/banners', { method: 'POST', token, body: formData, isFormData: true }),
  updateBanner: (token: string, id: number, formData: FormData) =>
    request<ApiEnvelope<{ banner: Banner }>>(`/banners/${id}`, { method: 'PUT', token, body: formData, isFormData: true }),
  deleteBanner: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/banners/${id}`, { method: 'DELETE', token }),

  // Occasion Master
  listOccasions: (token: string) => request<ApiEnvelope<{ occasions: Occasion[] }>>('/occasions', { token }),
  createOccasion: (token: string, formData: FormData) =>
    request<ApiEnvelope<{ occasion: Occasion }>>('/occasions', { method: 'POST', token, body: formData, isFormData: true }),
  updateOccasion: (token: string, id: number, formData: FormData) =>
    request<ApiEnvelope<{ occasion: Occasion }>>(`/occasions/${id}`, { method: 'PUT', token, body: formData, isFormData: true }),
  deleteOccasion: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/occasions/${id}`, { method: 'DELETE', token }),

  // Testimonial Master
  listTestimonials: (token: string) => request<ApiEnvelope<{ testimonials: Testimonial[] }>>('/testimonials', { token }),
  createTestimonial: (token: string, formData: FormData) =>
    request<ApiEnvelope<{ testimonial: Testimonial }>>('/testimonials', { method: 'POST', token, body: formData, isFormData: true }),
  updateTestimonial: (token: string, id: number, formData: FormData) =>
    request<ApiEnvelope<{ testimonial: Testimonial }>>(`/testimonials/${id}`, { method: 'PUT', token, body: formData, isFormData: true }),
  deleteTestimonial: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/testimonials/${id}`, { method: 'DELETE', token }),

  // FAQ Master (v10) — plain JSON bodies, no file upload
  listFaqs: (token: string) => request<ApiEnvelope<{ faqs: Faq[] }>>('/faqs', { token }),
  createFaq: (token: string, payload: FaqInput) =>
    request<ApiEnvelope<{ faq: Faq }>>('/faqs', { method: 'POST', token, body: payload }),
  updateFaq: (token: string, id: number, payload: FaqInput) =>
    request<ApiEnvelope<{ faq: Faq }>>(`/faqs/${id}`, { method: 'PUT', token, body: payload }),
  deleteFaq: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/faqs/${id}`, { method: 'DELETE', token }),

  // Blog Master (v16) — multipart because of the image
  listBlogs: (token: string) => request<ApiEnvelope<{ blogs: Blog[] }>>('/blogs', { token }),
  createBlog: (token: string, formData: FormData) =>
    request<ApiEnvelope<{ blog: Blog }>>('/blogs', { method: 'POST', token, body: formData, isFormData: true }),
  updateBlog: (token: string, id: number, formData: FormData) =>
    request<ApiEnvelope<{ blog: Blog }>>(`/blogs/${id}`, { method: 'PUT', token, body: formData, isFormData: true }),
  deleteBlog: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/blogs/${id}`, { method: 'DELETE', token }),

  // Contact Inquiry (v16) — read + delete only; inquiries come from the website's contact-us API
  listContactInquiries: (token: string) =>
    request<ApiEnvelope<{ inquiries: ContactInquiry[] }>>('/contact-inquiries', { token }),
  getContactInquiry: (token: string, id: number) =>
    request<ApiEnvelope<{ inquiry: ContactInquiry }>>(`/contact-inquiries/${id}`, { token }),
  deleteContactInquiry: (token: string, id: number) =>
    request<ApiEnvelope<unknown>>(`/contact-inquiries/${id}`, { method: 'DELETE', token }),

  // Distributor Data (v21) — read + delete only; records come from the website's distributor-data-store API
  listDistributors: (token: string) =>
    request<ApiEnvelope<{ distributors: DistributorRecord[] }>>('/distributor-data-store', { token }),
  deleteDistributor: (token: string, id: number) =>
    request<ApiEnvelope<unknown>>(`/distributor-data-store/${id}`, { method: 'DELETE', token }),

  // Shop by Notes Master
  listShopByNotes: (token: string) => request<ApiEnvelope<{ shopByNotes: ShopByNote[] }>>('/shop-by-notes', { token }),
  createShopByNote: (token: string, formData: FormData) =>
    request<ApiEnvelope<{ shopByNote: ShopByNote }>>('/shop-by-notes', { method: 'POST', token, body: formData, isFormData: true }),
  updateShopByNote: (token: string, id: number, formData: FormData) =>
    request<ApiEnvelope<{ shopByNote: ShopByNote }>>(`/shop-by-notes/${id}`, { method: 'PUT', token, body: formData, isFormData: true }),
  deleteShopByNote: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/shop-by-notes/${id}`, { method: 'DELETE', token }),

  // Gender Master — read-only
  listGenders: (token: string) => request<ApiEnvelope<{ genders: Gender[] }>>('/genders', { token }),

  // Configuration
  getRazorpaySettings: (token: string) => request<ApiEnvelope<{ razorpay: RazorpaySettings }>>('/settings/razorpay', { token }),
  updateRazorpaySettings: (token: string, payload: RazorpaySettings) =>
    request<ApiEnvelope<unknown>>('/settings/razorpay', { method: 'PUT', token, body: payload }),
  getSmtpSettings: (token: string) => request<ApiEnvelope<{ smtp: SmtpSettings }>>('/settings/smtp', { token }),
  updateSmtpSettings: (token: string, payload: SmtpSettings) =>
    request<ApiEnvelope<{ smtp: SmtpSettings }>>('/settings/smtp', { method: 'PUT', token, body: payload }),
  // v20: `smtp` = the values currently typed on the screen (so a test works before saving); omitted = saved settings
  sendTestMail: (token: string, to: string, smtp?: SmtpSettings) =>
    request<ApiEnvelope<TestMailResult>>('/settings/smtp/test-mail', { method: 'POST', token, body: smtp ? { to, smtp } : { to } }),

  // v20: Shiprocket configuration + order actions + webhook log
  getShiprocketSettings: (token: string) => request<ApiEnvelope<{ shiprocket: ShiprocketSettings }>>('/settings/shiprocket', { token }),
  updateShiprocketSettings: (token: string, payload: Partial<ShiprocketSettings>) =>
    request<ApiEnvelope<{ shiprocket: ShiprocketSettings }>>('/settings/shiprocket', { method: 'PUT', token, body: payload }),
  testShiprocket: (token: string, payload: Partial<ShiprocketSettings>) =>
    request<ApiEnvelope<ShiprocketTestResult>>('/settings/shiprocket/test', { method: 'POST', token, body: payload }),
  sendOrderToShiprocket: (token: string, id: number, dims: { weight?: number; length?: number; breadth?: number; height?: number } = {}) =>
    request<ApiEnvelope<{ order: AdminOrder }>>(`/orders/${id}/shiprocket`, { method: 'POST', token, body: dims }),
  listWebhookEvents: (token: string, provider?: 'razorpay' | 'shiprocket') =>
    request<ApiEnvelope<{ events: WebhookEvent[] }>>(`/webhook-events${provider ? `?provider=${provider}` : ''}`, { token }),

  // Order Management (dispatchStatus: 0 pending, 1 dispatched, 2 cancelled)
  listOrders: (
    token: string,
    params: { dispatchStatus?: number; customerName?: string; orderNumber?: string; fromDate?: string; toDate?: string } = {}
  ) => {
    const { dispatchStatus, customerName, orderNumber, fromDate, toDate } = params;
    const qs = new URLSearchParams();
    qs.set('dispatchStatus', String(dispatchStatus ?? 0));
    if (customerName) qs.set('customerName', customerName);
    if (orderNumber) qs.set('orderNumber', orderNumber);
    if (fromDate) qs.set('fromDate', fromDate);
    if (toDate) qs.set('toDate', toDate);
    return request<ApiEnvelope<{ orders: AdminOrder[]; dispatchStatus: number; label: string }>>(`/orders?${qs.toString()}`, { token });
  },
  getOrder: (token: string, id: number) => request<ApiEnvelope<{ order: AdminOrder }>>(`/orders/${id}`, { token }),
  dispatchOrder: (token: string, id: number, courierId: number, docketNumber: string) =>
    request<ApiEnvelope<unknown>>(`/orders/${id}/dispatch`, { method: 'PATCH', token, body: { courierId, docketNumber } }),
  cancelOrder: (token: string, id: number) => request<ApiEnvelope<unknown>>(`/orders/${id}/cancel`, { method: 'PATCH', token }),
  updateOrderMobile: (token: string, id: number, phone: string) =>
    request<ApiEnvelope<{ order: AdminOrder }>>(`/orders/${id}/mobile`, { method: 'PATCH', token, body: { phone } }),

  // Payment Pending (Order Management)
  listPendingPaymentOrders: (token: string, params: { customerName?: string; orderNumber?: string; status?: 'pending' | 'failed' } = {}) => {
    const { customerName, orderNumber, status } = params;
    const qs = new URLSearchParams();
    if (status) qs.set('status', status); // v20: 'failed' = payment-failed orders (view only)
    if (customerName) qs.set('customerName', customerName);
    if (orderNumber) qs.set('orderNumber', orderNumber);
    return request<ApiEnvelope<{ orders: AdminOrder[] }>>(`/orders/payment-pending?${qs.toString()}`, { token });
  },
  moveOrderToPending: (token: string, id: number) =>
    request<ApiEnvelope<unknown>>(`/orders/${id}/move-to-pending`, { method: 'PATCH', token }),

  // Reports
  getPaymentReport: (token: string, params: { fromDate?: string; toDate?: string } = {}) => {
    const { fromDate, toDate } = params;
    const qs = new URLSearchParams();
    if (fromDate) qs.set('fromDate', fromDate);
    if (toDate) qs.set('toDate', toDate);
    return request<ApiEnvelope<PaymentReportData>>(`/reports/payments?${qs.toString()}`, { token });
  },
  getCustomerReport: (token: string, params: { customerName?: string; orderNumber?: string; fromDate?: string; toDate?: string } = {}) => {
    const { customerName, orderNumber, fromDate, toDate } = params;
    const qs = new URLSearchParams();
    if (customerName) qs.set('customerName', customerName);
    if (orderNumber) qs.set('orderNumber', orderNumber);
    if (fromDate) qs.set('fromDate', fromDate);
    if (toDate) qs.set('toDate', toDate);
    return request<ApiEnvelope<{ rows: CustomerReportRow[] }>>(`/reports/customers?${qs.toString()}`, { token });
  },
  getSalesReport: (token: string, year: number) =>
    request<ApiEnvelope<SalesReportData>>(`/reports/sales?year=${year}`, { token }),

  // Order PDF: fetched as a blob (the endpoint needs an Authorization header,
  // which a plain link/new-tab navigation can't attach) and opened in a new tab.
  async openOrderPdf(token: string, id: number): Promise<void> {
    const res = await fetch(`${API_URL}/orders/${id}/pdf`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || `Could not load the PDF (status ${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },

  // ---- Public storefront (no auth) — used by the website Home page ----
  storefrontListProducts: (body: { category?: number; search?: string; page?: number; pageSize?: number } = {}) =>
    request<ApiEnvelope<StorefrontProductListData>>('/storefront/products', { method: 'POST', body }),
};
