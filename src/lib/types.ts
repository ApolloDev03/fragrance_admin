// Shared TypeScript shapes for everything the admin panel and the public
// website read from the Node API. The API itself (server/) is untouched in
// v9 — these types describe what it already returns, they don't change it.
// MySQL DECIMAL columns come back from mysql2 as strings (e.g. "899.00"),
// so money fields are typed `string` to match reality rather than `number`.

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  photo: string | null;
  image_url?: string | null; // v10: same full URL as `photo` (the API returns both)
  status: 'active' | 'inactive';
  sequence_no: number;
  created_at: string;
  updated_at: string;
}

// v18: Subcategory Master
export interface Subcategory {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  image: string | null; // full URL (the API rewrites /uploads/... paths)
  image_url?: string | null;
  sequence_no: number;
  created_at: string;
  updated_at: string;
}

// v18: customer reviews of a product, managed from Product Master
export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export interface ProductReview {
  id: number;
  product_id: number;
  customer_name: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  created_at: string;
  updated_at: string;
  product_name?: string;
}
export interface ReviewCounts {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export interface Attribute {
  id: number;
  name: string;
  display_as: 'image' | 'text';
  created_at: string;
  updated_at: string;
}

export interface Courier {
  id: number;
  name: string;
  url: string;
  created_at: string;
  updated_at: string;
}

export interface SeoSetting {
  id: number;
  page_name: string;
  meta_title: string;
  meta_keyword: string;
  meta_description: string;
  head: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface OtherPage {
  id: number;
  page_name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string | null;
  short_description: string | null;
  slug: string;
  banner_image: string;
  image_url?: string | null;
  sequence_no: number;
  created_at: string;
  updated_at: string;
}

export interface Occasion {
  id: number;
  name: string;
  title: string | null;
  slug: string;
  photo: string | null;
  image_url?: string | null;
  sequence_no: number;
  created_at: string;
  updated_at: string;
}

export interface Testimonial {
  id: number;
  name: string;
  slug: string;
  photo: string | null;
  image_url?: string | null;
  description: string;
  rating: number | null; // v10: 1-5; null on testimonials that predate the rating field
  sequence_no: number;
  created_at: string;
  updated_at: string;
}

export interface ShopByNote {
  id: number;
  name: string;
  subtitle: string | null;
  slug: string;
  short_description: string | null;
  photo: string | null;
  image_url?: string | null;
  sequence_no: number;
  created_at: string;
  updated_at: string;
}

export interface Faq {
  id: number;
  question: string;
  slug: string;
  answer: string;
  sequence_no: number;
  created_at: string;
  updated_at: string;
}

// Write payload for FAQ create/update (JSON body). sequenceNo blank/omitted =
// "put it last" on create, "leave it alone" on update.
export interface FaqInput {
  question: string;
  answer: string;
  sequenceNo?: number | string;
}

// ---- v16 ---------------------------------------------------------------

export interface Blog {
  id: number;
  title: string;
  slug: string;
  blog_image: string | null;
  image_url?: string | null;
  description: string | null;
  meta_title: string | null;
  meta_keyword: string | null;
  meta_description: string | null;
  head: string | null;
  body: string | null;
  sequence_no: number;
  show_home: boolean | number;
  created_at: string;
  updated_at: string;
}

export interface ContactInquiry {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  enquiry_type: string | null;
  message: string;
  created_at: string;
}

// v21: Distributor Data (website distributor form)
export interface DistributorRecord {
  id: number;
  name: string;
  email: string;
  phone: string;
  location: string;
  created_at: string;
  updated_at: string;
}

export interface Gender {
  id: number;
  name: string;
}

export interface ProductPhoto {
  id: number;
  product_id: number;
  photo: string;
  image_url?: string | null;
  sort_order: number;
}

export interface ProductAttributeRow {
  id: number;
  product_id: number;
  attribute_id: number;
  attribute_name?: string;
  size_label: string | null;
  qty: number;
  price: string;
  cut_price: string; // v10
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  // v18: optional subcategory (null = none)
  subcategory_id?: number | null;
  subcategory_name?: string | null;
  subcategory_slug?: string | null;
  name: string;
  slug: string;
  is_trending: boolean;
  show_on_home: boolean | number; // v12 — 0/1 from MySQL
  // v19: Gift Product (0/1 from MySQL; show_home_gift and gift_inside_product are 0 / null unless is_gift_product)
  is_gift_product?: boolean | number;
  show_home_gift?: boolean | number;
  gift_inside_product?: string | null;
  // v13: not columns on the product any more — the LOWEST-priced variant's price / cut price
  // (null when the product has no variants yet). `rate` is an alias of `price`.
  price: string | null;
  cut_price: string | null;
  rate: string | null;
  short_description: string;
  long_description?: string;
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
  head?: string;
  body?: string;
  status: 'active' | 'inactive';
  sequence_no: number; // v10
  created_at: string;
  updated_at: string;
  // Present on list rows (GET /products, ProductModel.findAll's LIST_SELECT)
  // but absent on a single detail fetch (GET /products/:id).
  thumbnail?: string | null;
  // Present on a single detail fetch (relations are attached there) but
  // absent on list rows — list rows carry no relation data at all.
  occasionIds?: number[];
  shopByNoteIds?: number[]; // every note used, once each
  // v16: the notes picked for each group of the fragrance pyramid
  shopByNoteTopIds?: number[];
  shopByNoteHeartIds?: number[];
  shopByNoteBaseIds?: number[];
  genderIds?: number[];
  occasions?: Occasion[];
  shopByNotes?: ShopByNote[];
  Shop_by_Notes?: { top: ShopByNote[]; heart: ShopByNote[]; base: ShopByNote[] };
  genders?: Gender[];
  photos?: ProductPhoto[];
}

// ---- Write-request payload shapes ----
// Several admin endpoints read the DB back in snake_case (page_name,
// display_as, ...) but accept camelCase in the create/update request body
// — a real, intentional asymmetry in the existing API, not a typo. These
// Input types describe what to SEND; the interfaces above describe what
// comes back.
export interface AttributeInput {
  name: string;
  displayAs: 'image' | 'text';
}

export interface SeoSettingInput {
  pageName: string;
  metaTitle: string;
  metaKeyword?: string;
  metaDescription?: string;
  head?: string;
  body?: string;
}

export interface OtherPageInput {
  pageName: string;
  description?: string;
}

export interface ProductAttributeInput {
  attributeId: number;
  sizeLabel?: string | null;
  qty: number | string;
  price: number | string;
  cutPrice?: number | string; // v10 — blank = 0
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_attribute_id: number;
  product_name: string;
  size_label: string | null;
  qty: number;
  unit_price: string;
  line_total: string;
}

export type OrderStatus = 'pending_payment' | 'paid' | 'failed' | 'failed_stock' | 'cancelled';

export interface AdminOrder {
  id: number;
  order_number: string;
  customer_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  // v17: billing and shipping addresses are stored separately on every order
  billing_address: string;
  billing_address2: string | null;
  billing_landmark: string | null;
  billing_city: string | null;
  billing_state: string | null;
  billing_pincode: string | null;
  shipping_address: string;
  shipping_address2: string | null;
  shipping_landmark: string | null;
  shipping_city: string | null;
  shipping_state: string | null;
  shipping_pincode: string | null;
  subtotal: string;
  total: string;
  status: OrderStatus;
  is_dispatched: 0 | 1 | 2;
  courier_id: number | null;
  courier_name?: string | null;
  courier_url?: string | null;
  order_note: string | null;
  docket_number: string | null;
  // v20: Shiprocket shipment (all null until the admin clicks "Send to Shiprocket")
  shiprocket_order_id?: string | null;
  shiprocket_shipment_id?: string | null;
  shiprocket_awb?: string | null;
  shiprocket_courier?: string | null;
  shipment_status?: string | null;
  shiprocket_status?: string | null;
  shiprocket_tracking_url?: string | null;
  shiprocket_error?: string | null;
  shiprocket_synced_at?: string | null;
  shipment_updated_at?: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface WebhookEvent {
  id: number;
  provider: 'razorpay' | 'shiprocket';
  event_id: string | null;
  event_type: string | null;
  reference: string | null;
  order_id: number | null;
  outcome: string;
  detail: string | null;
  created_at: string;
}

export interface DashboardStats {
  totalCategories: number;
  totalProducts: number;
  totalCouriers: number;
  totalSeoPages: number;
  totalBanners: number;
  totalOccasions: number;
  totalTestimonials: number;
  totalShopByNotes: number;
  totalFaqs: number;
  [key: string]: number;
}

export interface RazorpaySettings {
  keyId: string;
  keySecret: string;
  // v20: optional webhook (extra safety net — the payment flow works without it)
  webhookSecret?: string;
  webhookUrl?: string; // read-only: URL to paste in Razorpay Dashboard > Settings > Webhooks
}

// v20: Shiprocket configuration (shown on the Razorpay Configuration page)
export interface ShiprocketSettings {
  email: string;
  password: string;
  pickupLocation: string;
  webhookToken: string;
  weight: number | string;
  length: number | string;
  breadth: number | string;
  height: number | string;
  webhookUrl?: string; // read-only
}

export interface ShiprocketTestResult {
  loggedIn: boolean;
  pickupLocations: string[];
  pickupFound: boolean;
}

export interface TestMailResult {
  accepted: string[];
  rejected: string[];
  serverResponse: string;
  messageId: string;
  from: string;
  replyTo?: string;
  fromRewritten: boolean;
}

export interface SmtpSettings {
  host: string;
  port: number | string;
  secure: boolean;
  username: string;
  password: string;
  fromEmail: string;
  fromName: string;
}

export interface PaymentReportData {
  orders: AdminOrder[];
  grandTotal: number;
  count: number;
}

export interface CustomerReportRow {
  id: number;
  orderNumber: string;
  orderDate: string;
  customerName: string;
  email: string;
  mobile: string;
  paymentStatus: OrderStatus;
  dispatchStatus?: number; // 0 pending, 1 dispatched, 2 cancelled
  courierName: string | null;
  docketNumber: string | null;
}

export interface SalesReportData {
  year: number;
  monthlyTotals: number[];
  total: number;
  availableYears: number[];
}

// ---- Public storefront API (server/src/routes/storefront.routes.js) ----
// Used only by the new public website Home page — same shapes the admin
// panel's "products" already mirror server-side, just the subset the
// un-authenticated endpoint exposes.

export interface StorefrontProductListItem {
  id: number;
  category_id: number;
  category_name: string;
  category_slug?: string;
  slug: string;
  name: string;
  is_trending: boolean;
  show_on_home: boolean | number; // v12 — 0/1 from MySQL
  // v19: Gift Product (0/1 from MySQL; show_home_gift and gift_inside_product are 0 / null unless is_gift_product)
  is_gift_product?: boolean | number;
  show_home_gift?: boolean | number;
  gift_inside_product?: string | null;
  // v13: not columns on the product any more — the LOWEST-priced variant's price / cut price
  // (null when the product has no variants yet). `rate` is an alias of `price`.
  attribute_id: number | null; // v17: The product_attributes.id for the lowest-priced variant
  attribute_name: string | null; // v17: The attribute name from attributes table
  price: string | null;
  cut_price: string | null;
  rate: string | null;
  size_label: string | null;
  short_description: string;
  status: 'active' | 'inactive';
  sequence_no: number;
  created_at: string;
  updated_at: string;
  thumbnail: string | null;
  image_url: string | null;
}

export interface StorefrontProductListData {
  products: StorefrontProductListItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}
