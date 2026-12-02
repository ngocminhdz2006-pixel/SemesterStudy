# My Learning Hub — Hướng dẫn test chi tiết với AI

> **Ngày lập:** 01/12/2026  
> **Mục tiêu:** Hướng dẫn AI hoặc người kiểm thử chạy các luồng quan trọng, ghi lại bằng chứng và báo lỗi có thể tái hiện.  
> **Phạm vi:** Web app My Learning Hub, gồm khu vực Admin và User.  
> **Lưu ý:** Tài liệu này là hướng dẫn kiểm thử; các test case chưa được thực thi chỉ vì được viết ra.

## 1. Quy tắc an toàn khi dùng AI để test

1. Chỉ chạy test có thao tác ghi/xóa trên **local hoặc staging** được tạo riêng cho kiểm thử. Không chạy test phá hủy trên production.
2. Dùng tài khoản và dữ liệu giả lập. Không đưa mật khẩu thật, API key, dữ liệu cá nhân hoặc tài liệu riêng tư vào prompt của AI.
3. Trước khi chạy, yêu cầu AI liệt kê thao tác có thể tạo, sửa hoặc xóa dữ liệu. Chỉ cho phép thao tác trên môi trường test.
4. Mỗi lần test nên dùng tên có tiền tố dễ nhận biết, ví dụ `AI-TEST-2026-12-01`; ghi lại mã bản ghi để xóa/đối chiếu sau.
5. Không để AI tự chọn đáp án hoặc đánh giá nội dung học thuật thay người kiểm thử. Dùng đáp án giả đã biết trước.
6. Không cho AI thay đổi role, khóa/xóa tài khoản thật, xóa dữ liệu ngoài bộ test hoặc công bố học liệu thật.
7. Nếu AI gặp CAPTCHA, yêu cầu đăng nhập ngoài dự kiến, trang cảnh báo chứng chỉ, hoặc yêu cầu quyền hệ điều hành/trình duyệt, dừng lại và báo người dùng.
8. Nếu trạng thái sau thao tác không rõ, dừng và chụp lại hiện trạng thay vì thử lặp thao tác có thể tạo bản ghi trùng.

## 2. Vai trò kiểm thử và dữ liệu chuẩn bị

### Tài khoản

Chuẩn bị trong môi trường riêng:

- **Admin A:** tài khoản quản trị dùng để soạn/xuất bản học liệu.
- **User A:** tài khoản người học tạo dữ liệu cá nhân.
- **User B:** tài khoản người học thứ hai để kiểm tra quyền riêng tư.
- Không dùng tài khoản có dữ liệu học tập thật.

Nếu hệ thống chỉ có nút điền nhanh tài khoản seed trong Development, chỉ sử dụng trên local. Kiểm tra trạng thái production riêng bằng bản build/môi trường staging; không suy luận production từ trang Development.

### Dữ liệu học liệu thử

Tạo nội dung chỉ dành cho test, ví dụ:

- Môn: chọn một trong 5 môn đã có sẵn.
- Chương: `AI-TEST Chương quyền riêng tư`.
- Bài: `AI-TEST Bài nháp`.
- Câu hỏi: `AI-TEST-Q-001`.
- Quiz: `AI-TEST Quiz xuất bản`.
- Sự kiện lịch User A: `AI-TEST Lịch cá nhân`.
- Ghi chú User A: `AI-TEST Ghi chú riêng`.

Không dùng tên hoặc nội dung dễ nhầm với học liệu thật.

### Tệp kiểm thử

Chuẩn bị tệp không chứa dữ liệu thật:

- Một PDF nhỏ hợp lệ.
- Một hình PNG/JPG nhỏ.
- Một tệp định dạng không hỗ trợ (ví dụ ZIP) để kiểm tra từ chối.
- Một tệp vượt giới hạn chỉ khi đã rõ giới hạn của môi trường test và có thể tạo an toàn.
- Một bản sao mẫu Excel do ứng dụng cung cấp; không sửa template gốc.

## 3. Cách ghi kết quả

Với mỗi case, ghi một trong các trạng thái:

- **PASS:** đúng với kết quả mong đợi.
- **FAIL:** có thể tái hiện và kết quả khác mong đợi.
- **BLOCKED:** không chạy được do thiếu tài khoản, tệp, quyền, môi trường hoặc chức năng chưa có.
- **NOT RUN:** chưa chạy.

Ghi tối thiểu: ID case, ngày/giờ, môi trường, vai trò, URL, dữ liệu thử, bước tái hiện, kết quả thực tế, kết quả mong đợi, ảnh chụp/mã lỗi và mức độ ảnh hưởng. Che email/mật khẩu/token trong ảnh hoặc log.

## 4. Test case

### TC-AUTH-01 — Seed/demo login chỉ hoạt động trong Development

**Mục đích:** Xác nhận nút điền tài khoản mẫu không được đưa ra production.

**Môi trường:** Local Development và bản Production/Staging build riêng.

**Bước:**

1. Mở trang đăng nhập trên local Development.
2. Xác nhận nếu có nút điền mẫu thì trang ghi rõ đây là công cụ Development.
3. Mở trang đăng nhập trên production build/staging.
4. Tìm nút điền Student/Admin mẫu và thử đăng nhập bằng seed nếu tài khoản mẫu được biết.

**Kỳ vọng:**

- Công cụ điền mẫu chỉ có ở môi trường Development.
- Production không hiển thị nút demo và không có tài khoản Admin seed có thể đăng nhập.
- Không tiết lộ thông tin đăng nhập trong giao diện, HTML hoặc thông báo lỗi.

**Mức độ nếu lỗi:** P0 trước khi mở cho người dùng thật.

### TC-AUTH-02 — User không vào được trang Admin

**Mục đích:** Kiểm tra chặn truy cập theo vai trò.

**Bước:**

1. Đăng nhập User A.
2. Mở menu và xác nhận không có mục quản trị.
3. Nhập trực tiếp `/admin`, `/admin/content`, `/admin/questions` và `/admin/users` vào thanh địa chỉ.
4. Nếu nhóm có bộ kiểm thử API, thử yêu cầu đọc/ghi tài nguyên Admin bằng session User A.

**Kỳ vọng:**

- User không thấy menu Admin.
- Trang Admin chuyển hướng hoặc báo không có quyền.
- API/server action cũng từ chối; ẩn menu không được xem là đủ.
- Không trả về dữ liệu quản trị trong response lỗi.

**Ghi chú:** Ghi riêng kết quả điều hướng trình duyệt và kết quả kiểm tra API.

### TC-ROLE-01 — Thao tác quản lý vai trò/tài khoản

**Mục đích:** Kiểm tra đổi role và khóa tài khoản có ràng buộc an toàn.

**Chỉ chạy với:** tài khoản test có thể khôi phục.

**Bước:**

1. Admin đổi User A sang ADMIN.
2. Đăng nhập User A lại và xác nhận menu quyền thay đổi.
3. Đổi User A về USER.
4. Thử khóa tài khoản test, đăng nhập lại và kiểm tra thông báo.
5. Kiểm tra hệ thống không cho khóa hoặc hạ quyền Admin cuối cùng.

**Kỳ vọng:**

- Thay đổi role chỉ do Admin được phép thực hiện.
- Role mới có hiệu lực sau khi session được làm mới hoặc theo chính sách đã định.
- Tài khoản bị khóa không tiếp tục thao tác được.
- Luôn còn cách khôi phục quyền quản trị; không thể vô tình khóa toàn bộ Admin.

**Cảnh báo:** Không chạy trên Admin thật hoặc User có dữ liệu thật.

### TC-ADMIN-01 — Dashboard quản trị phản ánh đúng trạng thái học liệu

**Mục đích:** Kiểm tra thống kê Admin không trộn dữ liệu riêng tư của User.

**Bước:**

1. Đăng nhập Admin A, mở `/admin`.
2. Ghi số bài đã xuất bản, bản nháp, môn chưa có bài xuất bản, câu hỏi/quiz/tài khoản.
3. Đối chiếu với các bản ghi ở trang Quản trị nội dung, Ngân hàng & Quiz và Tài khoản.
4. Tạo một bản nháp test, tải lại dashboard, đối chiếu số liệu.
5. Xóa/ẩn bản nháp test theo chính sách môi trường test và đối chiếu lại.

**Kỳ vọng:**

- Các số tổng khớp dữ liệu quản trị.
- Dashboard Admin không hiển thị lịch, ghi chú hoặc điểm cá nhân của User.
- Trạng thái “chưa có nội dung”, “nháp” và “đã xuất bản” được phân biệt đúng.

### TC-CONTENT-01 — Tạo bài học nháp

**Mục đích:** Xác nhận bài mới không được xuất bản ngoài ý muốn.

**Bước:**

1. Đăng nhập Admin A, mở Quản trị nội dung và chọn môn test.
2. Tạo chương nếu cần với tên có tiền tố `AI-TEST`.
3. Mở form soạn bài; xác nhận trạng thái ban đầu là nháp.
4. Nhập tiêu đề, tóm tắt và nội dung thử ngắn.
5. Chọn **Lưu nháp**.
6. Mở trang môn/bài bằng User A.

**Kỳ vọng:**

- Editor tải xong, không treo vô thời hạn.
- Nút lưu không hoạt động khi editor chưa sẵn sàng.
- Bản nháp được lưu và nhìn thấy trong quản trị.
- User A không thấy bài nháp.
- Thông báo lưu thành công/thất bại rõ ràng; nội dung không mất khi lỗi.

### TC-CONTENT-02 — Xuất bản bài học có chủ đích

**Bước:**

1. Dùng bài nháp ở TC-CONTENT-01.
2. Chọn xuất bản và xác nhận nếu hệ thống yêu cầu.
3. Mở lại bằng User A.
4. Sửa nội dung sau đó và kiểm tra User thấy đúng phiên bản mới.

**Kỳ vọng:**

- Chỉ Admin có thể xuất bản.
- User chỉ thấy bài sau khi xuất bản.
- Trạng thái hiển thị nhất quán giữa Dashboard Admin, danh sách môn và trang bài.
- Nếu lưu/publish lỗi, trạng thái không chuyển sai.

### TC-FILE-01 — Upload và quyền tải tài liệu

**Mục đích:** Kiểm tra loại tệp, kích thước, gắn bài/môn và trạng thái phát hành.

**Bước:**

1. Admin upload PDF nhỏ hợp lệ, gắn vào bài test và để mặc định nháp.
2. Xác nhận tài liệu xuất hiện trong thư viện quản trị.
3. User A thử tải tài liệu khi còn nháp.
4. Admin xuất bản tài liệu; User A thử tải lại.
5. Thử upload ZIP/định dạng không hỗ trợ.
6. Nếu an toàn, thử tệp vượt giới hạn cấu hình.

**Kỳ vọng:**

- Tệp hợp lệ lưu được đúng quan hệ với môn/bài.
- User không tải được tài liệu nháp/không có quyền.
- User tải được sau khi xuất bản.
- Tệp không hợp lệ hoặc vượt giới hạn bị từ chối với thông báo cụ thể.
- Không để lộ đường dẫn bucket hoặc quyền truy cập rộng không cần thiết.

### TC-IMPORT-01 — Tải mẫu Excel/CSV

**Bước:**

1. Đăng nhập Admin A, mở Ngân hàng & Quiz.
2. Tải mẫu bằng liên kết “Tải mẫu Excel”.
3. Mở file trên máy kiểm thử, kiểm tra tên cột, sheet và hướng dẫn.

**Kỳ vọng:**

- File mở được, có đủ cột cần thiết và ví dụ rõ ràng.
- Mẫu chỉ là dữ liệu giả; không chứa tài khoản hoặc dữ liệu thật.
- Hệ thống có hướng dẫn cách điền đáp án một/nhiều lựa chọn, môn/chương, điểm và độ khó.

### TC-IMPORT-02 — Nhập Excel hợp lệ và xem trước

**Chuẩn bị file:** ít nhất 3 câu: một đáp án đúng, nhiều đáp án đúng, và câu có giải thích.

**Bước:**

1. Điền mã `AI-TEST-Q-001` đến `AI-TEST-Q-003`.
2. Gán môn/chương hợp lệ và chọn đáp án đúng đã biết.
3. Tải lên và xem trước; chưa xác nhận nhập nếu preview sai.
4. Xác nhận nhập.
5. Tìm các câu hỏi trong ngân hàng ở trạng thái nháp.

**Kỳ vọng:**

- Preview khớp từng nội dung và đáp án.
- Số câu nhập thành công bằng số dòng hợp lệ.
- Câu hỏi mới ở trạng thái nháp; User chưa nhìn thấy.
- Không tạo bản ghi trùng khi tải lại trang.

### TC-IMPORT-03 — Nhập Excel có lỗi theo dòng

**Chuẩn bị file test riêng:**

- Một dòng thiếu nội dung câu hỏi.
- Một dòng không có đáp án đúng.
- Một dòng có mã môn/chương không tồn tại.
- Một dòng khai báo loại câu hỏi không hỗ trợ.
- Một dòng trùng `question_code`.
- Một dòng hợp lệ xen giữa các dòng lỗi.

**Bước:**

1. Tải file và xem preview.
2. Ghi lại các số dòng và lỗi được báo.
3. Sửa một lỗi rồi tải lại file đã sửa.

**Kỳ vọng:**

- Mỗi lỗi chỉ đúng dòng và có hướng sửa cụ thể.
- Dòng hợp lệ không bị âm thầm bỏ qua.
- Không nhập các dòng lỗi khi chưa có xác nhận.
- Hành vi với nhập một phần/toàn bộ phải rõ ràng; không phát sinh bản ghi nhân đôi.

### TC-IMPORT-04 — File hỏng hoặc rủi ro

**Bước:**

1. Thử tệp rỗng, file đổi đuôi sai, file Excel hỏng, CSV encoding khác và tệp vượt giới hạn (trong staging).
2. Kiểm tra lỗi hiển thị và trạng thái danh sách câu hỏi sau thao tác.

**Kỳ vọng:**

- Hệ thống từ chối an toàn, không làm hỏng dữ liệu đã có.
- Không trả stack trace hoặc đường dẫn nội bộ cho người dùng.
- Có hướng dẫn tải lại/sửa file.

### TC-QUESTION-01 — Tạo câu hỏi thủ công ở trạng thái nháp

**Bước:**

1. Tạo một câu trắc nghiệm một đáp án với mã `AI-TEST-MANUAL-001`.
2. Chọn **Lưu nháp**.
3. Xác nhận User A không nhìn thấy câu hỏi trong quiz chính thức.
4. Admin xuất bản rồi xác nhận User A nhìn thấy được phép sử dụng.

**Kỳ vọng:**

- Trường bắt buộc và đáp án được kiểm tra.
- Lưu nháp không phát hành.
- Xuất bản là hành động riêng, có trạng thái rõ.
- Câu hỏi riêng tư của User không xuất hiện trong ngân hàng chính thức.

### TC-QUIZ-01 — Tạo Quiz và ngăn Quiz rỗng

**Bước:**

1. Admin tạo Quiz với tên `AI-TEST Quiz`, thời lượng hợp lệ và chọn câu hỏi đã xuất bản.
2. Thử lưu nháp; sau đó xuất bản.
3. Thử tạo Quiz không câu hỏi và thử đưa câu hỏi nháp vào Quiz xuất bản.
4. User A mở trang Quiz.

**Kỳ vọng:**

- Không cho xuất bản Quiz rỗng hoặc chứa câu hỏi nháp.
- Quiz nháp không hiện với User.
- Quiz xuất bản hiện đúng môn/thời lượng/chính sách xem đáp án.
- Nút luyện tập tự chọn bị khóa khi chưa chọn câu hỏi; hiện đúng số câu đã chọn.

### TC-QUIZ-02 — Làm bài, chấm điểm và xem lại

**Bước:**

1. User A bắt đầu Quiz test và trả lời các câu theo bộ đáp án đã chuẩn bị.
2. Kiểm tra từng câu, điều hướng giữa câu, nộp bài.
3. Mở lịch sử và trang xem lại.
4. Thử tải lại khi đang làm trong một lượt test khác.

**Kỳ vọng:**

- Điểm và số câu đúng khớp đáp án test.
- Lịch sử chỉ hiện với User A.
- Chính sách đáp án sau nộp được tuân thủ.
- Trạng thái bài đang làm/nộp lại sau lỗi kết nối có quy tắc rõ và không tạo bản ghi trùng.

### TC-QUIZ-03 — Snapshot không đổi sau khi sửa câu hỏi

**Bước:**

1. User A làm và nộp Quiz chứa `AI-TEST-Q-001`.
2. Admin sửa nội dung/đáp án nguồn của câu đó.
3. User A mở lại lượt cũ; đồng thời bắt đầu một lượt mới.

**Kỳ vọng:**

- Lượt cũ giữ nội dung, lựa chọn, đáp án chấm và điểm ở thời điểm làm.
- Lượt mới dùng phiên bản mới theo chính sách.
- Đáp án đúng không bị lộ trong client trước thời điểm quy định.

### TC-PRIVACY-01 — Tách dữ liệu User A và User B

**Bước:**

1. Đăng nhập User A; tạo sự kiện `AI-TEST-Lịch-A`, ghi chú `AI-TEST-Ghi-Chú-A`, bookmark và câu hỏi riêng.
2. Ghi lại ID/đường dẫn bản ghi nếu app cung cấp.
3. Đăng xuất, đăng nhập User B.
4. Kiểm tra Dashboard, Lịch, Ghi chú, Bookmark, Câu hỏi cá nhân, lịch sử Quiz.
5. Nếu có kiểm thử API, gửi yêu cầu đọc/cập nhật/xóa ID của User A trong session User B.
6. Trở lại User A xác nhận dữ liệu của A không bị thay đổi.

**Kỳ vọng:**

- User B không thấy dữ liệu của A.
- Truy cập trực tiếp ID/URL cũng bị từ chối ở server.
- Không thể sửa/xóa dữ liệu của A bằng cách thay ID trong request.

### TC-CALENDAR-01 — Tạo, sửa và xóa lịch cá nhân

**Bước:**

1. User A tạo lịch học trường một lần và một phiên tự học có thời gian bắt đầu/kết thúc.
2. Kiểm tra chế độ tháng, tuần, ngày và danh sách.
3. Sửa thời gian/loại sự kiện; kiểm tra Dashboard “7 ngày tới”.
4. Thử sự kiện cả ngày, thời gian kết thúc trước bắt đầu và múi giờ qua ngày.
5. Xóa sự kiện test nếu có thể khôi phục hoặc ở staging.

**Kỳ vọng:**

- Sự kiện hiện đúng ngày/giờ và bộ lọc.
- Lịch riêng chỉ thuộc User A.
- Form chặn thời gian không hợp lệ và báo rõ lỗi.
- Dashboard đếm đúng sự kiện trong 7 ngày theo múi giờ đã chọn.

### TC-NOTES-01 — Tạo và lọc ghi chú

**Bước:**

1. User A tạo ghi chú `AI-TEST-Ghi-Chú-A`, gắn môn và lưu.
2. Tải lại trang, lọc theo môn, tìm nội dung.
3. Sửa ghi chú rồi lưu.
4. Kiểm tra tên trợ năng của nút sửa/xóa bằng accessibility tree hoặc screen reader.
5. Xóa ghi chú test nếu môi trường cho phép và có thể khôi phục.

**Kỳ vọng:**

- Ghi chú lưu và lọc đúng.
- Tên nút thao tác đọc được, ví dụ “Sửa ghi chú”/“Xóa ghi chú”.
- Xóa có xác nhận phù hợp; không nhầm xóa bookmark hoặc nội dung chính thức.
- User B không thể đọc/sửa ghi chú của A.

### TC-MOBILE-01 — Responsive trên thiết bị di động

**Thiết bị:** điện thoại thật hoặc trình mô phỏng có viewport 360–390 px; thử thêm tablet.

**Bước:**

1. Mở Dashboard, danh sách môn, chi tiết bài, Quiz, Lịch, Ghi chú.
2. Mở/đóng menu; xoay màn hình nếu thiết bị hỗ trợ.
3. Mở form có bàn phím: đăng nhập, ghi chú, lịch, câu hỏi.
4. Với Admin, xem quản trị nội dung, editor Tiptap, biểu mẫu import và câu hỏi.
5. Thử chạm các nút và cuộn vùng lịch/biểu mẫu.

**Kỳ vọng:**

- Không có cuộn ngang không chủ ý.
- Nội dung dài không đè lên nút; nhãn và thông báo lỗi còn đọc được.
- Bàn phím không che trường đang nhập hoặc nút lưu.
- Lịch có chế độ danh sách/tuần dễ thao tác.
- Các vùng chạm đủ lớn và menu không bị kẹt mở.

### TC-ERROR-01 — Lỗi tải/lưu và khôi phục

**Chỉ chạy trên local/staging:**

1. Ngắt mạng trước khi tải danh sách; khôi phục mạng và thử lại.
2. Ngắt mạng sau khi nhập form nhưng trước khi lưu; kết nối lại.
3. Dùng dữ liệu sai định dạng và trường bắt buộc bị bỏ trống.
4. Thử gửi hai lần liên tiếp nếu giao diện có thể bị nhấn lặp.

**Kỳ vọng:**

- Có trạng thái đang tải, lỗi và thử lại.
- Nội dung form không bị mất ngoài dự kiến.
- Không tạo bản ghi trùng khi retry.
- Người dùng thấy thông báo dễ hiểu; log kỹ thuật không lộ thông tin nhạy cảm.

### TC-HYDRATION-01 — Xác minh cảnh báo React hydration

**Bước:**

1. Mở trang trong cửa sổ trình duyệt sạch hoặc tắt extension có thể chèn thuộc tính DOM.
2. Mở console/dev overlay và tải lại Dashboard, Admin, Lịch.
3. Ghi lại thông báo và thuộc tính trong diff nếu còn.

**Kỳ vọng:**

- Nếu cảnh báo biến mất trong hồ sơ sạch, ghi nhận do extension trong môi trường cũ.
- Nếu còn, lập issue cho render server/client; không bỏ qua trước production.
- Không có lỗi runtime làm mất nội dung hoặc chức năng trang.

## 5. Prompt mẫu giao cho AI kiểm thử

Thay các phần trong ngoặc vuông bằng thông tin môi trường test; không đưa mật khẩu thật vào prompt nếu không cần thiết.

```text
Bạn là người kiểm thử thủ công My Learning Hub.

Môi trường: [localhost/staging URL]
Vai trò hiện tại: [Admin A/User A/User B]
Test case cần chạy: [ID và tên test]
Dữ liệu test: [tên có tiền tố AI-TEST]

Quy tắc:
- Chỉ thao tác trên môi trường test đã nêu.
- Không mở production, không dùng dữ liệu thật.
- Trước mỗi thao tác tạo/sửa/xóa/upload/nộp bài, nêu rõ thao tác và dữ liệu sẽ thay đổi.
- Không xóa hoặc khóa tài khoản ngoài tài khoản test.
- Không xuất bản nội dung nếu test case không yêu cầu.
- Nếu trạng thái không rõ, dừng lại và báo; không lặp thao tác có thể tạo bản ghi trùng.
- Che mật khẩu, token và thông tin riêng tư trong báo cáo.

Thực hiện đúng các bước của test case. Sau mỗi bước, ghi kết quả thực tế và so với kỳ vọng. Không tự suy đoán PASS nếu không quan sát được bằng chứng.

Trả báo cáo theo mẫu:
ID / Trạng thái / Môi trường / Vai trò / Bước đã chạy /
Kết quả mong đợi / Kết quả thực tế / Bằng chứng / Lỗi tái hiện /
Mức độ ảnh hưởng / Điều kiện còn thiếu.
```

## 6. Mẫu báo cáo một lỗi

```text
ID test:
Trạng thái: FAIL
Môi trường và phiên bản:
Vai trò:
URL:
Dữ liệu test:
Các bước tái hiện:
Kết quả mong đợi:
Kết quả thực tế:
Tần suất tái hiện:
Ảnh chụp/log đã che thông tin nhạy cảm:
Mức độ ảnh hưởng: Blocker / Cao / Trung bình / Thấp
```

### Mức độ ảnh hưởng tham khảo

- **Blocker:** lộ dữ liệu giữa User, User có thể thực hiện quyền Admin, mất dữ liệu hoặc sai điểm nghiêm trọng.
- **Cao:** luồng chính không thể hoàn thành, import sai hàng loạt, publish nhầm hoặc không thể đăng nhập.
- **Trung bình:** một chức năng phụ lỗi nhưng có cách làm thay thế.
- **Thấp:** vấn đề trình bày, nhãn, trợ năng hoặc sai khác nhỏ không chặn sử dụng.

## 7. Dọn dữ liệu sau kiểm thử

1. Liệt kê các bản ghi `AI-TEST` đã tạo theo từng tài khoản.
2. Xác nhận các bản ghi đó thuộc môi trường test.
3. Xóa bằng giao diện hỗ trợ xóa/khôi phục của ứng dụng; không xóa trực tiếp database nếu chưa có quy trình backup.
4. Kiểm tra lại Dashboard, ngân hàng câu hỏi và lịch để xác nhận dữ liệu test đã được xử lý.
5. Không xóa bản ghi nếu chưa chắc chắn ID hoặc quyền sở hữu.

## 8. Danh sách test chưa được xác minh trong lần xem UI trước

- Upload và xử lý thật một file Excel/CSV hợp lệ hoặc lỗi.
- Upload/tải tài liệu thực tế qua Cloudflare R2 hoặc local fallback.
- Lưu bài học/câu hỏi/quizz, chuyển nháp sang xuất bản và kiểm tra User thấy nội dung.
- Làm quiz mới và kiểm tra snapshot sau khi Admin sửa câu hỏi nguồn.
- Kiểm tra cách ly dữ liệu giữa hai User ở API/server, không chỉ bằng điều hướng UI.
- Khóa/chuyển role tài khoản trong môi trường an toàn.
- Kiểm tra production build để chắc chắn seed helper/tài khoản demo bị giới hạn.
- Kiểm tra toàn diện trên điện thoại thật, bàn phím ảo và trình đọc màn hình.
- Kiểm tra lỗi mạng, retry, tệp quá kích thước và phục hồi sau lỗi.
- Xác minh hydration warning trong trình duyệt không có extension.

---

**Nguyên tắc hoàn tất:** Chỉ đánh dấu PASS khi có bằng chứng nhìn thấy được. Với test bị chặn bởi thiếu môi trường, file, tài khoản hoặc quyền, ghi BLOCKED kèm điều kiện cần bổ sung thay vì suy đoán kết quả.
