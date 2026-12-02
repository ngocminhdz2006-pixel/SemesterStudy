# My Learning Hub — Tổng hợp kiểm tra lần 2

> **Ngày kiểm tra:** 29/11/2026  
> **Phạm vi:** Giao diện và luồng User bằng tài khoản Student mẫu; đối chiếu một số thay đổi Admin ở lượt kiểm tra trước.  
> **Cách kiểm tra:** Chỉ đọc trang và điều hướng; không tạo, sửa hay xóa dữ liệu.  
> **Lưu ý:** Nội dung môn học còn mẫu được ghi nhận nhưng không xem là lỗi, vì Admin cần thời gian soạn dữ liệu thật.

## 1. Tóm tắt

Các thay đổi Admin chính ở lượt trước đã xuất hiện: có khu vực quản trị riêng, trang tổng quan Admin và giao diện nhập câu hỏi hàng loạt từ Excel/CSV. Ở lần này, mình đăng nhập bằng nút điền tài khoản Student mẫu và kiểm tra được Dashboard, Quiz, lịch, ghi chú, câu hỏi cá nhân và quyền truy cập trang Admin.

**Điểm tốt:** Student thấy khu vực học tập, không thấy các mục Admin trong menu; khi Student truy cập `/admin`, ứng dụng chuyển về `/dashboard`. Dashboard User hiện dữ liệu cá nhân mẫu như một lượt quiz, một sự kiện và một ghi chú.

**Ưu tiên cần xử lý:** Trang đăng nhập hiện cung cấp nút điền tài khoản mẫu, trong đó có cả Admin. Đây chỉ nên tồn tại trong môi trường phát triển/demo có kiểm soát, không được xuất hiện cùng tài khoản mẫu đang hoạt động trên production.

## 2. Các thay đổi đã xác minh

| Feedback trước đó | Kết quả lần 2 |
|---|---|
| Admin không cần Dashboard học tập | Đã có `/admin` với số liệu nội dung và tài khoản; `/dashboard` khi đăng nhập Admin chuyển về `/admin`. |
| Admin cần nhập nhiều câu hỏi nhanh | Có phần tải mẫu Excel, tải lên xem trước và kiểm tra lỗi từng dòng; câu hỏi nhập hàng loạt mặc định là nháp. Chưa thử upload file nên chưa xác nhận xử lý thực tế. |
| Tiptap từng hiện trạng thái tải | Khi tải trang, editor hiện “Đang khởi tạo”; sau khi tải xong, các nút định dạng và vùng nhập xuất hiện. Đây là trạng thái khởi tạo tạm thời trong lần xem, chưa tái hiện lỗi treo. |
| Cần rà soát User và phân quyền | Đăng nhập Student mẫu thành công; menu Student chỉ có các chức năng học tập. Truy cập `/admin` bằng phiên Student bị đưa về `/dashboard`. Đây là xác minh hành vi giao diện/điều hướng; chưa thay thế rà soát phân quyền API phía server. |
| Dữ liệu môn còn mẫu | Vẫn là dữ liệu mẫu; đây là phần nội dung sẽ được Admin bổ sung dần, không phải lỗi cần chặn triển khai tính năng. |

## 3. Vấn đề và hướng giải quyết

### P0 — Tài khoản mẫu có thể đăng nhập từ trang Login

**Đã quan sát:** Trang `/login` hiển thị “Tài khoản mẫu khởi tạo sẵn (seed)” cùng nút “Điền Student mẫu” và “Điền Admin mẫu”. Nút điền Student cho phép đăng nhập vào tài khoản Student mẫu. Tài khoản Admin mẫu cũng được cung cấp trên cùng trang.

**Rủi ro:** Nếu trang/tài khoản này được đưa lên môi trường production, người truy cập có thể thử đăng nhập bằng tài khoản mẫu, đặc biệt tài khoản Admin. Đây là rủi ro bảo mật cần giải quyết trước khi mở ứng dụng cho người dùng thật.

**Giải pháp:**

1. Chỉ hiển thị nút điền tài khoản mẫu trong môi trường development hoặc demo riêng, không render trong production.
2. Không seed mật khẩu/tài khoản Admin mẫu vào production; kiểm tra dữ liệu seed và cấu hình khởi tạo trước khi deploy.
3. Nếu cần demo công khai, dùng môi trường và dữ liệu riêng, quyền giới hạn, tài khoản có thể reset và không truy cập dữ liệu thật.
4. Kiểm tra bằng cách mở production build và xác nhận không thấy nút demo, không đăng nhập được bằng tài khoản mẫu.

### P1 — Nhập Excel mới được xác minh về mặt giao diện

**Đã quan sát:** Admin có thể tải mẫu Excel, chọn file và yêu cầu tải lên/xem trước. Phần mô tả hứa kiểm tra lỗi theo từng dòng, nhưng lần này chưa upload tệp.

**Giải pháp/việc cần xác minh:**

- Dùng bản mẫu trong môi trường test để kiểm tra cột bắt buộc, câu hỏi một/nhiều đáp án, môn/chương không hợp lệ, đáp án đúng bị thiếu, dòng trùng và file sai định dạng.
- Xác nhận preview khớp dữ liệu Excel và chỉ nhập sau khi Admin xác nhận.
- Xác nhận mọi câu hỏi mới ở trạng thái nháp; có thể duyệt/xuất bản sau.
- Báo lỗi theo số dòng và giữ các dòng hợp lệ để người quản trị không phải nhập lại toàn bộ.
- Không chạy thử trên dữ liệu thật nếu chưa có bản sao/môi trường thử.

### P1 — Mặc định xuất bản ở biểu mẫu nhập thủ công còn dễ gây nhầm

**Đã quan sát ở trang Admin lần trước và kiểm tra lại:** Trạng thái bài học mới mặc định `PUBLISHED`; checkbox xuất bản tài liệu và checkbox “Xuất bản ngay” ở biểu mẫu câu hỏi thủ công đang bật. Trong khi đó câu hỏi nhập hàng loạt mặc định là nháp.

**Giải pháp:**

- Thống nhất quy tắc: mọi nội dung mới mặc định là **Nháp**; Admin chủ động bấm “Xuất bản” sau khi rà soát.
- Làm rõ nhãn nút theo hành động: “Lưu nháp” và “Xuất bản”, tránh một nút lưu có trạng thái ẩn.
- Có xác nhận khi xuất bản và thông báo rõ nội dung sẽ hiển thị cho User.

### P1 — User thấy đề luyện tập 0 câu nhưng nút bắt đầu vẫn hiện

**Đã quan sát:** Trang Quiz hiển thị “Đã chọn 0 / 2 câu phù hợp” và nút “Bắt đầu luyện tập (0 câu)”. Accessibility tree không đánh dấu nút là disabled; mình không bấm để tránh tạo một lượt làm rỗng.

**Giải pháp:**

- Vô hiệu hóa nút khi chưa chọn ít nhất một câu hỏi.
- Hiển thị hướng dẫn ngay gần nút: “Chọn câu hỏi để bắt đầu”.
- Server vẫn phải từ chối attempt rỗng, kể cả khi client bị bỏ qua.
- Khi đổi môn hoặc bộ lọc, cập nhật số câu chọn và trạng thái nút ngay.

### P2 — Dashboard User có các chỉ số cần giải thích rõ hơn

**Đã quan sát:** Dashboard Student hiển thị `0/2` bài đã hoàn thành, `1` lượt làm bài, `1` sự kiện trong 7 ngày, `1/0` ở thẻ Ghi chú & Bookmark và điểm quiz trung bình `100%` cho MON-01. Dữ liệu tương ứng gồm một lượt làm quiz 5/5, một lịch cá nhân, một ghi chú và không có bookmark.

**Nhận xét:** Các giá trị có thể đúng theo dữ liệu hiện tại, nhưng `1/0` khó hiểu nếu nhãn không nói rõ thứ tự là ghi chú/bookmark. Điểm quiz 100% cùng tiến độ bài 0% cũng có thể làm User thắc mắc nếu chưa biết hai chỉ số độc lập.

**Giải pháp:**

- Đổi thẻ thành hai chỉ số có nhãn riêng: “Ghi chú: 1” và “Bookmark: 0”.
- Giải thích tiến độ bài học và điểm quiz được tính riêng; làm quiz không tự động đánh dấu bài đã hoàn thành (nếu đó là quy tắc sản phẩm).
- Làm rõ cách tính điểm trung bình: tính theo lượt làm gần nhất, mọi lượt hay điểm tốt nhất.
- Kiểm tra logic 7 ngày và múi giờ để sự kiện hiển thị nhất quán.

### P2 — Trang Login cần phân biệt môi trường demo và người dùng thật

**Đã quan sát:** Có liên kết đăng ký và nút điền tài khoản mẫu. Trang nói về đăng nhập nhưng không thấy giải thích cách User được cấp tài khoản.

**Giải pháp:**

- Chốt trước khi phát hành: đăng ký công khai, Admin mời, hay cấp tài khoản thủ công.
- Ẩn nút demo khỏi người dùng thật.
- Nếu chỉ người được mời mới dùng, bỏ lời mời đăng ký mở hoặc hiển thị hướng dẫn xin quyền truy cập.
- Thêm trạng thái lỗi đăng nhập rõ ràng nhưng không tiết lộ tài khoản nào tồn tại.

### P2 — Mobile mới chỉ quan sát được bố cục gọn, chưa đủ để kết luận hoàn chỉnh

**Đã quan sát:** Phiên User hiển thị nút mở menu thay cho sidebar và các thẻ xếp gọn theo chiều rộng cửa sổ hiện tại. Menu mở ra chỉ có mục học tập và đăng xuất.

**Chưa xác minh:** Chưa đo ở viewport điện thoại thực như 360–390 px; do đó chưa thể xác nhận không có tràn ngang hoặc bàn phím che form.

**Giải pháp kiểm tra:**

- Rà ở 360/390 px, tablet và desktop.
- Kiểm tra menu mở/đóng, thẻ môn, lịch tháng/tuần, form câu hỏi/ghi chú và thao tác quiz.
- Chú ý cuộn ngang, nút quá nhỏ, nội dung dài, ngày/giờ và bàn phím che trường nhập.

### P2 — Cảnh báo hydration có khả năng do tiện ích Chrome

**Đã quan sát:** Dev overlay báo React hydration mismatch với khác biệt thuộc tính `bis_skin_checked`, `data-gr-ext-installed` và dấu vết `gr-ext`. Đây là những thuộc tính được thêm vào DOM ở trình duyệt; giao diện vẫn render.

**Giải pháp xác minh:**

- Mở ứng dụng trong hồ sơ Chrome sạch hoặc tắt extension có thể chèn DOM.
- Nếu cảnh báo biến mất thì ghi nhận là do extension ở môi trường kiểm tra.
- Nếu vẫn còn trong môi trường sạch, kiểm tra render server/client, giá trị thời gian/ngẫu nhiên và nội dung thay đổi giữa hai lần render.
- Không bỏ qua cảnh báo trước production nếu nó còn tái hiện trong môi trường sạch.

### P3 — Nội dung môn học vẫn là placeholder

**Đã quan sát:** Tên và mô tả mẫu vẫn xuất hiện ở User; các môn 3–5 chưa có chương/bài. Đây là dữ liệu mẫu đã biết và có thể giữ trong quá trình phát triển.

**Giải pháp:**

- Thay dữ liệu mẫu bằng danh sách môn thực tế khi Admin sẵn sàng.
- Trong lúc biên soạn, phân biệt rõ nội dung mẫu/draft với nội dung chính thức; tránh để User hiểu nhầm placeholder là tài liệu thật.

## 4. Quyền truy cập User đã kiểm tra

- Menu User có: Tổng quan, 5 môn học, Quiz & Luyện tập, Câu hỏi cá nhân, Lịch học cá nhân, Ghi chú & Bookmark; không hiển thị menu Admin.
- Từ phiên Student, truy cập trực tiếp `/admin` được chuyển về `/dashboard`.
- User có một sự kiện lịch, một ghi chú và một lượt quiz mẫu; nội dung được hiển thị trong dashboard/trang cá nhân.
- Đây là xác minh điều hướng và giao diện. Chưa kiểm tra mọi API/server action hoặc khả năng đọc ID dữ liệu của User khác.

## 5. Trình tự sửa/kiểm tra đề xuất

1. **Trước production:** gỡ/giới hạn nút và tài khoản demo; kiểm tra seed Admin.
2. **Ngăn xuất bản nhầm:** đổi mặc định bài học, tài liệu, câu hỏi thủ công thành nháp.
3. **Hoàn thiện luyện tập:** khóa bắt đầu khi 0 câu; xác minh dữ liệu attempt ở server.
4. **Kiểm tra nhập Excel:** chạy bộ file hợp lệ/không hợp lệ trong môi trường test, xác nhận preview và lưu nháp.
5. **Rà số liệu User:** đổi `1/0` thành nhãn rõ và xác định cách tính điểm trung bình/tiến độ.
6. **Rà responsive:** kiểm tra các trang User ở viewport điện thoại và tablet.
7. **Làm rõ hydration warning:** xác minh trong Chrome sạch, rồi sửa nếu vẫn tái hiện.
8. **Sau cùng:** thay nội dung placeholder khi Admin chuẩn bị xong tài liệu thật.

## 6. Những giới hạn của lần kiểm tra

- Không tạo/nộp quiz mới và không lưu ghi chú/lịch/câu hỏi.
- Không upload mẫu Excel, nên chưa xác nhận parser, preview hoặc xử lý lỗi hoạt động thực tế.
- Không thử bằng hai tài khoản User khác nhau; chưa xác minh cách ly dữ liệu chéo qua API.
- Chưa hoàn tất kiểm tra ở kích thước điện thoại chuẩn.
- Việc kiểm tra đăng nhập dùng nút Student mẫu có sẵn trên trang Login; đây là lý do cần giới hạn hoặc gỡ nút/tài khoản mẫu trước production.

---

**Kết luận:** Phần User và tách Admin/User đã tiến triển tốt, và truy cập trang Admin từ User bị chặn ở mức điều hướng. Rủi ro rõ nhất trước khi phát hành là tài khoản mẫu (đặc biệt Admin) có thể được điền từ trang Login. Các việc tiếp theo có tác động cao là đặt nội dung mới ở trạng thái nháp, chặn lượt luyện tập 0 câu và kiểm tra thực tế luồng import Excel.
