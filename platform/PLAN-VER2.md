# Kế hoạch "Ver 2": làm theo feedback ngày 14/12/2026

> - **Người thực hiện:** Đạt Dope (Đp) cùng AI agent. Người hỗ trợ: DA.
> - **Viết ngày:** 16/12/2026, trên nền bản **v1.3.0** đang chạy.
> - **Nguồn feedback:** deck "MK's Influencer Tool — Platform Feedback" của Minh Uyên (14/12) và chat nhóm "Booking tools chiến Markus".
> - **Bản phân tích đầy đủ** nằm ngoài repo, trên máy DA: `D:\AFETECH\Markus-KOL_manager\feedback\2026-12-16-booking-tools\03-PHAN-TICH.md`. Plan này đã tóm đủ những gì cần để làm.
> - **Đây là dự án nội bộ:** không báo giá, không tính chi phí. Mục tiêu là làm ngay, ưu tiên những gì team dùng được sớm nhất.

---

## ⚡ Cập nhật 23/12/2026: đọc mục này trước

### Tình hình thực tế
- **Chưa có commit nào sau 16/12**, kể cả trên fork / `v2` hay repo gốc. Production vẫn là **v1.3.0**. Bản dự kiến 21/12 **chưa ra**.
- Đp mới xác nhận đã nhận việc ("Dạ oke anh", 16/12), chưa báo tiến độ.
- Đã hứa Uyên cho test **khoảng 23–24/12** (tin 21/12). Uyên muốn **test 1–2 lần trước khi cho team nội bộ dùng**.

### Câu trả lời từ buổi họp 16/12
**Nguồn:** file "Meeting Recap 16.12.26" của Uyên. Link nằm trong nhóm chat "Booking tools chiến Markus" (tin 17/12). **Không chép link hay mã file Google Drive vào repo:** các file này mở bằng link và chứa giá thật.

Phần này **thay thế mặc định** ở mục 5 cho các câu đã trả lời.

| Q | Trả lời | Ảnh hưởng tới task |
|---|---|---|
| UI | **Tạm hoãn** làm lại giao diện; xem lại sau khi xong tính năng và layout theo feedback | A1 chỉ **sửa lỗi** (vỡ thanh trên cùng, chỗ dính nhau). Không đổi màu / phong cách lúc này |
| Q1 | Có **mẫu báo giá** (Google Sheet, link trong file recap). "Để team tham khảo, có thể đề xuất cách sắp xếp tốt hơn"; mục tiêu là chuẩn hoá quy trình và mẫu | A8 xuất theo cột của mẫu này |
| Q2 | **Không markup chung.** Có **giá bán gợi ý** dựa trên **dữ liệu lịch sử**, Booking vẫn sửa được. Mục tiêu: cùng khách, cùng phạm vi công việc thì giá không chênh nhiều; nếu được thì gợi ý **vendor giá tốt hơn** để tối ưu biên lợi nhuận | A8: bỏ `markup_pct`; thêm **giá gợi ý** (trung vị giá đã chốt của KOL theo nền tảng + phạm vi công việc trong lịch sử, sau đó mới tới rate card). Hiện "Giá lần trước cho khách này" nếu có |
| Q3 | (Không trả lời riêng) | Media / freelancer: **nhập tay** từng dòng (như mặc định) |
| Q5 | **Trường bắt buộc:** brand và sản phẩm; mục tiêu; KPI (tổng campaign + từng KOL); khách hàng mục tiêu; thông điệp chính; nền tảng và định dạng; ngày lên bài; phạm vi công việc (SOW); tier KOL; mảng nội dung (content angle); tone & style. **Không bắt buộc:** tham khảo (bài mẫu, moodboard), yêu cầu riêng theo ngành hàng (thực phẩm, sức khoẻ, tài chính, trẻ em) | A6 dùng đúng danh sách này |
| Q6 | 2 brief mẫu có trong file recap (brief gửi KOL để check giá; brief khách gửi Booking) | A6: mẫu brief lấy từ đây, **bỏ tên khách / sản phẩm thật** khi đưa vào app |
| Q7 | **Excel hoặc PDF.** BD được xem giá, nhưng **gửi khách có hiện giá hay không là do BD chọn** (giá chưa rõ phạm vi công việc thì rủi ro) | A5: xuất Excel / PDF, có ô **"Hiện giá"** (mặc định tắt) |
| Q8 | **BD được xem giá mua: Có.** BD "coi được hết" | A9: BD có `priceBuy` + `priceSell` (xem bảng ở A9) |
| Q10 | Uyên gom báo giá / dữ liệu vào một **folder Drive "Tổng hợp báo giá"** (link trong file recap), **vẫn đang bổ sung**. **Team product nhập** từ đó. Crawl tự động: **anh Duy bàn chi phí với anh Huy** | A10 thành việc của team product (xem L1-10) |
| Q11 | "Đã chốt" = **khách đã xác nhận**, nên **tạo booking với KOL đó** | Đưa phần tự tạo booking (trước ở B2) vào **A3** |

**Việc Uyên yêu cầu (recap):**
- Anh Duy báo **phần nào vào bản cập nhật cuối tháng 12**.
- Báo **timeline cho đợt test tiếp theo**.

### Kế hoạch làm "một lượt" → bản test V3
Gom tất cả việc còn lại của đợt A thành **một lượt**:
- Đưa lên bản test riêng **`/v3`** để Uyên test 1–2 vòng.
- Đạt thì đưa cùng code lên `/v2` (production).

| Mã | Việc | Ghi chú |
|---|---|---|
| **L1-0** | **Dựng bản test `/v3`** (mục dưới) | Cần anh DA đồng ý thao tác trên host |
| L1-1 | A1: **chỉ sửa lỗi** giao diện (thanh trên cùng, các chỗ dính nhau) | UI tạm hoãn phần làm mới |
| L1-2 | A2: trạng thái **"Đã loại"** + lý do + đưa lại | |
| L1-3 | A3: **giá báo / giá chốt trên thẻ** + kéo sang "Đã chốt" thì **tạo booking** (hộp xác nhận, lấy sẵn giá chốt / brand / campaign / người phụ trách) | Q11 đã trả lời |
| L1-4 | A4: thanh **ngân sách** cạnh "Ước tính KPI" | |
| L1-5 | A8: **báo giá** theo mẫu của Uyên: giá mua, **giá bán gợi ý từ lịch sử** (sửa được), dòng media / freelancer nhập tay, xuất **External** và **P&L** (Excel) | Q1, Q2 đã trả lời |
| L1-6 | A9: **vai trò theo team**. BD xem được cả giá mua (Q8). Account / Management theo bảng A9 (chưa có trả lời riêng, dùng mặc định) | |
| L1-7 | A6: **AI hỏi lại khi brief thiếu** theo danh sách trường ở Q5 + 2 brief mẫu | |
| L1-8 | A5: **Khám phá cho BD** (giá / view / ER, dòng mở rộng xem clip) + **xuất Excel / PDF** có ô "Hiện giá" | |
| L1-9 | A7: **bình luận chung theo campaign** | |
| L1-10 | A10: **nhập dữ liệu** từ folder "Tổng hợp báo giá": làm sạch, chống trùng, ghi Sheet, và nạp **lịch sử giá** để có dữ liệu cho giá gợi ý (L1-5). Dữ liệu chỉ xử lý **trên server** hoặc qua Sheet, không lưu vào repo | Cần quyền đọc folder cho tài khoản Google của dev |

### Bản test `/v3` (L1-0)
- **Vì sao cần:** Uyên muốn test 1–2 vòng trước khi team dùng. Lượt này có nhiều migration (bảng mới, vai trò mới), nên phải chạy thử trên **bản sao dữ liệu** chứ không thử trên production.
- **Cách dựng** (cùng hosting, không tốn thêm tiền):
  - **Code:** cho đường dẫn gốc đọc từ biến lúc build (`BASE_PATH`, mặc định `/v2`) ở `next.config.mjs`, `lib/env.ts`, `lib/ui-shell.ts`; script deploy nhận tham số đích (`v2` | `v3`). Cookie phiên theo path nên `/v2` và `/v3` không lẫn phiên.
  - **Host:**
    - app Node thứ hai `~/markus-v3-app`, gắn vào `booking.markus.agency/v3`;
    - DB riêng, **chép từ DB production** ngay trên server (không mang dữ liệu ra ngoài);
    - file cấu hình riêng trong `~/markus-v3-state/` với **`SHEET_WRITE=0`** (không ghi vào Sheet thật) và **không cài cron** (không nhập Sheet, không chạy job YouTube trên bản test).
  - **Đăng nhập:** dùng chung Google Client ID (cùng origin). Admin duyệt người test ở Quản trị → Người dùng của `/v3`.
  - **Tài nguyên:** thêm khoảng 150–250 MB RAM trong giới hạn 1,5 GB của gói. **Tắt app `/v3` khi không test.**
  - **Làm mới dữ liệu test:** chạy lại bước chép DB khi cần (một script).
- **Không được:**
  - để `/v3` ghi Google Sheet;
  - để `/v3` gửi gì ra ngoài;
  - bật cron trên `/v3`.

### Ghi nhận cho sau (không làm trong lượt này)
- **"Deck nội dung" kiểu SweetDeck** (Uyên gửi 23/12, là app mã nguồn mở công khai): xem nội dung của KOL trên **nhiều nền tảng thành các cột cạnh nhau** để lướt và review nhanh. Anh Huy: "để giai đoạn sau".
  - Ghép với đợt C: nhúng bài đăng vào hồ sơ, lọc theo ngành.
  - Lưu ý kỹ thuật: SweetDeck là app desktop dùng phiên đăng nhập của người dùng. Web app chỉ nhúng được qua **embed chính thức** (YouTube iframe, TikTok embed; Instagram / Facebook cần oEmbed có token), và cần nguồn dữ liệu bài đăng cho TikTok / IG / FB.
- **Crawl tự động / chi phí dữ liệu:** xem `ux-redesign/UOC-TINH-CHI-PHI-API-LUU-TRU.md` (ngoài repo). Đề xuất chạy thử khoảng 100 KOL qua một nhà cung cấp dữ liệu trước khi mua gói lớn. **Giá phải xem lại trên trang nhà cung cấp trước khi mua.**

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
4. **Deploy mỗi thứ Hai** (mục 6), không gom tất cả vào cuối:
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
- **Release bản mới vào thứ Hai 21/12** (anh DA chốt 16/12), sau đó **mỗi thứ Hai một bản**. Từ 17/12 đến 21/12 chỉ có 3 ngày làm việc, nên bản 21/12 chỉ gồm phần lõi (mục 6). Phần còn lại của đợt A sang bản 28/12.
- Dự án nội bộ: không làm báo giá hay chi phí cho việc phát triển.

---

## 2. Đợt A: release T2 21/12 (phần lõi) và T2 28/12 (phần còn lại)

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
- **Ai đọc được (Đạt chốt 22/12, thay luật cũ "ai thấy campaign đều đọc hết"):** câu của team mặc định **nội bộ**; tick "Cho Viewer thấy" thì Viewer mới đọc được. Viewer viết thì ai xem được campaign cũng đọc được.
- **DB:** bảng mới `campaign_comments (id, campaign_id, creator_id null, author_email, body text, created_at, deleted_at null, viewer_visible int default 0)`. Dòng có trước cột này là nội bộ. Bảng `notes` hiện **bắt buộc** gắn creator nên không dùng lại được.
- **Server:** API `GET/POST /v2/api/campaigns/[id]/comments`. Ai thấy campaign thì viết được. Viewer chỉ nhận câu được chia sẻ và câu của mình, lọc ngay trong câu truy vấn; không lộ nội dung, id, số đếm hay cờ của câu nội bộ. Ai được đọc nội bộ do `seesInternal` (`lib/auth/roles.ts`) quyết định, dùng chung với "Đã loại". Xoá mềm: chỉ tác giả hoặc Admin; Viewer xoá câu nội bộ thì nhận 404.
- **UI:** khung "Trao đổi" ở trang campaign (mọi bước) và ở từng KOL trong campaign; tag người bằng `@tên` (danh sách người thấy campaign, từ API bình luận). Team thấy nhãn "Nội bộ" / "Viewer thấy được" trên từng câu; Viewer không có ô tick và nhãn. Chưa làm: đổi trạng thái sau khi gửi.
- **Đạt khi:** người không thấy campaign thì không đọc được bình luận, Viewer không nhận dấu vết nào của câu nội bộ (test API); tải lại vẫn còn.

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
| BD | ✓ (Q8: có) | ✓ | ✓ | Tạo danh sách nháp, xuất báo giá / profile | Của mình | ✓ |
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

## 6. Phân công chi tiết và lịch: **release mỗi thứ Hai**, bản đầu **T2 21/12**

**Nguyên tắc chung:**
- **Release vào thứ Hai hằng tuần:** 21/12 → 28/12 → 04/01 → 11/01…
  - Việc nào chưa xong trước **12h trưa thứ Hai** thì sang bản tuần sau, không kéo lùi ngày release.
  - Buổi chiều thứ Hai dành cho QA, deploy và báo nhóm.
- **Hai người chạy song song** để kịp 21/12, không sửa chung file:
  - **Đp:** phần giao diện (A1, A2, A4, A5.1).
  - **DA (+ AI):** phần đụng giá / báo giá / phân quyền (A3, A8, A9.1).
- Mỗi việc kết thúc bằng một commit xanh (đủ DoD ở mục 0). Đp **tick vào mục 7** và báo một dòng trong nhóm.
- Việc có mã `…-Q` chờ câu trả lời ở mục 5. Đến lúc làm mà chưa có trả lời thì làm theo **mặc định đề xuất**, ghi "tạm thời" trong release note.
- **Lần deploy 21/12 Đp làm cùng DA.** Từ 28/12 Đp tự deploy, DA kiểm tra sau.
- **Không làm cuối tuần** (19–20/12). Nếu kịp thì chỉ làm QA nhẹ.

### Release 1: **T2 21/12** (v1.4.0), lõi cho Booking + BD

| Ngày | Mã | Việc | Người | Xong khi |
|---|---|---|---|---|
| **T4 16/12** 16h | M0 | Họp với Uyên (+ Đp): đi qua plan, hỏi Q1–Q11, **ưu tiên chốt Q1–Q3 (báo giá) và Q8 (quyền)** | DA, Đp, Uyên | Câu trả lời ghi vào mục 5 |
| 16/12 tối | T0 | **Dựng môi trường:** clone nhánh `v2`, Docker MariaDB, `npm ci`, migrate + seed, 131 test xanh, đăng nhập bằng `scripts/dev-session.mjs`, đọc `CLAUDE.md` / `handoff.md` / plan | Đp | Ảnh app ở máy + kết quả test gửi nhóm |
| 16/12 | A0 | Đổi Uyên → Planner, Đp → Admin; xin link Miro + quyền xem deck. (SSH key của Đp **đã có** quyền vào host — chỉ cần Đp thử `ssh -p 2210 … 'echo ok'` một lần) | DA + Đp | Đp vào được Quản trị và SSH ra `ok` |
| **T5 17/12** | A1 | Sửa UI: thanh trên cùng (menu ở avatar, breakpoint ≤ 1280px, `.ask` không tràn) + thanh "N ứng viên" che nút + ô chọn bước kanban bị cắt + `card-head` bị ép | **Đp** | Đo lại ở 1366 / 1180 / 1024 / 900 / 780 / 375px: không đè, không cuộn ngang |
| T5 17/12 | A3 | Giá báo / giá chốt **trên thẻ** Liên hệ: cột giá trong `campaign_entries`, API, lớp quyền `price`, ô sửa trên kanban và bảng, gợi ý giá cũ | **DA** | Test viewer không thấy giá; nhập, tải lại, vẫn còn |
| **T6 18/12** | A2 | "Đã loại" kèm lý do: bảng `campaign_rejections`, op `reject` / `unreject`, nút Loại ở Ứng viên và Liên hệ, mục "Đã loại (N)", nhãn ở Khám phá | **Đp** | Test quyền xanh; loại và đưa lại được |
| T6 18/12 | A9.1 + A8 | Tách quyền `priceBuy` / `priceSell` (vai trò cũ giữ nguyên). **Báo giá 2 bản:** giá bán (markup chung + sửa tay), dòng media / freelancer, tổng và lợi nhuận, xuất External và P&L (CSV + trang in), nhãn "Ước tính" | **DA** | Test BD / viewer không nhận giá mua; số 2 bản khớp |
| **T2 21/12** sáng | A4 + A5.1 | Thanh **ngân sách** cạnh "Ước tính KPI"; Khám phá: cột giá / view TB / ER ở chế độ Bảng + dòng mở rộng xem clip | **Đp** | Ảnh 3 độ rộng; số ngân sách khớp báo giá |
| T2 21/12 sáng | — | Bước hướng dẫn cho A2, A3, A4, A5.1, A8 (có `since: "1.4.0"`, `perm` đúng), câu trả lời mẫu trong `demo.js`, release note | DA + Đp | Tour 0 request ghi |
| T2 21/12 **trước 12h** | QA | Chốt bản: `tsc`, toàn bộ test, chụp 3 độ rộng các màn đã đổi; Uyên test nhanh theo vai trò Booking | Đp + Uyên | Không còn lỗi chặn |
| T2 21/12 chiều | **R1** | **Deploy v1.4.0**: sao lưu DB, deploy, kiểm tra `/` vẫn 302 sang `/v2/` và `/v2/api/version` = 1.4.0; báo nhóm kèm hướng dẫn ngắn | Đp + DA | `DEPLOY_OK` + tin báo trong nhóm |
| Song song | A10-Q10 | Team Booking nhập thêm creator lên khoảng 1.500 vào Sheet | Booking | Sheet đạt số lượng |

**Nếu không kịp trước 12h ngày 21/12, bỏ theo thứ tự:**
1. A5.1 (Khám phá), sang 28/12.
2. A4 (thanh ngân sách), sang 28/12.
3. **Không bỏ** A1, A2, A3, A8: đó là lõi của bản này.

### Release 2: **T2 28/12** (v1.5.0)
| Mã | Việc | Người |
|---|---|---|
| A7 | Bình luận chung theo campaign (bảng `campaign_comments`, API, khung "Trao đổi", tag `@tên`) | Đp |
| A6-Q5Q6 | AI hỏi lại khi brief thiếu + mẫu brief | DA (phần AI) + Đp (giao diện) |
| A5.2-Q7 | Chọn nhiều + "Xuất N profile" cho BD | Đp |
| A9.2-Q8 | Vai trò mới BD / Account / Booking / Management (nếu Q8 đã chốt) | DA |
| A10 | Công cụ nhập hàng loạt nếu team có file Excel | Đp |
| Nợ từ R1 | Những việc bị dời từ 21/12 (nếu có) | — |

### Release 3: **T2 04/01/2027** (v1.6.0) và sau đó, mỗi thứ Hai một bản
Đợt B theo thứ tự ở mục 3: **B3** (% KPI, cảnh báo chậm) → **B2/B8** (tách Booking / Campaign, pre-air checklist) → **B1** (màn Planning) → **B5** (duyệt báo giá) → **B4** (Clipping Report) → **B6** (chấm điểm KOL) → **B7** (Creator / Community). Chia việc giữa DA và Đp vào sáng thứ Hai sau mỗi lần release.

Mỗi bản deploy:
- Release note viết cho người dùng, gắn `perm` đúng: dòng chỉ cho Admin hay Booking thì không báo người khác.
- Có bước hướng dẫn cho tính năng mới, có `since` trên từng bước mới.
- Không bắt người đã xem phải xem lại toàn bộ.

---

## 7. Theo dõi tiến độ (cập nhật khi làm)

| Mã | Người | Release | Trạng thái | Commit | Ghi chú |
|---|---|---|---|---|---|
| T0 | Đp | — | ☑ | — | 131 test xanh trên máy; SSH trả `ok` (thử 22/12) |
| A0 | DA | — | ☐ | | |
| A1 | Đp | 21/12 | ☑ | `8a04da6` | Chưa deploy |
| A3 | DA | 21/12 | ☐ | | |
| A2 | Đp | 21/12 | ☑ | `5616d13` | Chưa deploy. Migration 0009 |
| A9.1 | DA | 21/12 | ☐ | | |
| A8 | DA | 21/12 | ☐ | | |
| A4 | Đp | 21/12 | ☑ | `a533073` | Chưa deploy. Đang tính theo giá tham khảo trên Sheet; có giá báo / giá chốt (A3) trong `entries` thì tự dùng |
| A5.1 | Đp | 21/12 | ☑ | `ff664fe` | Chưa deploy |
| QA + R1 v1.4.0 | Đp + DA | 21/12 | ☐ | | |
| A7 | Đp | 28/12 | ☑ | `a4d386a`, `e937c7f` | Chưa deploy. Migration 0010, 0011. Mặc định nội bộ, tick mới cho Viewer thấy. Gắn @tên chỉ tô nổi, chưa gửi thông báo |
| A6 | DA + Đp | 28/12 | ☐ | | |
| A5.2 | Đp | 28/12 | ☑ | `ee5a5ba` | Chưa deploy. Excel + trang in PDF; giá mặc định tắt, chờ giá bán của A8 |
| A9.2 | DA | 28/12 | ☐ | | |
| A10 | Booking (+ Đp) | 28/12 | ☐ | | |
| R2 v1.5.0 | Đp | 28/12 | ☐ | | |
