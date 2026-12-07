# Kiểm trạng thái invalid trên cây accessibility (Chromium), 2026-12-06

Bản 1.1 (spec `docs/superpowers/specs/2026-12-06-v1.1-design.md` §5.2): mỗi control trong form báo
invalid cho công nghệ hỗ trợ khi và chỉ khi `:state(user-invalid)` đang bật, trên phần tử người
dùng focus. Report này ghi những gì Chromium thật sự đưa ra cây accessibility.

- Script: `docs/superpowers/reports/invalid-state/ax-invalid.mjs`, đọc thuộc tính `invalid` qua CDP
  (`Accessibility.getPartialAXTree`).
- Trang: `probe.html` (HTML thuần) và `components.html` (thư viện, bản build local).
- Chạy: `node docs/superpowers/reports/invalid-state/ax-invalid.mjs probe|components` từ thư mục gốc
  của repo; `components` cần `pnpm build` trước. Thoát với mã 1 khi có dòng lệch.
- Trình duyệt: Chromium của Playwright 1.63.0 (build 1243).

## 1. Probe: `aria-invalid="false"` có thắng trạng thái engine tự suy ra không

Chạy trước khi viết code (plan Task 1, cổng chặn).

| Trường hợp | Mong | Đọc được |
| --- | --- | --- |
| `<input required>` trống | false | false |
| `<select required>` chưa chọn (đối chứng) | true | true |
| như trên, thêm `aria-invalid="false"` | false | false |
| `<input required aria-invalid="false">` | false | false |
| input như trên trong open shadow root | false | false |
| custom element form-associated, role radiogroup, `valueMissing` (đối chứng) | true | true |
| như trên, `internals.ariaInvalid = 'false'` | false | false |
| như trên, role checkbox | false | false |
| `role="combobox" aria-invalid="true"` | true | true |

Kết luận:

- `aria-invalid="false"` và `internals.ariaInvalid = 'false'` đều thắng trạng thái suy ra, ở cả
  phần tử gốc lẫn custom element. Cổng qua.
- Chromium **không bao giờ** suy ra invalid cho `<input>` gốc: không lúc tải, không sau
  `:user-invalid`, không sau một lần submit không thành. Nó có suy ra cho `<select required>` (từ lúc
  tải) và cho custom element form-associated có role (radio-group của 1.0 bị báo invalid từ lúc tải,
  như report 2026-11-07 ghi).
- Vì vậy trước 1.1, trên Chromium: text-field, textarea, number-field và select không bao giờ báo
  invalid; radio-group bắt buộc báo invalid từ lúc tải. Checkbox bắt buộc của 1.0 chưa được đo
  riêng, nhưng là cùng loại custom element có role.

## 2. Tám control của thư viện

Form có text-field, textarea, number-field, select, checkbox và radio-group `required` còn trống;
switch và slider có lỗi tự đặt (`setCustomValidity`). Ba thời điểm: sau khi tải; sau một click vào
nút Send (submit không thành); sau khi sửa từng control.

| Control | Phần tử đọc | Lúc tải | Sau submit | Sau khi sửa |
| --- | --- | --- | --- | --- |
| text-field | input bên trong | false | true | false |
| textarea | textarea bên trong | false | true | false |
| number-field | input bên trong | false | true | false |
| select | combobox bên trong | false | true | false |
| checkbox | host | false | true | false |
| switch | host | false | true | false |
| radio-group | host | false | true | false |
| slider | host | false | true | false |

24/24 dòng khớp.

## 3. Chưa kiểm

- Cây accessibility của Firefox và WebKit: Playwright không có API accessibility cho hai engine
  này. Unit test trên cả 3 engine chỉ kiểm thuộc tính `aria-invalid` và giá trị trong
  `ElementInternals`.
- Lời đọc thật của NVDA và VoiceOver: mục 3 của checklist
  `docs/superpowers/reports/2026-11-06-screen-reader-checklist.md`, việc của người dùng.
