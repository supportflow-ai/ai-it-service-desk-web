# Đánh giá độc lập: sửa hợp đồng mascot dùng `import.meta.env.BASE_URL`

Ngày: 2026-12-23  
Đối tượng: `src/shared/brand/SupportFlowMascot.tsx` và `summary.md`  
Reviewer: Codex gpt-6-luna, high

## Kết luận

Chấp thuận cách sửa tập trung. Ép kiểu cục bộ `(import.meta as ImportMeta & { readonly env: { readonly BASE_URL: string } })` chỉ bổ sung góc nhìn kiểu cho biểu thức tại chỗ gọi; nó không thêm declaration toàn cục, không dùng `any`, và không thay đổi cấu hình TypeScript. `BASE_URL` được khai báo là `string`, đúng với API biến môi trường Vite. Đây là kiểm tra kiểu tĩnh có chủ ý: cast không tự xác thực runtime, nhưng Vite cung cấp `import.meta.env` và thay `BASE_URL` khi transform mã ứng dụng.

Việc tạo URL bằng `${baseUrl}supportflow-mascot.svg` bảo toàn base path mà Vite thiết lập qua `base`; cấu hình `vite.config.ts` lấy giá trị từ `RELEASE_ASSET_BASE` hoặc `/`. Không đổi sang đường dẫn gốc `/...`, nên deploy có base URL CDN vẫn được hỗ trợ. Tác động của cast chỉ là cho phép contract typecheck độc lập nhìn thấy đúng thuộc tính cần thiết.

Không phát hiện thay đổi `any`, declaration toàn cục hoặc `tsconfig` trong fix được mô tả. Working tree có nhiều thay đổi không liên quan do công việc khác; đánh giá này không gán chúng cho fix.

## Kiểm chứng trong lượt review

- Node portable được gọi trực tiếp báo `v22.24.0`.
- `tsc --noEmit -p tests/contracts/tsconfig.json`: PASS.
- `tsc -b`: PASS.
- `tsc -p tsconfig.test.json --noEmit`: PASS.
- `npm run lint` (ESLint với `--max-warnings=0` và `arch:check`): PASS; architecture báo `PASS`.
- Vitest: lần chạy bộ test liên quan không trả kết quả trong cửa sổ quan sát và đã được dừng; lần thử giới hạn worker cũng chưa kết thúc khi ghi review. Do đó không xác nhận độc lập 31 test trong lượt này. `summary.md` ghi nhận lần chạy trước đó của năm tệp test liên quan là 5 file, 31 test PASS.

## Đánh giá evidence runtime/build

`summary.md` ghi nhận Vite dev transform với `base: '/sub/'` và production build với `RELEASE_ASSET_BASE=https://cdn.example.test/sha-1-1/`, trong đó bundle tạo URL CDN dự kiến. Cơ chế được mô tả phù hợp với cấu hình Vite và biểu thức trong component. Các kiểm tra runtime/build này là evidence có sẵn trong summary; tôi không lặp lại chúng trong lượt review.

## Phạm vi

Chỉ thêm ghi chú review này. Không sửa component, cấu hình, tests hoặc Git index/history.
