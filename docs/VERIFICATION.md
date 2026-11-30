# Minh chứng kiểm thử cá nhân

## Tự động
- 8 trường hợp DappToken, 11 trường hợp TokenSale trong test/.
- CI chạy Ganache, compile, migrate, test, build; lưu log artifact nếu có.
- Không đánh dấu PASS khi chưa có log thực tế.

## Thủ công Sepolia
| Kịch bản | Kết quả kỳ vọng | Minh chứng cần thu |
|---|---|---|
| Kết nối ví thường | Không có menu admin | Ảnh UI |
| Truy cập trực tiếp /admin/ | Bị chặn | Ảnh UI |
| Kết nối owner | Hiện quản trị | Ảnh UI |
| Nạp kho hai bước | Kho tăng đúng lượng | Hai tx hash |
| Mua 0,001 ETH | Nhận 1 ISL nếu rate 1000 | Receipt |
| Transfer | Số dư thay đổi chính xác | Receipt |
| Approve và transferFrom | Hạn mức giảm | Receipt |
| Từ chối ký | Không ghi giao dịch | Ảnh thông báo |
| Sai mạng | Chặn ghi giao dịch | Ảnh UI |
| Lịch sử sau tải lại | Đọc lại event theo khối | Ảnh UI và hash |
| Nhật ký admin | Hiện sự kiện thực tế | Ảnh UI và hash |
| Tạm dừng / tiếp tục | Chặn / cho phép mua | Receipt |

Chỉ thử closeSale và chuyển owner trên Ganache hoặc một hợp đồng thử riêng nếu chưa có kế hoạch kết thúc đợt bán hiện tại. Không tự động thực hiện giao dịch quản trị trên production.

## Etherscan
Mở từng địa chỉ đã triển khai trên Sepolia → Contract → Verify and Publish. Sử dụng đúng mã nguồn thực tế đã compile trong Remix, compiler 0.8.24, optimizer và EVM theo metadata lúc deploy. Với TokenSale cần đúng phiên bản OpenZeppelin và constructor arguments. Không giả định metadata khớp cấu hình repo nếu chưa đối chiếu Remix. Chưa xác nhận trạng thái verified.

## Hiệu năng / SEO
Đo Lighthouse trên URL thực tế, desktop và mobile. Ghi ngày đo, môi trường, điểm, LCP, CLS, TBT. Không bịa điểm SEO. Trang /app/ và /admin/ có noindex.
