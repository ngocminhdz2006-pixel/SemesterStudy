# My Learning Hub — Báo cáo tổng thể dự án

> **Tài liệu tham chiếu:** Project Blueprint v1.1 và các quyết định đã chốt trong cuộc trò chuyện được dẫn.  
> **Ngày lập:** 28/11/2026  
> **Trạng thái:** Báo cáo tổng hợp; các thiết kế mức entity và roadmap dưới đây là định hướng, chưa phải đặc tả triển khai cuối cùng.

## 1. Tóm tắt điều hành

**My Learning Hub** là nền tảng web hỗ trợ học tập cá nhân với nội dung học thuật được quản trị tập trung. Admin (chủ dự án) duy trì danh mục **5 môn học cố định** và xuất bản tài liệu, bài học, câu hỏi cùng bài kiểm tra chính thức. Mỗi User sử dụng nội dung đó và tự quản lý lịch học, ghi chú, câu hỏi cá nhân, tiến độ và kết quả của mình.

Kiến trúc được chốt là **Next.js full-stack (Architecture A)**, dùng PostgreSQL và các dịch vụ managed. Blueprint v1.1 lựa chọn Vercel cho ứng dụng, Neon cho PostgreSQL và Cloudflare R2 cho tệp. Đây là một codebase có các module nghiệp vụ rõ ràng; chưa cần tách backend thành dịch vụ riêng.

## 2. Tầm nhìn, mục tiêu và phạm vi

### Tầm nhìn

Tạo một không gian học tập thống nhất để người học xem nội dung đã được Admin hệ thống hóa, luyện tập, lập lịch riêng và theo dõi việc học trong học kỳ.

### Mục tiêu

- Tổ chức nội dung theo 5 môn cố định, chương và bài học.
- Giữ tài liệu gốc để tham khảo/tải xuống, đồng thời trình bày nội dung bài học trực tiếp trên website.
- Cho phép làm quiz và bài luyện tập từ ngân hàng câu hỏi chính thức hoặc cá nhân.
- Cho từng User tự nhập lịch học trên trường và lập lịch học/ôn thi cá nhân.
- Lưu kết quả làm bài để xem lại và nhận biết chủ đề cần ôn.
- Bảo vệ ranh giới giữa nội dung dùng chung và dữ liệu riêng tư.

### Phạm vi sản phẩm

**Đã xác nhận:** nền tảng web; Admin quản lý tập trung 5 môn; User có khu vực học tập cá nhân; User tự nhập lịch của mình; nội dung chính thức do Admin đưa lên và User không sửa trực tiếp.

**Định hướng được Blueprint nêu:** cấu trúc dữ liệu có thể mở rộng cho học kỳ/người dùng mới. Số lượng môn được cố định ở trải nghiệm hiện tại; cách quản trị thay đổi danh mục qua các học kỳ chưa được đặc tả cuối cùng.

**Chưa cam kết:** ứng dụng di động riêng, nhập lịch tự động, tích hợp AI trong sản phẩm, thông báo ngoài website, thanh toán, chia sẻ giữa User hoặc nhập dữ liệu hàng loạt.

## 3. Vai trò và quyền hạn

| Vai trò | Trách nhiệm và quyền chính |
|---|---|
| **ADMIN** | Quản lý danh mục môn học cố định; tạo/sửa/xuất bản chương, bài, nội dung và tài liệu; quản lý ngân hàng câu hỏi và bài kiểm tra chính thức; quản lý tài khoản theo phạm vi được xác định. |
| **USER** | Xem nội dung chính thức; làm bài; tự nhập lịch; tạo ghi chú, câu hỏi và bộ đề cá nhân; quản lý bookmark, tiến độ và lịch sử của chính mình. |

Admin không mặc định được xem ghi chú, lịch hay dữ liệu học tập cá nhân. Quyền hỗ trợ tài khoản/khôi phục dữ liệu nếu cần phải được quyết định riêng. Ẩn nút trên giao diện không thay thế kiểm tra quyền ở server.

## 4. Quy tắc dữ liệu dùng chung và dữ liệu cá nhân

| Loại dữ liệu | Chủ sở hữu / người chỉnh sửa | Quyền User |
|---|---|---|
| 5 môn học, chương, bài | Admin | Xem |
| Lý thuyết và nội dung bài học | Admin | Xem |
| Tệp nguồn, tệp đính kèm | Admin tải lên/quản lý | Truy cập hoặc tải theo chính sách xuất bản |
| Câu hỏi và quiz chính thức | Admin | Làm bài, không sửa nguồn chính thức |
| Lịch học trường, lịch tự học, lịch thi cá nhân | Từng User | Chỉ chủ sở hữu xem/sửa |
| Ghi chú, bookmark | Từng User | Chỉ chủ sở hữu xem/sửa |
| Câu hỏi/bộ đề cá nhân | Từng User | Chỉ chủ sở hữu sử dụng/quản lý |
| Lượt làm bài, câu trả lời, tiến độ | Từng User | Chỉ chủ sở hữu xem |

User có thể **bổ sung dữ liệu của riêng mình**; phần bổ sung không làm thay đổi nội dung chính thức. Nếu về sau cần đề xuất nội dung cho Admin, đó là một luồng riêng chưa được chốt.

## 5. Các module chức năng

1. **Dashboard:** tóm tắt môn học, bài học/tiến độ, lượt làm gần đây và sự kiện sắp tới. Chỉ hiển thị những thông tin cá nhân thuộc tài khoản hiện tại.
2. **Danh mục môn học:** trình bày 5 môn cố định và đường dẫn vào nội dung.
3. **Quản trị nội dung học thuật:** Admin quản lý chương, bài, nội dung rich text và tệp đính kèm; có trạng thái nháp/xuất bản là hướng thiết kế cần xác nhận khi triển khai.
4. **Thư viện tài liệu:** metadata trong PostgreSQL, tệp trong R2; User chỉ truy cập tệp được phép.
5. **Question Bank:** tách rõ câu hỏi chính thức do Admin quản lý và câu hỏi cá nhân do từng User sở hữu.
6. **Quiz và Assessment:** quiz theo bài/chủ đề, bài luyện tập tổng hợp; chấm điểm và lưu lịch sử. Cấu hình thời gian, cách hiện đáp án và kiểu câu hỏi cần được chốt chi tiết.
7. **Lịch học cá nhân:** User nhập thủ công lịch trên trường, lịch thi, lịch tự học/ôn tập và sự kiện khác. FullCalendar hiển thị tháng/tuần/ngày theo lựa chọn giao diện.
8. **Ghi chú và bookmark:** nội dung cá nhân gắn tùy chọn với môn/chương/bài.
9. **Tiến độ học tập:** hoàn thành bài, kết quả quiz/test và lịch sử câu trả lời; gợi ý ôn tập bằng quy tắc đơn giản là hướng đề xuất, chưa phải yêu cầu thuật toán cụ thể.
10. **Nhắc nhở:** nhắc trong ứng dụng là khả năng dự kiến. Push/email hoặc nhắc khi trình duyệt đóng cần dịch vụ/cơ chế nền và chưa thuộc quyết định đã chốt.
11. **Quản trị tài khoản:** xác thực và vai trò ADMIN/USER; quy trình đăng ký, mời User, đặt lại mật khẩu và khóa tài khoản còn cần quyết định.

## 6. Luồng người dùng chính

### Admin xuất bản nội dung

1. Chọn một trong 5 môn → chương/bài.
2. Tải tài liệu gốc lên kho tệp và/hoặc soạn nội dung trực tiếp bằng trình biên tập.
3. Rà soát nội dung và câu hỏi liên quan.
4. Lưu/xuất bản để User có thể xem.

Blueprint trước đó nêu phương án có thể hỗ trợ biên soạn thủ công hoặc AI hỗ trợ, luôn qua rà soát Admin. AI không được xem là yêu cầu đã chốt cho sản phẩm.

### User học một bài

1. Đăng nhập và mở môn → chương → bài.
2. Đọc nội dung và tải tài liệu được phép.
3. Tạo ghi chú/bookmark cá nhân nếu cần.
4. Làm quiz, xem kết quả theo chính sách bài kiểm tra.
5. Lưu tiến độ và lịch sử vào không gian riêng.

### User lập lịch

1. Mở lịch và nhập thủ công buổi học trên trường.
2. Thêm lịch thi, phiên tự học/ôn tập hoặc sự kiện riêng.
3. Xem/lọc các loại sự kiện trên lịch cá nhân; chỉnh sửa chỉ ảnh hưởng dữ liệu của mình.

### User tạo bài luyện tập và làm bài

1. Chọn môn/chủ đề và chế độ bài.
2. Chọn câu hỏi chính thức, câu hỏi của mình hoặc kết hợp nếu tính năng được bật.
3. Bắt đầu làm; hệ thống tạo ảnh chụp (snapshot) câu hỏi và phiên bản đáp án được dùng.
4. Nộp bài, chấm theo snapshot, lưu điểm và câu trả lời.
5. Xem lại lượt làm cũ dù nội dung chính thức sau đó được chỉnh sửa.

## 7. Technology Stack chính thức — Blueprint v1.1

| Lớp | Công nghệ đã chọn | Vai trò |
|---|---|---|
| Web framework | **Next.js App Router** | Routing, rendering và ứng dụng full-stack |
| UI | **React, TypeScript** | Components và kiểu dữ liệu |
| Styling/components | **Tailwind CSS v4, shadcn/ui** | Giao diện và bộ thành phần UI |
| Server/backend | **Next.js server-side**: Server Components, Server Actions/Functions, Route Handlers | Đọc/ghi dữ liệu và xử lý nghiệp vụ; API dùng khi cần tích hợp |
| Authentication | **Better Auth** | Đăng nhập, session và nền tảng xác thực; phân quyền nghiệp vụ vẫn do ứng dụng kiểm tra |
| Database | **PostgreSQL** trên **Neon** | Dữ liệu quan hệ, giao dịch và lưu trữ chính |
| ORM/migrations | **Drizzle ORM** | Schema TypeScript, truy vấn và migrations |
| Validation/forms | **Zod, React Hook Form** | Kiểm tra dữ liệu phía server và hỗ trợ biểu mẫu |
| Rich text | **Tiptap** | Biên tập nội dung bài học |
| Calendar | **FullCalendar** | Hiển thị lịch cá nhân |
| Object storage | **Cloudflare R2** | Tài liệu và tệp đính kèm |
| Hosting/deployment | **Vercel** | Triển khai ứng dụng Next.js và liên kết GitHub |
| Source control | **GitHub** | Lưu mã nguồn, lịch sử và quy trình triển khai |

Đây là stack chính thức được chốt trong Blueprint v1.1. Thư viện/phương án phụ như dịch vụ email, xử lý nền, monitoring, kiểm thử tự động và CDN cụ thể chưa được chốt trong stack.

## 8. Kiến trúc hệ thống

```mermaid
flowchart TD
    B[Trình duyệt User / Admin] --> N[Ứng dụng Next.js trên Vercel]
    N --> UI[React UI: App Router, Tailwind, shadcn/ui]
    N --> S[Server Components / Server Actions / Route Handlers]
    S --> AUTH[Better Auth: xác thực và session]
    S --> VAL[Zod: kiểm tra dữ liệu]
    S --> DB[(Neon PostgreSQL qua Drizzle)]
    S --> OBJ[(Cloudflare R2: tài liệu và tệp)]
    GH[GitHub] -->|quy trình triển khai| N
```

Ứng dụng dùng một codebase Next.js, chia module theo nghiệp vụ. Server là ranh giới tin cậy: xác thực người dùng, kiểm tra vai trò/quyền sở hữu, xác thực input, rồi mới thao tác PostgreSQL hoặc R2. Không cấp quyền ghi tùy ý từ trình duyệt trực tiếp vào cơ sở dữ liệu/kho tệp. Tệp riêng hoặc chưa công bố cần được cấp quyền truy cập có kiểm soát; cơ chế URL ký và thời hạn truy cập là chi tiết triển khai cần chọn.

## 9. Các entity dữ liệu khái niệm

Danh sách dưới đây định hướng miền dữ liệu, không phải schema cuối cùng. Tên và cách tách bảng có thể thay đổi khi thiết kế chi tiết.

### Xác thực và người dùng

- `User`, `Session`, `Account`, `Verification` (theo cấu hình Better Auth), hồ sơ/role nếu cần.

### Nội dung học thuật dùng chung

- `Subject`, `Chapter`, `Lesson`, `LessonContent` (nội dung Tiptap/JSON), `Attachment`/`SourceMaterial`, `OfficialQuestion`, `QuestionOption`, `OfficialQuiz`/`Assessment`, bảng liên kết câu hỏi.

### Dữ liệu cá nhân

- `PersonalScheduleEvent`, `StudyNote`, `Bookmark`, `PersonalQuestion`, `PersonalQuestionOption`, `PersonalQuizSet`, bảng liên kết câu hỏi riêng.

### Lượt làm và tiến độ

- `AssessmentAttempt`, `AttemptQuestionSnapshot`, `AttemptAnswer`, `LessonProgress`; `LearningProgress` có thể là dữ liệu tổng hợp hoặc được tính khi truy vấn.

### Nhắc nhở (nếu triển khai)

- `Notification`, `NotificationPreference` và cấu hình lịch chạy tương ứng.

### Quan hệ và ràng buộc quan trọng

- Một môn có nhiều chương; một chương có nhiều bài; bài có thể có tệp đính kèm.
- Mọi bản ghi cá nhân cần chủ sở hữu `user_id`; dữ liệu chỉ được truy xuất theo người dùng đã xác thực.
- Câu hỏi chính thức và cá nhân phải phân biệt nguồn/chủ sở hữu rõ ràng.
- Tệp nằm trong R2; PostgreSQL chỉ giữ metadata, object key và quan hệ nghiệp vụ.
- Danh mục 5 môn do Admin quản trị; không cho User tự sửa nội dung chung.

## 10. Thiết kế snapshot bài đánh giá

Snapshot là yêu cầu thiết kế quan trọng để bảo toàn lịch sử. Khi tạo lượt làm bài, lưu bản sao đủ để tái dựng chính xác câu hỏi tại thời điểm bắt đầu/đưa câu hỏi vào lượt làm:

- Nội dung câu hỏi, loại câu hỏi, thứ tự và điểm số.
- Nội dung các lựa chọn và thứ tự lựa chọn.
- Đáp án đúng/logic chấm tại thời điểm làm bài, lưu ở server và không gửi lộ cho client trước thời điểm phù hợp.
- Giải thích/metadata cần thiết để xem lại theo chính sách kết quả.
- Tham chiếu nguồn gốc (official/personal, ID gốc, phiên bản nếu có) chỉ nhằm truy vết; snapshot là nguồn chuẩn để chấm và xem lượt cũ.
- Câu trả lời người học, thời điểm bắt đầu/nộp, điểm và trạng thái lượt làm.

Việc chỉnh sửa câu hỏi sau này không làm đổi điểm hoặc nội dung lượt làm đã lưu. Cần quyết định thêm liệu snapshot được chụp toàn bộ khi bắt đầu hay từng câu khi được phục vụ, cũng như thời hạn lưu và chính sách xóa tài khoản.

## 11. Bảo mật và quyền riêng tư

- Xác thực bằng session; kiểm tra role và quyền sở hữu ở server trên **mọi** thao tác đọc/ghi cá nhân.
- Phân tách quyền `ADMIN` và `USER`; chỉ Admin được sửa nội dung học thuật chính thức.
- Mặc định Admin không có quyền đọc dữ liệu riêng tư của User ngoài phần tối thiểu phục vụ quản trị tài khoản đã được chốt.
- Dùng Zod hoặc kiểm tra tương đương ở server; không tin dữ liệu form/client.
- Bảo vệ session/cookie và secrets; không đưa khóa database/R2 vào client hoặc GitHub.
- Kiểm soát upload: giới hạn loại/kích thước, tên lưu trữ an toàn, kiểm tra quyền tải xuống và tránh phục vụ tệp chưa công bố công khai.
- Tránh lộ đáp án đúng trước khi nộp; chấm điểm và snapshot ở server.
- Có kế hoạch backup/restore PostgreSQL và tệp R2; quy trình, tần suất, thời hạn lưu cần xác nhận.
- Ghi log sự kiện quản trị phù hợp nhưng không ghi nội dung riêng tư không cần thiết.
- Xác định quy trình xóa/tải dữ liệu cá nhân và xử lý tài khoản trước khi mở rộng người dùng.

## 12. Triển khai và vận hành

1. Mã nguồn và thay đổi được quản lý trên GitHub.
2. Vercel kết nối repository để triển khai ứng dụng Next.js; nên có môi trường xem trước và môi trường production tách biệt.
3. Neon cung cấp PostgreSQL managed; quản lý migration Drizzle có kiểm soát trước khi phát hành.
4. Cloudflare R2 lưu tài liệu; cấu hình bucket, quyền và secrets ở môi trường server.
5. Secrets theo từng môi trường; không commit tệp bí mật.
6. Thiết lập backup/khôi phục, theo dõi lỗi và kiểm tra vận hành trước khi dùng dữ liệu thật.

Các môi trường preview/staging/production, tên miền, ngân sách, backup, logging/monitoring và chính sách retention là đề xuất vận hành, chưa phải cấu hình đã quyết định.

## 13. Yêu cầu phi chức năng

| Tiêu chí | Định hướng yêu cầu |
|---|---|
| Dễ sử dụng | Luồng xem bài, làm quiz và nhập lịch ngắn gọn, nhất quán |
| Responsive | Sử dụng được trên desktop, tablet và mobile web |
| Hiệu năng | Trang nội dung và dashboard tải phù hợp; tránh truy vấn dư thừa và tải tệp lớn không cần thiết |
| Bảo mật | Phân quyền server-side, bảo vệ session, input và tệp |
| Toàn vẹn dữ liệu | Điểm, câu trả lời, quyền sở hữu và quan hệ dữ liệu nhất quán |
| Khả năng bảo trì | Module rõ ràng, schema/migration có kiểm soát, kiểu dữ liệu thống nhất |
| Mở rộng | Có thể thêm người dùng và kỳ học mà không làm lẫn dữ liệu |
| Khôi phục | Có phương án backup/restore cho PostgreSQL và object storage |

Ngưỡng đo cụ thể (thời gian phản hồi, uptime, dung lượng tối đa, RPO/RTO) chưa được yêu cầu/chốt.

## 14. Roadmap theo giai đoạn

Roadmap dưới đây là đề xuất sắp xếp triển khai theo phụ thuộc; phạm vi/ưu tiên có thể điều chỉnh.

1. **Nền tảng và tài khoản:** khởi tạo Next.js/TypeScript/Tailwind, Neon + Drizzle, Better Auth, role và dữ liệu seed 5 môn.
2. **Nội dung học thuật:** Admin quản lý chương/bài, editor Tiptap, tệp R2, trang User đọc nội dung.
3. **Câu hỏi và đánh giá:** ngân hàng câu hỏi chính thức/cá nhân, quiz/test, chấm điểm và snapshot lượt làm.
4. **Không gian cá nhân:** nhập lịch thủ công, lịch FullCalendar, ghi chú, bookmark và tiến độ bài.
5. **Dashboard và hoàn thiện:** tổng hợp kết quả, lọc/tra cứu, trải nghiệm responsive, phân quyền và xử lý lỗi.
6. **Vận hành/mở rộng:** backup/restore, monitoring; sau đó cân nhắc thông báo nền, nhiều học kỳ hoặc chức năng nâng cao nếu được xác nhận.

## 15. Rủi ro và cách xử lý

| Rủi ro | Hướng giảm thiểu |
|---|---|
| Rò dữ liệu lịch/ghi chú giữa User | Ràng buộc `user_id`, kiểm tra quyền sở hữu tại server và rà soát mọi truy vấn |
| Thay đổi câu hỏi làm sai lịch sử | Chấm và xem lại từ snapshot bất biến của lượt làm |
| Lộ tài liệu hoặc đáp án | Phân loại công khai/riêng tư, kiểm soát truy cập tệp và không gửi đáp án sớm |
| Phạm vi phình to (nhắc nền, AI, analytics nâng cao) | Hoàn thành luồng cốt lõi trước; đưa phần chưa chốt vào quyết định sau |
| Phụ thuộc nhà cung cấp managed | Giữ logic nghiệp vụ trong ứng dụng và dùng PostgreSQL/R2 theo giao diện có thể thay thế; xem xét chi phí/giới hạn trước khi phát hành |
| Mất dữ liệu | Thiết kế backup/restore và kiểm tra khôi phục, không chỉ bật backup trên lý thuyết |
| Nội dung sai hoặc chưa duyệt | Quy trình Admin rà soát trước khi xuất bản; nội dung do AI hỗ trợ (nếu có) vẫn là bản nháp |

## 16. Quyết định đã xác nhận và vấn đề còn mở

### Đã xác nhận

- Tên dự án: **My Learning Hub**.
- Mô hình sản phẩm: Admin quản lý nội dung học thuật dùng chung; User quản lý phần học tập riêng.
- Admin duy trì 5 môn học cố định; tài liệu, câu hỏi và nội dung chính thức do Admin đưa lên.
- User không chỉnh sửa nội dung chính thức, nhưng có thể tạo/bổ sung dữ liệu cá nhân.
- Lịch học mỗi người khác nhau và User tự nhập thủ công.
- Chọn **Architecture A — Next.js full-stack**.
- Chọn **PostgreSQL** và triển khai bằng **managed services**.
- Blueprint v1.1 chốt stack: Next.js App Router, React, TypeScript, Tailwind CSS v4, shadcn/ui, Next.js server-side, Better Auth, PostgreSQL, Drizzle ORM, Zod, React Hook Form, Tiptap, FullCalendar, Vercel, Neon, Cloudflare R2, GitHub.
- Lượt làm bài cần lưu snapshot câu hỏi để kết quả cũ ổn định khi câu hỏi nguồn được sửa.

### Còn mở — không tự giả định

- Danh tính/luồng tạo User: đăng ký mở, Admin mời, hay cấp tài khoản riêng; có xác minh email hay không.
- 5 môn cụ thể, mã/tên môn, học kỳ hiện tại và cách chuyển danh mục khi sang kỳ mới.
- Quy tắc publish, versioning, lưu trữ/ẩn nội dung cũ và rollback.
- Định dạng upload, giới hạn dung lượng, quét tệp, quyền download và chính sách lưu/xóa tài liệu.
- Các kiểu câu hỏi, cấu hình đề, timer, randomization, cách hiện lời giải và chấm câu tự luận.
- Quy tắc khi một bài luyện tập kết hợp câu hỏi chính thức với câu hỏi cá nhân.
- Admin có cần hỗ trợ xem/sửa dữ liệu User theo yêu cầu hay không.
- Nhắc nhở chỉ trong website hay cần email/push khi đóng trình duyệt.
- Có cần AI hỗ trợ biên soạn trong quy trình ngoài hệ thống hay tích hợp trực tiếp vào sản phẩm.
- Chính sách backup, retention/xóa dữ liệu, ngân sách, domain, ngưỡng hiệu năng và monitoring.
- Có cần import lịch/tài liệu/câu hỏi từ file hay mọi dữ liệu nhập qua giao diện.

## 17. Các bước tiếp theo

1. Xác nhận danh sách 5 môn và quy tắc kỳ học.
2. Chốt luồng cấp tài khoản, chính sách nội dung xuất bản và cách User truy cập tài liệu.
3. Chốt MVP: ưu tiên nội dung, làm bài, lịch nhập tay, ghi chú và tiến độ ở mức nào.
4. Thiết kế schema Drizzle chi tiết, gồm ownership, liên kết câu hỏi và snapshot.
5. Phác thảo sitemap/wireframe và quy tắc quyền cho từng thao tác.
6. Tạo repository, môi trường managed và quy trình migration/deploy sau khi các quyết định nền tảng hoàn tất.

---

**Ghi chú về độ chắc chắn:** Phần “đã xác nhận” phản ánh trực tiếp các lựa chọn trong cuộc trò chuyện và Blueprint v1.1. Các entity, luồng, yêu cầu vận hành và roadmap là bản tổng hợp/định hướng để biến Blueprint thành kế hoạch thực hiện; chỗ nào chưa được người dùng chốt đã được ghi là đề xuất hoặc vấn đề mở.
