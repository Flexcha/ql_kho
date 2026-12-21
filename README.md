# 📦 Hệ Thống Quản Lý Kho Hàng (Smart Warehouse & Inventory Management System)

Một ứng dụng Web quản lý kho hàng toàn diện, hiện đại, tối ưu hóa quy trình nhập - xuất kho, điều chuyển kho nội bộ, kiểm kê định kỳ, quản lý nhà cung cấp, báo cáo thống kê trực quan và tích hợp trợ lý AI phân tích dữ liệu tồn kho.

---

## 🚀 Các Chức Năng Chính (Key Features)

### 1. 📊 Tổng Quan & Thống Kê (Dashboard & Analytics)
- **Chỉ số KPI thời gian thực**: Tổng số sản phẩm, tổng giá trị tồn kho (VND), số kho hoạt động, số phiếu điều chuyển chờ xử lý, số sản phẩm cảnh báo hết hàng/sắp hết hàng.
- **Biểu đồ trực quan (Chart.js)**: 
  - Phân bổ giá trị tồn kho theo danh mục (Category distribution).
  - Top các sản phẩm biến động / xuất nhập nhiều nhất.
  - Tỷ lệ lấp đầy & mức độ sử dụng dung lượng các kho (Capacity utilization).

### 2. 📦 Quản Lý Sản Phẩm (Product Management)
- **Thao tác CRUD đầy đủ**: Thêm, sửa, xóa sản phẩm với mã định danh tùy chỉnh (`custom_id` như `SP001`, `PROD_123`).
- **Tìm kiếm & Lọc nâng cao**: Lọc theo tên, mã sản phẩm, danh mục (Category), thương hiệu (Brand), phân trang tự động.
- **Theo dõi tồn kho tổng hợp**: Tính toán tức thời tổng tồn kho của sản phẩm qua tất cả các kho bãi (`LEFT JOIN inventory`).
- **Xuất dữ liệu CSV**: Hỗ trợ xuất danh mục sản phẩm ra CSV có UTF-8 BOM (`\uFEFF`), hiển thị tiếng Việt chuẩn xác trên MS Excel.

### 3. 🏬 Quản Lý Kho Hàng (Warehouse Management)
- **Quản lý đa kho**: Tạo và theo dõi nhiều kho bãi khác nhau (`custom_id` như `KHO_A`, `KHO_B`).
- **Quản lý sức chứa (Capacity & Current Usage)**: Tự động tính toán tổng số lượng hàng lưu trữ và phần trăm sức chứa kho.
- **Ràng buộc an toàn**: Chỉ cho phép xóa kho bãi khi kho đang trống (`current_usage = 0`).
- **Xem sản phẩm theo kho**: Truy vấn nhanh danh sách sản phẩm và số lượng tương ứng trong từng kho.

### 4. 📥📤 Quản Lý Xuất - Nhập Kho (Stock In / Stock Out & Transactions)
- **Nhập kho (Stock In)**: Nhập thêm hàng vào kho chọn sẵn, liên kết với nhà cung cấp (Supplier).
- **Xuất kho (Stock Out)**: Xuất hàng cho khách hàng, tự động kiểm tra đủ tồn kho trước khi xuất.
- **Lịch sử giao dịch (Transaction Logs)**: Ghi vết chi tiết từng giao dịch nhập/xuất kèm thời gian, người thực hiện, mã tham chiếu (Reference ID) và ghi chú.

### 5. 🔄 Điều Chuyển Kho Nội Bộ (Inter-Warehouse Transfers)
- **Tạo phiếu điều chuyển**: Cho phép chuyển sản phẩm từ kho xuất (`from_warehouse_id`) sang kho nhận (`to_warehouse_id`).
- **Quy trình nhiều trạng thái (Status Workflow)**: `pending` (Chờ xử lý) ➡️ `in_progress` (Đang vận chuyển) ➡️ `completed` (Hoàn thành) / `cancelled` (Hủy bỏ).
- **Cập nhật tồn kho tự động**: Khi chuyển trạng thái `completed`, hệ thống dùng Transaction SQL trừ kho gửi và cộng kho nhận một cách nguyên tử (atomic).

### 6. 📋 Kiểm Kê Kho (Stock Audits)
- **Lập phiếu kiểm kê**: Chọn kho và kiểm đếm thực tế từng sản phẩm.
- **Tính toán chênh lệch (Discrepancy Calculation)**: Tự động so sánh số lượng trên hệ thống (`system_quantity`) và số lượng kiểm đếm thực tế (`actual_quantity`).
- **Giao dịch an toàn (SQL Transaction)**: Đảm bảo phiếu kiểm kê và chi tiết các dòng sản phẩm được chèn đồng bộ (`audits` & `audit_items`).
- **Xuất báo cáo kiểm kê**: Xuất phiếu kiểm kê chi tiết ra file CSV chuẩn UTF-8.

### 7. 🤝 Quản Lý Nhà Cung Cấp (Supplier Management)
- Thêm mới, cập nhật thông tin nhà cung cấp (Mã NCC, tên, người liên hệ, số điện thoại, email, địa chỉ).
- Đảm bảo tính duy nhất của Mã nhà cung cấp (`code`).
- Tra cứu danh sách sản phẩm cung cấp bởi từng NCC.

### 8. 👤 Phân Quyền & Quản Lý Người Dùng (Authentication & User Roles)
- **Xác thực an toàn**: Sử dụng JSON Web Token (JWT) và mã hóa mật khẩu `bcrypt`.
- **Phân quyền theo vai trò (RBAC)**:
  - `Admin`: Quyền hạn tối cao (Quản lý user, cấu hình hệ thống, xóa dữ liệu).
  - `Manager`: Quản lý kho, duyệt phiếu điều chuyển, kiểm kê, xem báo cáo.
  - `Staff`: Thực hiện nhập/xuất kho, lập phiếu yêu cầu.
- **Trạng thái tài khoản**: `active` / `inactive`.

### 9. 📈 Báo Cáo & Thống Kê Chi Tiết (Reports)
- Báo cáo tổng quan tồn kho, giá trị tồn kho theo danh mục.
- Báo cáo biến động kho theo khoảng thời gian.
- Báo cáo cảnh báo tồn kho dưới mức tối thiểu (Low Stock Threshold).
- Báo cáo lịch sử kiểm kê & tỷ lệ chênh lệch.

### 10. 🤖 Trợ Lý AI Thông Minh (AI Analytics & Insights)
- Tích hợp **OpenRouter AI API** để phân tích tự động dữ liệu kho.
- Đánh giá chỉ số rủi ro tồn kho, phát hiện phiếu điều chuyển quá hạn (`overdue_pending`).
- Đưa ra 3 khuyến nghị tối ưu quản lý kho theo thời gian thực.

### 11. 🔔 Hệ Thống Thông Báo (Notifications System)
- Cảnh báo sản phẩm hết hàng hoặc sắp hết hàng.
- Thông báo phiếu điều chuyển mới cần xử lý.
- Cảnh báo chênh lệch sau khi kiểm kê.

---

## 🛠️ Công Nghệ Sử Dụng (Technology Stack)

### Backend
| Công nghệ | Mô tả / Vai trò |
| :--- | :--- |
| **Node.js & Express.js (v5)** | Framework RESTful API backend nhẹ, hiệu năng cao |
| **SQLite3 (`database.db`)** | Cơ sở dữ liệu quan hệ embedded, hỗ trợ Foreign Keys & Transactions |
| **JSON Web Token (`jsonwebtoken`)** | Xác thực & phân quyền Token-based |
| **Bcrypt (`bcrypt`)** | Mã hóa mật khẩu người dùng trước khi lưu database |
| **Rate Limiter Custom** | Giới hạn tần suất request phòng chống DDoS / Spam API |
| **Backup Automation** | Tự động tạo bản sao lưu `database.db.backup.<timestamp>` khi tắt server |

### Frontend
| Công nghệ | Mô tả / Vai trò |
| :--- | :--- |
| **React 19 & Vite 8** | Web UI library hiện đại, tốc độ build và HMR cực nhanh |
| **TailwindCSS (v4)** | Utility-first CSS framework thiết kế giao diện linh hoạt, responsive |
| **Framer Motion** | Thư viện animation mượt mà cho UI components |
| **Chart.js & React-ChartJS-2** | Vẽ biểu đồ thống kê trực quan (Doughnut, Bar, Line charts) |
| **Lucide React** | Bộ icon hiện đại, tối giản |
| **React Router DOM (v7)** | Điều hướng trang SPA chuyên nghiệp |
| **Axios** | HTTP Client gửi request đến REST API backend |

---

## 🗄️ Cấu Trúc Cơ Sở Dữ Liệu (Database Schema)

Cơ sở dữ liệu SQLite gồm **12 bảng quan hệ**:

```mermaid
erDiagram
    users ||--o{ transfers : "tạo"
    users ||--o{ sales_orders : "tạo"
    users ||--o{ audits : "tạo"
    warehouses ||--o{ inventory : "chứa"
    warehouses ||--o{ inventory_transactions : "ghi_nhận"
    warehouses ||--o{ transfers : "kho_gửi/nhận"
    warehouses ||--o{ audits : "được_kiểm_kê"
    products ||--o{ inventory : "tồn_tại"
    products ||--o{ inventory_transactions : "giao_dịch"
    products ||--o{ transfer_items : "thuộc"
    products ||--o{ sales_order_items : "thuộc"
    products ||--o{ audit_items : "được_kiểm_kê"
    suppliers ||--o{ inventory_transactions : "cung_cấp"
    transfers ||--|{ transfer_items : "gồm"
    sales_orders ||--|{ sales_order_items : "gồm"
    audits ||--|{ audit_items : "gồm"
```

### Chi Tiết Các Bảng:
1. `users`: Thông tin người dùng (`id`, `username`, `email`, `password`, `role`, `status`, `created_at`).
2. `products`: Danh mục sản phẩm (`custom_id`, `name`, `description`, `price`, `category`, `brand`, `created_at`).
3. `warehouses`: Danh sách kho bãi (`custom_id`, `name`, `location`, `capacity`, `current_usage`, `created_at`).
4. `suppliers`: Nhà cung cấp (`id`, `code`, `name`, `contact_person`, `phone`, `email`, `address`, `created_at`).
5. `inventory`: Tồn kho theo từng sản phẩm & kho (`id`, `product_id`, `warehouse_id`, `quantity`).
6. `inventory_transactions`: Nhật ký nhập/xuất kho (`id`, `product_id`, `warehouse_id`, `quantity`, `type`, `supplier_id`, `customer_name`, `reference_id`, `notes`, `transaction_date`).
7. `transfers`: Phiếu điều chuyển kho (`id`, `code`, `from_warehouse_id`, `to_warehouse_id`, `status`, `user_id`, `notes`, `created_at`, `updated_at`).
8. `transfer_items`: Chi tiết sản phẩm trong phiếu điều chuyển (`id`, `transfer_id`, `product_id`, `quantity`).
9. `sales_orders`: Đơn hàng xuất bán (`id`, `customer_name`, `phone`, `email`, `address`, `total_amount`, `status`, `user_id`, `created_at`).
10. `sales_order_items`: Chi tiết sản phẩm đơn bán (`id`, `sales_order_id`, `product_id`, `quantity`, `price`).
11. `audits`: Phiếu kiểm kê kho (`id`, `code`, `date`, `warehouse_id`, `created_by_user_id`, `discrepancy`, `status`, `notes`, `created_at`).
12. `audit_items`: Chi tiết sản phẩm kiểm kê (`id`, `audit_id`, `product_id`, `system_quantity`, `actual_quantity`, `discrepancy`, `notes`, `created_at`).

---

## 📁 Cấu Trúc Thư Mục Dự Án (Project Structure)

```text
ql_kho/
├── backend/                    # Mã nguồn Backend (Node.js/Express)
│   ├── app.js                  # Entry point của Express app, cấu hình CORS, static, signal handlers
│   ├── db.js                   # Khởi tạo kết nối CSDL SQLite (database.db)
│   ├── schema.sql              # File SQL khởi tạo toàn bộ bảng database & constraints
│   ├── seed_data.js            # Script tạo dữ liệu mẫu thực tế (seed simulation data)
│   ├── clear_and_init_admin.js # Script khởi tạo tài khoản Admin mặc định
│   ├── cleanup_backups.js      # Script tự động dọn dẹp các file backup cũ
│   ├── middleware/             # Express Middlewares
│   │   ├── auth.js             # Authentication JWT & Authorization Roles middleware
│   │   └── rateLimiter.js      # Memory-based API rate limiter middleware
│   ├── models/                 # Data Access Object Layer (Thao tác DB)
│   │   ├── product.js          # Model sản phẩm, tìm kiếm, phân trang
│   │   ├── warehouse.js        # Model kho bãi, tính dung lượng kho
│   │   ├── inventory.js        # Model tồn kho
│   │   ├── inventory_transaction.js # Model lịch sử nhập/xuất kho
│   │   ├── transfers.js        # Model phiếu điều chuyển kho
│   │   ├── supplier.js         # Model nhà cung cấp
│   │   └── user.js             # Model người dùng & xác thực
│   └── routes/                 # API Controllers / Route handlers (`/api/v1`)
│       ├── api.js              # Central router tập hợp tất cả các routes
│       ├── auth.js             # Endpoints Đăng nhập, Đăng ký, Profile
│       ├── product.js          # Endpoints Sản phẩm & Xuất CSV
│       ├── warehouse.js        # Endpoints Kho bãi
│       ├── inventory.js        # Endpoints Nhập/Xuất kho & Kiểm kê
│       ├── transfers.js        # Endpoints Phiếu điều chuyển
│       ├── supplier.js         # Endpoints Nhà cung cấp
│       ├── report.js           # Endpoints Báo cáo thống kê
│       ├── dashboard.js        # Endpoints KPI Metrics & Biểu đồ
│       ├── user.js             # Endpoints Quản lý người dùng
│       ├── notifications.js    # Endpoints Thông báo hệ thống
│       └── ai.js               # Endpoints Trợ lý phân tích AI (OpenRouter)
│
├── frontend/                   # Mã nguồn Frontend (React + Vite)
│   ├── index.html              # HTML template chính
│   ├── vite.config.js          # Cấu hình Vite & TailwindCSS plugin
│   └── src/
│       ├── main.jsx            # Entry point của React
│       ├── App.jsx             # Router chính & Layout wrapper
│       ├── context/            # React Context State Management
│       │   ├── AuthContext.jsx # Quản lý trạng thái Đăng nhập / Token
│       │   └── ThemeContext.jsx# Quản lý giao diện Sáng / Tối (Light / Dark)
│       ├── services/           # Service gọi API
│       │   └── api.js          # Axios instance với Interceptors gắn JWT Header
│       ├── pages/              # Các trang màn hình chính (Pages)
│       │   ├── WelcomePage.jsx # Trang giới thiệu Landing Page
│       │   ├── LoginPage.jsx   # Trang Đăng nhập
│       │   ├── RegisterPage.jsx# Trang Đăng ký
│       │   ├── DashboardPage.jsx # Trang Dashboard Thống kê KPI & Biểu đồ
│       │   ├── ProductsPage.jsx  # Trang Quản lý Sản phẩm
│       │   ├── WarehousesPage.jsx# Trang Quản lý Kho bãi
│       │   ├── InventoryPage.jsx # Trang Nhập/Xuất & Kiểm kê kho
│       │   ├── SuppliersPage.jsx # Trang Quản lý Nhà cung cấp
│       │   ├── ReportsPage.jsx   # Trang Báo cáo & Thống kê
│       │   ├── UsersPage.jsx     # Trang Quản lý Người dùng
│       │   └── NotFoundPage.jsx  # Trang 404
│       └── components/         # Sub-components UI tái sử dụng
│
├── kho.md                      # Tài liệu hướng dẫn backend Chức năng Kho Hàng
├── kiem_ke.md                  # Tài liệu hướng dẫn backend Chức năng Kiểm Kê Kho
├── sp.md                       # Tài liệu hướng dẫn backend Chức năng Sản Phẩm
├── build_backlog_excel.py      # Python script hỗ trợ xuất backlog ra Excel
└── README.md                   # File tài liệu tổng hợp dự án
```

---

## 📡 Chi Tiết API Endpoints (`/api/v1`)

| Phân hệ | Phương thức | Đường dẫn API | Mô tả chức năng |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/login` | Đăng nhập hệ thống & lấy JWT Token |
| | `POST` | `/api/v1/auth/register` | Đăng ký tài khoản người dùng mới |
| | `GET` | `/api/v1/auth/me` | Lấy thông tin tài khoản đang đăng nhập |
| | `PUT` | `/api/v1/auth/profile` | Cập nhật thông tin cá nhân |
| | `PUT` | `/api/v1/auth/change-password` | Đổi mật khẩu |
| **Sản phẩm** | `GET` | `/api/v1/products` | Lấy danh sách sản phẩm (có lọc & phân trang) |
| | `POST` | `/api/v1/products` | Tạo sản phẩm mới |
| | `GET` | `/api/v1/products/:id` | Xem chi tiết 1 sản phẩm |
| | `PUT` | `/api/v1/products/:id` | Cập nhật thông tin sản phẩm |
| | `DELETE` | `/api/v1/products/:id` | Xóa sản phẩm và tồn kho liên quan |
| | `GET` | `/api/v1/products/export` | Xuất danh sách sản phẩm ra CSV (UTF-8 BOM) |
| | `GET` | `/api/v1/products/brands` | Lấy danh sách thương hiệu duy nhất |
| **Kho bãi** | `GET` | `/api/v1/warehouses` | Lấy danh sách kho bãi |
| | `POST` | `/api/v1/warehouses` | Tạo kho bãi mới |
| | `GET` | `/api/v1/warehouses/:custom_id` | Xem thông tin kho bãi theo ID |
| | `PUT` | `/api/v1/warehouses/:custom_id` | Cập nhật thông tin kho bãi |
| | `DELETE` | `/api/v1/warehouses/:custom_id` | Xóa kho bãi (chỉ khi kho trống) |
| | `GET` | `/api/v1/warehouses/:custom_id/products` | Lấy danh sách sản phẩm thuộc 1 kho |
| **Tồn kho & Kiểm kê**| `POST` | `/api/v1/inventory/in` | Thực hiện nhập kho (Stock In) |
| | `POST` | `/api/v1/inventory/out` | Thực hiện xuất kho (Stock Out) |
| | `GET` | `/api/v1/inventory/transactions` | Lấy lịch sử giao dịch nhập/xuất kho |
| | `POST` | `/api/v1/inventory/audits` | Tạo phiếu kiểm kê kho mới |
| | `GET` | `/api/v1/inventory/audits/:id` | Xem chi tiết phiếu kiểm kê |
| | `GET` | `/api/v1/inventory/audits/:id/export` | Xuất phiếu kiểm kê ra file CSV |
| | `DELETE` | `/api/v1/inventory/audits/:id` | Xóa phiếu kiểm kê kho |
| **Điều chuyển** | `GET` | `/api/v1/transfers` | Lấy danh sách phiếu điều chuyển kho |
| | `POST` | `/api/v1/transfers` | Tạo phiếu điều chuyển mới |
| | `GET` | `/api/v1/transfers/:id` | Xem chi tiết 1 phiếu điều chuyển |
| | `PUT` | `/api/v1/transfers/:id/status` | Cập nhật trạng thái phiếu điều chuyển |
| | `DELETE` | `/api/v1/transfers/:id` | Hủy / xóa phiếu điều chuyển |
| **Nhà cung cấp** | `GET` | `/api/v1/suppliers` | Lấy danh sách nhà cung cấp |
| | `POST` | `/api/v1/suppliers` | Tạo nhà cung cấp mới |
| | `GET` | `/api/v1/suppliers/:id` | Xem thông tin chi tiết nhà cung cấp |
| | `PUT` | `/api/v1/suppliers/:id` | Cập nhật nhà cung cấp |
| | `DELETE` | `/api/v1/suppliers/:id` | Xóa nhà cung cấp |
| **Dashboard & Báo cáo**| `GET` | `/api/v1/dashboard/metrics` | Lấy các chỉ số KPI tổng quan |
| | `GET` | `/api/v1/dashboard/charts` | Lấy dữ liệu vẽ biểu đồ |
| | `GET` | `/api/v1/reports/summary` | Lấy báo cáo tổng hợp tồn kho |
| | `GET` | `/api/v1/reports/movement` | Lấy báo cáo biến động kho |
| **Trợ lý AI** | `POST` | `/api/v1/ai/analyze-system` | Gửi dữ liệu kho đến AI phân tích & đề xuất |

---

## 💻 Hướng Dẫn Cài Đặt & Chạy Dự Án (Installation & Setup)

### Yêu cầu hệ thống:
- **Node.js**: phiên bản `>= 18.0.0`
- **npm**: phiên bản `>= 9.0.0`

### 1. Cài đặt Backend
```bash
# Di chuyển vào thư mục backend
cd backend

# Cài đặt các thư viện phụ thuộc
npm install

# (Tùy chọn) Khởi tạo dữ liệu mẫu (Seed Data)
npm run seed

# Hoặc tạo tài khoản Admin mặc định
node clear_and_init_admin.js

# Khởi chạy server Backend (mặc định cổng 3000)
npm start
```

### 2. Cài đặt Frontend
```bash
# Mở cửa sổ terminal mới, di chuyển vào thư mục frontend
cd frontend

# Cài đặt các thư viện phụ thuộc
npm install

# Khởi chạy dev server (mặc định cổng 5173)
npm run dev
```

### 3. Cấu hình biến môi trường (`.env`)
Tạo file `.env` trong thư mục `backend/`:
```env
PORT=3000
JWT_SECRET=your_super_secret_jwt_key
OPENROUTER_API_KEY=your_openrouter_api_key_here
```

---

## 🔑 Tài Khoản Mặc Định (Default Credentials)

Sau khi chạy script `seed_data.js` hoặc `clear_and_init_admin.js`:

- **Admin Account**:
  - Username: `admin`
  - Password: `adminpassword` (Hoặc mật khẩu được cấu hình trong `clear_and_init_admin.js`)
  - Quyền hạn: Toàn quyền quản trị hệ thống.

---

## 📚 Tài Liệu Hướng Dẫn Chi Tiết (Deep-Dive Guides)

Để tìm hiểu chi tiết cấu trúc mã nguồn backend của từng module cụ thể, vui lòng tham khảo các tài liệu đính kèm:
- [📄 Tài liệu Hướng dẫn Backend - Quản lý Kho (kho.md)](file:///Users/admin/ql_kho/kho.md)
- [📄 Tài liệu Hướng dẫn Backend - Kiểm kê Kho (kiem_ke.md)](file:///Users/admin/ql_kho/kiem_ke.md)
- [📄 Tài liệu Hướng dẫn Backend - Quản lý Sản phẩm (sp.md)](file:///Users/admin/ql_kho/sp.md)

---

## 📜 Giấy Phép (License)

Dự án được phát hành theo giấy phép **ISC License**.
