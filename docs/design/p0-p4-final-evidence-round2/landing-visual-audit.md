# Đối chiếu trực quan Landing — R2

## Cách chụp và giới hạn nguồn

Ảnh được chụp bằng Chromium headless/Playwright trên bản `dist` sau build, mạng ngoài bị chặn, với viewport desktop `1440×900` và mobile `360×800`; bốn ảnh đều là screenshot toàn trang, không phải ảnh crop. Đây là fixture FE, không gọi backend thật. Ảnh và DOM số đo nằm cùng thư mục evidence R2.

Lượt quét ban đầu trong workspace không thấy `sf-home-v2-931c.html`. Sau đó coordinator cung cấp bản gốc ở `C:\Users\ducan\AppData\Roaming\orca\chat-scratch\ecbca942645ba4a365073aeb64ba7071\sf-home-v2-931c.html`; tôi đã đọc trực tiếp tệp đó và render bằng Chromium. Tệp có 22,450 bytes / 90 dòng, vẫn nằm ngoài repo và không được sao chép hay sửa; chỉ ảnh/DOM metrics được lưu làm evidence R2. `docs/design/baseline-before-d89bcabc/prototypes.txt` ghi tên, kích thước và SHA-256 khớp với file được cung cấp. CSS nằm ở dòng 1–14, Hero SVG dòng 15–50, workflow dòng 51–52, FAQ dòng 53, CTA dòng 54, demo script dòng 55–89. Ảnh baseline `home-360-light.png` vẫn là tư liệu bổ sung, không phải nguồn duy nhất nữa.

Có thể đối chiếu với pack Komorebi đang có: ZIP chứa 24 mục, thư mục giải nén có 24 mục, tên và SHA-256 nội bộ khớp nhau. Pack có `AtelierHero.tsx`, ảnh `komorebi-atelier-hero.webp`, token pigment, layout bento, và CSS section/card; không có bộ illustration riêng cho từng section dưới Hero. Landing hiện dùng `SupportFlowMascot` và SVG Futami ở Hero, nhưng phần dưới chỉ có icon UI, typography, dividers và surface/card.

## Ảnh thực tế

### Desktop — light

![Landing toàn trang desktop sáng](landing-1440-light.png)

### Desktop — dark

![Landing toàn trang desktop tối](landing-1440-dark.png)

### Mobile — light

![Landing toàn trang mobile sáng](landing-360-light.png)

### Mobile — dark

![Landing toàn trang mobile tối](landing-360-dark.png)

### Bản gốc trực tiếp — desktop light

![sf-home-v2-931c toàn trang desktop sáng](original-1440-light.png)

### Bản gốc trực tiếp — mobile light

![sf-home-v2-931c toàn trang mobile sáng](original-360-light.png)

### Baseline cũ còn lưu — hero mobile sáng

![Baseline cũ ở viewport 360 px](../baseline-before-d89bcabc/screenshots/home-360-light.png)

Ảnh baseline cũ có xanh dương nổi bật, CTA đen và preview chứa mã ticket mẫu. Bản HTML gốc được render trực tiếp có hero Futami dạng inline SVG lớn, cảnh cây/cuốn sách, phong bì, máy bay giấy, nắng vàng; dưới Hero là 3 step SVG nhiều màu và một demo tương tác. Landing hiện chuyển sang xanh lá/vàng, dùng SVG mascot riêng và preview skeleton có nhãn “Minh họa bố cục” / “không chứa dữ liệu ticket thật”.

## So sánh trực tiếp bố cục và độ dài

Hai bản được mở với cùng viewport, Chromium headless, `prefers-reduced-motion: reduce`, light scheme; mạng ngoài bị chặn. Độ dài lấy từ `document.documentElement.scrollHeight`, section height từ DOM sau khi app render và HTML gốc chạy script demo nội tuyến.

| Khu vực | `sf-home-v2-931c.html` | Landing hiện tại | Chênh lệch nhìn thấy |
| --- | --- | --- | --- |
| Hero | 696px desktop / 571px mobile; hero text + một illustration SVG lớn. | 703px desktop / 1,184px mobile; text + mascot + queue preview xếp dưới. | Desktop tương đương; mobile hiện dài hơn 613px ngay trong Hero vì preview cũng xếp dọc. |
| Quy trình | 459px / 550px; 3 step, mỗi step có SVG riêng nhiều màu. | 532px / 956px; 3 step với icon UI xanh đồng màu và hint phụ. | Mobile hiện dài hơn 406px. Bản gốc có hình minh họa chức năng; bản hiện tại có nhịp step nhưng ít màu/asset hơn. |
| Demo / capability | Một section 705px / 632px: 3 tab vai trò, list 3 ticket mẫu, progress và action đổi trạng thái. | Không còn một demo tương ứng. Features 5 card + Roles 3 card + Roadmap 4 card chiếm 2,098px / 3,990px. | Ba section hiện tại thêm 1,393px desktop / 3,358px mobile so với một demo gốc; nội dung static chia thành 12 panel thay cho một panel tương tác. |
| FAQ | 431px / 475px; editorial 2 cột desktop, accordion mobile. | 475px / 707px; cùng kiểu editorial và 4 câu hỏi. | Cùng ngôn ngữ bố cục, phần hiện tại dài hơn 44px / 232px. |
| CTA cuối | 346px / 250px; button mở demo, có vòng tròn nét đứt/halos hai bên. | 395px / 429px; CTA tạo request/register/login, nền phẳng hơn. | Nội dung hành động khác nhau; bản hiện tại cao hơn 49px / 179px. Mất họa tiết halo ở nền CTA. |
| Toàn trang | `scrollHeight=2,800px` / `2,627px`. | `scrollHeight=4,372px` / `7,506px`. | Hiện tại dài hơn 1,572px desktop (+56%) và 4,879px mobile (+186%). Đây là số đo page height, không phải lỗi tràn ngang. |

Bản gốc có 4 nội dung chính sau Hero: workflow, demo ticket/role, FAQ, CTA. Landing hiện tại có 6: workflow, Features, Roles, Roadmap, FAQ, CTA. Hai section Features/Roadmap không có section tương ứng trong HTML gốc; Role content gốc nằm trong tab của demo nên được chuyển thành ba panel tĩnh riêng. Điều này làm trang hiện tại có nhiều thông tin hơn nhưng cũng giải thích chính xác phần mobile dài hơn và card repetition.

## Vì sao phần dưới Hero vẫn có cảm giác “nhựa”

Hero có hai khối nội dung khác nhau: copy/CTA và một scene mascot + hàng đợi + AI preview. Phía dưới, màu nền section có luân phiên, nhưng cấu trúc nội dung quay lại một mô-típ rất đều: nhãn nhỏ, heading, mô tả, rồi một dãy khối có viền bo và bề mặt nổi. Trên desktop, Features là bento 5 khối, Roles là 3 panel cùng kích cỡ, Roadmap là 4 panel nét đứt; trên mobile, 12 panel này nối thành một chuỗi dài. FAQ là phần duy nhất giữ nhịp editorial bằng accordion và đường kẻ.

CSS cho thấy nguyên nhân cụ thể: `.lp-panel-card` dùng `border-radius: 14px`, border, `surface-raised` và `shadow-raised` (`landing.css:646–664`); `.lp-role-panel` lặp lại radius 14px, surface trắng và bóng accent (`753–762`); `.lp-roadmap-card` lại dùng radius 14px, viền nét đứt và `surface-subtle` (`826–832`). Hero preview cũng là panel bo 14px, border đậm và shadow hai lớp (`398–404`). Nhìn riêng từng card thì không lỗi, nhưng sự lặp cùng một nhịp bo/viền/bóng qua 12 card, cùng các icon đặt trong ô viền, làm nội dung có cảm giác như nhiều tấm panel cùng khuôn. Ở mobile, cách xếp một cột phóng đại nhịp lặp đó.

Khác biệt giữa Hero và các section dưới là **độ phong phú của asset và hình thức**. Bản gốc trực tiếp cho thấy ba SVG workflow có màu (vàng/coral, xanh dương, mint), một panel demo tương tác với tab/side list/progress, và CTA dùng halo vòng tròn. Landing hiện tại thay 3 SVG workflow bằng icon UI đồng tông; demo đổi vai và trạng thái bị tách thành card Features/Roles/Roadmap tĩnh; CTA không còn halo. Hero hiện tại vẫn giữ chủ đề mèo/cuốn sách nhưng thu hẹp cảnh minh họa và ghép thêm queue preview. Pack Komorebi dùng `surface-bokashi-glow` nhiều lớp wash, `Shironeri/Gofun/Washi`, cùng ảnh Atelier Hero (`komorebi-atelier-style-theme-pack/src/app/styles/tokens.css:11–14, 42–45`, `src/app/components/atelier/AtelierHero.tsx:1, 10–15`); các component nguồn đó cung cấp tham chiếu texture, nhưng không chứng minh chúng là asset của bản gốc HTML.

HTML gốc là light-only: đặt `color-scheme:light` và khai báo màu trực tiếp, không có theme toggle hay rule dark. Vì vậy ảnh gốc chỉ được so ở light; dark hiện tại được xem như state hiện hành riêng, không giả định có counterpart gốc.

Màu cũng khá tập trung vào nền trung tính, xanh action và vàng accent. Token hiện tại dùng `surface-page #fffefa`, `surface-subtle #f4f6f1`, `action-primary #216647`, accent `#ffdc66`, và status-info xanh dương `#27587a` (`src/app/styles/tokens.css:4–37`). Ảnh vẫn có các pill xanh dương như “Đang xử lý” vì `.lp-chip-info` lấy `--status-info-*` (`landing.css:505–507`); CSS Landing không hard-code mã xanh cũ, nhưng token info chung vẫn tạo mảng xanh khác tông. Komorebi gốc phân vai sắc tố rõ hơn: Matsuba cho CTA/active, Wakatake cho success, Odo cho warning/pending, Ainezumi cho Info/AI, Bengara chỉ cho urgent/SLA và giới hạn diện tích (`komorebi-atelier-style-theme-pack/src/app/styles/tokens.css:28–38`).

Trong chính HTML gốc, nền/chữ/CTA cơ bản lần lượt là `#fffefa` / `#202421` / `#216647`, CTA vàng `#ffdc66`, nền step xanh nhạt `#f4f8ed`, nền phụ section `#ecf5ec`, và dải CTA cuối `#205d43`. Tác phẩm SVG của Hero/steps bổ sung coral `#ff9387`, xanh trời `#84c7ef`, mint `#9cd9b4` và vàng. Landing hiện giữ gần như nguyên lõi cream/green/yellow nhưng không có token component cho coral/mint/sky decorative accents; nội dung dưới Hero vì thế chuyển sang icon viền xanh đồng nhất. Đây là **màu trang trí và asset minh họa** của prototype; role semantic trạng thái vẫn nên tuân theo Komorebi tokens, không dùng coral thay danger/SLA.

## Đề xuất tối thiểu theo section

Các đề xuất giữ Hero và thứ tự nội dung hiện tại. Đây là hướng review, chưa sửa mã.

| Section | Quan sát desktop/mobile | Tinh chỉnh tối thiểu | Màu theo vai trò Komorebi |
| --- | --- | --- | --- |
| Hero | Bản gốc: SVG Futami lớn với cây, máy bay, phong bì, sách; hiện tại: mascot trong scene gọn + queue preview. Mobile hiện tại dài hơn 613px. | Giữ Hero hiện tại theo yêu cầu chủ sở hữu. | CTA/active theo Matsuba; accent vàng tiết chế; scene decorative có thể giữ coral/mint/warm paper như bản gốc. |
| Workflow | Gốc có 3 custom SVG màu; hiện tại có 3 icon line đồng tông. | Giữ 3-step composition, thay icon-only bằng bộ minh họa nhẹ cùng 3 bước gốc nếu còn asset/component; nếu không, chỉ thêm role color vào icon fill, tránh vẽ lại toàn bộ. | Matsuba cho action, Odo cho pending, Ainezumi cho AI/info, Wakatake cho complete. |
| Features | Không có section riêng tương ứng trong HTML gốc; hiện tại có bento 5 card, một khối lớn + bốn nhỏ. | Giữ nội dung tính năng nhưng gộp thành tối đa 1 điểm nhấn bento và bốn feature row/divider; giảm panel trên mobile. | Ainezumi riêng cho AI/triage; Gofun/Washi cho surface; success dùng Wakatake. |
| Roles / demo | Gốc: tab 3 vai trò + 3 ticket sample trong một panel tương tác; hiện tại: 3 role card tĩnh riêng. | Ưu tiên khôi phục 3 tab/role switch và một demo panel, để role content nằm cùng component; dùng data demo ghi nhãn rõ ràng. | Matsuba cho active tab/action; Ainezumi cho AI suggestion; Wakatake cho resolved. Không tô cả role card theo status. |
| Roadmap | Không có roadmap trong HTML gốc; hiện tại có 4 card nét đứt. | Giữ nếu là nội dung sản phẩm bắt buộc, nhưng hiển thị 2×2 desktop và timeline/list mobile, giảm bốn surface nổi. | Odo cho “Sắp có”; mục “Lộ trình” dùng mực trung tính/Washi. Không dùng Bengara. |
| FAQ | Bố cục gốc/current đều editorial; current có 4 item giống số lượng. | Giữ layout và divider; không thêm card wrapper. | Washi nhẹ, ink cho chữ, Matsuba cho dấu mở/đóng. |
| CTA cuối | Gốc có CTA “Mở bản thử” và vòng tròn halo; current có create/register/login và nền phẳng. | Giữ hành động hiện tại; mượn lại halo SVG/CSS nhẹ của bản gốc để tạo điểm kết mà không thêm card. | Matsuba cho nền/action, Gofun cho chữ, accent vàng cho nút; dùng dark pair trong theme token hiện hành. |

## Kiểm tra token và motion liên quan

Đối chiếu theo nguyên tắc UI UX Pro Max (vai trò màu theo ngữ cảnh), design-system (primitive → semantic token → component), ponytail audit (mỗi nhận xét gắn số đo và bước tái hiện), và composition patterns (khối bento giữ điểm nhấn, các section phụ đổi nhịp thay vì lặp card). UI UX Pro Max trả palette B2B xanh dương chung, không khớp Komorebi; vì vậy audit giữ palette role cụ thể của pack thay vì nhập palette đó. Landing không dùng GSAP: không có package/dependency/import `gsap` hoặc `ScrollTrigger`; motion quan sát được là CSS transition/animation. Reduced-motion đo trên 9 selectors của Landing cho duration/delay transition và animation đều `0s`, animation `none`; 4 selectors nội bộ Agent cũng đều `0s`. Không cần Context7 vì không có API thư viện mới được dùng.

Chromium được điều khiển trực tiếp bằng Playwright headless; cả file gốc `file://` và app preview được render khi chặn network ngoài. Chrome extension/remote browser không được dùng; Playwright cung cấp DOM heights và screenshot ổn định theo viewport.

