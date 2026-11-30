# Phân quyền TokenForge

- Khách: xem dữ liệu công khai, không ký giao dịch.
- Người dùng: ví MetaMask kết nối, thao tác token theo quy tắc ERC-20.
- Quản trị: ví đang kết nối trên đúng mạng, khớp owner() của TokenSale đã xác minh. Không có quyền khi dữ liệu RPC lỗi.
- /admin/ kiểm tra quyền trước khi hiển thị chức năng. Đây là điều kiện giao diện; bảo mật thực sự là onlyOwner trong hợp đồng. Dữ liệu Blockchain công khai.
- Chủ sở hữu mới nhận lời mời tại /app/ bằng acceptOwnership() (hai bước).

## Kịch bản kiểm tra thủ công (chưa chạy trên Sepolia)
1. Mở /admin/ khi chưa kết nối; không thấy chức năng điều hành.
2. Kết nối ví thường; không có mục quản trị; truy cập trực tiếp bị chặn.
3. Kết nối ví owner trên đúng mạng; xuất hiện mục quản trị.
4. Đổi ví, đổi mạng, ngắt kết nối; khóa giao diện điều hành và thoát nếu mất quyền.
5. Đề xuất owner mới; ví mới chấp nhận tại /app/; ví cũ mất quyền sau khi xác nhận lại.
6. RPC lỗi, hợp đồng thiếu hoặc sai địa chỉ: không cấp quyền quản trị.
7. Gọi hàm onlyOwner bằng ví thường: hợp đồng phải revert.
