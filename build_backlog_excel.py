import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Trang tính1"
ws.views.sheetView[0].showGridLines = True

# --- Styles Definition ---
font_title = Font(name="Segoe UI", size=14, bold=True, color="1F497D")
font_section = Font(name="Segoe UI", size=12, bold=True, color="1F497D")
font_sprint_title = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
font_header = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
font_bold = Font(name="Segoe UI", size=10, bold=True)
font_regular = Font(name="Segoe UI", size=10)
font_italic = Font(name="Segoe UI", size=9, italic=True)

fill_main_header = PatternFill(start_color="1F497D", end_color="1F497D", fill_type="solid") # Dark Navy
fill_sprint_header = PatternFill(start_color="2F5597", end_color="2F5597", fill_type="solid") # Medium Blue
fill_sub_header = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid") # Light Slate Blue
fill_zebra = PatternFill(start_color="F2F5F9", end_color="F2F5F9", fill_type="solid")
fill_must = PatternFill(start_color="FCE4D6", end_color="FCE4D6", fill_type="solid") # Peach/Reddish light
fill_should = PatternFill(start_color="FFF2CC", end_color="FFF2CC", fill_type="solid") # Light Yellow
fill_could = PatternFill(start_color="E2EFDA", end_color="E2EFDA", fill_type="solid") # Light Green

thin_border_side = Side(style='thin', color='D9D9D9')
border_all = Border(left=thin_border_side, right=thin_border_side, top=thin_border_side, bottom=thin_border_side)
border_bottom_thick = Border(bottom=Side(style='medium', color='1F497D'))

align_left = Alignment(horizontal='left', vertical='top', wrap_text=True)
align_center = Alignment(horizontal='center', vertical='top', wrap_text=True)
align_center_middle = Alignment(horizontal='center', vertical='center', wrap_text=True)
align_right = Alignment(horizontal='right', vertical='top', wrap_text=True)

# Helper function to style a cell
def style_cell(cell, font=font_regular, fill=None, alignment=align_left, border=border_all):
    if font: cell.font = font
    if fill: cell.fill = fill
    if alignment: cell.alignment = alignment
    if border: cell.border = border

# Helper to style range of row
def style_row(ws, row_idx, max_col, font=font_regular, fill=None, alignment=align_left, border=border_all):
    for col_idx in range(1, max_col + 1):
        cell = ws.cell(row=row_idx, column=col_idx)
        style_cell(cell, font, fill, alignment, border)

# ==========================================
# PART 1: Theme & Epics Summary (Rows 1-11)
# ==========================================
ws.cell(row=1, column=1, value="Theme")
ws.cell(row=1, column=2, value="Epic")
ws.cell(row=1, column=3, value="Epic (Big user story)")
style_row(ws, 1, 3, font=font_header, fill=fill_main_header, alignment=align_center_middle)

ws.cell(row=2, column=1, value="Quản lý kho hàng doanh nghiệp (QL Kho New)")
style_cell(ws.cell(row=2, column=1), font=font_bold, alignment=align_left)

epics_overview = [
    ("Epic 01. Quản lý Tài khoản & Phân quyền", "Epic 01: Là một quản trị viên / nhân viên, tôi muốn hệ thống có cơ chế xác thực và phân quyền truy cập an toàn để bảo mật thông tin và giới hạn quyền hạn phù hợp với từng vai trò."),
    ("Epic 02. Quản lý Kho hàng", "Epic 02: Là một quản lý kho, tôi muốn tạo lập, theo dõi và quản lý thông tin các kho hàng cùng với sức chứa và mức độ sử dụng để tối ưu hóa không gian lưu trữ."),
    ("Epic 03. Quản lý Danh mục Sản phẩm & Thương hiệu", "Epic 03: Là một nhân viên kho, tôi muốn quản lý danh mục sản phẩm, đơn giá, thương hiệu và số lượng tồn kho liên kho để nắm bắt chính xác thông tin hàng hóa."),
    ("Epic 04. Quản lý Nhà cung cấp", "Epic 04: Là một bộ phận thu mua / quản lý, tôi muốn lưu trữ và tra cứu thông tin các nhà cung cấp đối tác để phục vụ cho công tác nhập hàng."),
    ("Epic 05. Quản lý Nhập / Xuất kho", "Epic 05: Là một nhân viên vận hành, tôi muốn thực hiện các giao dịch nhập kho từ NCC và xuất kho giao hàng cho khách một cách nhanh chóng, chính xác."),
    ("Epic 06. Quản lý Điều chuyển kho", "Epic 06: Là một quản lý vận hành, tôi muốn điều chuyển hàng hóa giữa các kho bãi và theo dõi trạng thái điều chuyển để cân bằng hàng tồn kho."),
    ("Epic 07. Kiểm kê kho & Xử lý chênh lệch", "Epic 07: Là một nhân viên kiểm kê, tôi muốn tạo phiếu kiểm đếm hàng thực tế, tự động tính toán chênh lệch tồn kho và xuất báo cáo đối soát."),
    ("Epic 08. Báo cáo Thống kê & Dashboard Analytics", "Epic 08: Là một nhà quản lý, tôi muốn xem biểu đồ thống kê tổng quan, tỷ lệ nhập xuất và xu hướng tồn kho để đưa ra quyết định kinh doanh kịp thời."),
    ("Epic 09. Trợ lý AI & Thông báo tự động", "Epic 09: Là một người dùng hệ thống, tôi muốn tương tác với Trợ lý AI tra cứu kho nhanh và nhận cảnh báo tự động khi kho sắp đầy hoặc tồn kho thấp.")
]

for idx, (epic_title, big_us) in enumerate(epics_overview, start=3):
    ws.cell(row=idx, column=2, value=epic_title)
    ws.cell(row=idx, column=3, value=big_us)
    style_cell(ws.cell(row=idx, column=2), font=font_bold, alignment=align_left)
    style_cell(ws.cell(row=idx, column=3), font=font_regular, alignment=align_left)


# ==========================================
# PART 2: Breakdown Structure (Rows 13-48)
# ==========================================
ws.cell(row=13, column=1, value="Theme")
ws.cell(row=13, column=2, value="Epic")
ws.cell(row=13, column=3, value="US_ID")
style_row(ws, 13, 3, font=font_header, fill=fill_main_header, alignment=align_center_middle)

us_mapping = [
    ("Quản lý kho hàng doanh nghiệp", "Epic 01: Quản lý Tài khoản & Phân quyền", ["US1.1", "US1.2", "US1.3", "US1.4"]),
    ("", "Epic 02: Quản lý Kho hàng", ["US2.1", "US2.2", "US2.3", "US2.4"]),
    ("", "Epic 03: Quản lý Danh mục Sản phẩm & Thương hiệu", ["US3.1", "US3.2", "US3.3", "US3.4", "US3.5"]),
    ("", "Epic 04: Quản lý Nhà cung cấp", ["US4.1", "US4.2", "US4.3"]),
    ("", "Epic 05: Quản lý Nhập / Xuất kho", ["US5.1", "US5.2", "US5.3", "US5.4"]),
    ("", "Epic 06: Quản lý Điều chuyển kho", ["US6.1", "US6.2", "US6.3", "US6.4"]),
    ("", "Epic 07: Kiểm kê kho & Xử lý chênh lệch", ["US7.1", "US7.2", "US7.3", "US7.4"]),
    ("", "Epic 08: Báo cáo Thống kê & Dashboard Analytics", ["US8.1", "US8.2", "US8.3", "US8.4"]),
    ("", "Epic 09: Trợ lý AI & Thông báo tự động", ["US9.1", "US9.2"])
]

cur_row = 14
for theme_text, epic_name, us_list in us_mapping:
    first_us = True
    for us_id in us_list:
        if first_us:
            if theme_text:
                ws.cell(row=cur_row, column=1, value=theme_text)
                style_cell(ws.cell(row=cur_row, column=1), font=font_bold, alignment=align_left)
            ws.cell(row=cur_row, column=2, value=epic_name)
            style_cell(ws.cell(row=cur_row, column=2), font=font_bold, alignment=align_left)
            first_us = False
        else:
            style_cell(ws.cell(row=cur_row, column=1), font=font_regular, alignment=align_left)
            style_cell(ws.cell(row=cur_row, column=2), font=font_regular, alignment=align_left)
        
        ws.cell(row=cur_row, column=3, value=us_id)
        style_cell(ws.cell(row=cur_row, column=3), font=font_regular, alignment=align_center)
        cur_row += 1


# ==========================================
# PART 3: Product Backlog (MoSCoW)
# ==========================================
pb_start_row = cur_row + 2
ws.cell(row=pb_start_row, column=1, value="USID")
ws.cell(row=pb_start_row, column=2, value="Epic")
ws.cell(row=pb_start_row, column=3, value="Tóm tắt tính năng")
ws.cell(row=pb_start_row, column=4, value="Độ ưu tiên (MoSCoW)")
style_row(ws, pb_start_row, 4, font=font_header, fill=fill_main_header, alignment=align_center_middle)

product_backlog_items = [
    ("US1.1", "Epic 01", "Đăng nhập & Đăng ký tài khoản (JWT Auth, Mã hóa mật khẩu bcrypt)", "Must Have"),
    ("US1.2", "Epic 01", "Middleware Phân quyền truy cập theo vai trò (Admin / Staff)", "Must Have"),
    ("US1.3", "Epic 01", "Quản lý danh sách người dùng, kích hoạt / vô hiệu hóa tài khoản staff", "Should Have"),
    ("US1.4", "Epic 01", "Đăng xuất & Quản lý phiên làm việc người dùng", "Must Have"),
    
    ("US2.1", "Epic 02", "Tạo kho bãi mới (Mã custom_id duy nhất, Tên, Vị trí, Sức chứa capacity)", "Must Have"),
    ("US2.2", "Epic 02", "Hiển thị danh sách kho & Mức độ lấp đầy (Capacity vs Current Usage)", "Must Have"),
    ("US2.3", "Epic 02", "Truy vấn chi tiết thông tin kho & Danh sách sản phẩm lưu trữ trong kho", "Must Have"),
    ("US2.4", "Epic 02", "Cập nhật thông tin kho & Xóa kho bãi (Chỉ xóa khi kho rỗng inventory=0)", "Should Have"),
    
    ("US3.1", "Epic 03", "Thêm mới sản phẩm (Mã custom_id duy nhất, Tên, Mô tả, Đơn giá, Category, Brand)", "Must Have"),
    ("US3.2", "Epic 03", "Danh sách sản phẩm hỗ trợ Tìm kiếm, Lọc (Hãng, Danh mục), Phân trang & Tính tổng tồn kho liên kho", "Must Have"),
    ("US3.3", "Epic 03", "Xem chi tiết & Cập nhật thông tin sản phẩm (Đổi mã SP, tên, giá, thương hiệu)", "Must Have"),
    ("US3.4", "Epic 03", "Xóa sản phẩm & Tự động dọn dẹp bản ghi tồn kho liên quan", "Should Have"),
    ("US3.5", "Epic 03", "Xuất danh sách sản phẩm ra file CSV định dạng UTF-8 có BOM", "Could Have"),
    
    ("US4.1", "Epic 04", "Thêm mới Nhà cung cấp (Mã NCC, Tên, Người liên hệ, SĐT, Email, Địa chỉ)", "Must Have"),
    ("US4.2", "Epic 04", "Xem danh sách & Tra cứu tìm kiếm Nhà cung cấp", "Must Have"),
    ("US4.3", "Epic 04", "Chỉnh sửa & Xóa thông tin Nhà cung cấp", "Should Have"),
    
    ("US5.1", "Epic 05", "Lập phiếu Nhập kho (Kho nhập, Sản phẩm, Số lượng, Nhà cung cấp, Ghi chú, Tự động tăng tồn kho)", "Must Have"),
    ("US5.2", "Epic 05", "Lập phiếu Xuất kho / Đơn bán hàng (Kho xuất, Sản phẩm, Số lượng, Thông tin khách hàng, Tự động giảm tồn kho)", "Must Have"),
    ("US5.3", "Epic 05", "Xem lịch sử giao dịch Nhập / Xuất kho (Bộ lọc ngày tháng, kho, loại nhập/xuất & Phân trang)", "Must Have"),
    ("US5.4", "Epic 05", "Cảnh báo tồn kho dưới ngưỡng an toàn", "Should Have"),
    
    ("US6.1", "Epic 06", "Tạo phiếu yêu cầu Điều chuyển hàng giữa 2 kho bãi", "Must Have"),
    ("US6.2", "Epic 06", "Quản lý & Cập nhật trạng thái điều chuyển (Pending, In Progress, Completed, Cancelled)", "Must Have"),
    ("US6.3", "Epic 06", "Tự động trừ kho xuất & cộng kho nhập khi hoàn tất phiếu điều chuyển (Transaction SQL)", "Must Have"),
    ("US6.4", "Epic 06", "Xem danh sách & Chi tiết các phiếu điều chuyển liên kho", "Should Have"),
    
    ("US7.1", "Epic 07", "Tạo phiếu Kiểm kê kho mới (Mã AUDIT<timestamp>, Ngày kiểm, Kho kiểm kê, Danh sách sản phẩm thực tế)", "Must Have"),
    ("US7.2", "Epic 07", "Tự động tính chênh lệch tồn kho (|Actual - System|) & Tổng chênh lệch phiếu kiểm kê", "Must Have"),
    ("US7.3", "Epic 07", "Xem chi tiết phiếu kiểm kê & Xuất báo cáo kiểm kê kho ra CSV (UTF-8 BOM)", "Should Have"),
    ("US7.4", "Epic 07", "Hủy / Xóa phiếu kiểm kê kho (Cascade delete audit_items)", "Should Have"),
    
    ("US8.1", "Epic 08", "Dashboard Analytics tổng quan KPI kho hàng (Kho sắp đầy, Tồn kho thấp, Tổng giá trị tồn kho)", "Should Have"),
    ("US8.2", "Epic 08", "Biểu đồ xu hướng Nhập vs Xuất kho theo thời gian (Tháng/Quý)", "Should Have"),
    ("US8.3", "Epic 08", "Báo cáo chi tiết biến động xuất - nhập - tồn theo kho", "Should Have"),
    ("US8.4", "Epic 08", "Xuất dữ liệu báo cáo thống kê ra CSV / Excel", "Could Have"),
    
    ("US9.1", "Epic 09", "Tích hợp Trợ lý AI tra cứu & Gợi ý quản lý kho thông minh", "Could Have"),
    ("US9.2", "Epic 09", "Trung tâm thông báo hệ thống (Thông báo tồn kho nguy hiểm & Trạng thái phiếu)", "Could Have")
]

cur_row = pb_start_row + 1
for usid, epic, summary, moscow in product_backlog_items:
    ws.cell(row=cur_row, column=1, value=usid)
    ws.cell(row=cur_row, column=2, value=epic)
    ws.cell(row=cur_row, column=3, value=summary)
    ws.cell(row=cur_row, column=4, value=moscow)
    
    style_cell(ws.cell(row=cur_row, column=1), font=font_bold, alignment=align_center)
    style_cell(ws.cell(row=cur_row, column=2), font=font_regular, alignment=align_center)
    style_cell(ws.cell(row=cur_row, column=3), font=font_regular, alignment=align_left)
    
    fill_m = fill_must if moscow == "Must Have" else (fill_should if moscow == "Should Have" else fill_could)
    style_cell(ws.cell(row=cur_row, column=4), font=font_bold, fill=fill_m, alignment=align_center)
    cur_row += 1


# ==========================================
# PART 4: Sprint Backlog (Sprint 1, 2, 3)
# ==========================================

# Helper function to add sprint table
def add_sprint_section(ws, start_row, sprint_title, sprint_goal, sprint_points, sprint_data):
    # Sprint Header Banner
    ws.cell(row=start_row, column=1, value=sprint_title)
    ws.merge_cells(start_row=start_row, start_column=1, end_row=start_row, end_column=5)
    style_row(ws, start_row, 5, font=font_sprint_title, fill=fill_sprint_header, alignment=align_left)
    
    # Sprint Goal & Points
    ws.cell(row=start_row+1, column=1, value=sprint_goal)
    ws.merge_cells(start_row=start_row+1, start_column=1, end_row=start_row+1, end_column=5)
    style_row(ws, start_row+1, 5, font=font_italic, alignment=align_left)
    
    ws.cell(row=start_row+2, column=1, value=sprint_points)
    ws.merge_cells(start_row=start_row+2, start_column=1, end_row=start_row+2, end_column=5)
    style_row(ws, start_row+2, 5, font=font_bold, alignment=align_left)
    
    # Table Header
    headers = ["USID", "User Story", "Phân rã công việc kỹ thuật (Sprint Tasks)", "Người phụ trách", "Ước tính (Giờ)"]
    header_row = start_row + 3
    for col_idx, h_text in enumerate(headers, start=1):
        cell = ws.cell(row=header_row, column=col_idx, value=h_text)
        style_cell(cell, font=font_header, fill=fill_sub_header, alignment=align_center_middle)
    
    cur_r = header_row + 1
    for usid, story, tasks, owner, est in sprint_data:
        ws.cell(row=cur_r, column=1, value=usid)
        ws.cell(row=cur_r, column=2, value=story)
        ws.cell(row=cur_r, column=3, value=tasks)
        ws.cell(row=cur_r, column=4, value=owner)
        ws.cell(row=cur_r, column=5, value=est)
        
        style_cell(ws.cell(row=cur_r, column=1), font=font_bold, alignment=align_center)
        style_cell(ws.cell(row=cur_r, column=2), font=font_bold, alignment=align_left)
        style_cell(ws.cell(row=cur_r, column=3), font=font_regular, alignment=align_left)
        style_cell(ws.cell(row=cur_r, column=4), font=font_regular, alignment=align_center)
        style_cell(ws.cell(row=cur_r, column=5), font=font_regular, alignment=align_center)
        cur_r += 1
        
    return cur_r


# --- SPRINT 1 ---
sprint1_title = "🔹 SPRINT 1: Khởi tạo Hệ thống, Xác thực & Dữ liệu Danh mục Cốt lõi (Master Data)"
sprint1_goal = "Sprint Goal: Thiết lập kiến trúc Backend/Frontend, hoàn thiện cơ chế xác thực JWT, phân quyền và quản lý danh mục kho, sản phẩm, nhà cung cấp."
sprint1_points = "Tổng Points: 28 Story Points"

sprint1_data = [
    ("US1.1 & US1.2", "Đăng nhập, Đăng ký & Phân quyền", 
     "• Thiết kế bảng users trong SQLite schema.sql\n• Xây dựng API POST /auth/login, POST /auth/register với bcrypt & JWT token\n• Xây dựng middleware authenticateToken và authorizeRole(['admin', 'staff'])\n• Thiết kế giao diện LoginPage & RegisterPage với validation input",
     "Dev Fullstack", "4h\n6h\n4h\n8h"),
    
    ("US1.3 & US1.4", "Quản lý người dùng & Đăng xuất",
     "• API CRUD người dùng GET/PUT/DELETE /users (Admin only)\n• Màn hình UsersPage quản lý danh sách tài khoản staff\n• Xử lý đăng xuất & hủy token phiên làm việc trên Client",
     "Dev Fullstack", "6h\n6h\n2h"),
    
    ("US2.1 & US2.2", "Thiết lập Kho bãi & Sức chứa",
     "• Thiết kế bảng warehouses (custom_id, capacity, current_usage)\n• API POST /warehouses, GET /warehouses kèm logic tính % lấp đầy kho\n• Giao diện WarehousesPage hiển thị danh sách kho & thanh tiến độ dung lượng",
     "Dev Fullstack", "4h\n5h\n8h"),
    
    ("US2.3 & US2.4", "Chi tiết & Thao tác Kho bãi",
     "• API GET /warehouses/:id/products, PUT /warehouses/:id, DELETE /warehouses/:id (Kiểm tra kho rỗng trước khi xóa)\n• Form modal sửa kho & popup xem sản phẩm đang lưu trong kho",
     "Dev Fullstack", "6h\n6h"),
    
    ("US3.1 & US3.2", "Thêm mới & Tra cứu Sản phẩm",
     "• Thiết kế bảng products & bảng inventory liên kết\n• API POST /products, GET /products (lọc search/category/brand, phân trang, JOIN inventory)\n• Màn hình ProductsPage với bộ lọc tìm kiếm đa tiêu chí",
     "Dev Fullstack", "5h\n8h\n10h"),
    
    ("US3.3, US3.4, US3.5", "Chỉnh sửa, Xóa & Xuất CSV Sản phẩm",
     "• API PUT /products/:id, DELETE /products/:id (xóa cascade inventory)\n• API GET /products/export xuất CSV có UTF-8 BOM (\\uFEFF)\n• Form modal cập nhật sản phẩm & nút Xuất CSV trên giao diện",
     "Dev Fullstack", "5h\n4h\n5h"),
    
    ("US4.1, US4.2, US4.3", "Quản lý Nhà cung cấp đối tác",
     "• Thiết kế bảng suppliers & API CRUD POST/GET/PUT/DELETE /suppliers\n• Màn hình SuppliersPage quản lý danh sách & thông tin đối tác NCC",
     "Dev Fullstack", "6h\n6h"),
    
    ("Sprint 1 Testing", "Đảm bảo chất lượng Sprint 1",
     "• Viết Unit Test cho Auth, Model Warehouse & Product\n• Test tích hợp giao diện & kiểm thử bộ lọc search sản phẩm",
     "QA / Tester", "12h")
]

sp1_end = add_sprint_section(ws, cur_row + 3, sprint1_title, sprint1_goal, sprint1_points, sprint1_data)


# --- SPRINT 2 ---
sprint2_title = "🔹 SPRINT 2: Vận hành Nghiệp vụ Kho (Nhập/Xuất, Điều chuyển & Kiểm kê kho)"
sprint2_goal = "Sprint Goal: Triển khai các tính năng giao dịch kho cốt lõi: Nhập/Xuất kho, Điều chuyển liên kho và Kiểm kê kho bãi kèm xuất báo cáo đối soát."
sprint2_points = "Tổng Points: 32 Story Points"

sprint2_data = [
    ("US5.1 & US5.2", "Nhập kho & Xuất kho / Đơn bán hàng",
     "• Thiết kế bảng inventory_transactions & sales_orders\n• API POST /inventory/import tăng tồn kho & ghi log giao dịch\n• API POST /inventory/export kiểm tra tồn kho & giảm số lượng\n• Màn hình InventoryPage với tab Nhập kho & Xuất kho",
     "Dev Fullstack", "6h\n8h\n10h"),
    
    ("US5.3 & US5.4", "Lịch sử Giao dịch & Cảnh báo tồn kho",
     "• API GET /inventory/transactions hỗ trợ lọc theo ngày, kho, loại nhập/xuất\n• Logic tự động trigger cảnh báo khi số lượng tồn kho <= threshold\n• Giao diện bảng lịch sử giao dịch & badge cảnh báo tồn kho thấp",
     "Dev Fullstack", "6h\n4h\n6h"),
    
    ("US6.1 & US6.2", "Khởi tạo & Quản lý Điều chuyển kho",
     "• Thiết kế bảng transfers & transfer_items\n• API POST /transfers tạo phiếu điều chuyển từ kho A đến kho B\n• API PUT /transfers/:id/status cập nhật trạng thái phiếu (pending -> completed)\n• Modal lập phiếu điều chuyển & màn hình xem danh sách điều chuyển",
     "Dev Fullstack", "6h\n6h\n8h"),
    
    ("US6.3 & US6.4", "Cân đối số dư Điều chuyển liên kho",
     "• Logic SQL Transaction tự động trừ kho xuất & cộng kho nhập khi hoàn tất phiếu\n• Xử lý Rollback an toàn khi hủy phiếu hoặc có lỗi trong quá trình điều chuyển",
     "Dev Backend", "8h"),
    
    ("US7.1 & US7.2", "Lập phiếu & Kiểm kê kho bãi",
     "• Thiết kế bảng audits & audit_items\n• API POST /inventory/audits sinh mã AUDIT<timestamp> & chèn danh sách kiểm đếm\n• Logic tính chênh lệch đại số (Actual - System) & tổng chênh lệch (|Actual - System|)\n• Form modal tạo phiếu kiểm kê trên UI",
     "Dev Fullstack", "6h\n6h\n8h"),
    
    ("US7.3 & US7.4", "Báo cáo Kiểm kê CSV & Xóa phiếu",
     "• API GET /inventory/audits/:id/export xuất CSV BOM định dạng tiếng Việt\n• API DELETE /inventory/audits/:id với CASCADE delete audit_items\n• Nút xem chi tiết, xuất CSV & xóa phiếu trên giao diện",
     "Dev Fullstack", "5h\n4h\n4h"),
    
    ("Sprint 2 Testing", "Đảm bảo chất lượng Sprint 2",
     "• Test kiểm thử Transaction SQL (tránh race condition khi nhập xuất kho)\n• Test kiểm kê chênh lệch & xuất file CSV đọc bằng Excel không lỗi font",
     "QA / Tester", "14h")
]

sp2_end = add_sprint_section(ws, sp1_end + 2, sprint2_title, sprint2_goal, sprint2_points, sprint2_data)


# --- SPRINT 3 ---
sprint3_title = "🔹 SPRINT 3: Dashboard Analytics, Báo cáo Thống kê, AI Assistant & QA"
sprint3_goal = "Sprint Goal: Hoàn thiện Dashboard tổng quan, các biểu đồ phân tích trực quan, Trợ lý AI tra cứu kho và kiểm thử tổng thể trước khi bàn giao."
sprint3_points = "Tổng Points: 20 Story Points"

sprint3_data = [
    ("US8.1 & US8.2", "Dashboard Analytics & Biểu đồ Thống kê",
     "• API GET /dashboard/stats tổng hợp KPI (Tổng kho, tổng SP, kho đầy, SP tồn thấp)\n• API GET /dashboard/charts thống kê dòng tiền nhập xuất theo tháng\n• Màn hình DashboardPage tích hợp Chart.js vẽ biểu đồ cột & biểu đồ tròn",
     "Dev Fullstack", "8h\n6h\n10h"),
    
    ("US8.3 & US8.4", "Báo cáo chi tiết & Xuất dữ liệu Thống kê",
     "• API GET /reports/summary tổng hợp xuất-nhập-tồn chi tiết từng kho\n• Màn hình ReportsPage hỗ trợ xem báo cáo & xuất dữ liệu ra CSV/Excel",
     "Dev Fullstack", "6h\n6h"),
    
    ("US9.1 & US9.2", "Trợ lý AI & Trung tâm Thông báo",
     "• Tích hợp API AI route (/ai/chat) hỗ trợ tra cứu tồn kho bằng ngôn ngữ tự nhiên\n• Xây dựng component NotificationsDropdown nhận thông báo cảnh báo kho\n• Widget Chatbot AI trên giao diện web app",
     "Dev Fullstack", "8h\n6h\n6h"),
    
    ("Sprint 3 Testing & Audit", "Test tổng thể & Tối ưu hiệu năng",
     "• Integration Testing toàn bộ hệ thống từ Auth -> Kho -> Báo cáo\n• Security Audit (xác thực token, rate-limiter API, SQL injection protection)\n• Performance Tuning & Đóng gói sản phẩm",
     "QA & Dev Team", "16h")
]

sp3_end = add_sprint_section(ws, sp2_end + 2, sprint3_title, sprint3_goal, sprint3_points, sprint3_data)


# ==========================================
# Column Width Adjustment
# ==========================================
column_widths = {
    'A': 22,
    'B': 45,
    'C': 70,
    'D': 25,
    'E': 18
}

for col_letter, width in column_widths.items():
    ws.column_dimensions[col_letter].width = width

wb.save("QL_Kho_Product_Sprint_Backlog.xlsx")
print("Successfully generated QL_Kho_Product_Sprint_Backlog.xlsx")
