# My Learning Hub (SemesterStudy)

Nền tảng học tập cá nhân và quản trị học liệu nội bộ dành cho học kỳ với **5 môn học cố định**, phân quyền rõ ràng giữa **Quản trị viên (`ADMIN`)** và **Người học (`USER`)**, hỗ trợ đọc bài giảng đa định dạng, ghi chú ngay cạnh nội dung, xem trước tài liệu tham khảo và luyện tập/thi trắc nghiệm với snapshot bất biến.

---

## Công nghệ sử dụng

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4
- **Cơ sở dữ liệu & ORM:** Drizzle ORM + PostgreSQL (`pg` / Neon serverless). Ở môi trường local, nếu để trống `DATABASE_URL`, ứng dụng tự động dùng **PGlite** nhúng tại `./data/pglite`
- **Xác thực & Phân quyền:** Better Auth (`ADMIN` / `USER`)
- **Trình soạn thảo & Xử lý tệp:**
  - Tiptap (`@tiptap/react`, `@tiptap/starter-kit`) cho biên soạn nội dung bài học
  - `unpdf` (PDF), `mammoth` (DOCX), `marked` (Markdown) để trích xuất văn bản bài học vào bản Nháp
  - `exceljs` để nhập/xuất ngân hàng câu hỏi qua Excel
- **Lưu trữ tệp đính kèm:** Cloudflare R2 (`@aws-sdk/client-s3`) hoặc lưu cục bộ an toàn tại `./data/uploads` khi chưa cấu hình R2
- **Lịch học cá nhân:** FullCalendar (`@fullcalendar/react`)
- **Kiểm thử:** Vitest (`vitest run`)

---

## Tính năng chính

### Dành cho Người học (`USER`)
- **Danh mục 5 môn học cố định (`/subjects`, `/subjects/[id]`):** Theo dõi tiến độ bài học theo từng chương, đánh dấu hoàn thành và bookmark.
- **Không gian học tập trong bài (`/lessons/[id]`):**
  - Đọc nội dung bài giảng Rich Text (Tiptap) hoặc xem **PDF gốc nhúng trực tiếp** giữ nguyên bố cục slide/công thức.
  - Khung **Ghi chú cá nhân** riêng tư đặt ở thanh bên phải (sticky trên desktop, nút/tab mở nhanh trên mobile) kèm hộp thoại xem chi tiết kích thước lớn.
  - Xem **Tài liệu tham khảo** (chính thức từ môn/bài và tài liệu cá nhân tự tải lên), hỗ trợ **Xem trước** trực tiếp (PDF, ảnh, DOCX, TXT, MD) hoặc tải về an toàn qua endpoint kiểm tra quyền.
  - Tự tạo câu hỏi ôn tập cá nhân ngay dưới nội dung bài học và chuyển nhanh sang trang làm quiz.
- **Luyện tập & Kiểm tra (`/lessons/[id]/quiz`, `/quizzes`, `/attempts/[id]`):**
  - Tại từng bài học, hỗ trợ 3 chế độ luyện tập: **Câu hỏi có sẵn**, **Câu hỏi của chính mình tạo**, và **Tất cả**.
  - Lưu **snapshot bất biến** của đề thi, phương án, điểm số và đáp án tại thời điểm làm bài; chỉnh sửa câu hỏi gốc sau đó không làm sai lệch lịch sử lượt làm cũ.
- **Không gian cá nhân:** Quản lý câu hỏi cá nhân (`/personal-questions`), lịch học FullCalendar (`/schedule`), tổng hợp ghi chú & bookmark (`/notes`).

### Dành cho Quản trị viên (`ADMIN`)
- **Quản trị nội dung (`/admin/content`):**
  - Cập nhật thông tin 5 môn học, tạo/sửa/xuất bản hoặc ẩn chương và bài học.
  - **Nhập nội dung từ tệp (`.pdf`, `.docx`, `.md`, `.txt`):** Tự động nối dòng bị ngắt, giữ cấu trúc tiêu đề/danh sách và đưa vào Tiptap ở trạng thái **Nháp** để rà soát trước khi xuất bản; tùy chọn lưu tệp gốc vào thư viện (Nháp).
  - **Nhúng PDF gốc làm nội dung chính:** Chọn tệp PDF đã tải lên của môn học để hiển thị trực tiếp cho học viên (chỉ hiển thị với `USER` khi cả bài học và tệp PDF đều đã xuất bản).
- **Ngân hàng câu hỏi & Quiz (`/admin/questions`):** Quản lý câu hỏi theo môn/chương/bài, tải file Excel mẫu, import hàng loạt (preview -> commit), tạo quiz chính thức và xuất bản hàng loạt.
- **Quản trị tài khoản (`/admin/users`):** Quản lý người dùng và vai trò hệ thống.

---

## Cài đặt & Chạy Local

### 1. Yêu cầu môi trường
- Node.js (khuyến nghị bản LTS >= 20)
- `npm`

### 2. Cài đặt phụ thuộc
```bash
npm install
```

### 3. Cấu hình biến môi trường
Tạo tệp `.env` từ mẫu `.env.example`:

```bash
cp .env.example .env
```

Trong môi trường phát triển cục bộ:
- Để trống `DATABASE_URL` để ứng dụng tự tạo và chạy PGlite tại `./data/pglite`.
- Để trống các biến `R2_*` để lưu tệp đính kèm cục bộ tại `./data/uploads`.

### 4. Khởi tạo dữ liệu mẫu (tùy chọn)
```bash
npm run db:seed
```

Tài khoản mẫu mặc định (cấu hình trong `.env.example`, chỉ dùng cho môi trường dev):
- **Admin:** `admin@learninghub.local` / `Admin123456!`
- **User:** `student@learninghub.local` / `Student123456!`

### 5. Chạy ứng dụng
```bash
npm run dev
```

Truy cập ứng dụng tại [http://localhost:3000](http://localhost:3000).

---

## Các lệnh hữu ích

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Khởi động server phát triển Next.js (Turbopack) |
| `npm run build` | Build bản production |
| `npm run start` | Chạy bản build production |
| `npm run typecheck` | Kiểm tra kiểu TypeScript (`tsc --noEmit`) |
| `npm run lint` | Kiểm tra mã nguồn với ESLint / Next lint |
| `npm test` | Chạy toàn bộ unit test với Vitest (`vitest run`) |
| `npm run db:generate` | Sinh migration Drizzle |
| `npm run db:migrate` | Chạy migration Drizzle |
| `npm run db:push` | Đồng bộ schema Drizzle trực tiếp lên database |
| `npm run db:seed` | Nạp dữ liệu mẫu ban đầu |

---

## Cấu trúc thư mục

```text
src/
├── app/            # Các route trang & API (App Router)
├── components/     # Giao diện client & UI dùng chung
├── db/             # Schema Drizzle, kết nối DB (pg/PGlite) & seed dữ liệu
├── lib/            # Auth, validation (Zod), lưu trữ tệp, import Excel/PDF/DOCX
├── services/       # Nghiệp vụ dashboard, admin overview, quiz snapshot
└── tests/          # Unit test (Vitest + PGlite in-memory)
```
