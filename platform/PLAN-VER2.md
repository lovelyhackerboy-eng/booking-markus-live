# Kế hoạch "Ver 2": làm theo feedback ngày 14/12/2026

> - **Người thực hiện:** Đạt Dope (Đp) cùng AI agent. Người hỗ trợ: DA.
> - **Viết ngày:** 16/12/2026, trên nền bản **v1.3.0** đang chạy.
> - **Nguồn feedback:** deck "MK's Influencer Tool — Platform Feedback" của Minh Uyên (14/12) và chat nhóm "Booking tools chiến Markus".
> - **Bản phân tích đầy đủ** nằm ngoài repo, trên máy DA: `D:\AFETECH\Markus-KOL_manager\feedback\2026-12-16-booking-tools\03-PHAN-TICH.md`. Plan này đã tóm đủ những gì cần để làm.
> - **Đây là dự án nội bộ:** không báo giá, không tính chi phí. Mục tiêu là làm ngay, ưu tiên những gì team dùng được sớm nhất.

---

## 0. Đọc trước khi làm (cho cả người và agent)

1. Đọc theo thứ tự:
   1. [CLAUDE.md](CLAUDE.md): luật dự án. Bắt buộc ở mọi commit.
   2. [handoff.md](handoff.md): nền tảng, phong cách thiết kế, lỗi đang có, cách deploy.
   3. Plan này.
2. **Model:**
   - Task có chữ **UI** trong cột "Loại": dùng Claude **Opus bản mới nhất, effort `high` trở lên**, và chụp màn hình ở 1366 / 900 / 375px trước khi coi là xong.
   - Task chỉ server / dữ liệu: Opus effort high.
   - Việc nhỏ (S): Sonnet là đủ.
3. **Quy trình mỗi task** (Definition of Done, viết tắt DoD):
   - [ ] Đọc đúng các file ghi trong task trước khi sửa.
   - [ ] Đổi DB thì sửa `lib/db/schema.ts`, chạy `npm run db:generate`, và commit migration cùng code.
   - [ ] Có test API cho quyền: người không đủ quyền bị chặn, viewer không nhận được giá / liên hệ trong JSON.
   - [ ] `npx tsc --noEmit -p .` sạch.
   - [ ] `TEST_DATABASE_URL=… npx vitest run` xanh 100%.
   - [ ] Có thay đổi UI:
     - thêm hoặc sửa checkpoint trong `ui/core/tour.js` (`since` = phiên bản sắp ra; `perm` nếu chỉ một vai trò);
     - thêm câu trả lời mẫu trong `ui/core/demo.js` nếu có API mới;
     - chạy tour và xác nhận **0 request ghi**.
   - [ ] Chụp màn hình 1366 / 900 / 375px, không tràn ngang.
   - [ ] Commit theo kiểu `feat(v2): …` / `fix(v2): …`, **không** có dòng ghi công AI, push lên nhánh `v2` của fork.
4. **Deploy theo đợt nhỏ** (mục 6: R1–R4), không gom tất cả vào cuối:
   - Mỗi lần deploy: tăng `version`, thêm release note đầu `ui/data/releases.js`, sao lưu DB nếu có migration.
   - Làm đúng theo [DEPLOY.md](DEPLOY.md). Chỉ deploy v2, **không bao giờ** đụng `public/` của v1.
5. **Gặp chỗ chưa rõ:** không tự đoán phần nghiệp vụ. Ghi câu hỏi vào mục 5, dùng **mặc định đề xuất** để làm tiếp phần không phụ thuộc, và báo DA hoặc nhóm chat.

**Ký hiệu trạng thái:**
| Ký hiệu | Nghĩa |
|---|---|
| ✅ | **Làm được ngay**: đủ thông tin |
| 🟨 | **Làm được phần lõi ngay**, phần còn lại chờ câu trả lời (ghi rõ Q nào) |
| ❓ | **Chờ trả lời** trước khi làm (ghi rõ Q nào) |
| ⏸ | **Để sau**: phụ thuộc dữ liệu / nguồn dữ liệu / quyết định lớn |

---

## 1. Đã chốt (không hỏi lại)
- Booking là người dùng chính, ưu tiên trước. Tool phải đủ dễ để **BD và Account tự dùng** cho scouting list và ước tính rổ giá (anh Huy, 15/12).
- BD thường chỉ cần **giá và 5–10 profile** để demo cho khách. Booking cần đủ: shortlist, kênh hiệu quả, cân budget, feedback về KOL, 15–40 KOL mỗi plan (Uyên, 15/12).
- Mục tiêu launch: **tuần 4 tháng 12**. Tính từ 17/12 có khoảng **10 ngày làm việc**, đến 30/12.
- Dự án nội bộ: không làm báo giá hay chi phí cho việc phát triển.

---

## 2. Đợt A: launch tuần 4 tháng 12 (17/12 → 30/12)

| ID | Việc | Feedback | Loại | Trạng thái | Ước lượng |
|---|---|---|---|---|---|
| A0 | Việc quản trị, không code | slide 12 | — | ✅ | 0,5 giờ |
| A1 | Sửa lỗi UI: thanh trên cùng vỡ khi thu hẹp, các chỗ dính nhau | slide 3 "UI improvements" | UI | ✅ | 1 ngày |
| A2 | Trạng thái **"Đã loại"** kèm lý do | slide 6 | UI + DB | ✅ | 1 ngày |
| A3 | **Nhập giá báo / giá chốt ngay trên thẻ** ở bước Liên hệ | slide 6 (câu hỏi), slide 13 bước 4 | UI + DB | ✅ | 1 ngày |
| A4 | Thanh **ngân sách** cạnh thanh "Ước tính KPI" | slide 5 | UI | ✅ | 0,5 ngày |
| A5 | **Khám phá cho BD**: giá, view TB, ER trên bảng; dòng mở rộng xem clip; xuất nhanh 5–10 profile | slide 8, 9 | UI | 🟨 Q7 | 1,5 ngày |
| A6 | **AI hỏi lại khi brief thiếu** + mẫu brief | slide 5, 8 | Server + UI | 🟨 Q5, Q6 | 1,5 ngày |
| A7 | **Bình luận chung theo campaign** (và theo từng KOL trong campaign) | slide 6 | UI + DB | ✅ | 1 ngày |
| A8 | **Báo giá KOL 2 bản**: External (giá bán) và P&L (mua + bán), dòng media / freelancer | slide 3, 6 | UI + DB | 🟨 Q1–Q4 | 2–3 ngày |
| A9 | **Phân quyền theo team** (BD / Account / Booking / Management / Admin) | slide 12 | Server + UI | ❓ Q8, Q9 | 1,5 ngày |
| A10 | Database lên khoảng **1.500 creator** | slide 3 | Dữ liệu | ❓ Q10 | (team Booking) |

### A0. Việc quản trị, không code (✅, làm ngay hôm nay)
- Quản trị → Người dùng: đổi **Minh Uyên** từ Viewer sang **Planner**, để test đủ luồng tạo campaign. Đổi **Đp** thành **Admin** để quản trị khi tiếp nhận.
- Nhờ Uyên chia sẻ **link Miro user flow** (slide 4) và quyền xem deck cho tài khoản Google của dev.
- Kiểm tra Google OAuth consent đang ở chế độ Testing ([handoff.md](handoff.md) mục 5.2). Người ngoài cần được thêm vào test users, hoặc **Publish app**.

### A1. Sửa lỗi UI (✅, UI)
- **Phạm vi:** đúng các lỗi đã đo trong [handoff.md](handoff.md) **mục 6.1 và 6.2** (thanh trên cùng ở 761–1300px và 375px; thanh "N ứng viên" che nút; ô chọn bước trên kanban bị cắt chữ; tiêu đề `card-head` bị ép).
- **File:** `ui/layout.css` (khoảng dòng 54–75 và 128–169), `ui/index.html` (`.topbar`), `ui/app.js` (menu người dùng), `ui/components.css`.
- **Hướng làm:**
  - Gom đổi phong cách, sáng / tối, Đăng xuất, Giới thiệu vào **menu ở avatar** (`openMenu` trong `ui/core/ui.js`).
  - Thêm breakpoint ≤ 1280px: các nút chỉ còn icon.
  - `.ask` có `min-width`, `overflow: hidden`, `text-overflow: ellipsis`.
  - Nút icon dùng `flex: none`.
- **Đạt khi:** ở 1366, 1180, 1024, 900, 780 và 375px không có phần tử đè nhau, `document.documentElement.scrollWidth <= innerWidth`, mọi nút ≥ 36px. Các bước tour chỉ vào `#btn-help` / `#btn-feedback` vẫn chạy.

### A2. Trạng thái "Đã loại" (✅, UI + DB)
- **Vì sao:** thẻ KOL chưa có lựa chọn "loại bỏ", nên dễ đề xuất lại KOL đã loại. Khi khách đòi chọn thêm (bước 8 trong quy trình) phải nhớ tay ai đã bị loại.
- **DB:** bảng mới `campaign_rejections (campaign_id, creator_id, reason varchar(300), rejected_by, rejected_at)`, khoá chính `(campaign_id, creator_id)`.
- **Server** (`lib/campaigns/write.ts`):
  - Op `reject { creatorId, reason }`: xoá khỏi `campaign_candidates` / `campaign_entries` và ghi vào `campaign_rejections`.
  - Op `unreject`: bỏ bản ghi và đưa KOL về bước Ứng viên.
  - Quyền giống thao tác sửa campaign hiện có. Ghi `audit_log`.
- **API trả về** (`lib/campaigns/repo.ts`, `listCampaigns`): thêm danh sách `rejected` cho từng campaign.
- **UI:**
  - Nút "Loại" trên thẻ ở bước Ứng viên (`ui/views/shortlist.js`) và Liên hệ (`ui/views/lists.js`, cả kanban và bảng). Hộp nhập lý do, có gợi ý nhanh: *Giá cao*, *Không hợp brief*, *Khách không chọn*, *Từng làm cho đối thủ*, *Khác*.
  - Mục "Đã loại (N)" thu gọn cuối mỗi campaign, có nút "Đưa lại".
  - Ở Khám phá, khi đang chọn một campaign: KOL đã loại hiện nhãn "Đã loại ở campaign này". Bấm thêm lại thì hỏi xác nhận, kèm lý do đã loại.
- **Đạt khi:** loại và đưa lại được; KOL đã loại không còn ở danh sách đang làm; có test API cho quyền; có bước tour mới (`since` = phiên bản ra).

### A3. Nhập giá ngay trên thẻ Liên hệ (✅, UI + DB)
- **Vì sao:** câu hỏi của Uyên: "đã liên hệ và có giá thì cập nhật giá ở đâu?" Hiện giá báo / giá chốt chỉ có ở Booking tracker (`bookings`), tách khỏi campaign. Kéo sang "Đã chốt" cũng **không** tự tạo booking.
- **DB:** thêm vào `campaign_entries`:
  - `quoted_amount bigint null`: giá KOL báo, tức giá mua;
  - `closed_amount bigint null`: giá chốt;
  - `price_note varchar(300)`;
  - `price_updated_at`, `price_updated_by`.
- **Quyền:** các trường này là **giá mua**; chỉ vai trò có quyền xem giá mua mới nhận được. Thêm vào lớp `price` trong serialize, test viewer không thấy.
- **UI** (`ui/views/lists.js`): trên thẻ kanban và trong bảng có ô "Giá báo" và "Giá chốt" sửa tại chỗ. Gợi ý **giá gần nhất** từ `rates` (rate card trên Sheet) và từ booking cũ của KOL (đã có trên hồ sơ, `ui/views/profile.js`).
- **Liên kết booking:** **chưa** tự tạo booking khi chốt (xem Q11). Chỉ lưu giá vào campaign; báo giá (A8) đọc từ đây.
- **Đạt khi:** nhập và sửa giá ngay trên thẻ, tải lại vẫn còn; viewer không nhận được giá trong JSON.

### A4. Thanh ngân sách (✅, UI)
- **Vì sao:** slide 5: "tính toán và cân đối budget / KPI thay vì tính tay".
- **Hiện có:** thanh "Ước tính KPI" (`.project-bar`) ở bước Ứng viên (`ui/views/shortlist.js`); campaign đã có `budget`.
- **Làm:**
  - Thêm thanh **Ngân sách**: tổng giá của KOL đã chọn so với `budget`, đổi màu khi vượt.
  - Giá lấy theo thứ tự: `closed_amount` → `quoted_amount` → giá rate card.
  - Hiện số còn lại và CPV ước tính.
  - Chỉ hiện với vai trò được xem giá.
- **Đạt khi:** số khớp với báo giá (A8); viewer không thấy thanh ngân sách.

### A5. Khám phá cho BD (🟨, UI). Làm ngay phần lõi; phần xuất chờ Q7
- **Vì sao:** BD cần lọc nhanh, xem giá, xem nội dung KOL và xuất 5–10 profile mà không phải vào Campaign (slide 8, 9).
- **Làm ngay** (`ui/views/discovery.js`):
  - Chế độ **Bảng**: thêm cột giá (theo quyền), view TB và ER theo nền tảng chính (đã có từ `creator_metrics`).
  - **Dòng mở rộng**: bấm mở ra 3–5 clip gần nhất (link + số view, từ `creator_clips`) và link profile; bấm lại để thu.
  - Chọn nhiều KOL bằng ô tick, rồi nút **"Xuất N profile"**.
  - Mặc định 10 KOL mỗi trang ở chế độ BD.
- **Chờ Q7:** định dạng xuất (mặc định đề xuất: CSV + trang in đẹp để lưu PDF, gồm ảnh, tên, nền tảng, follower, view TB, ER, giá bán *nếu Q8 cho phép*, link).
- **Không làm ở đợt A:** tách hẳn "Khám phá" và "Planning" thành 2 màn (để đợt B, B1).

### A6. AI hỏi lại khi brief thiếu (🟨, server + UI). Làm ngay cơ chế; danh sách trường và mẫu brief chờ Q5, Q6
- **Vì sao:** junior hay thiếu thông tin khi lọc tiêu chí; AI hiện chỉ trả danh sách, không hỏi lại (slide 5, 8, 13).
- **Server** (`lib/ai/search.ts`, `lib/ai/agent.ts`, `lib/ai/deepseek.ts`):
  - Trước khi xếp hạng, tách brief ra các trường.
  - Thiếu trường **bắt buộc** thì trả `{ clarify: [{ field, question, options? }] }` thay cho danh sách.
  - **Không** gửi liên hệ hay ghi chú creator lên AI (giữ nguyên quy tắc hiện tại).
- **Trường bắt buộc** (mặc định đề xuất, chờ Q5): ngân sách, KPI (view / reach), nền tảng, ngành hàng, khu vực, nhóm tier, thời gian chạy. Không bắt buộc: độ tuổi, giới tính, số lượng KOL.
- **UI** (khung "Hỏi AI" ở Khám phá và trợ lý campaign): hiện câu hỏi dạng thẻ hoặc chip để trả lời nhanh, rồi chạy lại.
- **Mẫu brief:** trang hướng dẫn ngắn + 3–5 mẫu bấm để điền sẵn. Chờ Q6 lấy brief thật của Booking; tạm thời dùng mẫu chung.
- **Đạt khi:** câu "tìm KOL mẹ bỉm" bị hỏi lại ngân sách / nền tảng / KPI; brief đủ thì ra danh sách như cũ; test unit cho phần tách trường.

### A7. Bình luận chung theo campaign (✅, UI + DB)
- **Vì sao:** Booking gửi shortlist cho Account hoặc cấp trên xin duyệt; cần gom feedback một chỗ, có lịch sử (slide 6, 13 bước 6).
- **DB:** bảng mới `campaign_comments (id, campaign_id, creator_id null, author_email, body text, created_at, deleted_at null)`. Bảng `notes` hiện **bắt buộc** gắn creator nên không dùng lại được.
- **Server:** API `GET/POST /v2/api/campaigns/[id]/comments`. Ai thấy campaign thì đọc và viết được. Xoá mềm: chỉ tác giả hoặc Admin.
- **UI:** khung "Trao đổi" ở trang campaign (mọi bước) và ở từng KOL trong campaign; tag người bằng `@tên` (danh sách team từ snapshot).
- **Đạt khi:** người không thấy campaign thì không đọc được bình luận (test API); tải lại vẫn còn.

### A8. Báo giá KOL 2 bản (🟨, UI + DB). Làm ngay phần lõi; mẫu và quy tắc chờ Q1–Q4
- **Vì sao:** mục tiêu chính của đợt launch: BD xuất **báo giá ước tính**, Booking xuất **báo giá hoàn chỉnh** gần như không phải chỉnh (slide 3, 6).
- **Hiện có:** nút "Xuất báo giá" ở bước Ứng viên (`ui/views/shortlist.js`, khoảng dòng 144–181), xuất CSV một bản theo rate card.
- **Làm ngay:**
  - **DB:** `campaign_entries` thêm `sell_amount bigint null`. Bảng mới `campaign_quote_lines (id, campaign_id, kind enum('media','freelancer','other'), label, buy_amount, sell_amount)`. `campaigns` thêm `markup_pct decimal null`.
  - **Màn "Báo giá"** trong campaign:
    - bảng KOL (giá mua lấy theo thứ tự A3 → rate card; giá bán = giá mua × (1 + markup) hoặc nhập tay);
    - các dòng media / freelancer / khác;
    - tổng mua, tổng bán, lợi nhuận gộp và %.
  - **Xuất 2 bản:**
    - **External:** chỉ giá bán, không lộ giá mua.
    - **P&L:** mua, bán, lợi nhuận, dòng phát sinh.
    - Mặc định CSV + trang in đẹp (lưu PDF) cho đến khi có mẫu (Q1).
  - Báo giá **ước tính cho BD**: dùng giá bán từ rate card và markup, gắn nhãn rõ "Ước tính".
- **Quyền:** giá **mua** và bản **P&L** chỉ cho vai trò được xem giá mua; bản External cho vai trò được xem giá bán (A9). Có test API: BD không nhận được giá mua.
- **Chờ Q1–Q4:** mẫu báo giá thật, cách tính giá bán, quy tắc media / freelancer, có cần định dạng Excel thật (xlsx) không.
- **Để đợt B:** gửi duyệt và duyệt trên nền tảng (Manager / MD), lịch sử phiên bản báo giá.

### A9. Phân quyền theo team (❓ Q8, Q9; phần chuẩn bị kỹ thuật làm được trước)
- **Vì sao:** vai trò thật là BD / Account / Booking / Management / Admin-Finance; Viewer quá hẹp, Admin thấy hết (slide 12).
- **Chuẩn bị ngay (✅):**
  - Tách quyền `price` thành `priceBuy` (giá mua, liên hệ thương lượng) và `priceSell` (giá bán / báo giá External), trong `lib/auth/roles.ts` và `lib/creators/serialize.ts`.
  - Giữ hành vi hiện tại cho các vai trò cũ (`admin` / `manager` / `planner` có cả hai quyền), không đổi gì với người dùng.
  - Thêm test.
- **Khi có Q8:**
  - Thêm vai trò vào `ROLE_VALUES` (migration enum), map người hiện có: `planner` → `booking`, `manager` → `management`.
  - Cập nhật `PERMS`, màn Quản trị → Người dùng, `ui/core/store.js` (`ROLES`), các bước tour có `perm`, README.
- **Ma trận đề xuất** (mặc định, chờ Q8 chốt):

| Vai trò | Giá mua | Giá bán / báo giá External | Báo giá P&L | Tạo / sửa campaign | Phạm vi | Liên hệ KOL |
|---|---|---|---|---|---|---|
| BD | ✗ | ✓ (ước tính) | ✗ | Tạo danh sách nháp, xuất External | Của mình | ✗ |
| Account | ✗ | ✓ | ✗ | Xem, bình luận | Được mời / khách mình phụ trách | ✗ |
| Booking | ✓ | ✓ | ✓ | Toàn bộ | Của mình + được mời | ✓ |
| Management | ✓ | ✓ | ✓ | Xem, bình luận (duyệt ở đợt B) | Tất cả | ✓ |
| Admin | ✓ | ✓ | ✓ | Toàn bộ + Quản trị | Tất cả | ✓ |
| Viewer (khách / người mới) | ✗ | ✗ | ✗ | Chỉ xem | Được mời | ✗ |

### A10. Database lên khoảng 1.500 creator (❓ Q10)
- Phần dev đã có: thêm creator trên app (ghi thẳng Sheet), nhập Sheet mỗi 15 phút, chặn trùng link.
- Còn chờ Q10: **ai** nhập khoảng 900 creator còn thiếu, và **từ đâu** (file Booking đang có? Excel?).
- Nếu là file Excel lớn: làm thêm công cụ **nhập hàng loạt** (kiểm tra trùng trước, ghi Sheet theo lô qua bridge). Khoảng 1 ngày, chỉ làm khi Q10 trả lời "có file".

---

## 3. Đợt B: tháng 1/2027 (làm sau khi đợt A chạy ổn)

| ID | Việc | Feedback | Trạng thái |
|---|---|---|---|
| B1 | **Màn Planning**: chat AI bên trái; danh sách KOL xếp hạng bên phải (giá, view TB); 2 phần **Proposed / Alternative** kéo thả; AI xếp lại theo reach / budget / view / ER. Tách khỏi Khám phá | slide 9 | 🟨 Q12 (xin ảnh giao diện mẫu ở slide 9) |
| B2 | **Tách Booking và Campaign**: Booking = brief → shortlist → liên hệ → báo giá → duyệt; Campaign = pre-air → lên bài → KPI → báo cáo. Gộp Booking tracker (`ui/views/bookings.js`) vào luồng này; khi chốt thì tự tạo booking | slide 7 | ❓ Q11 |
| B3 | **% KPI đạt, đường dự báo, cảnh báo KPI chậm** (dùng `post_snapshots`) | slide 7 | ✅ |
| B4 | **Clipping Report** xuất để nghiệm thu | slide 7, 14 | ❓ Q13 (mẫu) |
| B5 | **Gửi duyệt / duyệt báo giá** trên nền tảng, lịch sử phiên bản (tránh gửi nhầm bản) | slide 6, 13–14 | ❓ Q4 |
| B6 | **Chấm điểm KOL** (khoảng 5 tiêu chí × 1–5) nhắc chấm khi campaign Hoàn thành; **Incident Report** gửi Admin; AI chỉ flag, không tự loại | slide 11 | ❓ Q14 |
| B7 | **Tách Creator / Community** (loại hồ sơ + bộ lọc) | slide 10 | ❓ Q15 |
| B8 | **Pre-air checklist** theo từng KOL: brief đã gửi, timeline, demo, khách duyệt | slide 14 bước 9 | ✅ (thiết kế cùng B2) |

## 4. Đợt C: từ tháng 2 (⏸, phụ thuộc nguồn dữ liệu)
- Dữ liệu tự động TikTok / Instagram / Facebook (view, ER, bài đăng, real-time) và mở rộng database. Cần chọn nhà cung cấp dữ liệu hoặc API chính thức; chạy thử khoảng 100 KOL trước (Q16).
- Tách view **video thường và video quảng cáo** (cờ trên clip, AI gợi ý từ caption).
- **Brand KOL đã hợp tác** và cảnh báo đối thủ khi shortlist (AI tách từ cột "Lịch sử làm việc" trên Sheet + caption, người duyệt).
- AI gợi ý **top 3 ngành hàng và cách làm nội dung**; **nhúng bài đăng** vào hồ sơ, lọc bài theo ngành.
- **Cảnh báo bình luận tiêu cực** (cần dữ liệu bình luận + AI phân loại cảm xúc).
- Gửi check giá hàng loạt (slide 13 bước 3) và cổng để KOL tự nộp giá / link bài: thuộc lộ trình "cổng creator" trong [handoff.md](handoff.md) mục 8.

---

## 5. Câu hỏi cần chốt (gửi Uyên / anh Huy / team BD)
Mỗi câu có **mặc định đề xuất**. Nếu chưa có trả lời, cứ làm theo mặc định cho phần không thể đảo ngược nhiều, và ghi rõ trong release note là "tạm thời".

| # | Câu hỏi | Hỏi ai | Chặn task | Mặc định đề xuất |
|---|---|---|---|---|
| Q1 | Có **mẫu báo giá** External và P&L đang dùng không? Xin file | Uyên / Booking | A8 (phần xuất) | CSV + trang in, cột theo deck |
| Q2 | **Giá bán** tính thế nào: markup % chung, theo tier / nền tảng, hay nhập tay từng KOL? | Uyên, anh Huy | A8 | Markup % chung cho campaign, sửa tay được từng dòng |
| Q3 | **Media budget / freelancer**: có quy tắc chuẩn (% doanh thu, mức cố định) không? | Uyên, anh Huy | A8 | Nhập tay từng dòng, chưa tự tính |
| Q4 | **Ai duyệt báo giá**, có theo ngưỡng tiền không (ví dụ > X triệu thì MD duyệt)? | Anh Huy | B5 | Management duyệt mọi báo giá |
| Q5 | Danh sách **trường bắt buộc** trong brief? | Uyên / Booking | A6 | Ngân sách, KPI, nền tảng, ngành, khu vực, tier, thời gian |
| Q6 | Xin **3–5 brief thật** (đã ẩn tên khách) làm mẫu | Booking | A6 | Mẫu chung do dev soạn |
| Q7 | BD **xuất 5–10 profile** dạng gì để gửi khách (PDF / Slides / Excel)? Có hiện giá bán không? | BD | A5 | CSV + trang in PDF, có giá bán ước tính |
| Q8 | Chốt **ma trận phân quyền** ở mục A9 (đặc biệt: BD có thấy giá mua không? Account thấy những campaign nào?) | Anh Huy | A9 | Theo bảng A9 |
| Q9 | Danh sách người theo từng team (BD / Account / Booking / Management) để gán vai trò | Anh Huy / Uyên | A9 | Admin gán dần trong Quản trị → Người dùng |
| Q10 | **Ai nhập thêm khoảng 900 creator**, từ nguồn nào, xong khi nào? | Uyên / Booking | A10 | Team Booking nhập vào Sheet như hiện nay |
| Q11 | Khi KOL **"Đã chốt"** có tự tạo **booking** (hợp đồng, thanh toán, deadline) luôn không? Booking tracker còn giữ riêng không? | Uyên | A3 (phần liên kết), B2 | Đợt A chưa tự tạo; đợt B gộp |
| Q12 | Xin **ảnh giao diện mẫu** ở slide 9 và **link Miro user flow** (slide 4) | Uyên | B1 | — |
| Q13 | Xin **mẫu Clipping Report** đang dùng | Uyên / Booking | B4 | — |
| Q14 | **5 tiêu chí chấm điểm KOL** là gì? Ai chấm, khi nào? Ai xem được điểm? | Booking | B6 | Thái độ, tốc độ phản hồi, chất lượng sản phẩm, đúng hạn, hợp tác khi sửa; chỉ nội bộ xem |
| Q15 | **"Community"** cụ thể là gì (fanpage, group, KOC, cộng đồng Zalo…)? Cần những trường nào? | Uyên | B7 | — |
| Q16 | Có ngân sách cho **nguồn dữ liệu tự động** (TikTok / IG / FB) không? | Anh Huy | Đợt C | — |

---

## 6. Phân công chi tiết và lịch (người làm: **Đp**; hỗ trợ / review: **DA**)

**Nguyên tắc chung:**
- Mỗi việc dưới đây làm trọn trong **nửa ngày đến một ngày**, kết thúc bằng một commit xanh (đủ DoD ở mục 0).
- Đp **tick vào mục 7** và báo một dòng trong nhóm chat khi xong mỗi việc.
- Việc có mã `…-Q` chờ câu trả lời ở mục 5. Nếu đến ngày làm mà chưa có trả lời, làm theo **mặc định đề xuất** rồi ghi chú "tạm thời".
- **Lần deploy đầu tiên (v1.4.0) Đp làm cùng DA** (ngồi chung hoặc chia màn hình). Từ v1.5.0 Đp tự deploy, DA kiểm tra sau.

| Ngày | Mã | Việc | Người | Xong khi |
|---|---|---|---|---|
| **T4 16/12** chiều | M0 | Họp 16h với Uyên (+ Đp): đi qua plan, hỏi Q1–Q11 | DA, Đp, Uyên | Ghi câu trả lời vào mục 5 |
| 16/12 tối | T0 | **Dựng môi trường ở máy:** clone nhánh `v2`, Docker MariaDB, `npm ci`, migrate + seed, chạy 131 test xanh, đăng nhập bằng `scripts/dev-session.mjs`, đọc `CLAUDE.md` / `handoff.md` / plan này | Đp | Chụp màn hình app ở máy + kết quả test gửi nhóm |
| 16/12 | A0 | Đổi Uyên → Planner, Đp → Admin; **thêm SSH key của Đp** vào cPanel (chủ tài khoản hosting làm); xin link Miro + quyền xem deck | DA | Đp vào được Quản trị và SSH được vào host |
| **T5 17/12** sáng | A1.1 | Thanh trên cùng: menu ở avatar (phong cách, sáng / tối, Giới thiệu, Đăng xuất), breakpoint ≤ 1280px chỉ còn icon, `.ask` không tràn | Đp | Đo lại ở 1366 / 1180 / 1024 / 900 / 780 / 375px, không đè, không cuộn ngang |
| 17/12 chiều | A1.2 | Thanh "N ứng viên" che nút; ô chọn bước kanban bị cắt; tiêu đề `card-head` bị ép; rà lại các màn | Đp | Ảnh chụp trước và sau ở 3 độ rộng |
| **T6 18/12** sáng | A2.1 | "Đã loại": bảng `campaign_rejections`, op `reject` / `unreject`, `listCampaigns` trả `rejected`, test quyền | Đp | Test xanh |
| 18/12 chiều | A2.2 | "Đã loại" trên giao diện: nút Loại + lý do ở Ứng viên và Liên hệ, mục "Đã loại (N)", nhãn ở Khám phá, bước hướng dẫn | Đp | Tour 0 request ghi |
| **T2 21/12** sáng | A3.1 | Giá trên thẻ: thêm cột giá vào `campaign_entries`, API sửa giá, lớp quyền `price`, test viewer không thấy giá | Đp | Test xanh |
| 21/12 chiều | A3.2 | Ô "Giá báo / Giá chốt" trên thẻ kanban và bảng, gợi ý giá cũ, bước hướng dẫn | Đp | Nhập, tải lại, vẫn còn |
| 21/12 cuối ngày | R1 | **Deploy v1.4.0** (A1–A3): release note, version, sao lưu DB, deploy, kiểm tra `/` vẫn 302 sang `/v2/` | Đp + DA | `DEPLOY_OK`, `/v2/api/version` = 1.4.0 |
| **T3 22/12** sáng | A4 | Thanh ngân sách cạnh "Ước tính KPI" | Đp | Số khớp tay; viewer không thấy |
| 22/12 chiều | A9.1 | Tách quyền `price` → `priceBuy` / `priceSell`, vai trò cũ giữ nguyên hành vi, test | Đp | 131+ test xanh, không đổi gì với người dùng |
| **T4 23/12** sáng | A7.1 | Bình luận: bảng `campaign_comments`, API GET / POST / xoá mềm, test ai thấy campaign mới đọc được | Đp | Test xanh |
| 23/12 chiều | A7.2 | Khung "Trao đổi" ở campaign và từng KOL, tag `@tên`, bước hướng dẫn | Đp | Tour 0 request ghi |
| 23/12 cuối ngày | R2 | **Deploy v1.5.0** (A4, A7, A9.1) | Đp | DA kiểm tra sau |
| **T5 24/12** sáng | A5.1 | Khám phá cho BD: cột giá / view TB / ER ở chế độ Bảng, dòng mở rộng xem clip | Đp | Ảnh chụp 3 độ rộng |
| 24/12 chiều | A5.2-Q7 | Chọn nhiều + "Xuất N profile" (định dạng theo Q7, mặc định CSV + trang in) | Đp | File xuất mở được, đúng quyền giá |
| **T6 25/12** sáng | A6.1-Q5 | AI tách trường brief, thiếu trường bắt buộc thì trả `clarify`, test unit | Đp | Test xanh |
| 25/12 chiều | A6.2-Q6 | Giao diện câu hỏi lại dạng chip, trang mẫu brief, bước hướng dẫn | Đp | "Tìm KOL mẹ bỉm" bị hỏi lại đúng |
| **T2 28/12** sáng | R3 | **Deploy v1.6.0** (A5, A6) | Đp | |
| 28/12 chiều | A8.1-Q2Q3 | Báo giá: `sell_amount`, `campaign_quote_lines`, `markup_pct`, API, test BD không nhận giá mua | Đp | Test xanh |
| **T3 29/12** | A8.2-Q1 | Màn "Báo giá": bảng KOL + dòng media / freelancer + tổng, xuất External và P&L, nhãn "Ước tính" cho BD, bước hướng dẫn | Đp | Xuất 2 bản đúng số, đúng quyền |
| 29/12 | A9.2-Q8 | Vai trò mới (BD / Account / Booking / Management) nếu Q8 đã chốt: migration enum, map người cũ, màn Người dùng, README | Đp | Test quyền từng vai trò |
| **T4 30/12** sáng | QA | Chạy lại toàn bộ: test, tour 0 request ghi, chụp 3 độ rộng mọi màn đã đổi; nhờ Uyên test nhanh theo vai trò Booking và BD | Đp + Uyên | Không còn lỗi chặn |
| 30/12 chiều | R4 | **Deploy v1.7.0, launch nội bộ**; báo nhóm kèm hướng dẫn ngắn cho BD / Booking | Đp + DA | Thông báo trong nhóm |
| Song song | A10-Q10 | Nhập thêm creator lên khoảng 1.500 (team Booking); nếu có file Excel thì Đp làm công cụ nhập hàng loạt (khoảng 1 ngày) | Booking (+ Đp) | Sheet đạt số lượng |

**Dự phòng:**
- Trễ thì **bỏ trước** A5.2 (xuất profile) và A6.2 (mẫu brief), chuyển sang đầu tháng 1.
- **Không bỏ** A1–A3 và A8, vì đó là lõi của đợt launch.
- 24–25/12: nếu Đp nghỉ lễ thì lùi R3 sang 28/12 sáng như đã ghi.

**Đợt B (tháng 1):** DA và Đp chia việc sau khi đợt A chạy ổn, theo thứ tự ở mục 3: B3 → B2/B8 → B1 → B5 → B4 → B6 → B7.

Mỗi bản deploy:
- Release note viết cho người dùng, gắn `perm` đúng: dòng chỉ cho Admin hay Booking thì không báo người khác.
- Có bước hướng dẫn cho tính năng mới, có `since` trên từng bước mới.
- Không bắt người đã xem phải xem lại toàn bộ.

---

## 7. Theo dõi tiến độ (Đp cập nhật khi làm)

| Mã | Trạng thái | Commit / phiên bản | Ghi chú |
|---|---|---|---|
| T0 | ☐ | | |
| A0 | ☐ | | (DA) |
| A1.1 | ☐ | | |
| A1.2 | ☐ | | |
| A2.1 | ☐ | | |
| A2.2 | ☐ | | |
| A3.1 | ☐ | | |
| A3.2 | ☐ | | |
| R1 v1.4.0 | ☐ | | |
| A4 | ☐ | | |
| A9.1 | ☐ | | |
| A7.1 | ☐ | | |
| A7.2 | ☐ | | |
| R2 v1.5.0 | ☐ | | |
| A5.1 | ☐ | | |
| A5.2 | ☐ | | |
| A6.1 | ☐ | | |
| A6.2 | ☐ | | |
| R3 v1.6.0 | ☐ | | |
| A8.1 | ☐ | | |
| A8.2 | ☐ | | |
| A9.2 | ☐ | | |
| QA | ☐ | | |
| R4 v1.7.0 | ☐ | | |
| A10 | ☐ | | |
