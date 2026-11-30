# TIENDO — BAOTRI Mini (dự án mới)

Cập nhật: 21/11/2026

## Phạm vi và nguyên tắc
- Repo: `Vodanhhp/BaoTri_Mini`, branch `main`, local clone `E:\\BaoTri_Mini`.
- Supabase duy nhất được phép thao tác cho repo mới: **BAOTRI-Mini-New**.
- Supabase Project Ref: `dskeaiyvldiwlsfqkboq`; region Singapore `ap-southeast-1`.
- Hai project cũ chỉ tham khảo, không sửa/xóa: `BAOTRI-Mini-Test` (đang giữ để tham khảo) và `BAOTRI-Mini` (đã Pause).
- Không lấy hoặc dùng credentials từ project cũ. Không đưa service_role/secret key vào frontend hoặc Git.
- Các công việc/thao tác quan trọng phải cập nhật file này.

## Cấu hình kết nối
- Project URL: `https://dskeaiyvldiwlsfqkboq.supabase.co`.
- Frontend dùng `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Publishable key đã được xác minh qua Supabase Project Keys; giá trị được đặt trong build environment của workflow GitHub Pages `.github/workflows/deploy-pages.yml`. Đây là public client key, không phải secret/service_role.
- `.env.example` đã điền URL + publishable key của project mới; copy sang `.env.local` trên máy để chạy local với Cloud Auth.
- GitHub Pages workflow bật `VITE_ENABLE_LOCAL_PREVIEW=true`; chế độ thử Local không cần Cloud.

## Trạng thái Supabase
- Project đã tạo và đang `ACTIVE_HEALTHY`.
- Đã có migrations:
  - `001_identity_and_organizations` (version `20261121022414`)
  - `005_roles_and_permissions` (version `20261121022440`)
  - `006_private_rbac_helpers` (version `20261121022513`)
  - `007_assets_import_permission_and_builtin_roles` (version `20261121022858`)
- Bảng public hiện có: `profiles`, `organizations`, `organization_members`, `roles`, `permissions`, `role_permissions`, `member_roles`; tất cả bật RLS.
- Catalog hiện có **27 permission codes** (đã bổ sung `assets.import` để khớp dự án cũ); profile trigger `on_auth_user_created` gọi `handle_new_auth_user()`.
- Kiểm tra số bản ghi (21/11): organizations=0, roles=0, permissions=27, role_permissions=0, profiles=0. Chưa tạo Auth user hoặc tổ chức đầu tiên.
- Các helper RBAC nằm schema `private`: `is_org_member`, `has_org_role`, `has_org_permission`.
- Migration 007 tạo trigger seed tự động 3 role và permission grants khi organization mới được tạo; role grants: Admin 27, Technician 17, Viewer 10. Helper seed nằm private, đã revoke EXECUTE khỏi PUBLIC/anon/authenticated.
- Bootstrap script an toàn (template, chưa chạy): `supabase/bootstrap/first_admin_org.sql`. Cần tạo Auth user đầu tiên qua Dashboard, thay email/tên tổ chức trong script, chạy một lần trên project mới.

## Ba cấp tài khoản (giữ nguyên mô hình cũ)
Role codes: `admin`, `technician`, `viewer`.

- **Admin** — 27 permissions: toàn bộ catalog; gồm quản lý Users/Roles, cấu hình, xóa/import thiết bị, và toàn quyền các module.
- **Technician (Kỹ thuật viên)** — 17 permissions: dashboard; assets.view/create/update; inventory.view/create/update/adjust; maintenance.view/create/update; checklist.view/result.create; logs.view/create; reports.view; settings.view. Không có quyền quản trị Users/Roles, cấu hình, xóa.
- **Viewer (Người xem)** — 10 permissions read-only: assets.view, checklist.view, dashboard.view, inventory.view, logs.view, maintenance.view, reports.view, roles.view, settings.view, users.view.

Permission catalog hiện có 27 code:
`dashboard.view`, `assets.view`, `assets.create`, `assets.update`, `assets.delete`, `assets.import`, `inventory.view`, `inventory.create`, `inventory.update`, `inventory.adjust`, `inventory.delete`, `maintenance.view`, `maintenance.create`, `maintenance.update`, `maintenance.delete`, `checklist.view`, `checklist.template.manage`, `checklist.result.create`, `logs.view`, `logs.create`, `reports.view`, `settings.view`, `settings.manage`, `users.view`, `users.manage`, `roles.view`, `roles.manage`.

## Repo / ứng dụng hiện tại
- React 18 + TypeScript + Vite; Supabase Auth đăng nhập; Dexie/IndexedDB lưu thiết bị Local.
- Chưa có đăng ký tự do trong giao diện. Chưa có UI quản lý user/role.
- GitHub Pages: `https://baotri.vieclamhp247.com/`.
- Local preview được bật trong workflow build Pages.
- Thiết bị vẫn Local-only; chưa sync Cloud, chưa có data isolation trên Local.
- Tính năng thiết bị đã có: CRUD (lưu kho/khôi phục), tìm kiếm/lọc/sắp xếp/dashboard, ảnh tối đa 8 ảnh JPEG nén, QR, in tem 50x30mm và in chi tiết.

## Việc tiếp theo
1. Hoàn tất bootstrap tổ chức đầu tiên và tài khoản Admin; việc tạo Auth user đầu tiên cần thực hiện qua Supabase Dashboard (Auth > Users) do chưa có công cụ Auth Admin an toàn được kết nối. Trigger sẽ tự tạo profile.
2. Tạo organization đầu tiên, membership Admin và gán role/permissions theo schema RBAC; xác minh bằng SQL read-only.
3. Không mở signup tự do; kiểm tra cấu hình Auth signups bị tắt trong Dashboard trước khi phát hành.
4. Kiểm tra đăng nhập trên GitHub Pages và local; sau đó triển khai luồng tạo user/đổi role Admin có kiểm soát.
5. Kiểm thử browser PC/mobile, thiết bị Local, máy in tem trước các tính năng tiếp theo.

## Nhật ký công việc
### 21/11/2026
- Đã xác nhận Project BAOTRI-Mini-New active healthy và credentials public client khớp cấu hình build.
- Đã kiểm tra database: 4 migrations đã chạy; 7 bảng identity/RBAC; catalog 27 permissions; chưa có organization/user/role assignments.
- Đã xác nhận mô hình 3 role và permission grants từ database Test cũ theo dạng read-only để giữ đúng thiết kế (không chỉnh sửa project cũ).
- Đã tạo file TIENDO để ghi lại các công việc và quyết định quan trọng từ nay về sau.
- Đã áp dụng Migration 007 trên BAOTRI-Mini-New: thêm `assets.import`, tạo private seed helper + trigger auto-seed roles/permissions mỗi organization. Migration source được commit vào repo.
- Đã kiểm thử trong transaction rollback-only: Auth user trigger tạo profile; tạo organization trigger sinh đúng 3 role; counts Admin=27, Technician=17, Viewer=10; Admin helper xác nhận `admin`, `users.manage`, `assets.import`. Toàn bộ test fixture đã ROLLBACK; database không lưu user/org thử nghiệm.
- Đã chạy Supabase Security Advisor sau migration: không có lints.
- Đã thêm template bootstrap first Admin + organization; chưa chạy và chưa tạo tài khoản thật.

## Commit tham chiếu
- Migration 007 source: `83b87a691a1008d1ebd6050f65db72c70a63eef3`.
- Bootstrap script: `c1a581d4535645012903428479f9f76cc9457deb`.
- TIENDO được tạo và cập nhật trong các commit: `136f3601d5f4fe9a0d40deb0f5af61371b3ebe9`, `0a4eb71f1e7906676097311d1856d8e7646c725b`, `0da54a671c870f181f2d8e53c7787f1b2fe85fda`.

### Cấu hình key sửa lỗi (21/11/2026)
- So sánh trực tiếp workflow với Supabase Project Keys phát hiện publishable key trong workflow thiếu ký tự `k` trước `0EY`; đã sửa về đúng key hiện tại.
- Đã cập nhật `.env.example` để dùng URL và key của BAOTRI-Mini-New, thuận tiện tạo `.env.local` local.
- Commit sửa workflow: `c9cfb386206990d64e09ba99562330146174ef9f`; commit `.env.example`: `5b5a5de5ea530f4b7f3ce85f7832bc41b41f2499`.
- Các commit trên kích hoạt GitHub Pages workflow build/deploy; trạng thái run chưa kiểm tra được qua kết nối GitHub hiện có.

## Tiến độ tiếp tục: Auth + Local/Cloud thiết bị (21/11/2026)
### Supabase migrations 008–010 (chỉ project BAOTRI-Mini-New)
- **008 Cloud asset sync and locking**: tạo bảng `assets`, `asset_import_receipts`, `asset_edit_locks`, `asset_mutation_receipts`. Cloud thiết bị chỉ SELECT trực tiếp; mọi import/update qua RPC kiểm tra permission.
- Import Local→Cloud giữ UUID + mã quản lý; kiểm tra trùng UUID/code; không tự ghi đè; idempotent theo mutation UUID.
- Lock chỉnh sửa thiết bị có lease 75 giây, renew heartbeat; khóa gắn user+device, PC và Mobile khác device ID sẽ bị chặn khi cùng hồ sơ. Mutation dùng lock token + expected Cloud updated_at + receipt để retry an toàn.
- 009: Auth user được mời có membership status `invited`; sau xác nhận email, trigger Auth tự chuyển membership sang `active`.
- 010: chuyển các SECURITY DEFINER implementation sang schema `private`; public RPC wrapper là SECURITY INVOKER. Receipt/lock table có policy deny direct. Security Advisor hiện **0 lints**.
- Test rollback-only đã chạy thành công: Auth profile trigger, tổ chức auto-seed roles, Admin import, import retry, PC lock và Mobile conflict, Cloud mutation/replay receipt, release lock, invite activation; test Technician 17 quyền và Viewer read-only; test public invoker wrappers. Mọi fixture đều rollback.
### Frontend
- Thêm `organizationContext`: đọc membership, role, permission và tổ chức đang hoạt động.
- Local IndexedDB nâng version 3: tách scope theo organization UUID; Local Preview dùng scope riêng `local-preview`; tạo bảng Cloud links và mutation queue. Tránh dữ liệu Preview lẫn dữ liệu tài khoản.
- Đăng nhập không signup tự do; thêm Forgot password và screen đặt password mới.
- Tài khoản Admin có nút Tài khoản để mời email với role Admin/Kỹ thuật viên/Người xem.
- Edge Function `invite-org-member` đã deploy **ACTIVE, version 4**, verify JWT; server-side kiểm tra `users.manage`; mời Auth user, tạo membership + member_roles; user được mời phải xác nhận email và đặt mật khẩu lần đầu. User chưa xác nhận nhưng đã tồn tại cần resend invite thủ công từ Dashboard.
- Cloud panel: import Local có chọn/batch; tải Cloud về Local; kiểm tra UUID/code; nhận biết pending mutation và retry đúng snapshot; conflict khi Local+Cloud cùng sửa; ảnh vẫn chỉ Local.
- Sửa thiết bị Cloud: acquire/heartbeat/release lock; Local snapshot và mutation queue lưu trước, sau đó Cloud RPC; nếu Cloud chưa xác nhận thì giữ Local snapshot + pending để retry; lưu kho/khôi phục Cloud cũng qua lock + mutation. Viewer chỉ xem/tải Local, không sửa.
- Chưa có tạo Cloud trực tiếp vì mã thiết bị vẫn nhập thủ công; chưa cấu hình quy tắc sinh mã.
### Trạng thái khởi tạo (chưa có user)
- 0 profiles, 0 organizations, 0 assets, 0 roles, 0 role_permissions; permissions catalog 27.
- Template bootstrap first Admin/org đã có: `supabase/bootstrap/first_admin_org.sql`. Cần tạo Auth user đầu tiên trong Dashboard (email + password do người dùng tự đặt, xác nhận email), rồi chạy script bootstrap trên project mới; chưa chạy script.
### Thiết lập Dashboard cần hoàn tất thủ công (tool chưa có quyền Auth settings)
- Auth > URL Configuration: Site URL `https://baotri.vieclamhp247.com`; allow redirects `https://baotri.vieclamhp247.com/**`, `http://localhost:5173/**`, `http://127.0.0.1:5173/**`.
- Tắt `Allow new users to sign up` / signup tự do.
- Bật xác nhận email; SMTP cần cấu hình nếu muốn gửi invitation/password recovery ổn định (email mặc định Supabase giới hạn).
- Lưu ý redirectTo của Edge Function invitation là custom domain; nếu chưa allowlist thì email invite có thể lỗi.
### CI / browser verification
- GitHub Actions build đang được sửa theo lỗi TypeScript/JSX phát hiện bởi CI; chưa coi build/deploy đạt cho đến khi run mới nhất xanh.
- Chưa thử đăng nhập bằng user thật, invitation email, browser PC/Mobile, Local↔Cloud, printer. Chưa có organization/user thật.

## Kiểm thử & triển khai checkpoint 21/11/2026 (đã hoàn tất code)
- Build CI `npm run build` (TypeScript + Vite) thành công ở commit `1c90ccbabf959ccbacc740550f1879c425956a73`; Pages deployment run `44858007589` completed/success.
- Đã hợp nhất workflow GitHub Pages vào `.github/workflows/pages.yml`, build có URL + publishable key + Local Preview, giữ CNAME custom domain. Xóa workflow Pages trùng để tránh concurrency cancel.
- Cloud conflict handling: nếu Local và Cloud cùng đổi, tạo mutation conflict và yêu cầu Admin/Technician chọn rõ **Cloud** hoặc **Local**; Cloud-wins giữ ảnh Local; Local-wins ghi Cloud qua lock và receipt. Không auto-overwrite.
- Frontend có scope Local theo organization; Local Preview tách riêng. PC/Mobile từng browser có device ID riêng, khóa Cloud chặn sửa song song.
- GitHub Pages custom domain: `https://baotri.vieclamhp247.com/`; deployment đã success ở commit trên. Publishable key trong workflow và `.env.example` đối chiếu exact-match Supabase Project Keys.
- Edge Function `invite-org-member` version 4 active; CORS production + localhost. Auth invite email metadata `must_set_password=true`; người nhận được yêu cầu đặt mật khẩu lần đầu.
- **Chưa có tài khoản Auth/org/thiết bị thật**; tất cả DB integration tests rollback. Bước bootstrap Admin vẫn phải thực hiện trên Dashboard (email + password do user tự chọn), sau đó chạy `supabase/bootstrap/first_admin_org.sql`. Chưa thực hiện test browser/email invitation/PC-Mobile thật.
- Auth Settings cần user thao tác: site URL/redirect allowlist, disable free signup, email confirmation, SMTP. Chi tiết ở `supabase/bootstrap/README.md`.

## Khôi phục migration source và đồng bộ version (21/11/2026)
- Đã bổ sung source migrations 001, 005, 006 (trước đó chỉ có trong migration history Supabase, chưa có file repo), phục hồi từ schema lịch sử cũ và tương thích với private helper migration.
- Đã sửa tên file source 008, 009, 010 để version prefix khớp chính xác Supabase migration history:
  - `20261121023532_008_cloud_asset_sync_and_locking.sql`
  - `20261121024116_009_activate_invited_memberships_on_email_confirm.sql`
  - `20261121024405_010_private_cloud_sync_rpc_wrappers.sql`
- Repo migrations hiện đầy đủ và khớp 7 version đã ghi trong Supabase: 001, 005, 006, 007, 008, 009, 010. Không tạo migration trùng.
- Kiểm tra cuối: database vẫn trống profiles/org/members/assets/roles/grants/locks/receipts; permissions=27. Các security-definer implementation nằm private; public RPC wrappers SECURITY INVOKER. Security Advisor 0 lints.

### Xác nhận CI/Pages lần cuối
- Commit `8d02b31b2df820318a5756e35e4008c29d44cafb`: Build `44858242873` success và Pages deploy `44858242963` success. Custom domain được giữ trong artifact.


## Khởi tạo tài khoản thật đầu tiên (21/11/2026)
- Người dùng đã tạo và xác nhận email thành công trong Auth của **BAOTRI-Mini-New**:
  - `[email Super Admin đã xác thực]`
  - `tuanluongpham@gmail.com`
- Đã tạo tổ chức `BAOTRI Mini` và gán thành viên:
  - `[email Super Admin đã xác thực]`: membership `admin`, RBAC role `admin`, trạng thái active, 27 permissions.
  - `tuanluongpham@gmail.com`: membership legacy `user`, RBAC role `viewer`, trạng thái active, 10 read-only permissions.
- Xác minh SQL JOIN trực tiếp Auth users → organization_members → member_roles → roles → role_permissions; kết quả đúng như phân quyền dự kiến.
- Lưu ý schema: `organization_members.role` hiện chỉ chấp nhận `admin` hoặc `user`; phân biệt Technician/Viewer phải dựa vào `member_roles` + `roles.code`. Không ghi `viewer` vào cột legacy role.
- Template `first_admin_org.sql` hiện chỉ bootstrap Admin; khi mở rộng cần bổ sung hỗ trợ gán user thứ hai (hoặc nhiều thành viên) qua backend an toàn.
- Security Advisor sau bootstrap có 1 cảnh báo WARN: Auth Leaked Password Protection đang tắt. Cần bật trong Auth password/security settings trước khi phát hành.
- Chưa xác nhận đăng nhập UI, invitation, và hành vi thực tế trên trình duyệt PC/mobile; SQL phân quyền đã xác minh.


## Super Admin tạo khách hàng (21/11/2026)
- Đã tạo nhánh `feature/super-admin-customer-provisioning` để triển khai module chủ nền tảng, chưa nhập vào main.
- Thêm `PlatformAdminPanel` và nút Quản trị nền tảng chỉ hiển thị cho email chủ sở hữu đã xác thực `[email Super Admin đã xác thực]`.
- Edge Function `platform-create-customer` đã deploy lên BAOTRI-Mini-New, ACTIVE version 1, verify_jwt=true. Backend xác minh JWT bằng Auth Admin API và kiểm tra email chủ sở hữu ở server; không dùng metadata do người dùng tự sửa để cấp quyền.
- Luồng tạo khách hàng: nhập tên tổ chức + email Admin đầu tiên; hệ thống tìm Auth user (nếu đã có) hoặc gửi invitation; tổ chức mới được trigger tạo 3 built-in roles/permission grants; gán Admin vào tổ chức; rollback dữ liệu tổ chức/role/member nếu gán membership thất bại.
- User mới nhận email mời và tự đặt mật khẩu; user Auth hiện hữu đã xác nhận được thêm vào tổ chức trực tiếp; user hiện hữu chưa xác nhận có membership trạng thái invited chờ xác nhận.
- Frontend thay đổi nằm trên branch; cần CI build trước khi merge. Edge Function đang ACTIVE nhưng UI chưa được đưa lên Pages do branch chưa merge.
- Giới hạn hiện tại: owner allowlist đang cố định server-side theo email chủ sở hữu; khi thay email chủ nền tảng phải cập nhật function. Cần kiểm thử chức năng tạo tổ chức bằng tài khoản owner thật sau khi UI được build/merge.
- Cần bật/tối ưu Auth email SMTP và kiểm tra URL redirect allowlist để invitation email gửi/hoạt động ổn định.


## Hoàn tất module tạo khách hàng từ Super Admin (21/11/2026)
- PR #2 đã merge vào `main`, merge commit `7f1bbbb268691594418433702e79738933d39ca1`.
- Thành phần giao diện: `src/PlatformAdminPanel.tsx`; App hiển thị nút **Quản trị nền tảng** chỉ cho email owner `[email Super Admin đã xác thực]`.
- Backend: Edge Function `platform-create-customer`, ACTIVE version 2, verify_jwt=true. Server kiểm tra token thật qua Auth Admin API và so email đã xác thực với owner allowlist.
- Quy trình: nhập tên tổ chức + email Admin + tên hiển thị; tìm Auth user hiện có hoặc gửi invite; trigger tạo roles/permissions; gán Admin đầu tiên. Tổ chức mới tách tenant bằng organization_id; không tự động thêm user owner vào tổ chức khách hàng.
- Nếu email Admin đã tồn tại và xác nhận, gắn tài khoản đó vào tổ chức mới; nếu là user mới thì gửi invite để tự đặt mật khẩu; nếu Auth user chưa xác nhận thì membership chờ invited→active theo trigger migration 009.
- Test SQL transaction rollback trên database thật: tạo organization test rồi xác minh 3 system roles và grants Admin=27, Technician=17, Viewer=10; ROLLBACK toàn bộ fixture, không để lại dữ liệu thử.
- CI Build and test trên PR #2 đã success (run `44859135520`); Pages build artifact trên main đã success ở run `44859195690`, deployment đang hoàn tất tại thời điểm ghi log.
- Chưa thực hiện end-to-end qua giao diện bằng session owner thật, chưa gửi invite email thử và chưa xác minh khách hàng mới đăng nhập. Chỉ test thành công code build + role-seed database rollback.
- Chủ sở hữu hiện cố định theo email `[email Super Admin đã xác thực]` ở cả UI và Edge Function. Nếu đổi tài khoản chủ nền tảng, phải thay allowlist ở cả hai nơi; về lâu dài nên chuyển sang bảng platform_owners/role claim do backend quản lý.
- Security Advisor vẫn còn cảnh báo Auth Leaked Password Protection disabled. Tính năng này chỉ có trên Supabase Pro trở lên; nếu giữ Free plan, áp dụng password length/complexity controls sẵn có và không dùng mật khẩu đã chia sẻ qua chat.


## Quản trị nền tảng: thống kê doanh nghiệp và tài khoản (21/11/2026)
- Mở rộng `src/PlatformAdminPanel.tsx`: cùng màn hình Quản trị nền tảng hiện có dashboard tổng quan và bảng theo từng doanh nghiệp; vẫn giữ form tạo khách hàng.
- Dashboard hiển thị tổng doanh nghiệp (active/suspended), tổng Auth accounts duy nhất (confirmed/unconfirmed), tổng memberships và memberships theo trạng thái.
- Bảng doanh nghiệp hiển thị số user duy nhất trong từng tổ chức, active/invited memberships và ngày tạo. Một Auth user tham gia nhiều tổ chức chỉ tính một lần ở tổng Auth, nhưng tính một user ở mỗi tổ chức.
- Tạo Edge Function `platform-get-overview` trên BAOTRI-Mini-New, ACTIVE version 1, `verify_jwt=true`. Function kiểm tra JWT thật qua Auth Admin API và chỉ owner email `[email Super Admin đã xác thực]` được xem thống kê; service-role chỉ dùng server-side.
- Endpoint đọc organizations + memberships và phân trang Auth users để đếm chính xác tổng tài khoản, không đưa email người dùng ra dashboard.
- Kiểm tra dữ liệu hiện tại trước khi triển khai: 2 tổ chức active, 2 Auth accounts, 3 memberships (3 active); BAOTRI Mini có 2 thành viên, BAOTRI Mini Test 02 có 1 thành viên.
- Đang chờ CI build/PR và kiểm thử giao diện với owner session. Chưa đánh dấu hoàn tất E2E cho đến khi dashboard tải số liệu thật trên website.


## Hoàn thiện mục Quản lý tài khoản trong tổ chức (21/11/2026)
- Mở rộng `src/OrganizationMembersPanel.tsx`: dashboard thống kê tổng thành viên / đang hoạt động / chờ xác nhận / tạm khóa; danh sách email, tên, vai trò, trạng thái membership, tình trạng xác nhận email và ngày tham gia; tìm kiếm + làm mới.
- Bổ sung thao tác gửi email reset mật khẩu, tạm khóa, mở khóa và xóa khỏi tổ chức. Reset chỉ gửi recovery email để người dùng tự đặt mật khẩu; không cho reset tài khoản chưa xác nhận email.
- Tạm khóa chỉ đổi `organization_members.status` trong tổ chức hiện tại; không ban Auth user toàn cục. Mở khóa đưa membership về `active` nếu email đã xác nhận, nếu chưa thì về `invited`.
- Xóa thành viên chỉ xóa membership (các role assignment cascade theo FK); giữ Auth user, profile và dữ liệu lịch sử. Không cho tự thao tác tài khoản đang đăng nhập, Admin hoặc role không xác định.
- Giao diện mời mới chỉ cho chọn Technician / Viewer; không cho Admin tổ chức tạo thêm Admin. Edge Function `invite-org-member` được cập nhật version 5, phân trang Auth user và từ chối role `admin`.
- Tạo Edge Function `manage-organization-members` ACTIVE version 1, `verify_jwt=true`; backend xác minh JWT, membership active, quyền `users.manage`/Admin, kiểm tra target thuộc đúng organization và bảo vệ Admin/self. Service-role chỉ chạy phía server.
- Không cần migration DB mới: sử dụng trạng thái membership `active`, `invited`, `suspended` hiện có và FK cascade đã kiểm tra. Đã kiểm tra schema FK `member_roles.member_id` cascade khi xóa membership.
- Đã cập nhật CSS responsive cho desktop/mobile. Chưa hoàn tất kiểm thử end-to-end trên web với session thật; cần CI build, merge và kiểm tra danh sách/reset email/khóa/mở/xóa trên tổ chức thử nghiệm trước khi đánh dấu hoàn tất.


### Chuan hoa co chu giao dien (21/11/2026)
- Tích hợp chuẩn hóa cỡ chữ tiêu đề, thống kê, panel, nút và các màn hình Cloud/bảo dưỡng/QR trên desktop và mobile.
- Giữ vùng in ấn không bị tác động; input mobile vẫn tối thiểu 16px để tránh iOS tự phóng to khi nhập.
- Phần CSS này được gộp cùng PR hoàn thiện quản lý tài khoản để tránh hai thay đổi cùng sửa cuối stylesheet.


### Rà soát bảo mật bổ sung cho quản lý tài khoản (21/11/2026)
- Edge Function `manage-organization-members` nâng lên ACTIVE version 2, `verify_jwt=true`.
- Backend chỉ cho phép thao tác reset/khóa/mở/xóa với thành viên có role Technician hoặc Viewer; role Admin hoặc role không xác định đều bị từ chối ngay cả khi gọi API trực tiếp.
- GitHub Actions sau khi sửa lỗi JSX duplicate attribute: Build and test run `44861853971` success; Validate BAOTRI Mini run `44861853987` success.
- PR #5 đã merge squash vào main, commit `aad91ca326209d70dd419766a624c2741d75d8f5`. Sau đó commit bảo mật bổ sung trên main: `8970c055262d02cb144331c6f3fd69cfca738ca0`.
- Còn bước nghiệm thu trên trình duyệt bằng Admin thật: kiểm tra danh sách/thống kê, gửi email reset, khóa/mở và xóa một thành viên thử nghiệm; xác nhận user Technician/Viewer bị chặn quản trị.


## Cập nhật quản trị và phân quyền (21/11/2026)
### Xác nhận thực tế
- Edge Function `manage-organization-members` đã sửa lỗi tách Bearer token: thay regex sai bằng parse header `/^Bearer\\s+(.+)$/i`; deploy thành công ACTIVE version 5, `verify_jwt=true`.
- Người dùng đã tải lại trang và xác nhận mục **Tài khoản** hiển thị danh sách/thống kê bình thường.
- Người dùng đã thử xóa `tuanluongpham@gmail.com` khỏi tổ chức rồi thêm lại; tài khoản Auth đã xác nhận email được thêm trực tiếp ở trạng thái active, không cần xác nhận email lần nữa. Đây là hành vi đúng theo thiết kế hiện tại. Tài khoản Auth mới hoặc chưa xác nhận vẫn đi theo luồng invitation/confirmation.
- Chưa ghi nhận kết quả E2E của reset mật khẩu và suspend/reactivate; cần kiểm thử riêng trước khi nghiệm thu các thao tác này.

### Công việc tiếp theo: phân quyền thành viên
- Bổ sung chức năng đổi vai trò trực tiếp trong bảng **Tài khoản** của tổ chức: Technician ↔ Viewer.
- Chỉ Admin có quyền thực hiện; không cho đổi vai trò bản thân, Admin hoặc role không xác định. Phạm vi thay đổi chỉ trong organization hiện tại.
- Backend phải kiểm tra JWT, membership active, quyền `users.manage`, target membership thuộc đúng organization; cập nhật `member_roles` an toàn, bảo đảm mỗi thành viên chỉ có role hợp lệ theo thiết kế.
- Đổi role không thay đổi trạng thái membership: nếu đang suspended thì vẫn suspended; không tự kích hoạt lại. Không sửa legacy `organization_members.role` (chỉ giữ `admin/user`); role thực tế được xác định qua `member_roles` + `roles.code`.
- UI hiển thị vai trò hiện tại và thao tác đổi có xác nhận; cập nhật danh sách/thống kê sau khi thành công.

### Công việc tiếp theo: vòng đời doanh nghiệp trên Quản trị nền tảng
- Bổ sung thao tác **Ngừng hoạt động / Kích hoạt lại** doanh nghiệp cho Super Admin. Ngừng hoạt động phải chặn thành viên sử dụng tenant đó, nhưng giữ nguyên Auth users, memberships, dữ liệu và lịch sử để có thể khôi phục.
- Nghiên cứu và thiết kế riêng quy trình **xóa doanh nghiệp**; không hard-delete ngay. Cần xác nhận nhiều bước, sao lưu/đối soát, chính sách lưu trữ và xử lý quan hệ FK/dữ liệu phụ thuộc trước khi thực hiện xóa vĩnh viễn. Không ảnh hưởng các tổ chức khác hoặc Auth user dùng chung nhiều tổ chức.
- Backend phải xác thực owner Super Admin ở server-side; không chỉ dựa vào ẩn/hiện nút trên frontend.

### Quy tắc giao diện quản trị theo thiết bị
- Các chức năng **Quản trị nền tảng** và **Quản lý tài khoản tổ chức** chỉ hiển thị/được thao tác trên PC; trên mobile ẩn hoàn toàn, kể cả khi đăng nhập Super Admin hoặc Admin tổ chức.
- Nghiệp vụ thường ngày (thiết bị, bảo trì và các chức năng nghiệp vụ được cấp quyền) vẫn hỗ trợ PC và mobile.
- Giới hạn PC/mobile là quy tắc UX, không phải biện pháp bảo mật. Backend vẫn phải kiểm tra quyền độc lập với loại thiết bị; không cho phép truy cập quản trị chỉ vì gọi API từ PC.

### Thứ tự triển khai đề xuất
1. Hoàn thiện đổi role Technician/Viewer trong tổ chức, gồm backend + UI + kiểm thử.
2. Ẩn các mục quản trị trên mobile, kiểm tra responsive và bảo đảm backend authorization không phụ thuộc thiết bị.
3. Bổ sung suspend/reactivate organization cho Super Admin, kiểm tra tenant isolation.
4. Thiết kế và rà soát an toàn quy trình xóa vĩnh viễn doanh nghiệp trước khi triển khai.
5. Nghiệm thu E2E: đổi role; quyền thực tế Technician/Viewer; tài khoản suspended; organization suspended; Super Admin/Admin trên PC và mobile.


## Hoàn thiện đổi vai trò thành viên Technician / Viewer (21/11/2026)
- PR #6 đã merge squash vào `main`, commit `ddce5fbf71926a86c788a7e074c2cd13fca1acca`.
- UI `src/OrganizationMembersPanel.tsx`: thêm nút **Đổi vai trò** tại từng dòng thành viên; thao tác có hộp xác nhận và tải lại danh sách sau khi thành công.
- Chỉ cho đổi qua lại giữa **Kỹ thuật viên (Technician)** và **Người xem (Viewer)** trong đúng tổ chức đang quản lý.
- Backend `manage-organization-members`: action `change_role`; xác minh JWT, membership active của người thao tác, bắt buộc actor có role Admin; target phải thuộc organization; từ chối tự đổi, Admin, role không xác định hoặc thành viên có nhiều role assignment; chỉ chấp nhận built-in role đang active của chính organization.
- Thay role không sửa `organization_members.role` legacy, không đổi membership status; tài khoản đang suspended vẫn suspended, invited vẫn invited. Khi gán role mới thất bại, backend thử khôi phục role assignment cũ và báo lỗi rõ nếu khôi phục cũng thất bại.
- CI trên PR #6: Validate BAOTRI Mini run `44863272962` success; Build and test run `44863273022` success (npm ci + npm run build).
- Edge Function `manage-organization-members` đã deploy lên BAOTRI-Mini-New, ACTIVE version 6, `verify_jwt=true`.
- **Chưa nghiệm thu E2E trên trình duyệt**: cần Admin thật đổi Technician → Viewer → Technician; xác minh quyền thực tế bị thu hẹp/mở lại; kiểm tra đổi role không tự mở khóa tài khoản suspended; kiểm tra API từ chối non-Admin, self, Admin target và role không hợp lệ.
- Người dùng cần đồng bộ local branch sau khi merge: `git checkout main` rồi `git pull`; branch triển khai `feature/member-role-management` đã được merge.


## Sắp xếp chức năng quản trị vào menu Cài đặt (21/11/2026)
- Đưa **Quản lý tài khoản tổ chức** và **Quản trị nền tảng** khỏi thanh công cụ chính vào menu **Cài đặt** trên giao diện PC.
- Menu chỉ xuất hiện với Admin tổ chức và Super Admin; từng mục tiếp tục kiểm tra điều kiện quyền hiện có trước khi mở panel.
- Ẩn hoàn toàn menu quản trị trên màn hình có chiều rộng 760px trở xuống (gồm điện thoại); không thay đổi API/Edge Function/RBAC, backend vẫn là nơi xác thực quyền.
- Không bổ sung luồng chọn/chuyển tổ chức tự động; giữ nguyên hành vi hiện tại.
- Cần CI build và kiểm thử giao diện thực tế trên PC/mobile sau khi merge.

## Quy tắc chọn tổ chức sau đăng nhập (21/11/2026)
- **Yêu cầu kiến trúc đã được người dùng xác nhận:** sau khi đăng nhập, ứng dụng tải danh sách tổ chức mà tài khoản có membership đang hoạt động và tổ chức cũng đang hoạt động.
- Nếu tài khoản chỉ có **một tổ chức** hợp lệ, tự động vào tổ chức đó.
- Nếu tài khoản có **từ hai tổ chức trở lên**, bắt buộc hiển thị màn hình **Chọn tổ chức làm việc** trước khi mở màn hình nghiệp vụ; người dùng chọn đúng doanh nghiệp cần làm việc/hỗ trợ.
- Membership `suspended`, `invited` hoặc tổ chức không active không được đưa vào danh sách lựa chọn.
- Không làm dropdown chuyển đổi tổ chức trong lúc đang làm việc. Muốn đổi tổ chức, người dùng đăng xuất rồi đăng nhập lại và chọn tổ chức khác.
- Tổ chức đã chọn là phạm vi áp dụng cho Local data, Cloud data, quyền RBAC và các thao tác nghiệp vụ; không cấp quyền chéo giữa các tenant.
- Đã bắt đầu triển khai trên branch `feature/organization-login-chooser`: sửa `src/App.tsx` để không tự chọn phần tử đầu tiên khi có nhiều organization contexts; thêm màn hình chọn tổ chức sau đăng nhập; bỏ select chuyển tổ chức khỏi topbar; thêm CSS cho danh sách lựa chọn.
- Chỉ dùng membership/RLS và role grants hiện có; **không thay đổi schema, migration, Auth flow hoặc Edge Functions** trong phạm vi giao diện này.
- Bổ sung an toàn khi đổi tài khoản: xóa ngay organization contexts và organizationId của phiên trước khi tải context cho user mới, tránh hiển thị tạm dữ liệu/tenant cũ nếu tài khoản mới đang tải hoặc truy vấn lỗi.
- CI build/validate, kiểm thử chọn một tổ chức/nhiều tổ chức, kiểm tra membership suspended và kiểm tra tenant isolation còn chờ.

## Chuyển Cài đặt vào thanh menu bên trái (21/11/2026)
- Theo yêu cầu đã thống nhất, chuyển điểm truy cập **Cài đặt** khỏi topbar sang thanh điều hướng bên trái, đặt cùng nhóm với các mục Thiết bị để tạo cấu trúc mở rộng cho các chức năng cài đặt về sau.
- Cài đặt hiện mở nhóm mục con: **Quản lý tài khoản** (chỉ Admin của tổ chức hiện tại) và **Quản trị nền tảng** (chỉ Super Admin theo allowlist hiện có).
- Không thay đổi component quản trị, backend authorization, RBAC hoặc Supabase schema; chỉ thay đổi vị trí và cách mở các mục quản trị.
- Thanh sidebar và mục quản trị tiếp tục không hiển thị trên giao diện mobile theo quy tắc responsive hiện có; backend vẫn là lớp bảo vệ quyền thực tế.
- Đã triển khai trên branch `feature/settings-sidebar-menu`: cập nhật `src/App.tsx`, `src/style.css`.
- CI, kiểm tra giao diện PC/mobile và xác nhận Pages deploy còn chờ.


## Hồ sơ cá nhân và thông tin đăng nhập (21/11/2026)
- Bổ sung màn hình **Hồ sơ cá nhân** để mọi tài khoản đã đăng nhập tự cập nhật họ tên, số điện thoại và ngày sinh.
- Họ tên + số điện thoại lưu trong bảng profiles theo đúng auth.uid(); ngày sinh lưu trong Auth user metadata, không thêm vào bảng hồ sơ đang có chính sách đọc hồ sơ các thành viên cùng tổ chức, tránh lộ ngày sinh cho người khác.
- Cho phép người dùng tự yêu cầu đổi email đăng nhập qua supabase.auth.updateUser({email}); email chỉ đổi sau quy trình xác nhận của Supabase. Cho phép tự đổi mật khẩu qua Supabase Auth; không lưu mật khẩu dạng văn bản trong database.
- Mục **Hồ sơ cá nhân** xuất hiện với mọi tài khoản trong Cài đặt; thêm lối mở nhanh từ thẻ tài khoản trên topbar để dùng được cả khi sidebar ẩn ở màn hình nhỏ. Các mục quản trị vẫn giữ điều kiện Admin/Super Admin và giới hạn PC.
- Không thay đổi RBAC, membership, quyền tenant, Edge Functions hoặc dữ liệu thiết bị. Cần CI build/validate và kiểm tra thao tác cập nhật hồ sơ, email, mật khẩu bằng tài khoản thử nghiệm trước khi nghiệm thu.


## Sửa lỗi hiển thị khi lưu hồ sơ cá nhân (21/11/2026)
- Khắc phục lỗi giao diện hiển thị `[object Object]`: chuẩn hóa thông báo lỗi Supabase, hiển thị message/details/hint/code thay vì ép object thành chuỗi.
- Luồng lưu hồ sơ kiểm tra kết quả UPDATE có thực sự trả về bản ghi; nếu không có bản ghi sẽ báo rõ và hướng dẫn đăng nhập lại.
- Phân biệt trường hợp họ tên/số điện thoại đã lưu nhưng ngày sinh chưa lưu được, tránh báo chung gây hiểu nhầm.
- Commit: `b57e8966e1b2b0f88396f12f75c8373d0c3d6e35`. Chờ CI build/validate; cần người dùng thử lưu trên giao diện sau deploy để xác định lỗi gốc nếu vẫn còn.


## 21/11/2026 – Ưu tiên họ tên hồ sơ trên thanh tài khoản
- Thanh tài khoản trên topbar ưu tiên `profiles.display_name` sau khi đăng nhập; nếu chưa có họ tên thì dùng `user_metadata.full_name`, cuối cùng mới fallback về email.
- Khi đóng cửa sổ Hồ sơ cá nhân, ứng dụng tải lại tên hiển thị để cập nhật ngay sau khi lưu.
- Không thay đổi email đăng nhập, Auth, RBAC, RLS hoặc cấu trúc dữ liệu.


## Quản trị vòng đời tổ chức – Super Admin (21/11/2026)
- Chỉ owner email đã xác thực `[email Super Admin đã xác thực]` được mở và thao tác Quản trị nền tảng; UI và Edge Function đều kiểm tra allowlist server-side, không dựa vào user metadata.
- Bổ sung thao tác Tạm ngưng / Kích hoạt lại / Xóa vĩnh viễn theo từng tổ chức trong bảng quản trị nền tảng.
- Mỗi thao tác bắt buộc xác thực lại mật khẩu bằng Supabase Auth `signInWithPassword`, đối chiếu đúng Auth user ID của access token; backend bắt buộc xác nhận `Có`. Không lưu mật khẩu, không trả session/token xác thực phụ về trình duyệt.
- Xóa vĩnh viễn yêu cầu nhập đúng tên tổ chức. Edge Function `platform-manage-organization` ACTIVE v1, verify_jwt=true; service-role chỉ dùng phía server.
- Migration `20261121045631_platform_organization_lifecycle.sql`: hàm xóa tổ chức nguyên tử, implementation ở schema private SECURITY DEFINER, wrapper public SECURITY INVOKER chỉ cấp EXECUTE cho service_role. Xóa receipt/lock/assets/memberships/roles theo thứ tự FK RESTRICT; giữ nguyên Auth users và profiles.
- Đã rà soát các bảng có organization_id: assets, asset_import_receipts, asset_mutation_receipts, asset_edit_locks, organization_members, member_roles, role_permissions, roles. Hiện không có Storage bucket nào.
- Tạm ngưng chỉ đổi organizations.status sang suspended; dữ liệu giữ nguyên. Kích hoạt lại chuyển status về active. Organization context chỉ nạp tổ chức active.
- Xóa tổ chức không thể xóa dữ liệu Local IndexedDB đã tải về trên thiết bị người dùng; giao diện cảnh báo rõ giới hạn này. Chưa thực hiện xóa tổ chức khách hàng thật.
- Cần kiểm tra CI Build/Pages, test password sai/đúng, từ chối non-owner, suspend/reactivate trên tổ chức thử; chỉ kiểm thử xóa bằng fixture rollback hoặc tổ chức thử riêng, tuyệt đối không xóa BAOTRI Mini đang dùng.

- Edge Function `platform-manage-organization` đã redeploy ACTIVE **version 2**, verify_jwt=true; token Bearer được parse đúng bằng regex whitespace. CI Build and test + GitHub Pages deploy đã success ở commit `ca4e8dea4e1c35d6cf92fe48225615a7a790cad2`; các chỉnh sửa giao diện cuối đang chờ workflow mới.
- Kiểm tra trực tiếp `private.is_org_member(uuid)`: policy/RLS xác nhận cả membership active và `organizations.status='active'`; khi tạm ngưng, quyền truy cập Cloud qua RLS bị chặn ngay cả khi người dùng còn giữ phiên đăng nhập.
- Rollback test hàm xóa đã tạo fixture tổ chức + Admin membership + role assignment, gọi hàm xóa, xác minh tổ chức biến mất trong transaction rồi ROLLBACK; kiểm tra fixture không tồn tại sau test. Wrapper RPC chỉ service_role EXECUTE; authenticated và anon bị từ chối. Security Advisor không phát sinh lint mới; cảnh báo Auth leaked-password protection là cảnh báo cũ.


## Tinh chỉnh giao diện Quản trị nền tảng (21/11/2026)
- Thu gọn typography và mật độ bảng doanh nghiệp: thống nhất cỡ chữ, giảm padding, giới hạn độ rộng tên tổ chức, giữ các nút thao tác gọn trên một hàng; bảng có thể cuộn ngang khi màn hình hẹp.
- Chuyển xác nhận Tạm ngưng / Kích hoạt / Xóa khỏi cuối nội dung trang sang modal riêng ở giữa màn hình, có lớp nền tối, tiêu đề theo hành động, cảnh báo phù hợp và nút thao tác rõ ràng.
- Dùng lựa chọn Có/Không dạng radio; Không hoặc Hủy đóng modal mà không gọi API. Giữ nguyên xác thực lại mật khẩu, kiểm tra đúng tên tổ chức khi xóa và xác thực Super Admin ở backend.
- Commit giao diện: `a020f9411f516c407d573482757fc2a89e452c0e`. Chờ CI build và GitHub Pages deploy.


## 21/11/2026 – Quy định PC-only cho khu vực quản trị
- Thống nhất: **Quản trị tài khoản** và **Quản trị tổ chức / Quản trị nền tảng** chỉ hoạt động trên PC (máy tính để bàn hoặc laptop); không hỗ trợ điện thoại và máy tính bảng.
- Thêm kiểm tra nền tảng ở giao diện hai panel quản trị; thiết bị di động/máy tính bảng chỉ hiển thị thông báo giới hạn, không hiển thị nội dung thao tác quản trị.
- Gỡ quy tắc responsive cho màn hình nhỏ khỏi giao diện Quản trị nền tảng; giữ bố cục desktop.


## 21/11/2026 – Làm lại menu mobile và giao diện quản trị

- Khắc phục menu mobile: thêm nút mở menu trên thanh tiêu đề, sidebar dạng ngăn kéo có lớp nền đóng/mở; khôi phục nhãn điều hướng, submenu Cài đặt và các mục Hồ sơ cá nhân / Quản lý tài khoản / Quản trị nền tảng trên màn hình nhỏ.
- Khi chọn một mục trong menu, ngăn kéo tự đóng.
- Làm mới giao diện PC cho Quản trị tài khoản: mở rộng hộp thoại, cân đối dải thống kê, bố trí danh sách thành viên và vùng mời tài khoản rõ ràng hơn.
- Làm mới giao diện PC cho Quản trị nền tảng: mở rộng hộp thoại, thống kê 4 cột, bảng doanh nghiệp có vùng cuộn riêng và biểu mẫu tạo khách hàng theo hàng ngang.
- Giữ nguyên chính sách nghiệp vụ: các màn hình quản trị tài khoản/tổ chức chỉ hoạt động trên PC; mobile chỉ khôi phục menu điều hướng và hồ sơ cá nhân, không mở chức năng quản trị.
- Commit giao diện: `50404f0` (App/mobile menu), `0d6f894` (CSS giao diện).


## 21/11/2026 – Thu gọn bố cục quản trị PC theo chiều ngang

- Thu nhỏ chiều rộng hộp thoại Quản lý tài khoản và Quản trị nền tảng, giảm padding, cỡ chữ và khoảng cách giữa các khối.
- Quản lý tài khoản: giữ 6 thẻ thống kê trên một hàng; rút chiều cao danh sách; bố trí thông tin thành viên, trạng thái và thao tác theo hàng ngang; biểu mẫu mời giữ 3 cột.
- Quản trị nền tảng: giữ 4 thẻ thống kê trên một hàng; giới hạn chiều cao bảng doanh nghiệp; bố trí biểu mẫu tạo khách hàng thành 3 cột ngang thay vì xếp dọc.
- Không thay đổi nghiệp vụ, quyền hạn hoặc chính sách quản trị chỉ hỗ trợ trên PC.
- Commit giao diện: `cab303d` (CSS), `bd4c15b` (biểu mẫu Quản trị nền tảng).


## 21/11/2026 – Chuẩn hóa bảng Hồ sơ cá nhân

- Đồng bộ kích thước hộp thoại Hồ sơ cá nhân với hai bảng Quản lý tài khoản và Quản trị nền tảng: chiều rộng PC khoảng 960px, tiêu đề và khoảng đệm gọn.
- Chia nội dung thành các khung thông tin riêng: Thông tin cá nhân, Email đăng nhập và Đổi mật khẩu.
- Thông tin cá nhân bố trí 3 trường theo chiều ngang; Email và Đổi mật khẩu bố trí 2 cột, nút thao tác nằm cuối từng khung.
- Trên màn hình nhỏ, các khung tự chuyển về một cột để dễ thao tác.
- Không thay đổi logic lưu hồ sơ, đổi email hoặc đổi mật khẩu.


## Sửa ký tự `\\n` hiển thị thừa trong Quản trị nền tảng (21/11/2026)
- Xóa chuỗi backslash+n bị chèn trực tiếp sau thẻ `</style>` trong JSX của `src/PlatformAdminPanel.tsx`; nguyên nhân khiến giao diện hiển thị nguyên văn `\\n` trước mục **Tổng quan hệ thống**.
- Chỉ sửa ký tự phân cách markup, không thay đổi CSS, bố cục, dữ liệu hoặc logic quản trị.
- Commit sửa lỗi: `388b854cf9e0ef7b4f9e8c2199dff44f956b546a`. Chờ CI Build và GitHub Pages deploy; sau deploy cần tải lại cứng bằng Ctrl+F5 để xác nhận.


## Khôi phục menu điều hướng trên mobile (21/11/2026)
- Nguyên nhân menu không xuất hiện: một media query cũ đặt `.sidebar{display:none}` ở màn hình nhỏ; CSS drawer bổ sung sau đó chỉ thiết lập kích thước và transform, chưa ghi đè thuộc tính `display`.
- Bổ sung `display:flex` trực tiếp cho `.sidebar` trong media query mobile của drawer để sidebar có thể hiện ra khi nhấn nút ba gạch; trạng thái mặc định vẫn trượt ra ngoài màn hình, khi mở dùng `.mobile-open`.
- Giữ nguyên mẫu đã thống nhất: nút menu ở góc trái thanh tiêu đề, sidebar dạng ngăn kéo có nhãn và submenu Cài đặt, backdrop/đóng menu; không thay đổi quyền quản trị PC-only hoặc logic nghiệp vụ.
- Commit: `188e2d848becb079b74b451c7131c1ae30e4833e`. Chờ CI Build và GitHub Pages deploy; cần kiểm tra thực tế trên mobile sau deploy.


## Chốt phạm vi Tài khoản và Quản trị (21/11/2026)

- Người dùng xác nhận phần **Tài khoản và Quản trị đã hoàn tất**, đồng ý chốt phạm vi này; không tiếp tục chỉnh sửa nếu không có yêu cầu mới.
- Các nội dung đã hoàn thành:
  - **Hồ sơ cá nhân:** cập nhật họ tên, số điện thoại, ngày sinh; yêu cầu đổi email qua xác nhận Supabase; tự đổi mật khẩu. Tên hiển thị trên topbar ưu tiên họ tên hồ sơ.
  - **Quản lý tài khoản tổ chức:** mời thành viên; quản lý trạng thái; đổi vai trò Kỹ thuật viên (Technician) / Người xem (Viewer); backend xác minh quyền Admin và giới hạn đúng tổ chức.
  - **Quản trị nền tảng:** tạo khách hàng/tổ chức; tạm ngưng, kích hoạt lại và xóa vĩnh viễn có xác thực lại mật khẩu; chỉ Super Admin được phép thao tác, backend xác minh owner.
  - **Chọn tổ chức sau đăng nhập:** một tổ chức hợp lệ thì tự vào; nhiều tổ chức thì bắt buộc chọn; không chuyển tổ chức giữa phiên làm việc.
  - **Giao diện:** đưa các chức năng quản trị vào Cài đặt/sidebar; tối ưu bố cục PC theo chiều ngang; các màn hình Quản lý tài khoản và Quản trị nền tảng chỉ hỗ trợ PC. Mobile vẫn có menu ngăn kéo để điều hướng và truy cập Hồ sơ cá nhân, không mở chức năng quản trị.
  - **Sửa lỗi giao diện:** loại bỏ chuỗi literal `\\n` thừa trong Quản trị nền tảng; khôi phục menu mobile bằng cách ghi đè `display:flex` cho sidebar trong media query drawer.
- Người dùng xác nhận menu mobile đã hoạt động và chốt phần Tài khoản/Quản trị.
- CI Build and test run **44872238366**: success. GitHub Pages deploy run **44872238426**: success, cùng commit `6c3146839bdf51db8c7d92747c7cda38b221f20d`.
- Production: `https://baotri.vieclamhp247.com/`.
- Trạng thái: **ĐÃ CHỐT**. Các thay đổi tiếp theo thuộc phạm vi Tài khoản/Quản trị chỉ thực hiện khi người dùng yêu cầu cụ thể; ưu tiên chuyển sang module/chức năng kế tiếp của BAOTRI Mini.


## 21/11/2026 – Smart Equipment ID Engine: triển khai nền tảng trên BAOTRI-Mini-New

- Phạm vi thực hiện đúng dự án mới: repo `Vodanhhp/BaoTri_Mini`, branch `feature/smart-equipment-id-engine`; Supabase duy nhất được cập nhật là `BAOTRI-Mini-New` / ref `dskeaiyvldiwlsfqkboq`. Không sửa hai Supabase project cũ.
- Đã rà soát `TIENDO.md`, `SMART_EQUIPMENT_ID_ENGINE.md`, `THIET_BI.md`, `public/data/baotri-config.json` và mã nguồn nhánh triển khai. Danh mục chuẩn dataVersion `1.1.0`: 44 ngành nghề, 30 nhóm thiết bị, 74 mục từ điển thiết bị.
- Giữ nguyên Plan đã duyệt: A tối đa 200; B tối đa 500; C tối đa 1.000; D không giới hạn số lượng. A/B/C/D áp dụng cấu trúc mã và phạm vi bộ đếm theo tài liệu Smart ID.
- Phát hiện và sửa lỗi tương thích RBAC trước khi triển khai: dự án mới dùng helper `private.has_org_permission`, không có `public.has_org_permission`; loại bỏ lệnh revoke quyền schema `private` có thể làm hỏng RLS hiện hữu; cập nhật các migration gọi đúng private helper.
- Sửa so khớp mã nhóm để chuẩn hóa cả mã trong snapshot lẫn mã người dùng chọn (ví dụ `CNC-T` → `CNCT`), tránh từ chối nhóm hợp lệ.
- Áp dụng 8 migration Smart ID và 1 migration hardening RPC vào đúng BAOTRI-Mini-New. Các public RPC được giữ dạng SECURITY INVOKER; phần SECURITY DEFINER đặt trong schema private theo kiến trúc RBAC của dự án. Migration history trên Supabase:
  - `20261121094439` smart_equipment_id_engine_v1
  - `20261121094441` smart_equipment_id_local_first_reservations
  - `20261121094443` smart_equipment_id_audit_hardening
  - `20261121094444` smart_equipment_id_cloud_mirror_metadata
  - `20261121094447` smart_equipment_id_admin_confirmation
  - `20261121094449` smart_equipment_id_admin_group_mutation
  - `20261121094451` smart_equipment_id_local_group_audit_mirror
  - `20261121094453` smart_equipment_id_catalog_snapshot_validation
  - `20261121094809` smart_equipment_id_private_rpc_wrappers
- Đã đổi prefix tên file migration trong repo để khớp chính xác version đã ghi trên Supabase; tránh CLI nhận nhầm là migration chưa chạy.
- Kiểm thử rollback-only trên tổ chức BAOTRI Mini: Plan C, group code `CNC-T` chuẩn hóa thành `CNCT`, cấp sequence 1, site 01, tháng/năm 1126; confirm reservation và Cloud insert trigger sao chép đúng metadata Local. Transaction đã ROLLBACK.
- Kiểm tra sau rollback: catalog snapshots=0, counters=0, reservations=0, assets=0; không tạo dữ liệu thử nghiệm tồn tại trong project mới.
- Security Advisor sau hardening: không còn cảnh báo SECURITY DEFINER RPC trong public schema. Còn 3 INFO về private tables bật RLS nhưng không có policy (cố ý không cấp truy cập trực tiếp) và cảnh báo Auth Leaked Password Protection Disabled đã tồn tại từ trước.
- CI tại commit mới nhất `e9447db628cd8351b9b2dbc41ad3fbee5afb4a8e`: Build and test run `44891882855` success; Validate BAOTRI Mini run `44891882853` success.
- **Chưa provision Plan hoặc Catalog Snapshot cho bất kỳ Organization nào trong BAOTRI-Mini-New.** Không tự đoán Plan cho `BAOTRI Mini` hoặc `BAOTRI Mini Test 02`; chưa cấp mã thiết bị chính thức.
- Việc còn lại trước khi nghiệm thu Smart ID: bổ sung luồng Super Admin tin cậy để gán Plan và khởi tạo snapshot theo `baotri-config.json`; hoàn thiện quản lý danh mục riêng của Organization; xử lý yêu cầu không trả UUID cho KTV/Viewer qua API thông thường (hiện Cloud asset reads vẫn trả `assets.id`); kiểm thử browser PC/mobile và luồng Local↔Cloud thực tế.
- PR #11 vẫn chưa merge. Không deploy Pages/production từ nhánh này.



## 21/11/2026 – Đồng bộ khởi tạo doanh nghiệp với Plan và Catalog Snapshot

- Đã xác định Plan phải được chọn ngay trong quy trình Super Admin tạo doanh nghiệp/cấp tài khoản Admin đầu tiên; không tạo Organization trước rồi mới để Plan ở một bước rời rạc.
- UI `src/PlatformAdminPanel.tsx`: tải danh sách Plan từ `public/data/baotri-config.json`; bắt buộc người vận hành chọn rõ A/B/C/D (không tự mặc định A); hiển thị hạn mức thiết bị, nhóm thiết bị, số cơ sở và quy tắc mã; kết quả tạo mới hiển thị Plan + phiên bản Snapshot.
- Bảng tổng quan Quản trị nền tảng hiển thị Plan/Snapshot của từng doanh nghiệp. Hai Organization hiện có (`BAOTRI Mini`, `BAOTRI Mini Test 02`) hiển thị trạng thái chưa khởi tạo; không tự gán Plan cho hai tổ chức này.
- Migration `20261121100426_platform_customer_plan_provisioning.sql` đã áp dụng lên đúng Supabase `BAOTRI-Mini-New`:
  - Tạo registry catalog chuẩn trong schema private, lưu dataVersion `1.1.0` từ `public/data/baotri-config.json`.
  - Tạo hàm private SECURITY DEFINER và public SECURITY INVOKER wrapper; chỉ `service_role` được EXECUTE. Backend kiểm tra JWT role service_role, email chủ nền tảng, Auth user/email Admin và profile.
  - Hàm provision thực hiện trong một transaction: tạo Organization → trigger seed 3 role + grants → sao chép Plan-specific Catalog Snapshot → tạo membership Admin → gán role Admin. Lỗi ở bất kỳ bước DB nào rollback toàn bộ.
  - Snapshot lọc theo Plan: A có 0 nhóm/74 từ điển/11 ngành; B có 9 nhóm/74 từ điển/21 ngành; C có 17 nhóm/74 từ điển/32 ngành; D có 30 nhóm/74 từ điển/44 ngành. Các gợi ý nhóm không có trong Plan đã chọn được bỏ khỏi từ điển để Engine không đề xuất nhóm không hợp lệ.
- Đã kiểm thử transaction rollback-only cả 4 Plan A/B/C/D bằng Auth users có thật trong BAOTRI-Mini-New. Kết quả đúng tên Plan, dataVersion `1.1.0`, số nhóm/từ điển/ngành như trên; membership Admin active do email đã xác nhận.
- Sau rollback: organizations=2, tenant Catalog Snapshots=0, assets=0, roles=6, memberships=3. Không tạo doanh nghiệp hoặc dữ liệu thử nghiệm tồn tại.
- Quyền RPC: authenticated=false, anon=false, service_role=true; public wrapper SECURITY INVOKER, private implementation SECURITY DEFINER. Authenticated vẫn chỉ đọc Catalog Snapshot theo RLS và không được sửa Plan.
- Source Edge Function `platform-create-customer` đã đổi sang bắt buộc `planCode` và gọi RPC nguyên tử; `platform-get-overview` đã bổ sung Plan/Snapshot vào tổng quan.
- CI trên commit `ef771bc879fb95cfb016db6ffc17749d15694717`: Build and test run `44892786102` success; Validate BAOTRI Mini run `44892786091` success.
- **Chưa deploy hai Edge Function đã sửa và chưa merge PR #11** để tránh lệch phiên bản với giao diện Pages đang chạy trên `main`. Sau khi merge/đưa UI mới lên Pages mới deploy đồng bộ hai function. Database migration nền tảng đã có trên BAOTRI-Mini-New nhưng chưa có khách hàng mới nào được tạo.
- Chưa gán Plan cho hai Organization hiện tại; cần người vận hành quyết định riêng sau này. Không thay đổi bất kỳ dữ liệu hay Supabase project cũ nào.


## Hoàn thiện quy trình và giao diện Plan (21/11/2026)
- Thay ô chọn Plan dạng dropdown trong Quản trị nền tảng bằng bốn thẻ Plan A/B/C/D; mỗi thẻ hiển thị tên gói, hạn mức thiết bị, hỗ trợ nhóm thiết bị, số cơ sở và quy tắc mã quản lý.
- Khi chọn Plan, giao diện xem trước Catalog Snapshot sẽ được cấp: số nhóm thiết bị, số loại thiết bị trong từ điển, số ngành nghề và phiên bản danh mục chuẩn. Các con số lấy trực tiếp từ `public/data/baotri-config.json`, không hard-code.
- Sau khi tạo doanh nghiệp thành công, hiển thị rõ Plan, hạn mức và số lượng dữ liệu Snapshot; xóa lựa chọn Plan khỏi biểu mẫu để buộc chọn lại khi tạo doanh nghiệp tiếp theo.
- Trên màn hình làm việc của doanh nghiệp, hiển thị Plan hiện tại, hạn mức, số nhóm / loại thiết bị chuẩn và phiên bản Catalog Snapshot; không tự suy ra số thiết bị đang sử dụng từ dữ liệu Local chưa chắc đã đồng bộ đầy đủ.
- Bảng tổng quan Quản trị nền tảng cũng trả về và hiển thị hạn mức thiết bị cùng số nhóm / loại thiết bị / ngành nghề trong Snapshot của từng doanh nghiệp; dữ liệu lấy từ Catalog Snapshot trên Cloud.
- Sửa lỗi xác nhận nhóm thiết bị: trước đây dropdown hiển thị nhóm gợi ý nhưng state chưa có lựa chọn, khiến người dùng tưởng đã chọn mà khi lưu vẫn bị báo thiếu nhóm. Hiện nhóm gợi ý chỉ là gợi ý; người dùng phải chọn rõ trong danh sách để xác nhận.
- Ngày đưa vào sử dụng được đánh dấu bắt buộc ngay trên giao diện khi thêm thiết bị mới thuộc Plan C/D; backend vẫn kiểm tra lại trước khi cấp số.
- Kiểm tra hạn mức thiết bị vẫn do RPC Cloud thực hiện trong giao dịch giữ số thứ tự; UI chỉ trình bày hạn mức, không thay thế kiểm tra bảo mật phía database. Plan D không giới hạn.
- Các thay đổi giao diện/code đã commit trên `feature/smart-equipment-id-engine`. CI cho commit code cuối `af62511ac0440d68633d41051b90a843bad8d20d`: `Build and test` run `44894357408` và `Validate BAOTRI Mini` run `44894357391` đều success. Build thêm trên commit tài liệu mới nhất `4cc73a78a1c48f6a56a699491a54ed3776b0ab68`: run `44894405573` success.
- Tương thích chuyển phiên bản: bảng Plan xử lý trường metadata chưa có từ Edge Function cũ bằng trạng thái “Đang tải hạn mức” và dấu gạch cho số liệu chưa trả về; không hiển thị nhầm `NaN` hoặc hiểu thiếu dữ liệu là Plan không giới hạn.
- Chưa merge PR #11, chưa deploy Pages hoặc hai Edge Function provisioning/overview. Khi phát hành phải triển khai theo cửa sổ phối hợp: cập nhật `platform-get-overview` trước (bổ sung dữ liệu, tương thích ngược), sau đó cập nhật `platform-create-customer` (bắt buộc Plan; giao diện cũ sẽ bị từ chối tạo mới một cách an toàn), rồi đưa UI mới lên Pages ngay sau đó. Không đưa UI mới lên trước Edge Function tạo khách hàng vì function cũ có thể bỏ qua `planCode` và tạo Organization không có Plan. Tạm dừng thao tác tạo khách hàng trong thời gian chuyển phiên bản.


## 21/11/2026 – Ma trận nghiệm thu Smart ID theo Plan A/B/C/D

### Kiểm tra trạng thái trước nghiệm thu
- Supabase `BAOTRI-Mini-New` (`dskeaiyvldiwlsfqkboq`) đang `ACTIVE_HEALTHY`.
- Catalog chuẩn hiện hành trong registry private: dataVersion `1.1.0`, 44 ngành nghề, 30 nhóm chuẩn, 74 mục từ điển.
- Kiểm tra read-only sau các kiểm thử trước đó: 2 Organizations, 0 tenant Catalog Snapshot, 0 assets, 0 sequence counters, 0 reservations. Không có dữ liệu test tồn tại.
- RPC public `platform_provision_customer` là SECURITY INVOKER; EXECUTE chỉ có `service_role`, không có `anon` hoặc `authenticated`.
- PR #11 vẫn Draft; branch đang ahead main 110 commits, behind 0. Hai workflow gắn với head hiện tại `f82623ec166c246c29875f3cd1e9f5b9d6f3a139` đều success: Build and test run `44894499728`, Validate BAOTRI Mini run `44894499754`.
- Lưu ý: workflow tên “Build and test” hiện chỉ chạy `npm ci` và `npm run build`; chưa có bộ unit test tự động riêng cho Smart ID engine. Build success không thay thế nghiệm thu nghiệp vụ.

### Ma trận mã dự kiến
| Plan | Mã minh họa | Nhóm | Cơ sở | Ngày đưa vào sử dụng |
|---|---|---|---|---|
| A | `BOM-001` | Không yêu cầu | Không áp dụng | Không yêu cầu |
| B | `BOM-NUO-001` | Bắt buộc chọn/xác nhận | Không áp dụng | Không yêu cầu |
| C | `BOM-NUO-01-001-1126` | Bắt buộc chọn/xác nhận | Mã 2 chữ số | Bắt buộc |
| D | `BOM-NUO-01-001-1126` | Bắt buộc chọn/xác nhận | Mã 2 chữ số | Bắt buộc |

Các mã trên là ví dụ định dạng, không phải mã đã cấp cho thiết bị thật.

### Các ca bắt buộc trước khi cho dùng thực tế
1. **Plan A:** thêm thiết bị mới; không hiện thao tác chọn nhóm/cơ sở; mã theo `EQUIPMENT_CODE-SEQUENCE`; từ chối thiết bị không nhận diện được hoặc mã loại không hợp lệ.
2. **Plan B:** gợi ý nhóm không được xem là đã xác nhận; phải chọn nhóm rõ ràng trước khi lưu; mã có nhóm nhưng không có cơ sở/ngày tháng.
3. **Plan C/D:** thiếu hoặc sai ngày đưa vào sử dụng phải bị chặn; mã gồm loại-nhóm-cơ sở-số thứ tự-MMYY; xác minh đổi tháng không reset bộ đếm.
4. **Nhận diện:** thử tên có dấu/không dấu, chữ hoa/thường, alias, tên không tồn tại và hai kết quả gần tương đương; không tự bịa mã khi not-found/ambiguous.
5. **Nhóm:** thử mã có dấu câu như `CNC-T`; nhóm phải thuộc Snapshot và đúng Plan; không được tự nhận nhóm gợi ý nếu người dùng chưa chọn.
6. **Local-first:** Cloud giữ số; Local tự định dạng ID và ghi IndexedDB trước; Cloud chỉ xác nhận ID Local đã lưu. Nếu lỗi trước khi Local lưu thì không có asset Local; nếu confirm lỗi sau khi Local lưu thì giữ record và retry cùng reservation, không cấp số thứ hai.
7. **Bất biến:** sửa tên không đổi ID; UUID và ID đã cấp không được sửa; Admin đổi nhóm phải có audit; Technician không được đổi nhóm.
8. **Hạn mức:** kiểm tra tại biên 200/201 (A), 500/501 (B), 1.000/1.001 (C); D không giới hạn. Chỉ dùng transaction rollback/fixture riêng, không tạo asset thử tồn tại trên tổ chức thật.
9. **Tenant và đồng bộ:** xác minh người dùng chỉ đọc snapshot/sequence của tổ chức đang chọn; kiểm tra Local↔Cloud, retry, import idempotent và xung đột không nhân đôi thiết bị.
10. **Thiết bị:** kiểm tra thao tác thêm mới trên PC và mobile; kiểm tra trạng thái offline/online và thông báo khi chưa thể cấp mã chính thức.

### Trạng thái và giới hạn
- Đã kiểm chứng trước đó bằng transaction rollback: các định dạng A/B/C/D, sequence vượt 999, retry idempotent, confirm Local ID, Cloud mirror metadata, audit đổi nhóm và bộ lọc snapshot.
- Chưa chạy nghiệm thu browser E2E cho cả bốn Plan trên tenant được provision riêng; hiện không có tenant snapshot để tạo mã chính thức.
- Không được gán Plan cho hai Organization hiện có hoặc tạo khách hàng/asset thử nghiệm thật nếu chưa có quyết định rõ.
- Trước khi phát hành còn phải xử lý yêu cầu không trả UUID nội bộ `assets.id` cho Technician/Viewer qua API đọc thông thường; đây là hạng mục bảo mật còn mở.
- Không merge PR, deploy Pages hoặc redeploy Edge Functions trong bước nghiệm thu này.


## 21/11/2026 – Bổ sung unit test tự động cho Smart ID Engine

- Tạo `scripts/smartEquipmentId.test.mjs`, dùng `node:test` của Node 22 và TypeScript compiler đã có sẵn; không thêm dependency và không cần kết nối Supabase/IndexedDB.
- Bổ sung lệnh `npm test` trong `package.json`; cập nhật `.github/workflows/ci.yml` để chạy Unit tests trước Build.
- Bộ kiểm thử có 22 ca: định dạng Plan A/B/C/D; sequence lớn hơn 999; kiểm tra sequence/code/group/site/date không hợp lệ; chuẩn hóa tiếng Việt; Plan A không dùng nhóm; gợi ý nhóm không được coi là xác nhận; chọn nhóm rõ ràng; giới hạn nhóm theo Plan; ngày đưa vào sử dụng C/D; not-found; ambiguous; mã nhóm trùng sau chuẩn hóa; nhóm không có trong Snapshot; dữ liệu nhóm/từ điển riêng; preview ID.
- Unit test và build đều chạy thành công trên GitHub Actions commit `cdcad0c999e11bd60e5c7ad1c20d86e53e9f649d`: Build and test run `44895188334` (Unit tests + Build success); Validate BAOTRI Mini run `44895188313` (npm ci + npm run build success).
- Không cài thêm thư viện, không sửa database, không tạo tenant/asset/reservation test. Chỉ thêm script test, cấu hình CI và tài liệu.
- Phạm vi hiện tại là unit test cho hàm thuần của Smart ID Engine; chưa bao gồm test tích hợp RPC, IndexedDB, đồng bộ Local↔Cloud hoặc browser E2E.


## 21/11/2026 – Tích hợp công cụ mô phỏng sinh mã Smart Equipment ID

- Bổ sung component src/SmartEquipmentIdTool.tsx, mở từ nút **Sinh mã thử** trong chế độ thử nghiệm Local của appweb.
- Công cụ đọc danh mục chuẩn public/data/baotri-config.json (dataVersion hiện tại), cho phép chọn Plan A/B/C/D, nhập tên thiết bị, chọn loại khi kết quả mơ hồ, xác nhận nhóm, nhập mã cơ sở/ngày đưa vào sử dụng đối với Plan C/D và thử số thứ tự.
- Kết quả hiển thị đúng cấu trúc mã theo Plan; không tự đoán loại/nhóm khi không đủ dữ liệu.
- Đây là chế độ mô phỏng độc lập: không gọi Supabase, không cấp/giữ số chính thức, không ghi thiết bị vào IndexedDB và luôn ghi rõ mã chỉ là minh họa. Luồng thêm thiết bị của Organization vẫn dùng Catalog Snapshot riêng và RPC Cloud reservation/confirmation đã tích hợp trước đó.
- Bổ sung unit tests dùng chính danh mục chuẩn thực tế cho Plan A/B/C/D, bao gồm số thứ tự 1000.
- Không gán Plan cho Organization hiện có, không tạo dữ liệu test trong Supabase. Công cụ mô phỏng đã được port riêng trên nền main qua PR #12 (không kéo theo PR #11), merge vào main tại commit `fbccd395a5d25ca8140305592db720fe0cc8c802` và GitHub Pages Production deploy thành công. Bản sửa thêm lối vào công cụ ngay trên màn hình đăng nhập đã deploy tại commit `41328767da804b382901fa9da3e3e02ebd7dfd01`.
- CI PR #12: 25/25 unit tests passed; Build and test + Validate BAOTRI Mini đều success. Pages build/deploy sau merge và sau sửa lối vào đều success. Công cụ chỉ mô phỏng, không cấp mã chính thức hoặc ghi dữ liệu. PR #11 chứa luồng Smart ID đầy đủ vẫn Draft, chưa merge.


## 21/11/2026 – Rà soát bảo mật và ranh giới triển khai PR #11 (tiếp tục)

- Xác nhận Supabase đích vẫn là `BAOTRI-Mini-New` (`dskeaiyvldiwlsfqkboq`), trạng thái `ACTIVE_HEALTHY`; migration history khớp đủ 18 migration, bao gồm Smart ID và Plan provisioning. Không thao tác trên hai project cũ.
- Đọc lại Edge Function source trên nhánh PR #11 và đối chiếu function đang chạy trong Supabase:
  - Source nhánh đã yêu cầu `planCode` và gọi RPC `platform_provision_customer` để tạo Organization + Plan Catalog Snapshot nguyên tử.
  - Function đang chạy `platform-create-customer` vẫn là version 2 cũ, chưa yêu cầu Plan và chưa gọi RPC snapshot.
  - Function đang chạy `platform-get-overview` vẫn là version 1 cũ, chưa trả Plan/Snapshot.
  - Vì vậy tuyệt đối chưa merge UI Plan-aware hoặc triển khai tạo khách hàng chính thức cho tới khi cập nhật Edge Functions đồng bộ; nếu không, giao diện và backend sẽ lệch phiên bản.
- Củng cố authorization trong source PR #11: cả `platform-create-customer` và `platform-get-overview` đều yêu cầu owner có email đã xác nhận (`email_confirmed_at`) ngoài kiểm tra đúng email allowlist. Hai thay đổi đã commit trên nhánh: `80b517d68ef0f9fb6c5f13cb3ad4e7f9fe029f3b`, `bdfd7d5bbb098eee8510313ecb961232c172e0fd`.
- Xác minh các hàm Smart ID RPC: implementation `SECURITY DEFINER` ở schema `private`; public entrypoints là `SECURITY INVOKER`; authenticated được gọi qua wrapper, anon không được EXECUTE. Reserve/confirm/release đều kiểm tra quyền `assets.create`; confirm kiểm tra actor hoặc Admin, đối chiếu mã và snapshot với reservation.
- Đối chiếu luồng frontend: `App.tsx` đã gắn `reservation_id` vào `idComponentsSnapshot` trước khi lưu Local và gửi confirm; nghi vấn thiếu trường này không phải lỗi thực tế.
- Các blocker còn mở:
  1. Cloud asset read path vẫn trả `assets.id` cho mọi authenticated member; cần thiết kế API/view theo mã quản lý hoặc public asset handle để Technician/Viewer không nhận UUID nội bộ, đồng thời giữ được lock/mutation/import.
  2. Auth Leaked Password Protection vẫn tắt (Supabase Security Advisor WARN); cần bật trong Auth settings trước khi phát hành.
  3. PR #11 hiện sau main 3 commit và đang diverged; cần đồng bộ main, giải quyết mergeability rồi chạy lại CI đầy đủ.
  4. Cần kiểm tra Auth URL redirect allowlist trong Dashboard; công cụ hiện tại không đọc được Auth URL configuration.
- Supabase Security Advisor hiện có 4 INFO cho private tables bật RLS nhưng không có policy (các bảng private bị revoke quyền trực tiếp, dự kiến chỉ truy cập qua hàm private); 1 WARN về leaked-password protection. Không có migration hoặc dữ liệu nào được ghi thêm trong lần rà soát này.
- Không deploy Edge Functions, không đổi Auth settings, không gán Plan cho hai Organization hiện có, không tạo khách hàng/asset/reservation thật.


## 21/11/2026 – Refactor Cloud Asset API để không lộ UUID nội bộ

- Đã xác minh bằng quyền database thực tế: `public.assets` đang cấp `SELECT` cho `authenticated` và `anon`; RLS chỉ giới hạn thành viên tổ chức, không giới hạn theo role. Đây là nguồn UUID bị lộ cho KTV/Viewer. Anon hiện không có policy SELECT nên bị RLS chặn, nhưng vẫn thu hồi grant trực tiếp để đóng bề mặt không cần thiết.
- Đã thêm migration nguồn `20261121130000_cloud_asset_public_key_api.sql` trên nhánh PR #11:
  - Thu hồi quyền đọc trực tiếp `public.assets` từ `anon` và `authenticated`.
  - RPC `list_cloud_assets` chỉ trả `asset_key=code`, bỏ cột UUID `id`.
  - Các RPC khóa, gia hạn khóa, nhả khóa, mutation và mirror lịch sử đổi nhóm nhận mã quản lý thay vì UUID.
  - RPC đọc danh sách khóa đổi `asset_id` thành `asset_code`.
  - RPC import/apply trả biên nhận không chứa UUID Cloud.
  - Thu hồi EXECUTE khỏi các RPC cũ có thể trả UUID (acquire/list locks/apply/mirror); các RPC mới kiểm tra membership hoặc permission trước khi phân giải mã thiết bị.
- Đã chuyển `src/lib/cloudAssets.ts`, `src/CloudAssetsPanel.tsx`, `src/App.tsx` sang RPC code-based; loại bỏ các truy vấn trực tiếp `.from('assets').select(...)`. Local UUID vẫn được giữ tại IndexedDB và khi import; phía client không còn nhận UUID Cloud khi đọc danh sách.
- Đã bổ sung `scripts/cloudAssetPublicApi.test.mjs` và mở rộng lệnh `npm test` chạy toàn bộ `scripts/*.test.mjs`.
- Các commit refactor gần nhất: migration + client/API + UI + test trên nhánh PR #11, head hiện tại cần kiểm tra lại sau commit cuối.
- Giới hạn an toàn: migration mới CHƯA được áp dụng lên Supabase; chưa deploy bất kỳ Edge Function nào; chưa có browser/CI build mới xác nhận. Không được thu hồi quyền SELECT ở database đang dùng trước khi migration + frontend cùng được kiểm thử và phát hành đồng bộ, nếu không giao diện cũ sẽ mất khả năng đọc Cloud.
- PR #11 vẫn Draft, chưa merge. Main có thêm 3 commit kể từ merge-base; cần đồng bộ main và chạy CI/build sau khi giải quyết divergence.


## 21/11/2026 – Hoàn thiện wizard giao diện đăng ký khách hàng lần đầu

- Nâng cấp khu vực **Tạo khách hàng mới** trong Quản trị nền tảng từ biểu mẫu dài thành quy trình 3 bước: (1) thông tin doanh nghiệp, (2) chọn Plan A/B/C/D, (3) khai báo Admin đầu tiên và rà soát trước khi khởi tạo.
- Bổ sung tiến trình từng bước, nút quay lại/tiếp tục, trạng thái tải danh mục Plan, thẻ Plan có trạng thái đã chọn, phần tóm tắt Catalog Snapshot và bảng rà soát dữ liệu cuối cùng.
- Sau khi provisioning thành công, hiển thị kết quả gồm tổ chức, Plan, Admin, Snapshot, số nhóm/từ điển/ngành và hạn mức; biểu mẫu được đưa về bước 1 để sẵn sàng tạo khách hàng tiếp theo.
- Giữ nguyên Edge Function `platform-create-customer` và luồng provisioning giao dịch hiện có; không phát sinh thao tác ghi dữ liệu mới từ giao diện ngoài lời gọi API đã được bảo vệ.
- Thay đổi giao diện nằm trên nhánh `feature/smart-equipment-id-engine`, PR #11. Chưa merge, chưa deploy Pages và chưa deploy Edge Functions. Chưa có CI/build mới xác nhận cho các commit giao diện này; migration Cloud Asset Public Key vẫn chưa apply.

## Hoàn thiện Smart Equipment ID và đăng ký khách hàng lần đầu (21/11/2026)
### Smart Equipment ID
- Luồng cấp mã chính thức tiếp tục theo Local-first: bộ phân tích đọc Catalog Snapshot riêng của Organization; Cloud chỉ giữ số thứ tự nguyên tử; Local ghép mã hoàn chỉnh và ghi hồ sơ IndexedDB; Cloud xác nhận reservation + snapshot thành phần mã.
- Sửa luồng retry reservation: reservation_id được giữ trên bản nháp khi RPC có thể đã thành công nhưng phản hồi bị mất. Bấm lưu lại dùng đúng reservation key, không cấp số thứ tự mới.
- Khi người dùng đổi tên/nhóm/cơ sở/ngày vận hành trước khi lưu, reservation cũ được giải phóng best-effort và khóa reservation của bản nháp được làm mới. Khi đóng form chưa lưu, hệ thống thử giải phóng reservation; nếu Local đã ghi hồ sơ thì giữ reservation để retry xác nhận.
- Client kiểm tra chặt dữ liệu Cloud trả về: request ID, Plan, mã loại, nhóm, cơ sở, MMYY, sequence, trạng thái và source catalog version phải khớp với đầu vào trước khi ghép ID.
- Không tự đoán mã nếu tên không khớp; trường hợp mơ hồ buộc người dùng chọn loại. Plan B/C/D bắt buộc xác nhận nhóm; Plan C/D yêu cầu mã cơ sở 2 chữ số và ngày đưa vào sử dụng.
### Đăng ký khách hàng lần đầu
- Wizard 3 bước giữ nguyên: thông tin doanh nghiệp → Plan A/B/C/D → Admin đầu tiên + review. Plan/Snapshot hiển thị hạn mức, nhóm, ngành, từ điển và quy tắc ID.
- Thêm request UUID idempotency cho provisioning. Nếu HTTP response bị mất sau khi transaction đã commit, thao tác retry trả về cùng Organization thay vì tạo tổ chức thứ hai.
- Bản nháp provisioning lưu trong sessionStorage của tab, gồm request ID và dữ liệu form; sau reload/đóng-mở panel trong cùng tab có thể tiếp tục đúng yêu cầu. Xóa bản nháp sau khi nhận kết quả thành công.
- Edge Function source platform-create-customer yêu cầu request UUID hợp lệ và gọi RPC idempotent; vẫn xác minh token, email chủ nền tảng đã xác nhận, Auth user + profile Admin, Plan hợp lệ. Không đưa mật khẩu Admin qua form.
- Overview source đọc Plan và Catalog Snapshot để hiển thị đúng thông tin khách hàng.
### Supabase BAOTRI-Mini-New
- Đã áp dụng migration 20261121120907_platform_customer_provisioning_idempotency: bảng request private, RLS bật, không cấp quyền đọc trực tiếp; function khóa advisory theo request UUID, ràng buộc request vào payload và lưu kết quả provision trong cùng transaction.
- Đã áp dụng migration 20261121120954_grant_service_role_customer_provisioning_idempotency: cấp EXECUTE cho service_role trên private implementation; public wrapper SECURITY INVOKER chỉ cho service_role gọi.
- Kiểm tra rollback-only qua public RPC với role service_role: hai lần gọi cùng request UUID trả cùng organizationId; kết quả có Plan A, Snapshot v1.1.0, 74 dictionary entries và 11 industries. Transaction đã ROLLBACK; không tạo khách hàng thật.
- Security Advisor: INFO cho private tables bật RLS nhưng không có policy (đúng chủ đích vì không cho client truy cập trực tiếp); WARN hiện hữu về Leaked Password Protection đang tắt. Performance Advisor có cảnh báo FK/index và permissive profiles policy từ schema trước; chưa thuộc phạm vi thay đổi lần này.
- Không áp dụng migration 20261121130000_cloud_asset_public_key_api.sql trong công việc này.
### Ranh giới phát hành
- Các thay đổi code và migration source chỉ được commit trên feature/smart-equipment-id-engine / PR #11. Chưa merge main, chưa deploy Pages, chưa redeploy Edge Functions; do đó website production vẫn giữ phiên bản cũ và Edge Functions trên BAOTRI-Mini-New vẫn là bản cũ cho đến khi phát hành đồng bộ frontend + functions.
- Không tạo Organization, Auth user, membership, asset hoặc sequence thật trong quá trình này.

## Chốt tiến trình và lịch theo dõi PR #11 (21/11/2026)

### Trạng thái công việc tại thời điểm chốt
- Repository: `Vodanhhp/BaoTri_Mini`; PR #11 – Smart Equipment ID Engine; branch `feature/smart-equipment-id-engine`; base `main`.
- Supabase đích duy nhất: `BAOTRI-Mini-New`, project ref `dskeaiyvldiwlsfqkboq`.
- Các phần code đã ghi ở các mục phía trên: Smart Equipment ID Local-first, wizard tạo khách hàng theo Plan, provisioning idempotency và hai migration liên quan đã apply trên BAOTRI-Mini-New.
- Kiểm thử provisioning gần nhất là rollback-only; cùng request UUID trả cùng Organization, tái sử dụng UUID với payload khác bị từ chối. Transaction đã ROLLBACK, không tạo khách hàng thật.
- Migration `20261121130000_cloud_asset_public_key_api.sql` chưa apply.
- PR #11 chưa merge; chưa deploy Pages frontend hoặc Edge Functions `platform-create-customer` và `platform-get-overview`. Không chạy migration phát hành, không tạo Organization/Auth user/membership/asset/reservation/sequence thật.
- Không coi các trạng thái ahead/behind, conflict hoặc CI lịch sử là trạng thái hiện tại; phải kiểm tra lại GitHub trước khi ra quyết định phát hành.

### Điều kiện phát hành bắt buộc
1. Branch `feature/smart-equipment-id-engine` đồng bộ hoàn toàn với `main` (ahead=0, behind=0).
2. PR #11 không conflict và GitHub xác nhận mergeable.
3. Các workflow/CI checks bắt buộc trên đúng head commit đều thành công; phân biệt Build với unit/integration/browser tests, không suy diễn build thành nghiệm thu nghiệp vụ.
4. Đọc và đối chiếu source frontend với hai Edge Functions `platform-create-customer`, `platform-get-overview`; xác minh tương thích contract, Plan/Catalog Snapshot và request idempotency.
5. Lập kế hoạch phát hành đồng bộ Pages frontend + hai Edge Functions trên đúng Supabase project `BAOTRI-Mini-New`. Migration nào còn cần apply phải được liệt kê, kiểm tra thứ tự và phê duyệt riêng.
6. Chỉ phát hành sau khi người dùng phê duyệt rõ ràng. Không tự merge PR, deploy Pages/Edge Functions, chạy migration hoặc tạo dữ liệu khách hàng.

### Lịch theo dõi tự động
- Đã tạo và cập nhật automation theo dõi PR #11 hằng ngày, automation ID: `6b018b61709481918244f3737ac65288`.
- Nội dung lịch: kiểm tra trạng thái PR, ahead/behind, mergeability/conflict, workflow/CI mới nhất trên head commit và tương thích frontend/backend.
- Nếu chưa đạt đủ điều kiện: giữ im lặng, tiếp tục kiểm tra ở lịch sau; không gửi báo cáo trạng thái không đổi hoặc lỗi kiểm tra tạm thời.
- Khi lần đầu xác minh đủ điều kiện: gửi báo cáo ngắn nêu bằng chứng, commit và các bước phát hành cần người dùng phê duyệt; sau đó dừng theo dõi.
- Lịch không được phép tự merge, deploy, chạy migration hoặc tạo dữ liệu khách hàng.
- Lịch theo dõi DEEP C đã được tắt theo yêu cầu người dùng.

### Điểm bắt đầu phiên làm việc tiếp theo
- Đọc lại file TIENDO này và kiểm tra trạng thái GitHub mới nhất của PR #11/branch/main.
- Xác minh lại các CI checks trên head commit thực tế.
- Rà soát source hiện hành của frontend và hai Edge Functions trước khi đề xuất bước phát hành.
- Không yêu cầu người dùng lặp lại các quyết định đã ghi; không sửa hai Supabase project cũ.

## Tiếp tục rà soát PR #11 — 22/11/2026

- Kiểm tra GitHub trực tiếp: PR #11 vẫn OPEN, Draft, chưa merge; head branch `feature/smart-equipment-id-engine` hiện là `6a12ad98fcfe1e290b2ecb226094bb31bce2698f` (commit cập nhật TIENDO), main hiện là `41328767da804b382901fa9da3e3e02ebd7dfd01`.
- PR ghi base SHA `c88d59fc0c928e9ef87d145989c2cebf12b05e5f`; main đã tiến thêm 3 commit sau base (merge Smart ID simulator PR #12 và hai commit thêm lối vào công cụ ở màn hình đăng nhập). Branch PR #11 cần cập nhật main trước khi đánh giá release.
- GitHub hiện trả `mergeable=false`; coi là blocker, chưa kết luận conflict cụ thể nếu chưa có kết quả cập nhật/đối chiếu đầy đủ.
- Head commit `6a12ad98...` hiện không có check-runs/status: check-runs total_count=0, commit status state=pending và total_count=0; wrapper workflow-runs cũng trả danh sách rỗng. Các CI success ghi ở commit cũ không phải bằng chứng cho head hiện tại.
- PR hiện báo 154 commits, 31 files changed. Changed files bao gồm `src/App.tsx`, `src/AuthScreen.tsx`, `src/SmartEquipmentIdTool.tsx`, CI/tests, migration Cloud Asset Public API và hai Edge Functions.
- Đã đọc source hiện hành trên branch: package có `npm test` chạy `scripts/*.test.mjs`, CI workflow thực hiện `npm ci` → `npm test` → `npm run build`; hai Edge Function source có Plan-aware provisioning và idempotent request UUID; Cloud Asset client dùng RPC code-based thay vì SELECT trực tiếp bảng assets.
- Chưa thể xác minh CI trên head mới; chưa hoàn thành kiểm tra source-to-deployed contract hoặc browser E2E. Migration `20261121130000_cloud_asset_public_key_api.sql` vẫn chưa apply.
- Công cụ GitHub hiện có không cung cấp thao tác tạo merge commit/update branch an toàn; không tự force-move ref hoặc merge PR. Việc cập nhật main vào feature branch cần xử lý qua Git merge/rebase và review conflict.
- Việc tiếp theo: cập nhật branch với main, xử lý xung đột (đặc biệt App/AuthScreen và SmartEquipmentIdTool), chạy unit tests/build CI trên head mới, sau đó tiếp tục rà soát release checklist. Không merge/deploy/migration/ghi dữ liệu nếu chưa được phê duyệt.


## Tiếp tục xử lý đồng bộ Main–Feature theo chỉ đạo mới — 22/11/2026

- Người dùng xác nhận appweb hiện đang trong giai đoạn xây dựng, chưa có khách hàng; yêu cầu làm trực tiếp trên website/nhánh đang phát triển, không dựng môi trường thử nghiệm riêng và không chạy test theo quy trình cũ. Không được hiểu yêu cầu này thành cho phép ghi dữ liệu khách hàng thật, tự merge PR hoặc deploy production.
- Kiểm tra lại PR #11: OPEN, Draft, chưa merge; head hiện tại tại thời điểm kiểm tra là `3beab678b1741ee47fcc7722202b09af00601c8e`. Main là `41328767da804b382901fa9da3e3e02ebd7dfd01`. Compare xác nhận feature ahead 155, behind 3, status diverged; merge-base vẫn là `c88d59fc0c928e9ef87d145989c2cebf12b05e5f`.
- Đọc compare main từ merge-base: 3 commit mới trên main gồm commit đưa Smart ID simulator vào Local mode và các cập nhật lối vào giao diện. Main thay đổi `.github/workflows/ci.yml`, `package.json`, `scripts/smartEquipmentId.test.mjs`, `src/App.tsx`, `src/AuthScreen.tsx`, `src/SmartEquipmentIdTool.tsx`, `src/lib/smartEquipmentId.ts`, `src/style.css`.
- Đối chiếu blob: CI workflow, AuthScreen, SmartEquipmentIdTool và smartEquipmentId.ts hiện giống hệt giữa main và feature. package.json khác ở script test: main chỉ chạy smartEquipmentId.test.mjs, feature chạy toàn bộ scripts/*.test.mjs; giữ cách của feature để không bỏ test Cloud Asset API. src/style.css của feature đã chứa CSS Smart ID simulator của main cùng phần plan-context; không cần ghi đè CSS.
- src/App.tsx là vùng cần hợp nhất cẩn thận: feature có luồng Smart ID chính thức tích hợp Add Equipment, Cloud reservation, Local-first persistence và Cloud confirmation; main có thay đổi liên quan simulator/đường dẫn mở công cụ. Không thay toàn bộ App.tsx bằng bản main vì sẽ làm mất luồng Smart ID chính thức và các thay đổi Cloud Asset của feature.
- Chưa thực hiện cập nhật ref, tạo commit merge hoặc sửa file nguồn trong lượt này. Chưa deploy, chưa apply migration Cloud Asset Public Key, chưa tạo dữ liệu khách hàng.
- Quy trình làm việc từ nay theo yêu cầu người dùng: không dựng staging/preview hoặc chạy test theo checklist cũ; làm trực tiếp trên appweb/nhánh phát triển. Vẫn phải giữ nguyên bảo vệ dữ liệu và không thực hiện hành động không thể đảo ngược (merge PR, deploy production, migration ghi dữ liệu, tạo Organization/Auth user/asset/sequence thật) nếu chưa được cho phép rõ ràng.
- Việc tiếp theo: xử lý riêng các thay đổi main trong App.tsx theo hướng giữ luồng Smart ID chính thức của feature và đưa lối mở simulator nếu vẫn cần; sau đó đồng bộ nhánh theo cách tạo merge commit có hai parent, không force-push và không thay thế toàn bộ file feature bằng file main.


## Đồng bộ Main vào Feature — 22/11/2026

- Đã đối chiếu toàn bộ 3 commit mới trên Main với nội dung Feature. Các phần Smart ID simulator, entry trên màn hình đăng nhập, nút mở công cụ trong appweb, SmartEquipmentIdTool, AuthScreen, smartEquipmentId.ts, CSS và CI workflow đều đã hiện diện trên Feature. package.json của Feature giữ script `node --test scripts/*.test.mjs`, bao gồm bộ test Cloud Asset API ngoài bộ Smart ID, nên không thay bằng script hẹp hơn của Main.
- Giữ nguyên toàn bộ tree của Feature (bao gồm Smart ID Local-first chính thức, Cloud reservation/mutation, provisioning và các cập nhật TIENDO), tạo merge commit hai parent để ghi nhận Main đã được hợp nhất mà không ghi đè code Feature.
- Merge commit: `854f8e39efc1b1a63eb1bf2a24eb9ea8891af90e`; parent Feature trước merge `b82253fba752704ff780948cc773b7b40f9df601`; parent Main `41328767da804b382901fa9da3e3e02ebd7dfd01`. Cập nhật branch bằng fast-forward, không force-push.
- Kiểm tra lại GitHub sau cập nhật: compare Main → Feature trả `ahead=157, behind=0`, merge-base đúng bằng Main SHA `41328767da804b382901fa9da3e3e02ebd7dfd01`. PR #11 vẫn OPEN và Draft; GitHub trả `mergeable=true`, `mergeable_state=unstable`. Đây mới là trạng thái mergeability, không phải xác nhận CI/build hoặc nghiệm thu nghiệp vụ.
- Theo chỉ đạo hiện tại, không chạy test/build, không dựng preview/staging. Không merge PR, không deploy Pages/Edge Functions, không apply migration và không tạo dữ liệu khách hàng thật.
- Bước tiếp theo: tiếp tục hoàn thiện trực tiếp phần appweb trên Feature, ưu tiên rà soát chức năng đang thiếu theo yêu cầu sản phẩm; chỉ xem xét release khi người dùng yêu cầu và phê duyệt rõ ràng.


## Sửa lỗi migration Cloud Asset Public Key — 22/11/2026

- Khi rà soát source migration `20261121130000_cloud_asset_public_key_api.sql` với migration gốc `20261121023532_008_cloud_asset_sync_and_locking.sql` và migration wrapper `20261121094809_smart_equipment_id_private_rpc_wrappers.sql`, phát hiện migration Public Key gọi các implementation `private.import_asset_preserving_identity`, `private.acquire_asset_edit_lock`, `private.heartbeat_asset_edit_lock`, `private.release_asset_edit_lock`, `private.list_asset_edit_locks` nhưng các hàm gốc này chưa được chuyển từ schema public sang private. Migration 010 mới chuyển các hàm apply mutation và mirror history, không chuyển 5 hàm nêu trên.
- Đã sửa migration Public Key trên Feature: chuyển 5 implementation hiện hữu vào schema `private` trước khi tạo các RPC wrapper code-based; thu hồi EXECUTE trực tiếp của public/anon/authenticated trên implementation private. Các public wrapper giữ nguyên hợp đồng gọi bằng mã thiết bị, tiếp tục thực thi qua implementation cũ có kiểm tra `auth.uid()` và permission của tổ chức.
- Commit sửa migration: `c3fa7a6acab86d90012c73b4cf44f3c98b352744`.
- Chỉ sửa source migration trong GitHub. Chưa apply migration lên Supabase BAOTRI-Mini-New; chưa thay đổi schema/database runtime, chưa deploy, chưa tạo dữ liệu.
- Không chạy test/build theo yêu cầu người dùng. Trước khi apply sau này cần rà soát thứ tự migration và trạng thái thực tế của schema trên đúng project `dskeaiyvldiwlsfqkboq`; không áp dụng lên hai project Supabase cũ.
- Tiếp tục rà soát migration Public Key và contract frontend↔RPC trước khi xin phê duyệt apply. Các điều kiện phát hành khác vẫn giữ nguyên: chưa merge PR #11, chưa deploy Pages hoặc Edge Functions.


## Chốt phiên rà soát migration Public Key — 22/11/2026

- Head trước khi ghi checkpoint: `5df38d09ef44c6250cf3f64e546353527466c102`. Compare Main → Feature: ahead 160, behind 0; merge-base là Main `41328767da804b382901fa9da3e3e02ebd7dfd01`.
- PR #11 vẫn OPEN, Draft; GitHub báo mergeable=true, mergeable_state=unstable. Không coi đây là CI/build success.
- Migration Public Key đã được sửa để chuyển 5 implementation UUID-based sang schema private trước khi tạo code-based public wrappers; xác nhận source có đủ 5 lệnh ALTER FUNCTION và wrapper import gọi private implementation.
- Không chạy test/build, không apply migration, không deploy hoặc merge PR theo yêu cầu hiện tại.
- Việc tiếp theo: rà soát tiếp toàn bộ hợp đồng RPC/grants và tương thích dữ liệu của migration Public Key với frontend; nếu còn lỗi source thì sửa trên Feature. Việc apply migration và deploy vẫn cần phê duyệt riêng.


## Ưu tiên hoàn thiện Đăng nhập + Smart Equipment ID để người dùng chạy thử — 22/11/2026

- Người dùng yêu cầu ưu tiên hoàn thiện hai phần Đăng nhập và Tạo mã thiết bị càng sớm càng tốt để tự chạy thử. Tiếp tục làm trực tiếp trên nhánh Feature; không chạy test/build tự động.
- Supabase target `BAOTRI-Mini-New` (`dskeaiyvldiwlsfqkboq`) đang `ACTIVE_HEALTHY`. Các migration nền tảng, RBAC và Smart ID đến `20261121120954` đã có trong lịch sử DB. Edge Functions nền tảng hiện có và ACTIVE: platform-manage-organization, platform-create-customer, platform-get-overview, invite-org-member, manage-organization-members.
- DB có 2 tổ chức: `BAOTRI Mini` (2 active memberships) và `BAOTRI Mini Test 02` (1 active membership). Cả hai đều chưa có `organization_equipment_catalog`, chưa có Plan, chưa có sequence/reservation. Tổ chức chạy thử đã được người dùng xác nhận trước đây là `BAOTRI Mini Test 02`, tài khoản của người dùng có role Admin ở tổ chức này; `BAOTRI Mini` là Viewer. Người dùng chưa chọn Plan A/B/C/D, vì vậy không tự gán Plan.
- Đây là blocker nghiệp vụ hiện tại của việc cấp mã chính thức: `reserve_asset_id_sequence` từ chối nếu tổ chức chưa có Plan + Catalog Snapshot. Public catalog file hiện có version `1.1.0`, 30 nhóm, 74 loại chuẩn, 44 ngành; snapshot cần được khởi tạo theo Plan được chọn (A/B/C/D sẽ lọc số nhóm/ngành tương ứng).
- Migration `20261121130000_cloud_asset_public_key_api.sql` chưa được áp dụng lên DB. Migration này dành cho Cloud asset read/edit/lock API ẩn UUID; không phải blocker trực tiếp của login hoặc cấp số Smart ID (các migration Smart ID reservation hiện đã áp dụng). Chưa apply để tránh thay đổi schema không cần thiết cho lần chạy thử đầu tiên.
- Source fixes trên Feature:
  - `cfd5a436`: xử lý lỗi khôi phục session Supabase để giao diện không mắc vô hạn ở trạng thái “Đang kiểm tra phiên đăng nhập”.
  - `80358dc` và `21c5ca4`: hiển thị lỗi khôi phục session ngay trên màn hình đăng nhập.
  - `cd27467`: cập nhật README theo đúng kiến trúc Auth + Local-first + Smart ID, ghi rõ điều kiện Plan/Catalog.
  - `d9d6e21`: Smart ID simulator dùng `import.meta.env.BASE_URL` khi tải catalog, tương thích base path của Vite.
- AuthScreen hiện hỗ trợ signInWithPassword, email chưa xác nhận, quên mật khẩu và không cho đăng ký tự do. Supabase URL/publishable key được cấu hình trong `.env.example` cho đúng project mới; không đưa service-role key vào frontend. Email/password login không cần redirect; password recovery cần Supabase Auth Site URL/Redirect URLs khớp domain/local origin.
- Bước tiếp theo để unblock: người dùng cần chọn Plan cho `BAOTRI Mini Test 02`. Sau đó khởi tạo Catalog Snapshot cho tổ chức này qua quy trình quản trị an toàn, apply chỉ những migration thực sự cần cho luồng đang thử, triển khai website/Edge Functions phù hợp rồi hướng dẫn người dùng đăng nhập và tạo mã đầu tiên.
- Lưu ý triển khai: hiện chỉ có quyền sửa source qua GitHub connector; không có Cloudflare Pages deploy tool trong phiên. Branch Feature chưa được đưa lên production domain, PR #11 vẫn Draft/open. Không tuyên bố website live đã cập nhật cho đến khi có deployment thật.


## Xác minh trực tiếp BAOTRI Mini New trước khi cấp Plan chạy thử — 22/11/2026

- Đối chiếu lại Project ID trong mọi truy vấn Supabase: chỉ thao tác đọc trên `dskeaiyvldiwlsfqkboq` (BAOTRI Mini New). Không truy cập hoặc thay đổi project `BaoTRiMini` cũ.
- Xác minh DB: `BAOTRI Mini Test 02` đang active; membership tài khoản người dùng active, role `admin`, có role assignment `admin` và 27 quyền. Tổ chức `BAOTRI Mini` vẫn là tổ chức khác; không thay đổi.
- Xác minh catalog chuẩn trong `private.standard_equipment_catalog_versions`: bản current `data_version=1.1.0`, `schema_version=1.0.0`, 30 nhóm và 74 loại thiết bị.
- Xác minh `organization_equipment_catalog` hiện chưa có bản ghi cho bất kỳ tổ chức nào; Test 02 chưa có Plan/Snapshot. Chưa có dữ liệu sequence. Không tự chọn Plan hoặc ghi dữ liệu khi chưa được người dùng xác nhận.
- Xác minh migration Smart ID đến `20261121120954` đã áp dụng; RPC reservation/confirmation/release là luồng frontend đang gọi. Migration Cloud Asset Public Key vẫn chưa áp dụng và không phải điều kiện trực tiếp để login hoặc cấp Smart ID.
- Source đã rà soát: AuthScreen dùng signInWithPassword, thông báo lỗi khôi phục session, quên mật khẩu; App.tsx tải membership/role/permissions rồi tải Catalog Snapshot theo tổ chức. Luồng tạo thiết bị yêu cầu Plan + Snapshot, giữ sequence ở Cloud, ghi asset Local trước, sau đó confirm reservation.
- Chưa chạy test/build tự động, chưa deploy Pages, chưa merge PR. Nhánh Feature chưa phải bản đang chạy trên domain production.
- Blocker duy nhất để thử cấp mã chính thức: cần người dùng chọn Plan cho riêng `BAOTRI Mini Test 02`; sau đó mới được khởi tạo snapshot đúng Plan. Khuyến nghị Plan B nếu muốn thử luồng nhóm thiết bị mà vẫn giữ giới hạn test 500 thiết bị; Plan D chỉ nên chọn nếu cần thử các nhóm D và không giới hạn số lượng. Không tự gán thay người dùng.


## Khởi tạo Plan B cho BAOTRI Mini Test 02 — 22/11/2026

- Người dùng đã xác nhận đồng ý Plan B cho tổ chức thử nghiệm `BAOTRI Mini Test 02` trong Supabase `BAOTRI Mini New` (`dskeaiyvldiwlsfqkboq`).
- Trước khi ghi dữ liệu đã kiểm tra đúng organization UUID `f11bb85f-0dbe-45f0-bffa-472e5f84f7bf`, trạng thái active, Admin membership active; tổ chức chưa có Catalog Snapshot, chưa có Cloud assets, chưa có sequence/reservation.
- Đã khởi tạo `public.organization_equipment_catalog` cho đúng tổ chức này từ catalog chuẩn hiện hành trong DB; không tạo tổ chức mới, không thay đổi `BAOTRI Mini`, không tác động project Supabase cũ.
- Xác minh sau khởi tạo: Plan B / Tiêu chuẩn, tối đa 500 thiết bị; data version 1.1.0; snapshot có 9 nhóm thiết bị, 74 loại thiết bị, 21 ngành nghề. Bản ghi đã được trigger `validate_equipment_catalog_snapshot` kiểm tra khi insert thành công.
- Xác minh lại: Test 02 hiện có 0 assets Cloud, 0 sequence, 0 reservation; chỉ cấu hình Plan + Snapshot, chưa tạo mã hay thiết bị.
- Luồng frontend đã rà soát: sau khi chọn tổ chức, App tải Catalog Snapshot; khi tạo thiết bị mới sẽ phân tích tên theo catalog, yêu cầu chọn nhóm đối với Plan B, reserve sequence trên Cloud, ghi hồ sơ Local trước, sau đó confirm reservation lên Cloud. Nếu confirm lỗi thì hồ sơ Local giữ trạng thái reserved để retry.
- Không chạy test/build tự động theo yêu cầu người dùng. Chưa deploy website Pages, chưa merge PR #11. Supabase Edge Function hiện có vẫn ACTIVE; chưa cần deploy function mới cho bước gán Plan này.
- Việc còn lại trước khi người dùng chạy thử trên domain: đưa nhánh Feature lên môi trường website thực tế theo cách triển khai đã chọn; hiện chưa có công cụ Cloudflare Pages được kết nối trong phiên nên không tuyên bố website live đã cập nhật. Có thể chạy local theo README với `.env.local` trỏ đúng BAOTRI Mini New trong lúc chờ deploy.

## BỘ QUY TẮC PLAN — NGUYÊN TẮC NGHIỆP VỤ CHÍNH THỨC — 22/11/2026

Phần này là quy tắc chuẩn để thiết kế, triển khai và kiểm tra mọi chức năng liên quan Plan A/B/C/D. Khi code cũ hoặc cách triển khai kỹ thuật mâu thuẫn với các nguyên tắc dưới đây, phải ưu tiên quy tắc nghiệp vụ này và sửa code cho phù hợp; không tự ý thay đổi quy tắc nếu chưa có xác nhận của người dùng.

### 1. Vai trò của Plan

- Plan là gói quy định **hạn mức và quyền sử dụng đối với thiết bị được tạo mới kể từ thời điểm Plan có hiệu lực**.
- Plan không phải công cụ để tái phân loại, cấp lại mã, sửa hoặc can thiệp ngược vào thiết bị đã tồn tại.
- Việc nâng/hạ Plan không được làm thay đổi organization_id, quyền sở hữu dữ liệu, danh mục riêng, lịch sử hoặc hồ sơ thiết bị của doanh nghiệp.
- Mỗi tổ chức có Plan và Catalog Snapshot riêng. Không dùng việc đổi Plan để thay Snapshot riêng của tổ chức bằng toàn bộ catalog chuẩn, không ghi đè các tùy chỉnh do tổ chức đã tạo.

### 2. Các gói Plan

Hạn mức thiết bị theo catalog chuẩn hiện hành:

| Plan | Tên gói | Hạn mức thiết bị | Phân nhóm thiết bị | Nhiều cơ sở |
|---|---|---:|---|---|
| A | Cơ bản | 200 | Không | Không |
| B | Tiêu chuẩn | 500 | Có | Không |
| C | Chuyên nghiệp | 1.000 | Có | Có |
| D | Doanh nghiệp chuyên sâu | Không giới hạn | Có | Có |

- Các nhóm, loại thiết bị, ngành nghề và quy tắc mã được hiển thị/áp dụng theo catalog snapshot của Plan được cấp.
- Việc chọn Plan khi tạo tổ chức và việc nâng/hạ Plan sau này đều phải dùng đúng catalog chuẩn đang được công bố tại thời điểm xử lý, nhưng phải giữ dữ liệu tùy chỉnh riêng của tổ chức.
- Không tự suy diễn tính năng ngoài catalog/đặc tả đã được xác nhận. Khi catalog chuẩn thay đổi, phải đối chiếu version và ghi nhận rõ thay đổi.

### 3. Quy tắc bảo toàn thiết bị và mã đã cấp

- Tất cả thiết bị đã được tạo và cấp mã trước thời điểm Plan mới có hiệu lực phải giữ nguyên mã quản lý/Smart Equipment ID, UUID, thông tin, nhóm, vị trí, lịch sử, ảnh và trạng thái hiện tại.
- Không sinh lại mã; không đánh số lại; không chuyển mã; không xóa; không tự động lưu kho; không khóa quyền xem, sửa chữa hoặc bảo trì thiết bị cũ chỉ vì đổi Plan.
- Không tự động ép thiết bị cũ vào nhóm, ngành nghề, quy tắc mã hoặc cấu trúc danh mục của Plan mới.
- Không thay đổi hồ sơ cũ chỉ để làm cho số lượng thiết bị phù hợp với hạn mức Plan mới.
- Quy tắc trên áp dụng cho cả nâng cấp lẫn hạ cấp, cả dữ liệu Local lẫn Cloud. Đồng bộ Cloud không được ghi đè hoặc làm mất định danh đã tồn tại tại Local.

### 4. Quy tắc áp dụng Plan mới cho thiết bị tạo sau thời điểm hiệu lực

- Chỉ thiết bị được tạo mới sau thời điểm Plan mới có hiệu lực mới phải tuân thủ hạn mức, nhóm thiết bị, ngành nghề, tính năng và quy tắc cấp mã của Plan mới.
- Mã thiết bị mới phải được cấp theo đúng cơ chế Smart Equipment ID/sequence hiện hành, gắn đúng tổ chức và quy tắc Plan có hiệu lực tại thời điểm cấp.
- Mọi điểm tạo mới/cấp mã phải kiểm tra Plan và hạn mức ở phía server/Cloud có thẩm quyền; không chỉ dựa vào kiểm tra giao diện hoặc số liệu Local.
- Không được để thao tác Local, retry, đồng bộ trễ hoặc nhiều thiết bị cùng thao tác vượt qua hạn mức. Phải tính cả các lượt giữ số thứ tự/reservation chưa hoàn tất theo quy tắc cấp mã hiện hành để tránh cấp vượt hạn mức.
- Thiết bị đã được tạo trước thời điểm hiệu lực không bị xem là thiết bị mới khi đồng bộ, import, retry hoặc khôi phục dữ liệu.

### 5. Quy tắc hạ cấp khi số lượng thiết bị hiện có vượt hạn mức mới

Ví dụ: tổ chức đang có 420 thiết bị ở Plan B (500), chuyển xuống Plan A (200).

- Giữ nguyên toàn bộ 420 thiết bị và mã đã cấp. Doanh nghiệp vẫn được xem, quản lý, sửa chữa, bảo trì, tra cứu và khai thác hồ sơ cũ theo quyền hiện có.
- Hiển thị cảnh báo rõ ràng: số lượng thiết bị hiện có đang vượt hạn mức Plan mới; nêu số hiện có và hạn mức.
- Chặn việc tạo mới/cấp mã thiết bị mới cho đến khi số lượng được đưa về trong hạn mức. Việc chặn phải thực hiện ở backend/Cloud, frontend chỉ có nhiệm vụ thông báo và hỗ trợ người dùng.
- Không tự xóa thiết bị, không tự lưu kho, không tự khóa thiết bị, không buộc doanh nghiệp xóa dữ liệu để được tiếp tục dùng hệ thống.
- Khi số lượng thiết bị hợp lệ giảm xuống bằng hoặc thấp hơn hạn mức, cho phép tạo mới trở lại theo Plan hiện hành.
- Không được hiểu thao tác lưu kho hoặc xóa mềm là cách tự động giải quyết vượt hạn mức; chỉ áp dụng cách tính số lượng theo quy tắc đếm thiết bị đã được định nghĩa riêng và thống nhất.

### 6. Quy tắc nâng cấp

- Thiết bị cũ vẫn giữ nguyên toàn bộ mã và hồ sơ.
- Từ thời điểm Plan mới có hiệu lực, thiết bị mới được tạo theo hạn mức/tính năng/nhóm/quy tắc của Plan mới.
- Các nhóm, loại, ngành nghề hoặc lựa chọn mới được mở theo Plan có thể được bổ sung vào catalog riêng của tổ chức nhưng không được ghi đè mục cũ hoặc tùy chỉnh riêng.
- Nâng cấp không tự động chuyển đổi, phân nhóm lại hoặc sửa hồ sơ thiết bị cũ.

### 7. Quy trình yêu cầu và phê duyệt đổi Plan

- Admin đang hoạt động của đúng tổ chức được xem Plan hiện tại, hạn mức và số lượng thiết bị Cloud; được gửi yêu cầu chuyển sang Plan A/B/C/D và ghi chú lý do.
- Gửi yêu cầu không làm Plan thay đổi ngay. Plan chỉ đổi khi Super Admin duyệt và thao tác áp dụng thành công.
- Mỗi tổ chức chỉ có tối đa một yêu cầu đổi Plan ở trạng thái chờ xử lý tại một thời điểm. Không cho tạo yêu cầu chờ trùng.
- Super Admin phải kiểm tra tổ chức, Plan hiện tại, Plan đề xuất, người gửi, ghi chú và điều kiện thương mại/thanh toán trước khi quyết định.
- Khi duyệt phải xác thực lại danh tính/mật khẩu Super Admin; kiểm tra request vẫn pending và Plan hiện tại vẫn khớp Plan tại thời điểm gửi. Nếu trạng thái đã thay đổi hoặc request cũ thì từ chối áp dụng, yêu cầu đối chiếu lại.
- Duyệt/từ chối phải được xử lý nguyên tử; không để cập nhật Plan thành công nhưng trạng thái yêu cầu/lịch sử không được ghi nhận.
- Mỗi lần duyệt phải lưu lịch sử tối thiểu: tổ chức, Plan cũ, Plan mới, người yêu cầu, người duyệt, thời điểm, version catalog, ghi chú yêu cầu và ghi chú xử lý.
- Từ chối không thay đổi Plan/Catalog Snapshot; phải lưu trạng thái, người xử lý, thời điểm và lý do/ghi chú.
- Không tự động gia hạn, thu tiền, lập hóa đơn hoặc xác nhận thanh toán. Đây là bước kiểm tra thương mại do Super Admin thực hiện trước khi duyệt; việc tích hợp thanh toán chỉ làm khi có đặc tả riêng.

### 8. Bảo toàn Catalog Snapshot riêng của tổ chức

- Mỗi tổ chức tiếp tục sở hữu Catalog Snapshot riêng, có version nguồn và Plan hiện hành.
- Khi nâng cấp, có thể bổ sung các nhóm/loại/ngành chuẩn mà Plan mới mở quyền sử dụng, nhưng chỉ thêm mục còn thiếu theo khóa định danh ổn định.
- Không ghi đè tên, mã, cấu hình hoặc nội dung do tổ chức đã chỉnh sửa; không xóa mục riêng; không xóa mục cũ chỉ vì Plan mới không còn cung cấp cho việc tạo mới.
- Khi hạ cấp, các mục catalog đã tồn tại và đang được hồ sơ cũ sử dụng phải được giữ nguyên để tra cứu/quản lý hồ sơ cũ. Giao diện tạo mới chỉ cho chọn nội dung được phép theo Plan mới.
- Phải phân biệt rõ dữ liệu catalog được giữ để đọc/duy trì hồ sơ cũ với lựa chọn được phép dùng để tạo hồ sơ mới.
- Ghi nhận catalog data version và Plan hiệu lực trong Snapshot/lịch sử để có thể truy vết.

### 9. Phân quyền, tenant isolation và an toàn dữ liệu

- Admin chỉ được xem/gửi yêu cầu cho tổ chức mà tài khoản đang là Admin active.
- Super Admin mới có quyền xem danh sách yêu cầu toàn nền tảng và duyệt/từ chối.
- Không tin organization_id, role, email hoặc user ID do frontend tự khai báo nếu backend chưa xác minh bằng access token và dữ liệu membership/allowlist có thẩm quyền.
- Client không được tự cập nhật organization_equipment_catalog.plan_code, Snapshot, request status hoặc history trực tiếp.
- Các thao tác nhạy cảm phải qua Edge Function/RPC server-side; bảng request/history không mở quyền đọc/ghi trực tiếp cho anon/authenticated.
- Mọi truy vấn và mutation phải giới hạn đúng organization; tuyệt đối không để thao tác đổi Plan của một tổ chức ảnh hưởng tổ chức khác.
- Không thử nghiệm, apply migration hoặc ghi dữ liệu vào tổ chức thật nếu chưa có chỉ đạo rõ ràng. Môi trường Supabase dự án mới duy nhất là BAOTRI Mini New (dskeaiyvldiwlsfqkboq); tổ chức thử nghiệm được chỉ định là BAOTRI Mini Test 02. Không thao tác project Supabase cũ BaoTRiMini.

### 10. Các tình huống bắt buộc phải giữ đúng khi kiểm tra

1. Nâng A → B: thiết bị cũ giữ mã/hồ sơ; thiết bị mới được dùng phân nhóm theo B và hạn mức B.
2. Nâng B → C: thiết bị cũ không bị ép bổ sung ngày/nhóm/quy tắc mới; thiết bị mới tuân thủ tính năng C.
3. Nâng C → D: thiết bị cũ không đổi; thiết bị mới theo D, không giới hạn số lượng theo catalog.
4. Hạ B → A khi đang có 420 thiết bị: vẫn quản lý đủ 420 thiết bị; cảnh báo vượt 200; chặn tạo mới/cấp mã cho đến khi số lượng hợp lệ không quá 200.
5. Hạ D → B khi đang có trên 500 thiết bị: giữ toàn bộ dữ liệu và quyền bảo trì cũ; chỉ chặn tạo mới cho đến khi trong hạn mức.
6. Một tổ chức có catalog riêng đã chỉnh sửa: nâng/hạ Plan không được ghi đè hoặc xóa các mục tùy chỉnh.
7. Có request pending nhưng Plan đã thay đổi bởi một thao tác hợp lệ khác: không được duyệt request theo Plan cũ; phải yêu cầu gửi lại/đối chiếu.
8. Hai Admin hoặc hai phiên cùng gửi request: chỉ một request pending được tạo.
9. Hai thao tác tạo thiết bị đồng thời ở sát hạn mức: backend phải khóa/kiểm soát nguyên tử để không cấp vượt hạn mức.
10. Retry/sync/import một thiết bị cũ: không tính nhầm thành tạo mới, không sinh mã mới và không làm tăng số lượng thiết bị lần thứ hai.

### 11. Trạng thái triển khai code Plan trên main — 22/11/2026

Đã ghi source trực tiếp lên main theo yêu cầu làm việc hiện tại:

- Migration source: supabase/migrations/20261122120000_organization_plan_change_workflow.sql — tạo request, history, private RPC và public wrapper chỉ cho service_role.
- Edge Function source:
  - supabase/functions/organization-plan-requests/index.ts — Admin doanh nghiệp xem/gửi yêu cầu.
  - supabase/functions/platform-manage-plan-requests/index.ts — Super Admin xem/duyệt/từ chối.
- UI source: src/PlanChangePanels.tsx — giao diện Admin doanh nghiệp và Super Admin.
- src/App.tsx — thêm menu Cài đặt → Gói dịch vụ cho Admin doanh nghiệp.
- src/PlatformAdminPanel.tsx — thêm khu vực yêu cầu nâng/hạ Plan cho Super Admin.
- Các commit source liên quan trên main:
  - 8fc44604fd772eae2c03859a33b4fb4b81a26ea6 — migration workflow ban đầu.
  - 4111915d1dd6f95e1d166eb495fd34992c8a9fe8 — điều chỉnh cascade cho audit rows.
  - 911f2994c1eb5b943f3a3db5cec5d8b5c93c17a3 — Edge Function Admin gửi yêu cầu.
  - cbd7c9c2690bff0ced66650bd8ef5adc536316ee — Edge Function Super Admin xử lý.
  - 639906550b2b83ccb6a5c491db30914b723b304c — UI hai vai trò.
  - 7b235f4bbb4891df21361e74f24736e4c620ecad — gắn menu Gói dịch vụ.
  - 5a6a71b2210defb42c2b36b1ba3cad1a3734b1c6 — tích hợp panel vào Platform Admin.
  - 18937f3469a3f48c2d085f573e9c1a1df314182e — đồng bộ catalog về App khi tải lại panel.
  - 5fbdb710c9fb07ffba538280d6ee6749e0f5fb25 — cập nhật catalog state sau khi panel tải.
- **Trạng thái cần ghi nhớ:** các commit trên chỉ xác nhận source đã được ghi vào GitHub main; chưa có nghĩa là migration đã apply, Edge Functions đã deploy hoặc ứng dụng đã build/kiểm thử.
- Chưa chạy build/test, chưa apply migration 20261122120000_organization_plan_change_workflow.sql, chưa deploy hai Edge Functions mới, chưa deploy Pages.
- Chưa xác minh runtime contract của migration với schema thực tế, chưa kiểm thử luồng request/approve/reject, tenant isolation, giới hạn đồng thời và hành vi vượt hạn mức. Không được tuyên bố tính năng đã hoạt động production cho đến khi các bước này được kiểm tra.
- Không tự động thay đổi tổ chức BAOTRI Mini hoặc bất kỳ dữ liệu khách hàng thật nào. Khi được phép kiểm tra runtime, chỉ dùng BAOTRI Mini Test 02 trên đúng Supabase BAOTRI Mini New.
- Lưu ý kỹ thuật: quy tắc chặn tạo mới vượt hạn mức phải được kiểm tra lại trực tiếp trong đường cấp mã/reservation ở backend; cảnh báo UI không đủ để bảo vệ hạn mức. Cần bảo đảm đếm đúng thiết bị và xử lý reservation đồng thời, không để retry/import thiết bị cũ bị tính thành thiết bị mới.

### 12. Điểm tiếp tục

- Dùng bộ quy tắc PLAN ở trên làm chuẩn cho mọi thay đổi tiếp theo.
- Rà soát migration và các RPC/catalog schema thực tế trước khi coi source migration là hợp lệ; đặc biệt kiểm tra tên bảng/cột, cấu trúc JSON catalog, quyền execute, và việc giữ nguyên catalog riêng.
- Rà soát contract Edge Function ↔ frontend ↔ RPC, xác minh authentication/authorization và cấu hình deploy.
- Rà soát mọi code path tạo thiết bị/cấp Smart ID để bảo đảm giới hạn Plan được enforce server-side, có tính đến reservation đồng thời và phân biệt thiết bị mới với thiết bị cũ.
- Sau khi rà soát source, chỉ triển khai theo chỉ đạo riêng; không tự apply migration, deploy hoặc ghi dữ liệu.


### Rà soát PLAN — đồng bộ khóa cấp mã với đổi Plan — 22/11/2026

- Đã rà soát source migration Smart ID và migration workflow Plan trên `main`.
- Phát hiện khe hở đồng thời: `reserve_asset_id_sequence` đọc Plan/Catalog Snapshot mà chưa khóa hàng `organization_equipment_catalog`; trong khi RPC duyệt Plan đã khóa chính hàng này bằng `FOR UPDATE`. Hai thao tác có thể chạy đua, khiến lượt cấp mã đọc Plan cũ trước khi Plan mới được áp dụng nhưng hoàn tất sau thời điểm đổi Plan.
- Đối chiếu lại migration history trong TIENDO xác nhận migration `20261121094441_smart_equipment_id_local_first_reservations.sql` đã được áp dụng trên BAOTRI-Mini-New. Vì vậy không sửa nội dung migration lịch sử đã chạy; file gốc đã được khôi phục nguyên trạng.
- Đã tạo migration mới `supabase/migrations/20261122130000_serialize_smart_id_reservations_with_plan_changes.sql`, chứa `CREATE OR REPLACE FUNCTION public.reserve_asset_id_sequence(...)` với `FOR UPDATE` trên hàng `organization_equipment_catalog`.
- Sau khi migration mới được apply, thao tác cấp mã và thao tác duyệt đổi Plan sẽ cùng khóa hàng Catalog Snapshot của đúng tổ chức; thao tác đến sau phải chờ và đọc Plan đã có hiệu lực. Không thay đổi bảng thiết bị, mã đã cấp, sequence đã cấp hoặc dữ liệu tổ chức.
- Commit khôi phục migration lịch sử: `9e3cb6caa973cb95d3b99e0bd936f2678577d2fa`; commit thêm migration mới: `a91bcaa774883e972af43cb84d0114e5baf5cbae`.
- Migration mới chỉ được ghi source vào GitHub; không chạy SQL, không apply migration, không deploy Edge Function/Pages.
- Chưa chạy build/test theo nguyên tắc dự án. Cần kiểm tra runtime sau khi được chỉ đạo, gồm: cấp mã đồng thời với duyệt Plan; reservation đã tạo trước thời điểm đổi Plan; retry xác nhận một thiết bị Local đã lưu; và hạ cấp vượt hạn mức.

- Phát hiện phụ thuộc triển khai: `OrganizationPlanPanel` trước đó gọi `listCloudAssets()`, tức RPC `list_cloud_assets` chỉ được tạo bởi migration Cloud Asset Public Key `20261121130000` (đang chưa apply theo TIENDO). Nếu chỉ apply migration PLAN thì panel không tải được.
- Đã loại bỏ phụ thuộc này: bổ sung RPC `public.count_organization_cloud_assets(uuid)` ngay trong migration PLAN; RPC chỉ trả số lượng, tự kiểm tra `assets.view` đúng tổ chức, không trả danh sách/UUID thiết bị. Frontend `src/PlanChangePanels.tsx` chuyển sang gọi RPC đếm riêng và kiểm tra dữ liệu trả về.
- Commit thêm RPC: `ed88ac40bd5165af355e5a92943468f98eea1d7e`; commit chuyển frontend: `9eb450f81e7900c2ed3cc82591e35bd5217eeed4`.
- Cả migration PLAN và migration đồng bộ khóa Smart ID đều chưa apply; đây chỉ là source. Không deploy hoặc kiểm thử runtime trong lượt này.
- Điều chỉnh thêm RPC đếm: số lượng trả về nay khớp phép tính hạn mức của `reserve_asset_id_sequence`: tổng hồ sơ Cloud cộng các reservation `reserved/confirmed` chưa có asset row tương ứng; reservation đã có asset row không bị đếm hai lần. Nhờ đó cảnh báo UI phản ánh cả lượt giữ số chưa hoàn tất.
- Commit đồng bộ cách đếm: `9b7f9e4ae20bb4675ac1a63c09469baa54cfd1fb`.

### PLAN — bảo toàn reservation Smart ID qua thời điểm đổi Plan — 22/11/2026

- Rà soát Edge Functions và RPC: Edge Function doanh nghiệp xác minh access token/email-confirmed, membership Admin active đúng organization; Edge Function Super Admin xác minh token, email owner allowlist và yêu cầu nhập lại mật khẩu trước approve/reject. Các RPC private ghi/list request chỉ cấp EXECUTE cho `service_role`; bảng request/history không cho client truy cập trực tiếp. RPC đếm thiết bị là SECURITY DEFINER nhưng kiểm tra `auth.uid()` + `assets.view` theo đúng organization.
- Phát hiện lỗi nghiệp vụ: `reserve_asset_id_sequence` kiểm tra Plan/Catalog hiện tại trước khi tìm reservation cũ. Reservation đã được cấp theo Plan cũ có thể bị từ chối khi retry sau nâng/hạ Plan, trái nguyên tắc giữ nguyên mã đã cấp và retry thiết bị Local.
- Đã tạo migration mới `supabase/migrations/20261122140000_preserve_smart_id_reservation_retries_after_plan_change.sql`: tìm reservation cũ trước khi kiểm tra Plan mới; xác minh actor, equipment code, group/site/date components theo Plan gốc của reservation; trả lại chính reservation cũ, không cấp sequence mới. Sau khi khóa Catalog Snapshot cho lượt cấp mới, kiểm tra reservation lần hai để xử lý hai request đồng thời; nhánh này cũng xác thực theo Plan gốc. Migration bổ sung `source_data_version` vào reservation và lưu version tại thời điểm cấp mã; retry giữ lại version gốc (các reservation lịch sử chưa có cột này sẽ dùng version Catalog hiện hành làm fallback).
- Luồng confirm reservation hiện tại đã xác minh mã thiết bị từ các thành phần lưu trong reservation và không phụ thuộc Plan hiện tại; do đó thiết bị Local cũ vẫn có thể được confirm sau đổi Plan.
- Đã đổi nhãn UI số lượng thành “thiết bị/lượt giữ mã đang được tính vào hạn mức” vì RPC đếm cả Cloud assets và reservation chưa có asset row tương ứng; tránh mô tả sai là chỉ đếm hồ sơ Cloud.
- Commit migration retry-safe: `5983625b78933f0a2fcf43cf69cc9122bf8b8f5b`; commit xử lý nhánh retry đồng thời: `8d3707efcd04d643d1a94828b1c72d56bbd5a1c6`; commit nhãn UI: `9279d6478a2fdc3002612a89766abaaece9c2e5a`.
- Chưa apply migration, chưa chạy build/test, chưa deploy Edge Functions/Pages. Cần test riêng các trường hợp reservation Plan A→B, B→A, C→D; retry cùng reservation ID; cùng ID gửi đồng thời; confirm sau đổi Plan; bảo đảm không tăng sequence và không đếm hai lần.

### PLAN — đồng bộ frontend Local với reservation Plan gốc — 22/11/2026

- Rà soát đường tạo mới trong `src/App.tsx` → `reserveSmartEquipmentId` → RPC `reserve_asset_id_sequence` → ghi IndexedDB Local → `confirm_asset_id_sequence_reservation`.
- Phát hiện lỗi contract: backend có thể trả reservation theo Plan gốc, nhưng frontend trước đó bắt buộc `reservation.plan_code === input.plan` (Plan đang hiển thị trên UI). Vì vậy retry cùng reservation ID sau khi Plan thay đổi có thể bị Local từ chối dù Cloud vẫn giữ đúng số đã cấp.
- Migration `20261122140000_preserve_smart_id_reservation_retries_after_plan_change.sql` đã điều chỉnh cả nhánh retry sớm và nhánh kiểm tra lại sau khi khóa Catalog: chỉ so sánh group/site/date nếu caller còn gửi thành phần đó; nếu trường đã bị Plan mới ẩn thì lấy nguyên thành phần đã lưu trong reservation. Thành phần được gửi nhưng khác reservation gốc vẫn bị từ chối.
- Migration bổ sung cột `group_name_at_creation` và lưu cùng `source_data_version` khi cấp reservation mới; retry trả lại tên nhóm gốc. Reservation cũ chưa có tên nhóm được fallback tra từ Catalog Snapshot hiện tại của đúng tổ chức (Catalog Snapshot riêng vẫn được giữ theo quy tắc PLAN).
- `src/lib/smartEquipmentIdClient.ts`: bỏ yêu cầu Plan UI phải khớp Plan reservation; xác thực cấu trúc và thành phần reservation do Cloud trả về, tự ghép mã hoàn chỉnh từ Plan/mã nhóm/mã cơ sở/sequence/tháng-năm gốc. Không gửi Plan UI như một dữ liệu quyết định lên RPC. Snapshot Local nhận group name do reservation trả về, fallback input chỉ khi group code trùng.
- `src/App.tsx`: category, equipmentTypeCode, groupCodeAtCreation và siteCodeAtCreation được lấy từ issuance snapshot do Cloud xác nhận, không lấy Plan UI có thể đã cũ.
- Các commit sửa contract: migration retry validation `6fb9c1181b2184ec6dac7a64e6b4a1c5c5f05f84`; client nhận reservation Plan gốc `a1c3b98c0513fe4de031e7f3374b34b47679097f`; kiểm tra component + group metadata `d8d5d4d8f8ba42476a47474c4db3e4864253defe`; App lấy metadata từ reservation `de729abf1dd63a9191e18955a5fae377186eb069`; lưu group name gốc trong reservation `c22770d12f1e8afdf7d59037c39724b74ecc75fe`; client nhận group name gốc `85350e8b0be742a24f57a0c9cbb8a8f9e8fee5b6`; bỏ Plan UI khỏi RPC helper `927264a1508a4c6f100b74be9ef2410191d0a0bf`; App không gửi Plan UI `aa04cc13e916fe3bfc9c8254fe96dc18c348e264`.
- **Điểm còn tồn tại cần xử lý:** nếu Cloud tạo reservation thành công nhưng response thất lạc trước khi Local ghi thiết bị, reservation ID hiện chỉ nằm trong React state của form. Nếu người dùng đóng/reload trình duyệt trước khi retry, Local mất reservation ID và draft; reservation Cloud vẫn ở trạng thái `reserved`, tiếp tục chiếm một suất hạn mức. Không tự đặt TTL/release vì reservation đã ghi Local nhưng chưa confirm phải được giữ nguyên để retry offline. Cần thiết kế lưu draft/reservation key bền vững trên IndexedDB và luồng khôi phục draft an toàn trước khi coi khép kín hoàn toàn.
- Chưa chạy build/test, chưa apply migration, chưa deploy; các thay đổi chỉ là source trên `main`. Không có thao tác dữ liệu Supabase.

- Bổ sung bảo toàn tên nhóm tại thời điểm cấp mã: migration 1400 thêm `group_name_at_creation` vào reservation, ghi tên nhóm từ Catalog Snapshot khi cấp số; retry trả lại tên nhóm gốc. Với reservation cũ chưa có cột, tra fallback theo group code trong Catalog Snapshot hiện tại.
- Frontend không còn yêu cầu Plan UI bằng Plan reservation; Plan gốc từ Cloud quyết định cấu trúc mã. Client ghép ID từ reservation gốc, kiểm tra group/site/date được gửi nếu có, đồng thời chấp nhận trường không còn xuất hiện trong form do Plan mới. `App.tsx` lưu category và các trường mã nhóm/cơ sở theo issuance snapshot Cloud trả về.
- Không truyền Plan UI vào `reserveSmartEquipmentId` nữa, tránh coi state Plan trên trình duyệt là nguồn quyết định. Backend vẫn kiểm tra Plan hiện hành cho reservation mới.
- Commit bổ sung tên nhóm trong reservation: `c22770d12f1e8afdf7d59037c39724b74ecc75fe`; commit helper nhận tên nhóm: `85350e8b0be742a24f57a0c9cbb8a8f9e8fee5b6`; commit bỏ Plan khỏi input helper: `927264a1508a4c6f100b74be9ef2410191d0a0bf`; commit bỏ Plan UI khỏi lời gọi: `aa04cc13e916fe3bfc9c8254fe96dc18c348e264`.
- Lưu ý: luồng retry cùng form sau khi Cloud response thất lạc nay được xử lý theo reservation ID. Tuy nhiên, nếu đóng/reload trình duyệt trước khi Local ghi hồ sơ, draft và reservation ID chưa được lưu bền vững; reservation Cloud có thể còn giữ suất hạn mức. Cần thiết kế draft recovery IndexedDB riêng, không tự TTL/release reservation.

### PLAN — lưu bền vững draft cấp Smart ID và khôi phục sau reload — 22/11/2026

- Đã xử lý điểm tồn tại ghi ở checkpoint trước: trước khi gọi RPC Cloud, Local ghi draft thiết bị + reservation UUID + userId + organizationId vào IndexedDB. Draft chỉ được tạo tại thời điểm người dùng bấm lưu, không lưu mọi form đang nhập.
- Dexie nâng schema Local từ version 4 lên version 5, thêm store `assetDrafts`, index theo `[organizationId+userId]`. Không sửa/xóa các bảng Local hiện có.
- Khi đăng nhập/chọn tổ chức, App tìm draft đúng user + đúng organization; nếu UUID thiết bị đã tồn tại trong Local thì dọn draft thừa (thiết bị đã lưu sẽ đi theo luồng retry confirm hiện hữu). Nếu chưa có asset Local, hiển thị khu vực “Thao tác cấp mã chưa hoàn tất” để tiếp tục hoặc hủy giữ số.
- Khôi phục draft sử dụng lại reservation ID và các thành phần phân loại đã lưu; không bắt buộc Catalog/Plan hiện tại phải còn hiển thị các trường cũ. Khi người dùng thay đổi tên/loại/nhóm/cơ sở/ngày, hệ thống phải giải phóng reservation trước rồi mới bỏ draft và cho sửa.
- Khi đóng form, chỉ xóa draft sau khi xử lý release thành công; nếu mất mạng/release thất bại, draft được giữ để khôi phục. Nút đóng và click backdrop bị chặn trong lúc request đang chạy để tránh race giữa reserve/release.
- Sau khi Local ghi asset thành công, draft được dọn riêng; lỗi dọn draft không được giải phóng reservation của thiết bị đã lưu. Nếu hai tab cùng hoàn tất một draft, nhánh xử lý lỗi duplicate Local kiểm tra asset cùng reservation ID và xác nhận theo snapshot đã lưu ở tab thắng, không giải phóng số của thiết bị đó.
- Có thể khôi phục sau đóng/reload trình duyệt khi IndexedDB còn nguyên. **Giới hạn còn lại:** nếu người dùng xóa dữ liệu trang/IndexedDB, đổi trình duyệt hoặc mất thiết bị trước khi Local lưu asset, draft/reservation ID không còn để khôi phục; Cloud reservation chưa có asset row có thể tiếp tục tính vào hạn mức. Chưa đặt TTL tự giải phóng vì sẽ có nguy cơ làm mất reservation của thiết bị Local đã lưu nhưng chưa confirm.
- Các commit chính: Dexie store `892b9ed16318186f842b03c1fd484d7164fed5ad`; tải draft theo tenant/user `cf257e9be5d8151362e7c8264022fd2426e56858`; helper resume/discard `75ac79de3b57fd3aa8f3c5e83a892eca55c3c5d7`; persist trước RPC `48a2446aebcc44a7b84a5ee4ebacda8807452c32`; cleanup sau save/release `5409420abb8acd78ecc3e16414a866f1a0e9277f`; UI recovery `d8ea29c11422864985f69a0b1dbbad1af582bc92`; yêu cầu xác nhận Cloud khi hủy `e45b4bc36ec14d1eea05215ff3e1994cfc42d661`; chặn đóng khi đang reserve `b7bdfbbedf0cfd08a74d98d70c4bb878ca0f45e0`; xử lý mã thiết bị đã lưu từ tab khác `ad70e6fa34f419a09f30e9deb21d8adf487c0870`.
- Chưa chạy build/test, chưa apply migration, chưa deploy Edge Functions/Pages. Chỉ cập nhật source trên GitHub `main`; chưa có thao tác dữ liệu Supabase.

- Bổ sung xử lý khi reservation bị backend từ chối: App tải lại Plan/Catalog Snapshot mới nhất của đúng tổ chức để giao diện không tiếp tục dùng state Plan cũ sau khi Admin khác vừa đổi Plan. Commit `51ed3f27f281818b124d5d96984f359a4c7b9587`; type rõ kết quả issuance `f979af2af6d8bcd8f144e62f24460b38f28817e3`.
- Hoàn thiện xử lý duplicate Local khi hai tab cùng tiếp tục một draft: nếu tab khác đã lưu đúng asset UUID + reservation ID, tab còn lại dùng snapshot Local đã thắng để confirm idempotent; không release reservation của thiết bị đã lưu. Commit `ad70e6fa34f419a09f30e9deb21d8adf487c0870`.

### PLAN — rà soát import dữ liệu Local cũ và khôi phục thiết bị — 22/11/2026

- Đã rà soát source `src/lib/cloudAssets.ts`, `src/CloudAssetsPanel.tsx`, `src/App.tsx`, Dexie schema và các migration import/sync/metadata/Plan.
- **Import thiết bị Local đã có mã (không có Smart ID reservation):** `importLocalAsset` không gọi reserve/cấp sequence nếu hồ sơ không có `idReservationId`; RPC `import_asset_preserving_identity` giữ nguyên UUID + code, kiểm tra quyền `assets.import`, chống trùng UUID/code, dùng `asset_import_receipts` và advisory lock để retry idempotent. DB trigger chỉ chép Smart ID metadata từ reservation đã confirm; hồ sơ legacy không có metadata thì không tự sinh metadata/mã mới. Không có thao tác xóa hoặc đánh số lại hồ sơ cũ.
- **Import thiết bị Local có Smart ID reservation chưa confirm:** client xác nhận chính reservation đã gắn với UUID/code/snapshot trước khi gọi import; nếu import lỗi sau confirm, lần sau có thể retry import mà không cấp reservation/sequence mới. Khi insert Cloud, trigger lấy metadata từ reservation đã confirm. Đây là luồng bảo toàn định danh.
- **Retry import:** cùng UUID làm mutation ID; receipt trả lại kết quả trước đó khi cùng actor/asset/payload. Nếu code đã tồn tại với UUID khác hoặc UUID đã có nội dung khác, RPC từ chối; không tự ghép hai hồ sơ hoặc ghi đè.
- **Tải Cloud về Local:** giữ code và metadata từ Cloud, dùng UUID Local đã có nếu match code; nếu Local có cùng code nhưng chưa liên kết Cloud, UI chặn ghi đè và yêu cầu đối chiếu. Không gọi reserve Smart ID.
- **Lưu kho/khôi phục:** thiết bị đã liên kết Cloud được cập nhật qua mutation trên chính row Cloud, có lock + optimistic timestamp + receipt; chỉ đổi `archived_at`, không insert row, không reserve mã mới và không đổi UUID/code. Thiết bị chưa liên kết chỉ đổi `archivedAt` trên Local row hiện hữu. Vì vậy restore không bị tính là thiết bị mới.
- **Điểm cần quyết định trước khi sửa:** các row Local có `localScope='local-preview'` (Dexie v3 upgrade gán scope này cho dữ liệu cũ không có localScope) không xuất hiện trong danh sách `localAssets` của tổ chức và không phải candidates trong Cloud import panel, vốn chỉ nhận `localScope===organizationId`. Đây có thể là dữ liệu xem thử hoặc dữ liệu Local cũ cần chuyển; hiện chưa có luồng chuyển scope/import rõ ràng. Không tự động chuyển vì có nguy cơ đưa dữ liệu thử nghiệm vào tổ chức thật. Nếu cần nhập dữ liệu cũ, phải làm một thao tác riêng, hiển thị rõ nguồn Local Preview, cho chọn từng hồ sơ, giữ UUID/code, kiểm tra trùng, import Cloud thành công rồi mới chuyển `localScope` sang organizationId; không đổi scope trước khi Cloud xác nhận.
- Không phát hiện đường import/restore hiện tại nào tự sinh Smart ID hoặc tăng sequence cho thiết bị cũ. Import legacy không có reservation vẫn làm tăng số row Cloud được tính trong tổng thiết bị khi lần đầu nhập; đây là ghi nhận thiết bị hiện hữu vào Cloud, không phải cấp mới mã. Import không chạy qua reservation quota; cần giữ quyền `assets.import` giới hạn đúng vai trò và chỉ dùng cho dữ liệu đã có.
- Chỉ rà soát source tĩnh; chưa chạy build/test, chưa apply migration, chưa deploy, chưa thao tác Supabase hoặc dữ liệu tổ chức. Commit cập nhật TIENDO sẽ là checkpoint của rà soát này.


### NGUYÊN TẮC — tự động tải thiết bị Cloud xuống khi đăng nhập trên thiết bị mới — 22/11/2026

- Người dùng đã chốt nguyên tắc: khi đăng nhập trên một thiết bị mới, ứng dụng tự động kiểm tra dữ liệu của tổ chức đang truy cập và tải danh sách thiết bị hiện có từ Cloud xuống Local; không yêu cầu người dùng tự mở màn hình đồng bộ hoặc tự chọn từng thiết bị.
- **Không phụ thuộc Plan A/B/C/D:** thiết bị đã tồn tại trên Cloud thuộc tổ chức được phép tải xuống Local; hạn mức Plan chỉ chi phối các nghiệp vụ tạo mới/cấp mã và tính năng theo Plan, không được dùng để chặn việc tải dữ liệu thiết bị hiện hữu.
- **Không phụ thuộc vai trò Admin/Kỹ thuật viên/Người xem** nếu tài khoản có quyền `assets.view` trong tổ chức đang truy cập. Quyền xem và thao tác sau khi tải vẫn tuân theo RBAC hiện hành; Người xem chỉ đọc, không được mở rộng quyền sửa/xóa/import.
- **Super Admin:** tài khoản quản trị nền tảng không mặc nhiên thuộc một tenant. Chỉ thực hiện tải dữ liệu sau khi Super Admin đã chọn/đang ở ngữ cảnh một tổ chức cụ thể; tuyệt đối không tải chéo tenant.
- Thiết bị Local mới hoàn toàn (chưa có dữ liệu của tổ chức) thì tải bộ dữ liệu Cloud hiện có. Thiết bị đã có dữ liệu Local thì đối chiếu và tải phần thiếu/thay đổi theo quy tắc đồng bộ an toàn; không tải trùng, không ghi đè mù quáng dữ liệu Local mới hơn hoặc thay đổi Local chưa đồng bộ.
- Đây là luồng **Cloud → Local**. Không tự động đẩy Local lên Cloud, không tự động import dữ liệu `local-preview`, không tự cấp Smart ID/sequence, không tạo thiết bị Cloud mới và không thay đổi UUID, mã quản lý, Smart ID, lịch sử, ảnh hoặc trạng thái của hồ sơ đã tồn tại.
- Lưu kho/khôi phục và các thay đổi Cloud đã được phân quyền vẫn phải được phản ánh về Local mà không biến thành thiết bị mới hoặc cấp mã mới. Các pending mutation/conflict phải được giữ và xử lý theo luồng hiện hữu; không được tự ý ghi đè hoặc giải quyết conflict thay người dùng.
- Đây là **quyết định nghiệp vụ/kiến trúc đã chốt, chưa phải xác nhận tính năng đã triển khai**. Bước triển khai cần rà soát auth + organization context, quyền `assets.view`, Cloud query/pagination, Dexie Local scope, Cloud links, pending mutations/conflicts, tải lần đầu và đồng bộ gia tăng. Phải bảo đảm chỉ truy cập đúng organization ID và có thể retry an toàn khi mất mạng/đóng tab.
- Chưa sửa source cho tính năng này; chưa build/test, chưa apply migration, chưa deploy và chưa thao tác dữ liệu Supabase.


### PLAN — chuyển dữ liệu Local Preview cũ vào tổ chức có kiểm soát — 22/11/2026

- Triển khai source bước đầu cho điểm tồn tại đã nêu ở checkpoint import/restore: các hồ sơ localScope=local-preview trước đây không xuất hiện trong danh sách Local chưa liên kết của tổ chức.
- src/App.tsx: khi đã đăng nhập và chọn tổ chức, tải riêng danh sách Local Preview cũ vào state độc lập; không trộn vào danh sách thiết bị của tổ chức. Truyền danh sách này cho CloudAssetsPanel.
- src/CloudAssetsPanel.tsx: thêm khu vực “Dữ liệu Local Preview cũ”. Chỉ hiển thị khi tài khoản có quyền assets.import; người dùng phải chọn hồ sơ cụ thể và xác nhận rõ rằng nguồn có thể chứa dữ liệu thử nghiệm. Không tự động nhập khi đăng nhập, mở panel hoặc tải Cloud.
- Trước khi nhập từng hồ sơ: kiểm tra hồ sơ vẫn thuộc local-preview; bắt buộc có UUID hợp lệ, mã quản lý và tên; chặn mọi hồ sơ có idReservationId vì chưa xác định reservation thuộc organization/user nào; chặn UUID đã liên kết với tenant khác; chặn liên kết cùng tenant đang conflict hoặc sai mã; chặn mã đã có trong Local của tổ chức.
- Tận dụng RPC hiện hữu import_asset_preserving_identity qua importLocalAsset; không tạo reservation mới, không cấp Smart ID/sequence mới. Backend tiếp tục kiểm tra quyền assets.import, UUID/code và receipt idempotent.
- Chỉ sau khi RPC Cloud xác nhận và Local có Cloud link đúng organization + UUID + code + trạng thái linked, mới dùng transaction IndexedDB để chuyển localScope từ local-preview sang organizationId. Giữ nguyên UUID, mã, thông tin hồ sơ, createdAt/updatedAt, trạng thái, ảnh Local và lịch sử đang có; không thay đổi nội dung hồ sơ. Ảnh vẫn chỉ nằm trên trình duyệt, theo giới hạn hiện tại.
- Nếu Cloud import thành công nhưng bước chuyển scope Local thất bại, hồ sơ vẫn ở local-preview; lần retry dùng cùng UUID/mutation ID qua receipt idempotent và không tạo hồ sơ/sequence mới. Nếu lỗi từng hồ sơ trong batch, các hồ sơ lỗi vẫn được giữ trong danh sách chọn để xử lý lại; hồ sơ thành công đã chuyển khỏi Local Preview.
- Các hồ sơ có Smart ID reservation bị khóa khỏi thao tác chuyển tự động, kể cả reservation đã confirm; cần xử lý riêng sau khi xác minh đúng tenant/actor/reservation. Không tự giải phóng reservation.
- Commit source:
  - 3e9c3bb4cd3c1cc18de518d8407f7a4853ea73b3 — UI nhập Local Preview có chọn.
  - f74cbfe83038f046eb1484fc733830712a0c998e — tải Local Preview độc lập trong App.
  - 71cde3c96c1c04387767e900bf9b47ce13c98736 — truyền dữ liệu Local Preview vào panel.
  - c496c50aa2df69e649354aa22b8a59781bf52ef2 — guard UUID, mã và liên kết cũ.
  - 67a3b7be1ac36ee8f921e1e6495e2fff796d33b0 — giữ lại các lựa chọn lỗi trong batch và làm rõ quyền import.
  - a724cb7c974c0867025eb79175deb33e59ce2ebe — trả kết quả từng hồ sơ để batch nhận biết thành công/thất bại.
- Chỉ sửa source trên main; không tạo branch. Chưa chạy build/test, chưa apply migration, chưa deploy Edge Functions/Pages, chưa thao tác Supabase hoặc dữ liệu tổ chức.
- Giới hạn cần rà soát tiếp: các hồ sơ preview thiếu UUID/mã/tên hoặc có reservation đều bị chặn; hồ sơ trùng code/UUID cần đối chiếu thủ công. Cần rà soát tĩnh lần cuối toàn bộ luồng và kiểm tra CI/build khi người dùng cho phép.


- Bổ sung sau rà soát: hàm nhập từng hồ sơ trả về kết quả boolean để batch giữ lại chính xác các hồ sơ thất bại; sau thao tác refresh danh sách, lỗi của hồ sơ được đặt lại để không bị hàm reload xóa mất. Commit: e14d52d82f17f98ab06d564e7ce1ee424470596f.
- Xác minh source cuối trên main: App có state tải Local Preview riêng và truyền prop vào panel; panel có khu vực chọn thủ công, kiểm tra UUID/code/reservation/tenant link, gọi import RPC hiện hữu, rồi mới chuyển scope trong transaction IndexedDB. Đây chỉ là rà soát source tĩnh, không thay thế build/test.
- Main head tại checkpoint này: e14d52d82f17f98ab06d564e7ce1ee424470596f. Chưa build/test, chưa apply migration, chưa deploy, chưa thao tác Supabase.


### Rà soát kiến trúc tự động Cloud → Local khi đăng nhập — 22/11/2026

- Đọc lại nguyên tắc đã chốt ở phần PLAN: chỉ tải sau khi có đúng ngữ cảnh tổ chức và quyền assets.view; không phụ thuộc Plan/role nếu quyền xem hợp lệ; không import Local Preview; không đẩy Local lên Cloud; không ghi đè thay đổi Local hoặc tự xử lý conflict.
- Source hiện tại chưa có auto-sync khi đăng nhập. App chỉ load IndexedDB theo localScope; CloudAssetsPanel mới gọi listCloudAssets khi người dùng mở panel và việc tải từng hồ sơ phải bấm thủ công.
- listCloudAssets gọi RPC public.list_cloud_assets(p_organization_id) và nhận toàn bộ JSON array trong một lần. Migration 20261121130000_cloud_asset_public_key_api.sql đang aggregate toàn bộ public.assets theo organization bằng jsonb_agg, không có limit/cursor/page. Không phù hợp để dùng làm cơ chế đồng bộ tự động khi dữ liệu tăng lớn.
- Kiểm tra quyền backend: RPC list_cloud_assets hiện chỉ kiểm tra auth.uid() và private.is_org_member(p_organization_id), chưa kiểm tra riêng private.has_org_permission(...,'assets.view'). Mặc dù các built-in role hiện có assets.view, custom role có thể không có; cần sửa backend để đúng nguyên tắc RBAC đã chốt trước khi auto-sync.
- listCloudAssets đang ánh xạ Cloud asset_key (mã quản lý) thành id phía client; Cloud internal UUID không được trả ra theo thiết kế migration 013000. Local mới tải xuống được gán UUID Local riêng qua downloadCloudAsset; không được giả định Cloud key chính là UUID Local.
- Luồng downloadOne hiện có quy tắc so sánh phiên bản qua AssetCloudLink: nếu Local không đổi và Cloud đổi thì cập nhật Cloud → Local; nếu Local đổi và Cloud không đổi thì giữ Local; nếu cả hai cùng đổi thì đánh dấu conflict và yêu cầu người dùng chọn. Nếu Local có mã trùng nhưng chưa có Cloud link thì chặn ghi đè. Auto-sync phải tái sử dụng hoặc tách helper từ đúng quy tắc này, không viết đường tải mới bỏ qua conflict.
- RPC list hiện tại yêu cầu membership, nên Super Admin owner không phải thành viên tổ chức sẽ không thể dùng trực tiếp. PlatformAdminPanel hiện có quản trị tổ chức nhưng không có tenant context/selection dành cho Cloud asset browsing. Không được cho Super Admin truyền organization_id tùy ý để bypass membership; cần một cơ chế backend Super Admin riêng, xác minh owner allowlist ở server, hoặc yêu cầu Super Admin được gán membership rõ ràng. Chưa chọn giải pháp.
- Kiến trúc cần có trước khi triển khai:
  1. RPC phân trang ổn định (keyset cursor theo thứ tự cố định, ví dụ name + code hoặc updated_at + code), có giới hạn page size phía server; response chứa items + cursor/has_more.
  2. RPC kiểm tra đúng assets.view và đúng tenant; không dựa vào client-supplied role/permission.
  3. Auto-sync chỉ chạy sau khi Auth session ổn định, organization context đã tải xong, organizationId cụ thể và quyền assets.view đã xác nhận. Mỗi lần đổi user/org phải hủy lượt cũ để tránh ghi nhầm tenant.
  4. Trang đầu/thiết bị mới: tải lần lượt từng page; thiết bị đã có Local dùng AssetCloudLink + updatedAt để đối chiếu; không có link nhưng có Local cùng code thì tạo conflict/đòi đối chiếu, không overwrite.
  5. Pending mutations/processing/conflicts phải giữ nguyên và không bị auto-download ghi đè; không auto push Local.
  6. Ghi từng page hoặc từng asset an toàn vào IndexedDB; cursor/progress có thể retry sau mất mạng/reload, không đánh dấu sync hoàn tất khi một page lỗi.
  7. Chạy cùng một cơ chế sau login và khi người dùng đổi tổ chức; tránh chạy trùng bằng single-flight/cancel token.
- Kết luận: chưa sửa source cho auto-sync. Cần hoàn tất thiết kế và migration phân trang + RBAC trước khi bật luồng tự động; không dùng RPC list toàn bộ hiện tại cho dữ liệu lớn.
- Không apply migration, không deploy, không thao tác dữ liệu Supabase. Không chạy build/test.


### Quyết định Super Admin truy cập Cloud → Local theo tenant context — 22/11/2026

- Người dùng chốt phương án Super Admin riêng, không tự động thêm Super Admin thành thành viên của mọi tổ chức.
- Luồng dự kiến: Super Admin mở Quản trị nền tảng, chọn một tổ chức cụ thể; backend xác minh owner allowlist bằng thông tin phía máy chủ; chỉ sau khi xác minh mới cho phép đọc danh sách thiết bị Cloud của đúng organization_id đang chọn để tải Cloud → Local.
- Không cho client tự truyền organization_id để vượt membership/RBAC; không mở quyền sửa, xóa, import hoặc thay đổi dữ liệu tổ chức. Đây chỉ là quyền đọc phục vụ tải xuống Local, giới hạn tenant cụ thể và được audit.
- Người dùng thuộc tổ chức vẫn dùng RPC dành cho thành viên với quyền assets.view; không phụ thuộc Plan.
- Bước kỹ thuật tiếp theo: thiết kế RPC phân trang có kiểm soát riêng cho member và Super Admin, xác minh owner allowlist ở backend, sau đó tích hợp lựa chọn tổ chức vào PlatformAdminPanel. Chưa triển khai source ở checkpoint này.
- Commit ghi quyết định: sẽ cập nhật ở commit TIENDO hiện tại; chưa apply migration, deploy, build/test hoặc thao tác dữ liệu Supabase.


### PLAN — triển khai Cloud → Local tự động để chuẩn bị đăng nhập thử nghiệm — 22/11/2026

- Theo quyết định đã chốt: thành viên tổ chức có quyền assets.view tự động tải/đối chiếu Cloud → Local sau khi session và organization context sẵn sàng; không phụ thuộc Plan/role nếu quyền xem hợp lệ. Không chạy ở Local Preview, không tự import Local Preview, không đẩy Local lên Cloud.
- Tạo migration source supabase/migrations/20261122170000_cloud_asset_sync_pagination_and_platform_read.sql:
  - Thêm RPC public.list_cloud_assets_page dùng keyset cursor theo mã thiết bị code, page size server-side tối đa 100, trả items, has_more, next_cursor.
  - Thành viên thường phải có private.has_org_permission(organization_id,'assets.view').
  - Super Admin dùng cờ platform_admin riêng; backend xác minh auth.uid(), email allowlist [email Super Admin đã xác thực] và email_confirmed_at trong auth.users. Chỉ đọc tổ chức đang active, không bypass theo client-provided role.
  - Siết cả RPC legacy public.list_cloud_assets để yêu cầu assets.view.
  - EXECUTE page RPC chỉ cấp authenticated; revoke public/anon.
- src/lib/cloudAssets.ts:
  - listCloudAssets chuyển sang đọc hết các trang bằng cursor.
  - Thêm syncCloudAssetsToLocal: tải thiết bị chưa có Local; dùng AssetCloudLink để đối chiếu thiết bị đã liên kết; cập nhật Cloud → Local khi Local không đổi; giữ Local nếu có thay đổi Local chưa đẩy; đánh dấu conflict nếu hai bên cùng thay đổi; bảo vệ hồ sơ có pending/processing/conflict mutation hoặc hồ sơ Local cùng mã chưa có link. Không xóa hồ sơ, không cấp Smart ID, không import Local Preview.
- src/App.tsx: sau khi đăng nhập, session ổn định, tổ chức cụ thể đã được chọn và quyền assets.view đã có, tự chạy đồng bộ; hủy lượt cũ khi đổi user/org hoặc rời ngữ cảnh. Hiển thị kết quả mới/cập nhật/đã khớp/được bảo vệ/conflict.
- src/PlatformAdminPanel.tsx + App: Super Admin có nút “Tải Cloud → Local” theo từng tổ chức active. Backend vẫn tự xác minh allowlist; không thêm membership, không có thao tác sửa/xóa Cloud.
- Commits source:
  - 8a90b179dfafb95c4f29a14b788fc4584927b0c2 — migration phân trang và xác thực Super Admin.
  - 2b19822a3486d427210f1d5533824779d9d8e72e — helper đồng bộ Cloud → Local an toàn.
  - 89f0c7a67c280c2dc2c511a8783756aad5fabb33 — auto-sync sau khi organization context sẵn sàng.
  - 347a48a862c04671ced6550ec8fe7ba9f3cd2cd1 — nút tải Cloud theo tổ chức cho Super Admin.
  - 93361f8b26f29a105a256f28c723a3adb4f32f28 — nối callback Super Admin vào sync helper.
  - a3db6d47a80857c0eaccbe3ad29e7757d3d09d7a — listCloudAssets chuyển sang phân trang.
  - 3e471c4c07d9f19a5529de6ae37b0881b500c82b — siết quyền assets.view cả RPC legacy.
- Cơ sở kỹ thuật: Supabase Database Functions docs cập nhật 18/11/2026; changelog đã rà soát, không có breaking change liên quan trực tiếp tới RPC PostgreSQL dùng ở đây. SECURITY DEFINER đặt search_path rỗng, revoke PUBLIC/anon, grant authenticated có kiểm tra auth/permission phía server.
- Kiểm tra source tĩnh: migration có giới hạn page size và keyset cursor; bảng assets có unique index (organization_id,code) hỗ trợ truy vấn; App chỉ chạy auto-sync khi org context và assets.view hợp lệ; Super Admin chọn tenant cụ thể. Chưa chạy SQL parser, chưa build/test.
- Chưa apply migration vào Supabase BAOTRI Mini New / BAOTRI Mini Test 02; chưa deploy Edge Functions/Pages; chưa thao tác dữ liệu tổ chức. Vì vậy đăng nhập vào bản đang chạy hiện tại chưa thể dùng auto-sync cho tới khi migration được apply và source được đưa lên môi trường thử nghiệm.
- Bước cần người dùng xác nhận tiếp theo: cho phép apply riêng migration trên vào Supabase project BAOTRI Mini New (project ID dskeaiyvldiwlsfqkboq) để thử với tổ chức BAOTRI Mini Test 02 (UUID f11bb85f-0dbe-45f0-bffa-472e5f84f7bf). Không thao tác tổ chức BAOTRI Mini thật.


### Cloud → Local — apply migration và chuẩn bị deploy preview — 22/11/2026

- Người dùng xác nhận “ok tiếp” cho phép apply migration và triển khai bản thử nghiệm, giới hạn BAOTRI Mini Test 02; không tác động tổ chức BAOTRI Mini thật.
- Đã xác minh Supabase project BAOTRI Mini New, ID dskeaiyvldiwlsfqkboq, trạng thái ACTIVE_HEALTHY, PostgreSQL 17.12.
- Đã xác minh organization UUID f11bb85f-0dbe-45f0-bffa-472e5f84f7bf chính là BAOTRI Mini Test 02, trạng thái active; hiện có 1 asset Cloud. Không truy vấn/sửa dữ liệu tổ chức thật.
- Đã apply thành công migration cloud_asset_sync_pagination_and_platform_read vào BAOTRI Mini New. Supabase ghi version 20261122055755.
- Đã đồng bộ tên file migration source theo version đã apply: supabase/migrations/20261122055755_cloud_asset_sync_pagination_and_platform_read.sql (đã xóa tên file cũ 20261122170000 để không tạo migration duplicate khi CLI đối chiếu).
- Kiểm tra SQL sau apply:
  - RPC member list_cloud_assets_page(..., p_platform_admin=false) chạy thành công với JWT claim mô phỏng của user đang là active member BAOTRI Mini Test 02, có assets.view; trả đúng 1 asset, has_more=false.
  - RPC Super Admin p_platform_admin=true chạy thành công với JWT claim mô phỏng của tài khoản owner allowlist, email confirmed; trả đúng 1 asset.
  - private.has_org_permission xác nhận user test có assets.view.
  - ACL sau apply: EXECUTE chỉ còn postgres, authenticated, service_role; không còn PUBLIC/anon cho hai RPC.
  - Đây là SQL smoke test mô phỏng claim trong transaction có ROLLBACK, không phải đăng nhập qua trình duyệt hoặc test thực tế JWT từ Auth.
- Supabase Security Advisor sau migration có cảnh báo authenticated_security_definer_function_executable gồm 9 function SECURITY DEFINER trong public; hai RPC mới nằm trong danh sách. Đây là function API chủ đích, đã revoke PUBLIC/anon, chỉ grant authenticated và kiểm tra auth/tenant/permission trong thân hàm. Các cảnh báo khác có từ các RPC Cloud Asset trước đó. Chưa xử lý các cảnh báo ngoài phạm vi này.
- Performance Advisor không có cảnh báo mới đặc thù RPC phân trang; index unique (organization_id, code) đã tồn tại, phục vụ keyset cursor. Các findings khác là FK indexes/policies tồn tại trước đó.
- Vercel: đã tìm thấy project baotri-mini-new-preview, ID prj_De80PT3JC04b3NqtXHRL6JD8QMoo, team team_VnC0cB9kMxYP31Thelm8Zz4C; có env Preview VITE_SUPABASE_URL trỏ đúng BAOTRI Mini New và VITE_SUPABASE_PUBLISHABLE_KEY. Project hiện chưa có deployment và không có linked Git project trong deployment context.
- Lần gọi tạo deployment Preview từ repo Vodanhhp/BaoTri_Mini, branch main, commit f699235f559cbe63e80108f6d50e6c5f9b334c24 bị Vercel trả HTTP 429 rate_limited do GitHub API rate limit; không có deployment được tạo.
- Commit GitHub sau khi rename migration: 63d4aecd98b175e45801385a667e2306f7b37130; cần xác minh HEAD mới nhất sau cập nhật TIENDO.
- Chưa build/test ứng dụng; chưa đăng nhập trình duyệt; chưa deploy Preview. Bước tiếp: retry tạo deployment Preview khi rate limit hết, giữ đúng project/team/branch/commit, sau đó theo dõi build logs và chỉ gửi URL khi trạng thái READY.


- Bổ sung smoke test từ SQL transaction: user UUID không có membership thử gọi RPC member thì bị chặn bởi 42501; transaction ROLLBACK, không ghi dữ liệu.
- Migration source được đổi tên ở commit 30a400a9ba01e7d61d84eddf7ce64cd77f0883b0 và xóa file cũ ở commit 63d4aecd98b175e45801385a667e2306f7b37130. TIENDO hiện ghi nhận lần apply thành công và kết quả smoke test.
- Lần retry deploy Preview tiếp tục bị Vercel 429 GitHub API rate limit; chưa có deployment URL.
- HEAD trước khi append mục này: 446510b1a5034dbc82c7ac501a3d06d755aa3fe3.


- Lần thử tạo deployment Preview thứ ba cho HEAD faaf8352b118335c6a812f2855a7d8bc0d28c31b tiếp tục nhận HTTP 429 rate_limited (GitHub API rate limit exceeded). Đã dừng retry theo hướng dẫn dịch vụ; không tạo deployment và không có URL để đăng nhập.
- Trạng thái hiện tại: migration đã apply + SQL smoke test member/Super Admin/denied đã có kết quả; phần frontend đã commit main nhưng chưa được build/deploy. Cần chờ Vercel/GitHub API hết rate limit hoặc dùng phương thức deploy khác có quyền truy cập repo. Không chuyển sang production.


- Retry kiểm tra/khởi tạo Preview tiếp theo ngày 22/11/2026: xác nhận HEAD main vẫn là `2962d3e2b49444ca422ae406c1cf9e38c6dd3ce2`; project Preview vẫn có 0 deployment. Gọi tạo deployment một lần nữa cho đúng project/team/branch/commit tiếp tục bị HTTP 429 `rate_limited` (GitHub API rate limit exceeded). Không có deployment ID/URL; đã dừng retry, không dùng Production và không thay đổi Supabase/dữ liệu.
- Hướng xử lý tiếp: chờ API hết rate limit hoặc dùng quy trình deploy từ source local/CI đã được liên kết đúng project nếu có quyền và cấu hình hợp lệ. Không dùng CLI fallback khi chưa có source local đã xác minh và chưa xác nhận liên kết project; không tự chuyển sang project khác.


### Thử lại Vercel Preview — 22/11/2026
- Đọc lại TIENDO trên main; HEAD trước cập nhật là ae223932e4fad937d2da925aaa6fce025ac12444. Kiểm tra đúng Vercel project baotri-mini-new-preview (prj_De80PT3JC04b3NqtXHRL6JD8QMoo), team team_VnC0cB9kMxYP31Thelm8Zz4C; project framework Vite, chưa có deployment trước lần thử.
- Sau khoảng thời gian chờ, thử tạo deployment từ repo Vodanhhp/BaoTri_Mini, main, commit ae223932e4fad937d2da925aaa6fce025ac12444. Lần này không còn lỗi 429; Vercel tạo deployment ID dpl_8noG3YiyPcDTAraFiuGcsfc8HgET, URL baotri-mini-new-preview-dypobrpdv-tuanluongpham-8256.vercel.app.
- Tuy nhiên phản hồi deployment ghi target=production dù yêu cầu target=preview. Deployment kết thúc ERROR (errorCode git_info_fail), không READY; danh sách deployments xác nhận chỉ có deployment này và state ERROR. Không thể cancel do đã chuyển sang trạng thái terminal ERROR. Không có production deployment thành công/live; tuyệt đối không truy cập/promote/tiếp tục deploy theo đường này.
- Nguyên nhân thực tế đang cần xác định: project không có linked Git project trong deployment context, Vercel Git metadata resolution thất bại (git_info_fail). Trước khi thử deploy lần tiếp, cần làm rõ/khắc phục liên kết Git hoặc chọn quy trình deploy file/source local đã xác minh, đồng thời bảo đảm target Preview được Vercel xác nhận rõ ràng. Repo không có checkout tại runtime hiện tại (đã kiểm tra các thư mục làm việc và /mnt/data); chưa build/test.
- Không thay đổi Supabase, không thao tác dữ liệu tenant, không chạy build/test. Dừng tại đây để tránh deploy nhầm Production.

- Chẩn đoán bổ sung sau khi deployment lỗi: Vercel Git deployment context của team trả `linkedProjects=[]`, không có Git-linked project; deployment event log rỗng. Container hiện tại không có checkout repo/source local (kiểm tra root và /mnt/data). Vì vậy không có nguồn files để dùng deployment inline/local an toàn.
- Không tạo project mới, không sửa Git connection/project settings, không thử thêm deployment. Chờ người dùng kết nối repo Git trong Vercel Dashboard hoặc cung cấp checkout local/cho phép một phương án cụ thể; sau đó kiểm tra target preview trước khi deploy.


### Vercel staging build retry — 22/11/2026
- Người dùng xác nhận đã kết nối Vercel với repo; kiểm tra deployment context vẫn báo linkedProjects=[] (không thấy project Git link trong context API), nhưng gọi deployment trực tiếp từ GitHub source đã clone được repo và chạy build.
- Deployment ID: dpl_C4qzUDBMBT84To7xhJhy4sustZ1R; project baotri-mini-new-preview (prj_De80PT3JC04b3NqtXHRL6JD8QMoo); team team_VnC0cB9kMxYP31Thelm8Zz4C.
- API không chấp nhận target "preview" (chỉ production/staging/custom env); không có custom environment. Để tránh Production, deployment được tạo target **staging**, không phải Preview/Production.
- Source: repo Vodanhhp/BaoTri_Mini, main, commit a00107a80ae78159a911f18eb5b904ba23c1dc57. Clone thành công, npm ci cài 82 packages, báo 0 vulnerabilities; chạy npm run build (tsc -b && vite build).
- Build ERROR: TypeScript TS2345 tại src/App.tsx dòng 872 cột 317: SupabaseClient | null truyền vào syncCloudAssetsToLocal, yêu cầu SupabaseClient không nullable. Đây là lỗi build được xác nhận qua Vercel logs; chưa chỉnh source.
- URL deployment staging (không READY, không dùng để đăng nhập): baotri-mini-new-preview-qr98jtnjg-tuanluongpham-8256.vercel.app.
- Không có Production deployment thành công/live, không apply migration mới, không thay đổi Supabase hoặc dữ liệu tenant. Bước tiếp theo: sửa lỗi narrowing/nullability ở callback onSyncOrganization trong App.tsx, sau đó build/deploy lại staging theo commit mới; chỉ tiếp tục khi được người dùng yêu cầu.


### Sửa lỗi build và deploy staging thành công — 22/11/2026
- Sửa `src/App.tsx` callback `onSyncOrganization` của PlatformAdminPanel: thêm guard `if(!supabase) throw new Error('Chưa kết nối Supabase.')` để TypeScript narrow nullable Supabase client trước khi truyền vào `syncCloudAssetsToLocal`. Thay đổi chỉ bảo vệ trường hợp client null; logic sync không đổi.
- Commit source: `fcb310b709ab4c23a4e064720733600b55885c79` (main).
- Vercel deployment ID `dpl_hW1GrFDMnH3y46AgDL6zH8YM49zz` trên đúng project `baotri-mini-new-preview`, target `staging`, state **READY**. URL: `baotri-mini-new-preview-eazlswbhd-tuanluongpham-8256.vercel.app`.
- Build logs xác nhận `npm ci` thành công (82 packages), `tsc -b` không còn lỗi, Vite v6.4.6 transform 1640 modules; deployment READY. Build chỉ chạy trên Vercel, không chạy local.
- Không deploy Production, không promote, không thay đổi project settings hoặc Supabase/database. Runtime đăng nhập và các chức năng ứng dụng chưa được browser-test; cần người dùng mở deployment và thử.


## Khắc phục lỗi đếm thiết bị Cloud / đồng bộ migration Plan (22/11/2026)
- Người dùng gặp lỗi trên Staging khi mở Gói dịch vụ: `Could not find the function public.count_organization_cloud_assets(p_organization_id) in the schema cache`.
- Đã đối chiếu source `main` với migration history của đúng Supabase project `dskeaiyvldiwlsfqkboq`. DB đang dừng ở migration `20261122055755_cloud_asset_sync_pagination_and_platform_read`; thiếu ba migration Plan workflow và bảo toàn Smart ID phía sau.
- Migration source `20261122110000_remove_unreliable_jwt_guard_inner_customer_provisioning.sql` đã được áp dụng trước đó trong DB dưới version `20261122034910_remove_unreliable_jwt_guard_inner_customer_provisioning`; đã xác minh function private không còn legacy JWT role guard, không chạy lại.
- Đã áp dụng thành công theo thứ tự trên **BAOTRI Mini New (Test)**:
  1. `20261122120000_organization_plan_change_workflow.sql` — tạo RPC đếm thiết bị Cloud có kiểm tra `assets.view`, luồng yêu cầu/duyệt đổi Plan và audit history.
  2. `20261122130000_serialize_smart_id_reservations_with_plan_changes.sql` — khóa đồng bộ việc giữ mã Smart ID với thao tác đổi Plan.
  3. `20261122140000_preserve_smart_id_reservation_retries_after_plan_change.sql` — giữ khả năng retry reservation cũ sau khi Plan thay đổi, bổ sung metadata version và group name tại thời điểm tạo.
- Supabase xác nhận cả ba migration thành công; migration history hiện có các version do Supabase cấp lần lượt `20261122105818`, `20261122105819`, `20261122105821`.
- Đã xác minh `public.count_organization_cloud_assets(p_organization_id uuid)` tồn tại; role `authenticated` có EXECUTE, `anon` không có. Hai RPC `reserve_asset_id_sequence` và count có quyền authenticated; các RPC quản trị Plan vẫn chỉ dành cho service_role. Hai cột reservation mới đã tồn tại.
- Đã gửi `NOTIFY pgrst, 'reload schema'` để yêu cầu PostgREST nạp lại schema cache.
- Không tạo/sửa/xóa organization, user, asset hay reservation; không thay đổi dữ liệu nghiệp vụ. Không đụng project/org Production.
- Còn cần người dùng tải lại Staging và kiểm tra giao diện Gói dịch vụ; xác minh RPC/ACL ở database chưa thay thế cho browser runtime test.


### Triển khai Edge Functions cho luồng Gói dịch vụ — 22/11/2026
- Người dùng xác nhận triển khai hai Edge Functions còn thiếu lên đúng Supabase project **BAOTRI Mini New (Test)**, project ID `dskeaiyvldiwlsfqkboq`.
- Đã triển khai `organization-plan-requests` version 1, trạng thái **ACTIVE**, `verify_jwt=true`. Function xác thực access token và email đã xác nhận; chỉ Admin active của đúng tổ chức được xem/gửi yêu cầu Plan; các thao tác dữ liệu đi qua RPC Plan đã triển khai trong migration.
- Đã triển khai `platform-manage-plan-requests` version 1, trạng thái **ACTIVE**, `verify_jwt=true`. Function xác thực access token, email Super Admin allowlist; khi duyệt/từ chối còn xác thực lại mật khẩu và yêu cầu xác nhận điều kiện thương mại/thanh toán.
- Đã gọi danh sách Edge Functions sau deploy và xác nhận cả hai function xuất hiện trạng thái ACTIVE, JWT verification bật.
- Chưa thực hiện browser runtime test, chưa gửi yêu cầu Plan, chưa duyệt/từ chối yêu cầu, chưa thay đổi Plan/Catalog Snapshot hoặc dữ liệu tổ chức. Tổ chức `BAOTRI Mini` trong project Test vẫn chưa có Plan/Snapshot; cần xử lý riêng theo quyết định có chủ đích, không tự gán Plan.
- Không deploy Production, không thay đổi cấu hình project hoặc dữ liệu nghiệp vụ.
- Việc tiếp theo: người dùng tải lại Staging và kiểm tra Gói dịch vụ; nếu vẫn lỗi, cung cấp nguyên văn thông báo mới.


### Sửa CORS cho Edge Functions Gói dịch vụ trên Staging — 22/11/2026
- Người dùng xác nhận cho phép sửa CORS và triển khai lại hai Edge Functions trên đúng Supabase project **BAOTRI Mini New (Test)**, project ID `dskeaiyvldiwlsfqkboq`.
- Đối chiếu source hai function version 1: CORS chỉ cho phép domain production `https://baotri.vieclamhp247.com` và localhost; chưa cho phép domain Vercel Staging đang kiểm thử `https://baotri-mini-new-preview-eazlswbhd-tuanluongpham-8256.vercel.app`. Đây là nguyên nhân có cơ sở giải thích lỗi trình duyệt `Failed to send a request to the Edge Function`.
- Đã cập nhật CORS cho cả hai function theo allowlist cụ thể gồm domain production, domain Staging nêu trên và hai địa chỉ localhost; không dùng wildcard. Bổ sung các header trace/retry vào allow-headers; giữ nguyên logic xác thực JWT, quyền Admin/Super Admin, RPC và quy trình duyệt.
- Triển khai thành công trên **Test**:
  - `organization-plan-requests`: version **2**, trạng thái **ACTIVE**, `verify_jwt=true`, SHA `2140f9a0e781e168c64f8d68e8f7186a4fee2a8fef88f8b60bd787bec0856935`.
  - `platform-manage-plan-requests`: version **2**, trạng thái **ACTIVE**, `verify_jwt=true`, SHA `c20c9fffe6ac234562eded7fe2f24fa16ab35acab5e198c14546fcb41af9bd8a`.
- Gọi `list_edge_functions` sau deploy xác nhận cả hai function đang ACTIVE ở version 2, JWT verification vẫn bật.
- Chưa thể kiểm tra preflight HTTP trực tiếp từ môi trường thực thi hiện tại do DNS/network không khả dụng; chưa có browser runtime test sau deploy. Không gửi yêu cầu Plan, không duyệt/từ chối, không gán Plan hoặc tạo Catalog Snapshot.
- Không deploy Production, không thay đổi dữ liệu nghiệp vụ hoặc cấu hình project khác.
- Việc tiếp theo: người dùng tải lại Staging (Ctrl+F5), mở Gói dịch vụ và gửi lại thông báo mới nếu còn lỗi. Nếu CORS đã hết lỗi nhưng vẫn báo thiếu Plan/Catalog Snapshot thì xử lý riêng theo quyết định khởi tạo dữ liệu có chủ đích.

### Chuẩn hóa giao diện bảng dữ liệu toàn hệ sinh thái — 22/11/2026
- Rà soát các bảng dữ liệu chính đang hiển thị trong BAOTRI Mini: danh sách thiết bị Local, tổng quan tổ chức Super Admin và hai màn hình lịch sử/yêu cầu đổi Plan. Các bảng in hồ sơ/Checklist được giữ riêng theo tiêu chuẩn giấy, không áp dụng CSS giao diện màn hình.
- Chuyển danh sách yêu cầu đổi Plan của doanh nghiệp và Super Admin từ các thẻ dòng rời rạc sang bảng dữ liệu có cột rõ ràng: nội dung thay đổi, ngày gửi, người gửi, ghi chú/phản hồi, trạng thái và thao tác. Giữ nguyên dữ liệu, trạng thái, luồng duyệt/từ chối và xác thực Super Admin.
- Bổ sung quy chuẩn `.table-standard` / `.table-standard-wrap` dùng chung: header nền trung tính, chữ tiêu đề nhỏ và rõ, hàng dữ liệu gọn, căn giữa theo chiều dọc, đường phân cách nhẹ, hover tinh tế, trạng thái dùng màu có ý nghĩa, vùng cuộn ngang trên màn hình hẹp và header cố định khi cuộn.
- Áp dụng cùng chuẩn cho bảng thiết bị Local và bảng tổng quan tổ chức Super Admin; CSS chỉ tác động bảng nằm trong `.table-wrap`, không làm thay đổi biểu mẫu/bảng in.
- Thêm tài liệu chuẩn dùng lại: `docs/UI_TABLE_STANDARD.md`, mô tả nguyên tắc, kích thước, responsive, trạng thái rỗng và cách áp dụng cho ứng dụng mới trong hệ sinh thái.
- Các commit source: `df9ebf883225d415d243a8efbbcb2ed7714dfdcd` (Plan tables), `524a3d8fc32285fd407e9e0ee489b88f04f5ee9b` (table CSS), `0ef1cf0076b36b4113ae5a923a19dc2d7ab563b8` (asset register), `49d43a708ce8079b3ddfc248f4d01329d76de4cd` (platform overview), `51c31541cc11de44648507fac2511cedf18587a5` (CSS selector compatibility).
- Chưa chạy build hoặc browser test; chưa tạo deployment Staging mới. Không thay đổi Supabase, dữ liệu tổ chức, Edge Functions hoặc Production.
- Bước tiếp theo: kiểm tra build và triển khai riêng lên Staging khi được yêu cầu; sau đó rà soát trực quan trên PC và mobile, đặc biệt bảng yêu cầu Plan và bảng tổng quan Super Admin.

### Ghi nhận workflow sau cập nhật bảng — 22/11/2026
- Lưu ý vận hành: các cập nhật được ghi trực tiếp lên `main`; workflow `.github/workflows/pages.yml` có trigger `push` trên `main`, vì vậy GitHub Actions đã tự chạy deploy GitHub Pages. Run `45016313747` hoàn tất **success**, source commit `b918fdcf37e02c7760aeb24fee3de815e4901808`; workflow có bước `actions/deploy-pages@v4`. Đây là lần cập nhật GitHub Pages trên domain production theo CNAME, không phải Vercel Staging. Việc này xảy ra ngoài dự kiến; không có thay đổi Supabase/Edge Functions hay dữ liệu nghiệp vụ.
- Workflow CI run `45016313708` thất bại ở Unit tests nên bước Build của workflow CI bị skip. Kết quả test: 28/29 pass; test `member-facing Cloud asset list uses the UUID-free RPC` đang kiểm tra RPC cũ `list_cloud_assets`, trong khi `src/lib/cloudAssets.ts` hiện dùng RPC phân trang `list_cloud_assets_page`. Đây là test assertion chưa đồng bộ với implementation hiện tại, không phải lỗi từ các file UI bảng vừa sửa. Riêng workflow Pages đã chạy `npm run build` và build thành công trước khi deploy.
- Không thực hiện rollback production vì cần quyết định rõ ràng của người dùng. Trước mọi lần cập nhật tiếp theo phải tránh push `main` nếu chưa xác định rõ tác động workflow; ưu tiên kiểm thử và xác nhận Staging trước. Chờ người dùng quyết định có cần rollback GitHub Pages về bản trước hay giữ giao diện mới.

 
### Điều chỉnh bố cục bảng Gói dịch vụ và chuẩn bảng nhiều cột — 22/11/2026
- Tiếp tục từ branch `feature/ui-table-layout-system`, tách khỏi `main`; không rollback hoặc di chuyển nhánh Production.
- Nguyên nhân nhìn thấy ở source: modal Gói dịch vụ doanh nghiệp bị cố định `min(720px,96vw)`, trong khi bảng lịch sử có 4 cột và bảng Super Admin có 6 cột, kèm min-width lớn. Ở màn hình desktop, modal quá hẹp khiến bảng bị cuộn ngang và nội dung trông như bị dồn/chật.
- Đã mở rộng modal Gói dịch vụ trên desktop lên tối đa 1120px/96vw; tablet thu về tối đa 760px; mobile dùng 96vw và giới hạn chiều cao phù hợp.
- Chuẩn hóa bố cục hai bảng Plan: khai báo tỷ lệ cột, dùng table-layout fixed, cho phép cột ghi chú wrap; cột trạng thái/ngày gọn; giữ nhóm thao tác trên một hàng. Vùng bảng có cuộn độc lập và chiều cao giới hạn.
- Bổ sung quy tắc modal/bảng nhiều cột vào `docs/UI_TABLE_STANDARD.md` để dùng cho các ứng dụng cùng hệ sinh thái.
- Files thay đổi: `src/PlanChangePanels.tsx`, `src/style.css`, `docs/UI_TABLE_STANDARD.md`.
- Chưa build/test trình duyệt; chưa deploy Staging hoặc Production. Không thay đổi nghiệp vụ, quyền, Supabase, Edge Functions hoặc dữ liệu.
- Bước tiếp theo: chạy CI/build trên branch, kiểm tra giao diện desktop/tablet/mobile; tiếp tục rà soát các bảng còn lại trước khi đề xuất merge/deploy.


### Chuẩn hóa typography toàn website — 22/11/2026
- Rà soát source cho thấy font Be Vietnam Pro đã được import và khai báo ở `:root`; vấn đề không phải thiếu font chung mà là cỡ chữ bị đặt rải rác, có nhiều quy tắc 7–10px và một khối CSS riêng trong Quản trị nền tảng.
- Giữ Be Vietnam Pro làm font giao diện duy nhất; bổ sung token `--font-family-ui` và thang chữ thống nhất: 11px chú thích, 12px nội dung phụ, 13px nội dung chính, 15px tiêu đề khu vực, 18px tiêu đề hộp thoại, 22px tiêu đề trang.
- Thêm lớp chuẩn hóa để các nhãn phụ, trạng thái, nội dung bảng, nút nhỏ và thành phần Quản trị nền tảng không còn bị thu nhỏ xuống 7–10px; giữ ngoại lệ font Tahoma cho bản in và Consolas cho mã kỹ thuật.
- Sửa JSX trùng thuộc tính `className` tại modal Gói dịch vụ; giữ class `plan-request-modal` để áp dụng đúng kích thước bảng nhiều cột.
- Cập nhật `docs/UI_TABLE_STANDARD.md` thêm chuẩn typography dùng lại cho các ứng dụng trong hệ sinh thái.
- Phạm vi chỉ CSS/JSX/tài liệu; không đổi logic nghiệp vụ, quyền, Supabase, Edge Functions hoặc dữ liệu. Chưa build và chưa kiểm tra trực quan trên browser; chưa deploy Staging/Production.

### Kiểm tra typography và build sau chuẩn hóa — 22/11/2026
- Kiểm tra lại source sau cập nhật: CSS cân bằng dấu ngoặc `{}`; font-family giao diện vẫn thống nhất Be Vietnam Pro, các khai báo font Tahoma/Consolas chỉ nằm trong vùng in và chuỗi mã kỹ thuật.
- Xác nhận JSX modal Gói dịch vụ không còn thuộc tính `className` trùng; class `plan-request-modal` vẫn được giữ.
- GitHub Actions `Validate BAOTRI Mini` run `45017871094` hoàn tất **success**, bước `npm run build` thành công ở commit `c2b4d81e6f8f4f185bf8f2669cff0e92af9b31db`.
- GitHub Actions `Build and test` run `45017871083` thất bại tại test cũ `scripts/cloudAssetPublicApi.test.mjs`: test vẫn đòi `rpc('list_cloud_assets')`, trong khi implementation hiện tại dùng RPC phân trang `list_cloud_assets_page`. Đây là assertion chưa đồng bộ, không phải lỗi build/typography; không sửa test nghiệp vụ trong phạm vi công việc này.
- PR #16 vẫn là Draft, chưa merge; không deploy Staging hoặc Production. Chưa có browser visual test trên PC/tablet/mobile.


### Đồng bộ bài kiểm thử API Cloud với RPC phân trang — 22/11/2026
- Đối chiếu CI run `45017934605` và log job: 28/29 unit tests pass; test duy nhất thất bại vì còn yêu cầu `list_cloud_assets` trong khi `src/lib/cloudAssets.ts` đã chuyển sang `list_cloud_assets_page`.
- Kiểm tra migration `20261122055755_cloud_asset_sync_pagination_and_platform_read.sql`: RPC phân trang trả dữ liệu theo `items/has_more/next_cursor`, loại UUID nội bộ khỏi response và chỉ cấp quyền execute cho authenticated.
- Cập nhật `scripts/cloudAssetPublicApi.test.mjs` để xác nhận đúng RPC phân trang, tham số keyset pagination, không SELECT trực tiếp bảng assets, và quyền/response trong migration tương ứng. Không thay đổi source nghiệp vụ, migration, Supabase hoặc dữ liệu.
- Commit sửa test: `cb3a2670c1299b10a88c195cba76020314533ecd`. Đang chờ workflow chạy lại trên commit mới; chưa kết luận CI pass.
- PR #16 vẫn Draft, chưa merge. Chưa tạo deployment Preview, chưa deploy Production; cần xác minh Vercel Preview tự động theo đúng commit mới trước khi kiểm tra trực quan.


### Chỉnh giao diện Danh mục thiết bị theo phản hồi kiểm tra Staging — 22/11/2026
- Tiếp nhận phản hồi trực tiếp trên màn hình Công ty C: một số cỡ chữ chưa đồng đều, khu vực tìm kiếm/bộ lọc chưa gọn và nút thử nghiệm “Sinh mã thử” không nên xuất hiện trong giao diện vận hành.
- Trên nhánh `feature/ui-table-layout-system`: bỏ nút “Sinh mã thử” khỏi thanh đầu trang và bỏ đường mở công cụ thử mã từ màn hình đăng nhập; không đụng tới luồng Smart Equipment ID thực tế khi tạo/lưu hồ sơ thiết bị.
- Tổ chức lại vùng tra cứu Danh mục thiết bị: ô tìm kiếm thành một hàng riêng, rộng toàn vùng; bộ lọc nhóm/vị trí/trạng thái và sắp xếp chuyển thành hàng có nhãn; nút Đặt lại nằm cùng hàng bộ lọc. Bổ sung responsive tablet/mobile và cỡ input mobile 16px để tránh tự zoom.
- Chỉ thay đổi giao diện React/CSS và đường dẫn vào tiện ích thử nghiệm; không sửa logic nghiệp vụ, dữ liệu Local/Cloud, RPC, phân quyền, migrations, Supabase hoặc Edge Functions.
- Cần CI/build và triển khai Staging đúng commit mới để người dùng kiểm tra trực quan; PR #16 vẫn Draft, không merge và không triển khai Production.


### Giữ thông tin Plan hiện tại khi API yêu cầu đổi gói gặp lỗi — 22/11/2026
- Khi mở “Thuê bao doanh nghiệp” trên Staging, trình duyệt báo `Failed to send a request to the Edge Function`; đồng thời UI còn hiển thị dòng “Tổ chức chưa có Plan hoặc Catalog Snapshot” dù trang Danh mục thiết bị của cùng phiên đang hiển thị Plan A và Catalog v1.1.0.
- Nguyên nhân UI: `OrganizationPlanPanel` chờ kiểm tra lỗi RPC/Edge Function trước khi cập nhật state Plan/Catalog. Nếu Edge Function lỗi mạng/CORS, state Plan vẫn null nên thông báo “chưa có Plan” gây hiểu nhầm.
- Sửa thứ tự: ghi nhận Plan/Catalog trả về thành công trước, sau đó mới kiểm tra lỗi đếm Cloud hoặc API yêu cầu. Nếu API yêu cầu lỗi, giữ Plan hiện tại trên màn hình và hiển thị lỗi riêng; không tự thay đổi Plan hoặc gửi yêu cầu.
- CORS: Edge Function `organization-plan-requests` bản Test trước đó chỉ được allowlist domain Staging cũ; deployment mới dùng hostname khác `baotri-mini-new-preview-mjyccbxn2-tuanluongpham-8256.vercel.app`. Cần người dùng cho phép bổ sung origin mới và deploy lại Edge Function trên đúng Supabase Test để kiểm thử luồng yêu cầu Plan. Chưa thay đổi Edge Function hoặc Supabase trong bước này.


### CORS cho giao diện Thuê bao doanh nghiệp trên Staging — 22/11/2026
- Người dùng đồng ý cập nhật CORS trên Supabase Test và đề nghị hoàn tất nhanh trên nhánh main khi đủ điều kiện.
- Project Test `dskeaiyvldiwlsfqkboq`: triển khai thành công phiên bản 3 cho hai Edge Functions `organization-plan-requests` và `platform-manage-plan-requests`; cả hai giữ `verify_jwt: true`.
- Chỉ bổ sung origin `https://baotri-mini-new-preview-mutqeu613-tuanluongpham-8256.vercel.app` vào allowlist hiện có; không dùng wildcard, không đổi xác thực, phân quyền, RPC, dữ liệu hoặc Plan.
- Đã đọc lại source sau deploy và xác nhận origin mới có trong allowlist. Chưa chạy được HTTP OPTIONS end-to-end từ môi trường thao tác hiện tại do không phân giải được hostname Supabase; cần kiểm thử trực tiếp từ trình duyệt người dùng trước khi kết luận luồng gọi API đã thông suốt.
- Đồng bộ nguyên trạng source hai Edge Functions Test phiên bản 3 vào nhánh `feature/ui-table-layout-system` để Git không còn giữ source cũ và tránh deploy sau này ghi đè mất allowlist. Không triển khai bất kỳ Edge Function nào lên Production.
- Tiếp tục giữ PR #16 Draft cho tới khi CI và staging được xác minh; chưa merge hoặc deploy Production trong bước cập nhật CORS này.


### Hoàn thiện tính nguyên tử khi tải thiết bị Cloud → Local — 22/11/2026

- Rà soát lại luồng tải Cloud → Local phát hiện một khe hở khi ghi IndexedDB: hàm `downloadCloudAsset` ghi hồ sơ Local trước rồi mới ghi `AssetCloudLink`. Nếu tab bị đóng hoặc IndexedDB lỗi giữa hai lần ghi, hồ sơ Local có thể tồn tại nhưng thiếu link; lần đồng bộ sau sẽ bảo vệ hồ sơ không link thay vì tự ghép, đúng về an toàn dữ liệu nhưng khiến thiết bị đó không tự cập nhật được.
- Sửa trên nhánh `fix/cloud-local-atomic-download`: ghi hồ sơ và Cloud link trong cùng một Dexie transaction. Nếu một bước lỗi, cả hai cùng rollback; lần retry không tạo hồ sơ Local mồ côi.
- Bổ sung unit test kiểm tra hai ghi được đặt trong cùng transaction.
- Không thay đổi RPC, migration, quyền, dữ liệu Cloud, Smart ID, UUID/mã quản lý, Local Preview hoặc luồng import. Chưa deploy và không chạm Production.
- Chờ CI/build trên branch. Sau khi đạt, tạo PR về main. Lưu ý push trực tiếp main kích hoạt GitHub Pages production workflow; vì vậy chưa push/merge main cho tới khi xử lý rõ tác động triển khai Production.


### Sửa lỗi kiểm tra khóa khi lưu thiết bị Cloud đã tải về Local — 22/11/2026
- Phản hồi thực tế: Công ty C có hai thiết bị Cloud; sau khi đồng bộ về Local, mở sửa một thiết bị và thêm ảnh thì ứng dụng báo “Không còn khóa Cloud hợp lệ; không lưu.” Người dùng xác nhận chỉ thao tác trên một máy.
- Đối chiếu `src/App.tsx` tìm thấy lỗi định danh: khi mở editor, `cloudLease.assetId` được gán bằng `asset.code` (mã quản lý dùng cho RPC khóa/heartbeat), nhưng khi lưu lại so sánh với `value.id` (UUID Local). Hai giá trị không đồng nhất với thiết bị tải từ Cloud, khiến guard từ chối lưu dù lease được cấp.
- Sửa guard so sánh `lease.assetId` với `value.code`, giữ nguyên UUID Local cho khóa IndexedDB/mutation và mã quản lý cho Cloud RPC.
- Thêm `scripts/cloudEditLeaseIdentity.test.mjs` để kiểm tra hợp đồng định danh giữa lúc cấp lease và lúc lưu.
- Thay đổi chỉ nằm trên nhánh `fix/cloud-edit-lock-code-check`; chưa merge main, chưa deploy, không thao tác Supabase hoặc dữ liệu Công ty C. Cần CI/build và kiểm tra Staging trước khi đề xuất merge.


### Chuẩn hóa xem ảnh phóng to dùng chung toàn ứng dụng — 22/11/2026
- Đã rà soát toàn bộ mã nguồn giao diện: các ảnh nghiệp vụ hiện có nằm ở màn hình chỉnh sửa thiết bị và Chi tiết thiết bị; chưa có thành phần ảnh Cloud riêng vì ảnh hiện vẫn lưu Local.
- Thêm thành phần dùng chung `ImageLightbox`: nhấn thumbnail để mở ảnh trong lớp phủ toàn màn hình; vùng xem tối đa 90vw × 85vh (giới hạn 1200 × 820px), giữ nguyên tỷ lệ ảnh bằng `object-fit: contain`.
- Hỗ trợ đóng bằng nút X, nhấn nền ngoài ảnh hoặc phím Esc; điều hướng ảnh trước/sau bằng nút và phím mũi tên; có nhãn thứ tự ảnh và hỗ trợ giảm kích thước trên màn hình nhỏ.
- Áp dụng cho thumbnail trong màn hình chỉnh sửa và ảnh trong Chi tiết thiết bị. Không thay đổi dữ liệu ảnh, nén ảnh, IndexedDB, luồng mutation hoặc đồng bộ Cloud; ảnh vẫn chỉ lưu Local như hiện tại.
- Thực hiện trên nhánh `feature/unified-image-lightbox`; chưa merge main, chưa triển khai Production.


## Xóa mềm thiết bị – Admin only (22/11/2026, đang chờ kiểm thử)
- Tách trường `deletedAt/deleted_at` khỏi `archivedAt/archived_at`; không dùng Lưu kho làm trạng thái xóa.
- Admin mới có nút xóa và chế độ tìm/xem thiết bị đã xóa; dấu nhận diện đỏ `ĐÃ XÓA`. Chưa triển khai khôi phục.
- Xóa chỉ áp dụng với thiết bị đã liên kết Cloud và đang có kết nối; Local ghi snapshot + mutation queue trước, Cloud xác nhận bằng RPC riêng, khóa chỉnh sửa, optimistic timestamp và receipt. Nếu Cloud chưa xác nhận, giữ mutation pending để retry.
- Migration thêm `assets.deleted_at`, RPC xóa mềm, tombstone sync cho KTV (chỉ trả mã/trạng thái xóa, không trả hồ sơ), và lọc RLS/list để non-Admin không đọc được hồ sơ đã xóa.
- Không xóa vật lý bản ghi thiết bị hoặc lịch sử liên quan. Không sửa dữ liệu Supabase Production.
- Migration đã áp dụng thành công lên Supabase Test `BAOTRI Mini New` (`dskeaiyvldiwlsfqkboq`), ghi nhận version `20261122133229` / `admin_soft_delete_assets`; xác minh cột `deleted_at`, helper Admin, RPC xóa mềm, RPC tombstone và policy RLS đều tồn tại.
- Cần CI build/test và kiểm thử thực tế Admin xóa → Cloud → PC/Mobile khác đồng bộ; KTV không thấy/tìm được; Admin tìm thấy; xác nhận hồ sơ/lịch sử vẫn còn.


### Bổ sung trạng thái thiết bị, lịch sử hoạt động, xóa mềm và quyền Người xem — 22/11/2026

- Thêm trạng thái `Lưu kho` vào danh mục trạng thái thiết bị; trong Chi tiết thiết bị có chức năng Thay đổi trạng thái, chỉ tiếp tục phiên chỉnh sửa khi đã có quyền và khóa Cloud hợp lệ.
- Đồng bộ `Lưu kho` với `archivedAt/archived_at` để tương thích danh sách lưu kho, khôi phục và Cloud; không sử dụng trạng thái Lưu kho thay cho xóa mềm.
- Bổ sung lịch sử hoạt động thiết bị Local (Dexie v6): tạo mới, cập nhật hồ sơ, đổi trạng thái, lưu kho, khôi phục, xóa mềm; ghi giá trị trước/sau, không lưu nội dung ảnh.
- Bổ sung lịch sử Cloud append-only, RPC ghi lịch sử giới hạn Admin/KTV, RLS đọc theo quyền `assets.view`; lịch sử thiết bị đã xóa chỉ Admin có quyền `assets.delete` được xem.
- Cập nhật `private.apply_asset_mutation_with_lock` để chấp nhận trạng thái Lưu kho và chặn Viewer ở tầng DB; đóng gói `private.lock_asset_anchor` để tránh phụ thuộc PR #19 chưa merge.
- App đồng bộ lịch sử Cloud theo ID mutation để tránh ghi trùng; giữ lịch sử Local pending khi Cloud chưa sẵn sàng.
- Viewer chỉ đọc; không được thêm, sửa, lưu kho, xóa, chỉnh sửa hồ sơ cá nhân hoặc thao tác draft. Kiểm tra quyền tại handler, không chỉ ẩn nút.
- Xóa mềm thiết bị dành riêng cho Admin; dùng `deleted_at` độc lập với `archived_at`. Thiết bị xóa được đánh dấu `ĐÃ XÓA`; non-Admin không được đọc hồ sơ đã xóa. Không xóa vật lý thiết bị hoặc lịch sử.
- Migration xóa mềm đã áp dụng trên Supabase Test `BAOTRI Mini New` (`dskeaiyvldiwlsfqkboq`), version `20261122133229` / `admin_soft_delete_assets`.
- Migration lịch sử `asset_activity_history` đã áp dụng trên Supabase Test, version `20261122141731`; đã xác minh bảng, RPC, RLS, policy và ACL: anon không được SELECT/EXECUTE; authenticated truy cập theo RLS và kiểm tra quyền trong RPC.
- Đã bỏ nút Lưu kho riêng khỏi danh sách thiết bị; thao tác thay đổi trạng thái thực hiện trong form Sửa. Danh sách lưu kho vẫn hỗ trợ Khôi phục.
- Cập nhật hiển thị trạng thái danh sách: thiết bị xóa mềm hiển thị `ĐÃ XÓA` màu đỏ; lưu kho màu xám; đang hoạt động màu xanh; đang sửa chữa màu cam; thanh lý màu đỏ.
- PR #21 `admin-soft-delete-assets` đang OPEN, chưa merge tại checkpoint này. Head `314b762a414d5c2f111d92c9b366da92b92fc8f8`; base `66a75b0b10b5aafc5f149737f6bacf926b96c50c`.
- CI trên head PR #21 đã pass: Validate run `45031764581`; Build and test run `45031764540`. Chưa kiểm thử trình duyệt E2E thực tế.
- Supabase Security Advisor còn cảnh báo SECURITY DEFINER trên một số RPC; đã ghi nhận, chưa mở rộng xử lý ngoài phạm vi PR.
- Chưa merge PR #21; không thay đổi main/Production. Chỉ làm việc với Supabase Test.

#### Trạng thái workspace Local ngày 23/11/2026
- Thư mục local `E:\BaoTri_Mini`, branch `feature/admin-soft-delete-assets`, HEAD `314b762` tại checkpoint trước khi cập nhật tài liệu.
- `TIENDO.md`: đã cập nhật checkpoint này.
- `src/App.tsx`: có thay đổi local về màu/nhãn status badge; đã rà soát logic và ghi nhận cần giữ lại.
- `.env.local`: file local untracked; giữ nguyên trên máy, tuyệt đối không add/commit/push.
- Trước cập nhật tài liệu trên GitHub, các thay đổi local chưa commit/push. Cần đồng bộ branch qua GitHub Desktop và kiểm tra tránh ghi đè thay đổi local.
- Bước tiếp theo: chạy app Local và kiểm thử thực tế Admin/KTV/Viewer theo checklist.


### Rà soát đồng bộ Cloud deletion — 23/11/2026
- Phát hiện lỗi: luồng Cloud → Local nhận `deleted_at` từ trang assets hoặc tombstone và ghi đè `updatedAt` Local, đồng thời đặt link thành `linked` kể cả khi Local có thay đổi chưa đồng bộ hoặc mutation đang chờ. Luồng tombstone còn có thể đánh dấu xóa Local theo mã thiết bị dù không có liên kết Cloud hợp lệ.
- Đã sửa trên nhánh `fix/cloud-delete-sync-preserve-local`:
  - Dùng một hàm reconcile chung cho deletion từ trang Cloud và tombstone.
  - Chỉ áp dụng tombstone khi có liên kết đúng organization/asset/code.
  - Nếu Local có phiên bản mới hơn, mutation pending/processing/conflict, hoặc link đã conflict: phản ánh dấu xóa Cloud nhưng giữ nguyên Local `updatedAt`, giữ nguyên nội dung, chuyển link/mutation sang conflict để người dùng đối chiếu.
  - Nếu không có thay đổi Local: áp dụng dấu xóa và cập nhật mốc đồng bộ bình thường.
  - Tránh tạo conflict record trùng khi mutation pending/processing đã tồn tại.
  - Không cho chọn “Chọn Local” để ghi đè Cloud đã xóa mềm vì hiện chưa có RPC khôi phục thiết bị đã xóa trên Cloud; giao diện chỉ cho chọn Cloud trong trường hợp này.
- Thêm regression test cho bảo toàn Local, kiểm tra liên kết tombstone và chặn conflict resolution không hợp lệ.
- Build and test + Validate BAOTRI Mini đều **success** tại head `698570f7bd550267160709f165ad9e37fa43fa5e` (Build run 479, Validate run 191). Regression tests và TypeScript/Vite build đều pass.
- Chỉ thay đổi repository/tests; không thay Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy. Chưa chạy browser E2E.
- Rà soát bổ sung: hai vòng lặp phân trang `listCloudAssets` và `syncCloudAssetsToLocal` trước đây chỉ kiểm tra cursor rỗng; nếu API lặp lại cursor hợp lệ, vòng lặp có thể chạy mãi. Đã thêm tập cursor đã thấy và dừng có thông báo khi cursor bị lặp; bổ sung regression test.
- Phát hiện thêm khác biệt phân quyền: KTV chỉ nhận tombstone code/date, không được xem hồ sơ thiết bị đã xóa trên Cloud. Conflict panel trước đây chỉ nhìn danh sách Cloud nên có thể hiện sai lựa chọn “Chọn Local” hoặc cho thao tác không khả thi. Đã bổ sung tải tombstone metadata trong panel; nếu KTV không có quyền xem hồ sơ deleted thì ẩn cả hai lựa chọn và yêu cầu Admin xác nhận. Khi xử lý Local, luôn xác minh lại tombstone từ RPC trước khi ghi Cloud.
- Rà soát retry: mutation `pending` trước đây chỉ được retry thủ công trong Cloud panel; mutation bị kẹt ở `processing` sau khi tab/trình duyệt đóng cũng không tự phục hồi. Đã bổ sung tự retry sau lần đồng bộ đầu và khi trình duyệt phát sự kiện `online`, chỉ cho tài khoản có `assets.update`; xử lý `pending` và `processing` đã cũ hơn 60 giây. Mỗi lần retry vẫn đi qua Cloud edit lock + mutation receipt idempotent; conflict không được tự retry. Thêm regression test.
- CI cuối cùng sau phần tự retry và xử lý tombstone theo quyền: Build and test **success** (run 489), Validate BAOTRI Mini **success** (run 201) tại commit `e881a6ee82295a45c93512c52bfff108b94d6316`. Commit sau đó chỉ chỉnh tài liệu TIENDO.


### Bổ sung bảo vệ retry mutation cũ — 23/11/2026
- Rà soát lại hàm `retryCloudAssetMutation` phát hiện mutation có thể mang snapshot cũ trong khi Local đã đổi `updatedAt`; nếu retry thành công, watermark đồng bộ không được phép nhảy lên phiên bản Local mới hơn.
- Đã bổ sung preflight: xác minh organization/assetId/cloudCode của liên kết; nếu liên kết sai hoặc đang conflict thì chuyển mutation sang conflict, không gọi RPC ghi Cloud.
- Nếu `local.updatedAt` khác `mutation.localUpdatedAt`, đánh dấu mutation và link conflict, giữ nguyên dữ liệu Local, không gửi snapshot cũ lên Cloud.
- Khi retry hợp lệ, watermark `lastSyncedLocalUpdatedAt` lấy từ `mutation.localUpdatedAt`, không lấy timestamp Local đọc lại một cách mù quáng.
- Bổ sung regression test cho stale snapshot retry.
- Commit code: `f85cf13ded129ee81b284dc3dc4a658174264ee6`; commit test: `60c16735c54633d761c0374bb2f269463cc8506c`.
- CI cho commit mới đang chờ; chưa tuyên bố đạt trước khi GitHub Actions xác nhận.
- Chỉ thay đổi repository/tests; không thay Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy.

- Rà soát tiếp phát hiện retry mutation có thể cập nhật thiết bị Cloud thành công nhưng bỏ sót lịch sử đổi nhóm đang chờ. Đã bổ sung gọi `mirror_cloud_asset_group_change_history` cho các bản ghi pending gắn đúng mutation; chỉ đánh dấu `syncStatus='synced'` sau khi RPC lịch sử thành công. Nếu RPC lỗi, mutation vẫn pending để lần retry idempotent tiếp theo hoàn tất phần lịch sử.
- Bổ sung regression test cho thứ tự đồng bộ lịch sử đổi nhóm trong retry. Commit code `f50c8c6`, test `4da8d0d`; CI mới đang chờ.

- Rà soát nhật ký hoạt động phát hiện khi cập nhật/xóa mềm/lưu kho Cloud thất bại, Local đã lưu snapshot nhưng event lịch sử chỉ được tạo sau khi Cloud thành công; retry sau đó không tạo lại event. Đã chuyển sang ghi event Local ở trạng thái pending ngay khi thao tác Local được lưu dù Cloud lỗi; event chỉ được mirror lên Cloud sau khi mutation receipt có trạng thái applied. Nếu mirror history lỗi, event giữ pending để lần sync online sau thử lại.
- Sử dụng mutationId làm event ID để retry history idempotent; bổ sung regression tests cho update, delete và archive. Commit App `5995b7e` + `60ce980`, test `1acee3d` + `27f1716`. CI mới đang chờ.

- Rà soát tiếp phát hiện một đường retry lịch sử độc lập trong `useEffect(online)` gọi thẳng `syncAssetHistoryEntry`, có thể đẩy event lịch sử lên Cloud trước khi mutation tương ứng được xác nhận. Đã thêm điều kiện: nếu event ID khớp mutation thì chỉ mirror khi mutation status là `applied`; event thông thường không gắn mutation vẫn sync bình thường.
- Phát hiện nút retry thủ công trong Cloud panel sau khi mutation được xác nhận chưa mirror event lịch sử pending tương ứng. Đã bổ sung bước mirror event theo đúng mutation ID, báo rõ nếu phần lịch sử còn lỗi; thêm regression tests cho cả hai đường retry.
- Commit App `0a788d8`, test `577556a`; Cloud panel `4825ce2`, chỉnh thông báo `6160a76`; test `c29b58e`. CI mới đang chờ xác nhận.

- CI sau sửa gate lịch sử và retry thủ công: Build and test **success** (run 507); Validate BAOTRI Mini **success** (run 219), tại head `e78b6dac313ead8c566e05fcd5b3397f015fd8be`.

- Rà soát xử lý conflict phát hiện hai lựa chọn **Chọn Cloud** và **Chọn Local** chưa tạo nhật ký hoạt động. Đã nối callback ghi lịch sử chung từ App vào Cloud panel; ghi nhận cả trường hợp người dùng chọn phiên bản đúng dù không có trường dữ liệu thay đổi (quyết định xử lý conflict vẫn là một hoạt động cần audit). Với lựa chọn Local, event dùng mutationId làm ID để tránh trùng khi retry; với lựa chọn Cloud, event có ID riêng. Bổ sung regression test kiểm tra cả hai nhánh và cơ chế force ghi event không có field diff. Commit App `1f9697c`, Cloud panel `5dfa99f`, test `ec42f3e`. CI tại head mới đang chờ xác nhận; chưa chạy browser E2E.
- Chỉ thay đổi repository/tests; không thay Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy. PR #30 vẫn OPEN, chưa merge.

- Rà soát quyền Viewer phát hiện Cloud panel trước đây vẫn gọi `listCloudAssets` và RPC lấy tombstone ngay cả khi tài khoản không có `assets.view`; đồng thời các handler chỉ dựa vào trạng thái nút disabled, chưa tự kiểm tra quyền ở đầu hàm. Đã sửa: chỉ đọc danh sách Cloud/tombstone khi có `assets.view`; retry và xử lý conflict yêu cầu đồng thời `assets.view` + `assets.update`; tải Cloud kiểm tra quyền ngay trong handler; nhập Local/Preview kiểm tra `assets.import` ngay trong handler.
- Rà soát cách đổi tổ chức/đổi quyền phát hiện Local cache cũ có thể còn hiển thị trong lúc truy vấn phạm vi mới đang chạy, và người không có `assets.view` vẫn có thể đọc dữ liệu đã cache trong trình duyệt. Đã xóa danh sách đang hiển thị ngay khi scope thay đổi, không nạp cache nếu thiếu `assets.view`, đồng thời bỏ qua kết quả truy vấn cũ khi đã chuyển tổ chức. Bổ sung regression tests cho ranh giới quyền và cách ly cache.
- Commit Cloud panel `a93d8d4`, siết quyền conflict `d3ed7f0`, App `3060a2f`, test `48c554e` và `c4f8229`. CI tại head mới đang chờ; chưa chạy browser E2E. Chỉ thay đổi repository/tests; không thay Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy.

- Rà soát sâu hơn phát hiện hai điểm phân quyền: (1) `saveAsset` trước đây chỉ kiểm tra vai trò có thể mutate, không kiểm tra lại grant `assets.create`/`assets.update` tại thời điểm bấm Lưu; draft cấp mã cũ cũng có thể được tiếp tục khi quyền tạo đã mất. Đã bổ sung kiểm tra quyền theo thao tác create/update ngay trong `saveAsset`, chặn tiếp tục draft khi không còn `assets.create` và ẩn khu vực draft với người không có quyền tạo.
- (2) Luồng tự retry mutation sau reconnect trước đây chỉ kiểm tra `assets.update`, chưa xác minh vai trò Admin/KTV; người dùng Viewer bị gán nhầm grant vẫn có thể kích hoạt retry nền. Đã yêu cầu đồng thời vai trò Admin/KTV và `assets.update`, phù hợp cổng quyền giao diện. Ngoài ra, sửa một lỗi audit: nhánh retry nền dùng `mutation?.status !== 'applied'` khiến event lịch sử độc lập (không gắn mutation) cũng bị bỏ qua vĩnh viễn; đổi thành chỉ chặn khi mutation thực sự tồn tại và chưa applied, để lịch sử thông thường có thể đồng bộ lại.
- Ẩn nút Local ↔ Cloud khi tài khoản không có quyền xem, nhập hoặc cập nhật. Regression tests bổ sung cho create/update, draft, Viewer không được auto retry và đồng bộ lại event lịch sử độc lập. Commit App `f62f022`, `4cebe7b`, `741bc52`; tests `904dc48`, `f272760`, `b4a7dc7`.
- CI tại head mới đang chờ; chưa chạy browser E2E. Chỉ thay đổi repository/tests; không thay Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy.

- Tiếp tục kiểm tra cách ly tenant phát hiện hàm `loadAssets(scope)` có thể hoàn tất truy vấn cũ sau khi người dùng đã chuyển tổ chức và ghi ngược danh sách thiết bị cũ lên giao diện. Đã ràng buộc việc áp dụng kết quả theo scope hiện hành, giữ kiểm tra `assets.view`, đồng thời effect nạp ban đầu xóa danh sách cũ và bỏ qua kết quả truy vấn đã stale. Cloud panel cũng không hiển thị metadata mutation pending cho tài khoản thiếu `assets.view`.
- Regression tests bổ sung cho race truy vấn tenant và việc ẩn metadata pending. Commit App `077e6cc`, Cloud panel `fd70144`, test `8272b7f`, `7376eb9`.
- Chưa có workflow/status checks cho head mới; chưa chạy browser E2E. Chỉ thay đổi repository/tests; không thay Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy.

- Kiểm tra chuyển tài khoản phát hiện `signOut` trước đây không xóa các state đang mở như hồ sơ chi tiết, ảnh đang xem, form chỉnh sửa, Cloud panel và danh sách Local đã nạp. Sau khi đăng nhập tài khoản khác trên cùng trình duyệt, một số state cũ có thể còn tồn tại trong bộ nhớ giao diện. Đã bổ sung xóa cache thiết bị và các modal/state nhạy cảm khi đăng xuất; giữ nguyên các draft/reservation đã lưu bền vững để có thể khôi phục đúng quy trình. Bổ sung regression test cho sign-out isolation. Commit App `63b2d06`, test `14b67e6`.
- CI tại head mới chưa được GitHub trả về; chưa chạy browser E2E. Chỉ thay đổi repository/tests; không thay Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy.

- Regression test sau đợt rà quyền bắt được một handler còn thiếu cổng `assets.view`: `resolveConflictLocal`. Đã bổ sung kiểm tra kép `assets.view` + `assets.update` ngay đầu handler; các nút retry/Chọn Cloud/Chọn Local cũng cùng kiểm tra kép. Đây là lỗi test phát hiện, đã sửa trước khi kết thúc lượt rà.
- Tại code head `c05a4e157bfdc2aecddf6e0fe4f9f84d0d8b7f97`: **Build and test success** (run 537, unit tests và build đều pass); **Validate BAOTRI Mini success** (run 249, npm run build pass). Các chỉnh sửa tài liệu sau đó chưa có; hiện ghi nhận mốc CI này. Chưa chạy browser E2E.
- Không merge PR #30, không thay Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy.

## 23/11/2026 – Sửa lỗi xóa vĩnh viễn tổ chức (PR #30)

- Điều tra log Supabase Test tại 18:47 ngày 23/11: Edge Function platform-manage-organization trả 400 do RPC platform_delete_organization gặp PostgreSQL 23503 – FK organization_equipment_catalog_organization_id_fkey. Hàm xóa đã dọn assets/members/roles nhưng bỏ sót public.organization_equipment_catalog, khiến câu DELETE tổ chức bị chặn.
- Xác minh transaction rollback toàn bộ: tổ chức Cong Ty B (ID a178ac38-3d36-42f6-bdee-3262458ddfab) vẫn tồn tại, trạng thái active; 1 catalog row, 1 member và 3 roles vẫn còn; 0 assets. Không có dữ liệu bị xóa dở.
- Rà toàn bộ FK trực tiếp tới organizations trên Test: ngoài catalog còn các bảng private asset_group_change_history, asset_id_sequence_reservations, asset_id_sequences và public asset_activity_history; các bảng plan history/requests có CASCADE. Migration mới bổ sung xóa theo thứ tự an toàn: history/receipts/locks → assets → ID reservations/sequences/catalog → plan history/requests → members/roles → organization. Vẫn giữ nguyên Auth users và profiles.
- Đã apply migration `20261123120236_fix_platform_delete_organization_dependencies` lên Supabase Test BAOTRI Mini New; migration được ghi nhận trong lịch sử. File nguồn trên branch đã được đổi tên đúng timestamp thành `supabase/migrations/20261123120236_fix_platform_delete_organization_dependencies.sql`.
- Đọc lại function sau apply: `SECURITY DEFINER=true`, service_role có EXECUTE, authenticated không có EXECUTE; định nghĩa đã có bước dọn `organization_equipment_catalog`.
- Kiểm tra lại tổ chức Cong Ty B sau apply: vẫn tồn tại active, 1 catalog row, 1 member, 3 roles, 0 assets. Không có tổ chức nào bị xóa trong lúc áp dụng migration.
- Sửa PlatformAdminPanel.tsx đọc JSON body trong FunctionsHttpError.context để hiển thị lỗi thật thay vì câu chung Edge Function returned a non-2xx status code. Edge Function source phân loại FK 23503 thành HTTP 409 và trả code lỗi có cấu trúc; source chưa deploy, UI chưa phát hành.
- Thêm regression tests cho thứ tự xóa phụ thuộc và hiển thị lỗi. Chỉ apply schema trên Supabase Test; không deploy Edge Function, không thay Production.
 
### Thiết kế chức năng Superadmin RESET toàn bộ thiết bị — 23/11/2026
- Đã khảo sát Dexie Local stores, Cloud assets/receipts/locks/history, luồng đồng bộ trong App và Edge Function platform-manage-organization.
- Đã chốt giao thức reset theo generation tăng đơn điệu ở cấp tổ chức; Local phải purge đúng tenant trước mọi sync/retry sau khi nhận generation mới.
- Reset xóa Cloud assets, receipts/locks, Local assets/images, links, mutations và drafts; giữ Local/Cloud audit history, group history, catalog, tài khoản, memberships, roles/permissions, Plan và cấu hình tổ chức.
- Giữ sequence counters và confirmed reservation history để tránh tái sử dụng mã thiết bị; reservation chưa hoàn tất chuyển released.
- Bổ sung device registry để theo dõi last-seen và generation đã acknowledge; máy offline được báo “Chờ thiết bị kết nối”, không tuyên bố reset hoàn tất khi còn máy chờ.
- Chặn dữ liệu Local cũ sống lại bằng server-side generation barrier: chữ ký legacy chỉ được phép khi generation = 0 và bị chặn sau lần reset đầu; các RPC mới dùng tên riêng hậu tố `_v2` (không overload PostgREST), bắt buộc mang reset generation hiện hành; client mới purge trước sync.
- Tài liệu thiết kế: docs/SUPERADMIN_ASSET_RESET.md.
- Branch triển khai: feature/superadmin-org-asset-reset, được tạo trên head PR #30 (PR #30 vẫn OPEN, chưa merge).
- Chỉ khảo sát và thêm tài liệu thiết kế; chưa có migration, chưa thay đổi Supabase Test/Production, chưa deploy Edge Function, chưa merge PR.
- Lưu ý giới hạn vật lý: máy offline không thể bị xóa dữ liệu tức thời từ xa; dữ liệu được xóa tại Local khi máy chạy lại và kết nối, trước khi cho phép đồng bộ.


### Triển khai Reset toàn bộ thiết bị — checkpoint 23/11/2026

- Tiếp tục trên branch `feature/superadmin-org-asset-reset`, PR #31 (DRAFT, OPEN), base `fix/cloud-delete-sync-preserve-local`. PR #30 vẫn OPEN, không merge.
- Đã kiểm tra schema Supabase Test ở chế độ chỉ đọc. Xác nhận FK audit/group history, receipts, edit locks; xác nhận reservations và sequence counters. Không đọc/ghi dữ liệu nghiệp vụ.
- Đã thêm migration nguồn `supabase/migrations/20261123130000_superadmin_organization_asset_reset.sql`: reset generation theo organization, device registry, reset request idempotency/audit, status/reset RPC, generation-aware import/mutation/soft-delete/history RPC; giới hạn legacy signatures ở generation 0 và từ chối sau lần reset đầu; giữ audit và sequence counters/history. **Chưa apply migration lên Test hoặc Production.**
- Đã thêm Edge Function nguồn `supabase/functions/platform-reset-organization-assets/index.ts`: xác thực owner, re-auth mật khẩu, xác nhận chính xác tên tổ chức và request UUID; có endpoint trạng thái.
- Đã thêm nút **Reset thiết bị** và modal xác nhận trong Superadmin, hiển thị Cloud count và trạng thái các Local đã đăng ký.
- Đã thêm `src/lib/assetReset.ts`, Dexie v7 reset generation; purge tenant scope assets (bao gồm ảnh nhúng), links, mutations, drafts; giữ asset/group history với trạng thái Local-only để không replay event cũ; acknowledge chỉ sau transaction thành công. Local Preview và tenant khác không bị xóa.
- Đã gắn guard trước tenant asset load, Cloud sync, import, lấy khóa sửa, mutation retry, history mirror, reservation retry; kiểm tra thêm khi online và khi tab nhận focus. Kiểm tra Local snapshot hiện hành trước khi import/mutation.
- Đã thêm regression test source `scripts/organizationAssetReset.test.mjs`.
- Giới hạn đã ghi rõ: registry chỉ thống kê installation đã chạy phiên bản có hỗ trợ reset. Installation cũ chưa đăng ký cần mở bản mới/kết nối để đăng ký và purge; các RPC ghi cũ bị thu hồi để ngăn ghi ngược lên Cloud. Máy offline chỉ purge sau khi reconnect và chạy bản mới.
- Hiện trạng: chỉ sửa source/docs/tests trên branch GitHub. Không apply migration, không deploy Edge Function, không thay đổi Production, không merge PR. Chưa có CI/build verification cho nhánh này và chưa chạy browser E2E.
- Bước tiếp theo: rà soát kỹ SQL/function signatures, grants, TypeScript và regression tests; sau đó chỉ xin phép áp dụng migration trên Supabase Test khi source đã được kiểm tra. Không tự động apply.


### Rà soát Reset bổ sung
- Đã khóa generation khi đăng ký device để serialize với reset transaction.
- Đã gắn reset acknowledgement với deviceId; installation ID thay đổi nhưng IndexedDB còn dữ liệu sẽ buộc purge lại nếu generation > 0.
- Chặn audit event mồ côi phát sinh sau khi reset: kiểm tra asset tồn tại trong cùng Dexie transaction với ghi history; audit sync cũng kiểm tra asset scope/code trước khi gửi.
- Cloud asset list re-check generation sau khi phân trang.
- Chỉ sửa source trên branch; chưa apply migration, chưa deploy Edge Function, chưa chạm Production.


### Cập nhật triển khai và rà soát Reset — 23/11/2026

- Đính chính checkpoint phía trên: migration `20261123130000_superadmin_organization_asset_reset` **đã được apply lên Supabase Test BAOTRI Mini New** sau khi người dùng phê duyệt; version được ghi trong migration history là `20261123132922`. Không apply lên Production.
- Edge Function `platform-reset-organization-assets` đã deploy lên Supabase Test, trạng thái **ACTIVE**, `verify_jwt=true`; source deployed trùng nội dung branch tại thời điểm deploy.
- Kiểm tra SQL chỉ đọc sau deploy: các bảng reset state/device/request đang có 0 rows; Reset chưa từng được invoke. Không xóa hoặc sửa hồ sơ thiết bị/tổ chức.
- Kiểm tra quyền thực tế trên DB: reset RPC và status RPC chỉ EXECUTE bởi `service_role`; register/acknowledge và các RPC đồng bộ generation-aware chỉ EXECUTE bởi `authenticated`; không hàm nào trong nhóm kiểm tra cho `anon` EXECUTE. Các hàm có `search_path=''` và `row_security=off`; từng wrapper vẫn phải giữ kiểm tra user/permission/generation trong thân hàm.
- GitHub Actions run `45183190303`: job build **success**, gồm Unit tests và Build. PR head tại thời điểm rà soát: `3c667c92a6a3c81fc0f1acb7da2028189f1b81dc`.
- Supabase Security Advisor vẫn có cảnh báo generic về SECURITY DEFINER callable by authenticated (22 findings) và leaked-password protection disabled. Không thu hồi quyền hàng loạt; các RPC authenticated được ứng dụng sử dụng và có kiểm tra quyền/generation. Cần tiếp tục review từng finding và đánh giá cấu hình Auth riêng.
- **Chưa chạy browser E2E**: chưa có phiên Superadmin/browser được cung cấp để xác minh luồng giao diện thực tế. Cũng chưa chạy thao tác Reset trên tổ chức nào. Muốn kiểm thử destructive cần chọn đúng tổ chức Test chuyên dụng và xác nhận riêng.
- PR #31 vẫn OPEN, DRAFT, chưa merge; base PR #30 vẫn OPEN, chưa merge. Production/DNS/Pages không thay đổi.


### Hoàn thiện quy trình yêu cầu / duyệt Reset — 23/11/2026
- Thay đổi nghiệp vụ: Admin doanh nghiệp gửi yêu cầu Reset trong Cài đặt → Gói dịch vụ; chỉ Superadmin mới duyệt hoặc từ chối trong Quản trị nền tảng → Duyệt yêu cầu.
- Thêm migration 20261123150000_organization_asset_reset_approval_workflow.sql: bảng request/audit riêng, snapshot số Cloud/Local lúc gửi, một yêu cầu pending/approved mỗi tổ chức, trạng thái pending/approved/executed/rejected/failed, RPC create/list/review chỉ service_role EXECUTE.
- RPC review khóa request; từ chối không thay đổi dữ liệu thiết bị; duyệt gọi reset RPC hiện có trong transaction, lưu executed sau thành công, lưu failed nếu transaction reset lỗi.
- Thêm Edge Function organization-asset-reset-requests (JWT + Admin active membership) và platform-manage-asset-reset-requests (JWT + Superadmin owner + re-auth mật khẩu). Cả hai ACTIVE trên Supabase Test với verify_jwt=true.
- Vô hiệu hóa endpoint Reset trực tiếp platform-reset-organization-assets bằng HTTP 410 để client cũ không thể bypass quy trình.
- Bổ sung giao diện gửi yêu cầu/lịch sử cho Admin doanh nghiệp và bảng duyệt cho Superadmin; bỏ nút Reset trực tiếp khỏi bảng tổ chức.
- Migration đã apply trên Supabase Test BAOTRI Mini New. Post-check read-only: approval table tồn tại, 0 request; anon/authenticated không có EXECUTE review/create; service_role có EXECUTE. Không có request/reset thực tế nào được tạo hoặc chạy.
- Đã bổ sung regression tests source; chưa chạy CI/build trên head mới và chưa browser E2E với phiên Admin/Superadmin. PR #31 vẫn DRAFT/OPEN, không merge; Production không thay đổi.


### Xác minh CI và Supabase Test sau workflow Reset approval — 23/11/2026
- GitHub Actions run 45188928216: **SUCCESS** trên commit 0d1f1c98d4bb28e468a5db35588aaf8668560dae; Unit tests 80/80 PASS, Build PASS, npm audit 0 vulnerabilities.
- Migration file 20261123150000_organization_asset_reset_approval_workflow.sql được Supabase MCP apply thành công; migration history thực tế ghi version 20261123135424, name organization_asset_reset_approval_workflow.
- Post-check read-only: approval requests = 0, reset state = 0, executed reset audit = 0. Không có yêu cầu Reset nào được tạo và không có tổ chức nào bị Reset.
- Quyền EXECUTE đã xác minh: anon=false, authenticated=false, service_role=true cho cả RPC create và review. Security Advisor không liệt kê các RPC create/list/review mới trong nhóm SECURITY DEFINER callable by authenticated; cảnh báo hiện hữu 22 SECURITY DEFINER khác và leaked-password protection vẫn còn, không tự đổi Auth setting.
- Performance Advisor ghi nhận 28 FK chưa có covering index và 5 unused indexes (gồm index requested_at mới chưa có đủ tải để được dùng); chưa tự thêm index hoặc thay đổi policy.
- Hai Edge Function mới ACTIVE, verify_jwt=true; endpoint Reset trực tiếp cũ ACTIVE nhưng fail-closed HTTP 410.
- PR #31 hiện vẫn OPEN/DRAFT, chưa merge. Browser E2E với tài khoản doanh nghiệp và Superadmin chưa chạy; chưa gửi request thử và chưa Reset Công ty C.


### Bổ sung kiểm soát lý do từ chối — 23/11/2026
- Rà soát workflow phát hiện form Superadmin trước đó cho phép từ chối mà không ghi lý do. Đã sửa UI: trường lý do bắt buộc khi chọn Từ chối; frontend chặn nội dung chỉ có khoảng trắng.
- Edge Function platform-manage-asset-reset-requests từ chối action=reject nếu reviewNote rỗng.
- Migration mới require_asset_reset_rejection_reason đã apply trên Supabase Test; DB RPC cũng tự kiểm tra lý do từ chối, tránh bypass bằng cách gọi backend.
- Edge Function Superadmin đã deploy lại trên Supabase Test, version 2, ACTIVE, verify_jwt=true.
- Post-check read-only: requests=0; anon/authenticated không EXECUTE review RPC; service_role có EXECUTE; DB function xác nhận bắt buộc lý do từ chối.
- Không gửi request thử, không Reset dữ liệu. Cần CI trên head mới và Browser E2E; Vercel báo repository không liên kết project nên hiện chưa có Preview deployment để kiểm tra từ trình duyệt.


### Sync Engine Local-first – khởi động Giai đoạn 1 (23/11/2026)

- Tạo nhánh feature/local-first-sync-engine-mainline từ đúng main hiện tại (b19cce244c6534a1ef624214a7da935203ad12a0); không dựa trên nhánh/mốc cũ.
- Bổ sung scheduler độc lập src/lib/syncEngine.ts: chạy ngay khi phiên hợp lệ khởi động, khi online/focus/tab visible và polling 60 giây; ngăn chạy chồng, dừng theo lifecycle của tenant/session. Scheduler chỉ gọi chu kỳ đồng bộ hiện có, không tự ghi dữ liệu và không bỏ qua quyền/RPC/edit-lock/reset guard.
- Bổ sung metadata retry bền vững vào AssetMutation: lastAttemptAt, nextAttemptAt, failureKind, deviceId; không cần thay đổi schema index Dexie nên không tăng version DB.
- Retry mutation có exponential backoff + jitter, giới hạn 15 phút; lỗi conflict hoặc lỗi phân quyền/validation được giữ ở trạng thái cần xử lý thủ công, không tự retry vòng lặp. Người có quyền có thể chủ động retry lại từ Cloud panel sau khi xử lý nguyên nhân.
- Tự động retry chỉ chọn mutation đến hạn, không retry mutation bị giữ thủ công; vẫn giữ nguyên kiểm tra tenant, quyền Admin/KTV + assets.update, reset generation, Cloud edit lock, idempotency và optimistic version.
- Bổ sung scripts/syncEngine.test.mjs kiểm tra lifecycle scheduler, bounded polling, retry backoff và manual retry.
- Giai đoạn này vẫn dùng pull phân trang hiện hữu theo chu kỳ 60 giây; đây là cầu nối tạm thời. Chưa có durable Cloud change feed/cursor và Realtime; sẽ làm ở Giai đoạn 2–3 để bỏ full scan định kỳ.
- Chỉ thay đổi source/tests/docs trên nhánh tính năng. Không apply migration, không thay đổi Supabase Test/Production, dữ liệu, Edge Functions hoặc deploy. Chưa merge PR; cần CI/build và rà soát diff trước khi mở PR.


### Cloud Change Feed – thiết kế Giai đoạn 2 (23/11/2026)

- Đã đối chiếu schema/migration history thực tế của Supabase Test BAOTRI-Mini-New; assets có RLS theo tenant, permission helper assets.view, soft-delete, reset generation và physical reset transaction.
- Test chưa có asset_sync_events và publication supabase_realtime chưa có bảng nào. Không có trigger thay đổi thiết bị ngoài ba trigger hiện hữu; reset vật lý xóa assets trong transaction và ghi reset request sau khi xóa.
- Đã lập thiết kế chi tiết tại docs/LOCAL_FIRST_SYNC_PHASE2.md: per-org counter row-lock (không dùng bigserial cursor), event feed metadata-only, asset DML trigger, reset marker phát sau các hard-delete event, RLS SELECT assets.view, checkpoint + incremental Pull RPC, initial snapshot catch-up, Dexie cursor atomicity, Realtime chỉ làm wake-up.
- Cần giữ nguyên edit-lock, reset generation barrier, audit history, tenant isolation và Viewer read-only. Không gửi ảnh/payload thiết bị trong feed.
- Chưa tạo migration SQL, chưa apply DDL, chưa bật publication, chưa thay đổi Supabase Test/Production. Lý do: môi trường làm việc hiện không có Supabase CLI để tạo migration bằng `supabase migration new`; không tự thay thế bằng cách đoán filename hoặc ghi DDL trực tiếp. Cần khôi phục workflow CLI/migration trước khi chuyển thiết kế thành migration.
- PR #33 vẫn Draft; CI của commit fd376ca đã xanh ở cả Build and test và Validate BAOTRI Mini.


### Incremental Pull – client scaffolding (23/11/2026)

- PR #33 bổ sung `src/lib/cloudAssetChanges.ts`: typed RPC wrappers cho checkpoint và feed; xác thực tenant, event type, sequence tăng dần, page-size <=500, snapshot shape và cursor progress. Chưa nối vào sync cycle để tránh kích hoạt khi Test chưa có RPC/migration.
- Dexie schema version 8 thêm `assetSyncCursors` theo organizationId, không tự đặt cursor khi upgrade. `readAssetSyncCursor()` chỉ đọc, từ chối `local-preview` và cursor hỏng; không có helper ghi cursor độc lập vì ghi phải atomic cùng apply page.
- Thêm `scripts/cloudAssetChanges.test.mjs` regression checks và ghi rõ trạng thái tại docs/LOCAL_FIRST_SYNC_PHASE2.md.
- CI Build and test đã PASS trên commit 5d50b2327b66c31aea076e2bcf5fc1e40698b8ac. Validate BAOTRI Mini PASS cùng commit. Các workflow mới hơn đang chạy; cần xác minh head cuối.
- Vẫn chưa có migration/DDL, không thay đổi Supabase Test hoặc Production; Incremental Pull chưa bật, full scan hiện hành giữ nguyên.


### CI phát hiện và sửa regression test – 23/11/2026

- Build and test trên commit 0391e3116c3d10e7334d9f969705137a62ebb11 fail 1/92 test do assertion regex phân biệt hoa/thường (`Reset event` trong source nhưng test tìm `reset event`). Đây là lỗi test assertion, không phải lỗi code runtime.
- Đã sửa assertion tại commit 5013ee7ee5598da2ae90714ada4eda3f6e9760f7. Build and test + Validate đang chạy lại; chưa đánh dấu xanh cho head mới cho đến khi kết quả hoàn tất.


### Incremental Pull – Cloud Change Feed (23/11/2026)

- Đã tạo migration `20261123155243_asset_sync_change_feed.sql` và apply **chỉ Supabase Test** `BAOTRI-Mini-New` (`dskeaiyvldiwlsfqkboq`). Migration history Test xác nhận version `20261123155243`.
- Tables private: `asset_sync_counters`, `asset_sync_events`; RLS enabled, revoke trực tiếp quyền đọc client. Sequence tăng theo organization, counter-row lock giữ commit order.
- Asset trigger ghi event Create/Update/Soft-delete/Restore/Hard-delete. Snapshot tương thích shape Cloud (asset_key = mã quản lý; bỏ DB `id`). Soft-delete snapshot chỉ trả cho user có `assets.delete`.
- Reset generation trigger tạo 1 reset barrier; reset RPC bật transaction-local suppression khi delete assets, tránh feed nổ event hard-delete cho toàn bộ thiết bị.
- RPC `get_asset_sync_checkpoint` và `list_asset_sync_changes`: public invoker wrappers, private checked functions; require authenticated + org active + `assets.view`; pull page 1–500, monotonic cursor, current generation. Empty page không advance cursor.
- Đã kiểm tra: migration history, RPC + trigger tồn tại, tables RLS, grants đúng (authenticated execute RPC, anon không, client không SELECT tables). Authenticated-membership smoke test gọi Checkpoint + Pull trang rỗng thành công. Feed/counters hiện chưa có rows; không backfill và không đụng dữ liệu tài sản.
- Bỏ index trùng primary key bằng migration cleanup `20261123155408_asset_sync_feed_index_cleanup.sql`.
- Incremental Pull chưa bật; Full Scan hiện hành tiếp tục. Tiếp theo triển khai page apply/cursor atomic ở Dexie, bootstrap Checkpoint→Full Scan→Catch-up, reset barrier, conflict protection, session/org cancellation và test end-to-end.
- CI xanh trên commit `89260897841035ef54b0361857343978031b62a8`; docs/test commits mới hơn đang chạy kiểm tra lại.


### Incremental Pull – client integration (23/11/2026)

- App sync scheduler đã chuyển sang `syncCloudAssetsIncrementally`; bootstrap checkpoint → Full Scan cũ (một lần) → Catch-up Pull; bootstrap chưa hoàn tất thì Full Scan được lặp lại an toàn.
- Cursor Dexie theo tổ chức có `bootstrapComplete`; Pull page size 200, cursor advance chỉ sau khi xử lý hết event page. Asset/link/mutation xử lý từng transaction và idempotent; cursor là transaction riêng, không phải atomic với cả page. Crash trước cursor commit sẽ replay page, không bỏ event.
- Upsert reuse Cloud reconcile logic; soft/hard-delete reuse tombstone/conflict protection; Reset barrier skip snapshot trước marker (cả page trước marker khi generation gap); nếu marker cuối page chưa phải generation mới nhất thì tiếp tục skip event sau marker cho tới khi barrier mới nhất được tải. Thiếu barrier sẽ dừng, không advance cursor.
- Nếu RPC chưa có ở môi trường, fallback Full Scan; Production chưa migrate/deploy. Scheduler online/focus/visibility/60s, chưa Realtime.
- Test DB transaction smoke-test: create/upsert, soft-delete, restore/upsert, hard-delete, reset marker và event timestamp; rollback hoàn toàn. Sau kiểm tra không còn test asset, event hay counter rows. Test dataset thật không bị thay đổi.
- CI test/build đang xác minh commit mới nhất; còn cần browser test hai thiết bị, cancel/org switch, interrupted-page replay và reset giữa các page trước khi đánh giá feature hoàn chỉnh.


### Mốc tiếp tục sau merge PR #33 — 24/11/2026

- PR #33 `feat: implement Local-first Sync Engine` đã **MERGED** vào `main` bằng Squash merge; merge commit `79903f0cdc5cd3e08dcf1fba7a461237f658ae24`. PR đóng, không còn Draft.
- GitHub Actions run `45212893779` tại merge commit: Build và Deploy to GitHub Pages đều **SUCCESS**; deployment đã hoàn tất. Site: https://baotri.vieclamhp247.com/.
- CI trước merge: Build/test, Validate và 105 tests PASS. Change Feed migrations đã apply/kiểm tra trên Supabase **Test BAOTRI-Mini-New**. Không thay đổi Supabase Production.
- Sync Engine hiện có scheduler (startup/online/focus/visible + 60s), persistent retry/backoff, Incremental Pull qua Cloud Change Feed, checkpoint/cursor theo org, bootstrap Checkpoint→Full Scan→Catch-up, reset-barrier safeguards và fallback Full Scan khi RPC chưa có.
- Các kiểm thử smoke SQL trên Test đã rollback; không để test assets/events/counters. Chưa có browser E2E đa thiết bị; chưa xác minh cancel khi đổi org/session, interrupted-page replay, reset giữa nhiều trang và offline/retry thực tế.
- **Việc tiếp theo:** (1) kiểm tra website sau deploy; (2) làm E2E trên Test bằng PC + Mobile: Cloud edit/update, pull incremental, offline/reconnect + retry, organization/session switch/cancel, replay sau gián đoạn và reset barrier giữa các trang; (3) ghi kết quả và lỗi cụ thể vào TIENDO, sửa nếu cần. Chỉ bật Realtime wake-up sau khi kiểm thử pull ổn định.
- Giữ nguyên nguyên tắc: không đụng Production, không bulk-import Local chưa link, không auto-overwrite conflict, giữ permission/edit-lock/history/tombstones/reset barrier/tenant isolation, ảnh chưa sync. Không merge PR khác nếu chưa được user cho phép.


### Chuẩn bị kiểm thử E2E Incremental Sync — 24/11/2026

- GitHub Actions trên commit TIENDO mới nhất `45ff3efe8c5119e70472bd40443dbae977dedad7`: Build and test run `45289565571` **SUCCESS**; Pages deploy run `45289565598` **SUCCESS**. Merge commit PR #33 cũng đã có Build/Test và Pages deploy SUCCESS.
- Rà soát source: các test hiện có chủ yếu là source/regex regression tests; repo chưa có Playwright/browser E2E harness. Vì vậy CI xanh không chứng minh thao tác thật PC–Mobile.
- Read-only kiểm tra Supabase Test: tổ chức `BAOTRI Mini Test 02` đang active, hiện có 1 asset (`BOM-NUO-001`) và 1 active member role Admin. Chỉ xác định đây là ứng viên test; **chưa sửa/xóa/reset/import dữ liệu**, chưa dùng làm test fixture cho thao tác destructive.
- Môi trường trợ lý hiện không có quyền điều khiển browser của người dùng; web fetch không đọc được site custom domain. Browser E2E chưa chạy. Cần user thao tác hai thiết bị/phiên browser và báo kết quả từng bước; khi cần test Reset, phải chọn/confirm tenant test chuyên dụng và backup/fixture rõ ràng.
- Hướng tiếp theo: bắt đầu E2E không destructive (Pull/Update/Offline retry) trước; ghi nhận pass/fail và lỗi; sau đó mới kiểm thử reset barrier với tenant test đã được xác nhận riêng. Không dùng Production.


## 24/11/2026 – PR #34: Quản lý từ điển thiết bị riêng theo tổ chức

- Theo rà soát luồng tạo thiết bị, cả Plan A/B/C/D đều thiếu phương án chọn thủ công loại thiết bị khi phân tích tên trả về `not-found`; UI trước đó chỉ cho chọn khi `ambiguous`.
- Đã mở PR nháp #34: `feature/org-equipment-dictionary-management` → `main`.
- Người dùng thống nhất: Admin của tổ chức được bổ sung loại thiết bị và nhóm thiết bị vào từ điển riêng; KTV chỉ được chọn mục đã có.
- UI mới: khi không nhận diện được tên, người dùng chọn loại có sẵn; Admin có thêm biểu mẫu bổ sung loại chuẩn, mã 2–4 ký tự, alias và nhóm gợi ý. Admin có thể thêm nhóm riêng; KTV không có nút thêm.
- Plan A cho phép phân nhóm vận hành tùy chọn, nhưng mã quản lý Plan A vẫn chỉ gồm mã loại + số thứ tự; Plan B/C/D vẫn yêu cầu nhóm như quy tắc hiện hành.
- Snapshot cập nhật có optimistic concurrency theo `updated_at`; migration mới tạo lịch sử before/after cho mỗi lần cập nhật Snapshot. RLS hiện có `settings.manage` bảo vệ quyền cập nhật Catalog.
- Bổ sung unit test Plan A group optional. GitHub Actions trên head `d1609267b4069b717b8d4a5029adc7ada5301c2c`: Build/Test SUCCESS và Validate SUCCESS.
- Chưa áp dụng migration lên Supabase Test hoặc Production; chưa thử giao diện thực tế trên trình duyệt. Không merge PR #34 khi chưa có phê duyệt riêng.


### Rà soát bổ sung PR #34 – 24/11/2026

- Đối chiếu migration nền `20261121094439_smart_equipment_id_engine_v1.sql`: bảng Catalog đã có RLS; UPDATE chỉ được phép với `settings.manage`, cột được cấp quyền ghi là `snapshot, updated_at`. Vì vậy KTV không thể ghi Catalog chỉ bằng cách gọi Data API trực tiếp.
- Migration audit mới dùng SECURITY DEFINER trigger để ghi Snapshot trước/sau; bảng lịch sử chỉ cấp SELECT cho authenticated và RLS giới hạn `settings.manage`. Chưa thấy lỗ hổng ghi trực tiếp qua authenticated trong cấu hình migration hiện có.
- Đã xác minh Plan A chọn nhóm vận hành không đưa group_code vào business ID; tên nhóm được lưu ở category và `group_name_at_creation`. Plan B/C/D vẫn giữ yêu cầu nhóm.
- Phát hiện và sửa một rủi ro UI: dữ liệu đang nhập ở biểu mẫu thêm từ điển có thể tồn tại khi đổi tổ chức/hồ sơ; đồng thời phản hồi lưu bất đồng bộ có thể cập nhật nhầm Catalog state sau khi người dùng chuyển tổ chức. Đã reset form theo organization/draft và chỉ cập nhật state khi vẫn ở đúng tổ chức.
- CI trên head `5d7c167a01c2b5be6f169ac5445936d6af9a98c5`: Build SUCCESS, Unit tests SUCCESS, Validate SUCCESS.
- Còn phải kiểm thử thủ công bằng Admin/KTV trên Supabase Test: chọn loại khi not-found, Admin thêm loại/alias, Admin thêm nhóm, KTV bị từ chối cập nhật Catalog qua UI và Data API, Plan A optional group, Plan B/C/D required group; đồng thời xác nhận history log có before/after.
- Migration chưa áp dụng lên bất kỳ Supabase project nào. PR vẫn Draft, chưa merge.


### Supabase Test – áp dụng audit Catalog (24/11/2026)

- Đã áp dụng migration `organization_equipment_catalog_audit` lên đúng Supabase Test `dskeaiyvldiwlsfqkboq`; không truy cập/chỉnh sửa Production.
- Supabase ghi nhận migration version `20261124010024`. Đã đồng bộ tên file migration trong PR thành `20261124010024_organization_equipment_catalog_audit.sql` để tránh migration drift khi triển khai tiếp.
- SQL xác nhận: bảng history có RLS bật; authenticated có SELECT nhưng không có INSERT; anon không có SELECT.
- Policy SELECT duy nhất giới hạn bởi `private.has_org_permission(organization_id, 'settings.manage')`.
- Trigger `organization_equipment_catalog_audit_snapshot` đã tồn tại, gọi hàm SECURITY DEFINER trong schema private với `search_path=''` và `row_security=off`.
- Security Advisor sau migration không báo finding mới liên quan bảng history/trigger; còn các cảnh báo tồn tại từ trước trong private tables, SECURITY DEFINER RPC public và leaked-password protection. Không thay đổi các mục ngoài phạm vi PR.
- Chưa thực hiện UPDATE Snapshot thử nghiệm, chưa phát sinh audit row giả; cần kiểm thử bằng phiên Admin/KTV thực tế để xác nhận actor_user_id và before/after.


## 24/11/2026 – PR #35: Tự động đồng bộ thiết bị Local → Cloud

- Người dùng xác nhận yêu cầu: hồ sơ thiết bị mới tạo trên PC phải tự đồng bộ lên Cloud; Mobile tự Pull về Local, không phụ thuộc nút “Nhập lên Cloud”.
- Tạo branch mới từ main SHA `0aefbdc6203c7b17e6d099c10c326b00af7666fd`: `feature/automatic-local-cloud-asset-sync`.
- Mở PR nháp #35: https://github.com/Vodanhhp/BaoTri_Mini/pull/35. Chưa merge, chưa deploy.
- Frontend: Dexie version 9 bổ sung `assetImportQueue` bền vững, lưu trạng thái/attempt/backoff/lỗi; scheduler tự phát hiện hồ sơ Local chưa liên kết, retry tự động và phục hồi queue processing bị gián đoạn; gọi sync ngay sau khi lưu thiết bị; reset generation xóa queue tương ứng.
- Quyền: Technician hiện có `assets.create` nhưng không có `assets.import`. Không mở rộng quyền import hàng loạt cho KTV. Migration mới chỉ cho phép `assets.create` import hồ sơ có reservation Smart ID đã confirmed, khớp tổ chức + asset UUID + mã quản lý + actor (hoặc Admin có settings.manage). Hồ sơ Local cũ không có Smart ID reservation chỉ tự import khi tài khoản có `assets.import` (Admin); Local Preview và hồ sơ đã xóa mềm bị loại khỏi tự động sync.
- Giữ nguyên UUID/mã quản lý, import idempotent, không ghi đè Cloud; trùng mã/UUID chuyển conflict; ảnh vẫn chỉ Local.
- Migration source `20261124030549_auto_local_asset_sync_permission.sql` được dựng từ function hiện hành trên Supabase Test, giữ hỗ trợ trạng thái Lưu kho. Đã apply migration `auto_local_asset_sync_permission` lên đúng Supabase Test `dskeaiyvldiwlsfqkboq` (version `20261124030549`); không truy cập Production.
- CI trên head đầu tiên `6010a44af724e4c86f405a1386e99824fc7b0e3f`: Build and test + Validate BAOTRI Mini đều SUCCESS. Sau đó bổ sung xử lý retry khi frontend/backend triển khai lệch phiên bản; head mới `559a67c52c4a9cc4e54b61ee2a49e2e9855090bb` đang chờ CI.
- Còn phải: review toàn bộ diff; kiểm tra queue reset/retry/conflict; kiểm thử PC → Cloud → Mobile thực tế. CI Build and test + Validate BAOTRI Mini trên head mới nhất `9becffdc68e68048090f343a16a996e43a319f75` đều SUCCESS. Test rollback-only trên tổ chức `BAOTRI Mini` (0 asset, Technician role) xác nhận KTV có `assets.create` + reservation Smart ID confirmed có thể import lên Cloud; KTV không có `assets.import` bị từ chối khi import hồ sơ legacy không có reservation. Admin có `assets.import` vẫn import được hồ sơ legacy (rollback-only). Sau rollback, asset count, reservation count và import receipt count đều bằng 0; không để lại fixture. Mỗi chu kỳ giới hạn tối đa 25 import để không chặn Cloud Pull khi tenant có nhiều hồ sơ cũ; nếu hồ sơ được đối chiếu Cloud thủ công và đã có link thì queue được đánh dấu hoàn tất. Không chạm Production và không merge nếu chưa có phê duyệt riêng.


### PR #35 – phục hồi race import và kiểm tra bảo mật (24/11/2026, checkpoint mới)

- Phát hiện tình huống Cloud đã commit import receipt với snapshot A nhưng Local đổi sang snapshot B trước khi client tạo Cloud link. Retry cùng mutation ID với payload B gây lỗi `Import mutation ID reused with different request`; trước đó có nguy cơ retry mãi và không tạo được link.
- Đã bổ sung luồng phục hồi có kiểm chứng: RPC `verify_cloud_asset_import_receipt` chỉ xác nhận receipt nếu đúng organization, asset UUID = mutation ID, actor hiện tại và người gọi có `assets.create` hoặc `assets.import`. RPC trả về Cloud snapshot hiện tại cùng timestamp Local snapshot gốc từ receipt.
- Chỉ sau khi receipt được xác minh, Local mới tạo Cloud link. Nếu Local và Cloud khác snapshot, giữ nguyên Local, đặt link `conflict`, tạo AssetMutation conflict để người dùng chọn Cloud hoặc Local. Nếu payload đã khớp thì link được xác nhận bình thường. Nếu không xác minh được receipt, không link dựa riêng vào mã quản lý; queue giữ retry có backoff.
- Đã sửa classifier để lỗi reuse mutation ID đồng bộ cả ba nơi: lỗi permanent, queue status conflict và conflict counter; không còn retry vô hạn.
- Bảo mật RPC: implementation SECURITY DEFINER nằm trong schema `private`, `search_path=''`, `row_security=off`; public RPC wrapper SECURITY INVOKER. Private helper yêu cầu auth.uid, quyền tạo/nhập, receipt actor khớp và asset UUID khớp. Đã sửa cả migration source đầu tiên để không có giai đoạn tạo public SECURITY DEFINER verifier.
- Đã áp dụng trên Supabase Test `dskeaiyvldiwlsfqkboq` các migration version: `20261124042123`, `20261124042150`, `20261124042230`; trước đó `20261124030549` cũng đã được áp dụng. Không truy cập/chỉnh sửa Production.
- SQL kiểm tra sau cùng: private helper SECURITY DEFINER, public wrapper SECURITY INVOKER; anon không có EXECUTE; authenticated có quyền gọi public wrapper và private helper. Security Advisor vẫn có 22 public SECURITY DEFINER findings tồn tại từ trước; không phát sinh finding mới cho verifier. Các cảnh báo RLS private tables/no policies và leaked-password protection vẫn chưa xử lý, ngoài phạm vi thay đổi này.
- Bổ sung test tự động `scripts/automaticLocalAssetImportRecovery.test.mjs` cho receipt verification, race recovery, fail-safe khi không xác minh được và phân loại conflict.
- CI cuối cùng trên head `c32948a80e6e3c15377975b0843d0c928da7106e`: **Build and test SUCCESS** (Unit tests SUCCESS, Build SUCCESS); **Validate BAOTRI Mini SUCCESS** (Build SUCCESS).
- PR #35 vẫn Draft, mergeable, ahead main 39 commits, behind 0. Chưa merge, chưa deploy. Chưa có browser E2E PC → Cloud → Mobile; cần kiểm thử thực tế trước khi xin duyệt merge.

### PR #35 – bổ sung trigger đồng bộ cho lưu Local thông thường (24/11/2026)

- Review luồng lưu phát hiện nhánh lưu Local thông thường (không đi qua Smart ID reservation) chưa phát `requestSync()` ngay sau khi IndexedDB commit; chỉ dựa vào scheduler định kỳ 60 giây.
- Đã sửa `src/App.tsx`: phát `requestSync()` ngay sau khi ghi thiết bị Local thành công, trước khi ghi lịch sử/tải lại giao diện. Smart ID flow đã có trigger riêng.
- Bổ sung test trong `scripts/automaticLocalAssetImportRecovery.test.mjs` để bảo đảm nhánh lưu Local thông thường luôn phát yêu cầu đồng bộ sau IndexedDB write.
- Commits bổ sung: `6e7107e689794290918a615174cde613313cd288` (code), `e4dd9d8ca8e9a66ac9176840c5236ec2251db8d8` (test).
- Chưa có CI result cho các commit mới tại thời điểm ghi checkpoint; chờ GitHub Actions. PR vẫn Draft, chưa merge/deploy; chưa kiểm thử E2E PC → Cloud → Mobile. Không truy cập Production.

### PR #35 – xử lý yêu cầu sync đến trong khi một lượt sync đang chạy (24/11/2026)

- Review scheduler phát hiện `execute()` bỏ qua yêu cầu mới khi `running=true`. Nếu người dùng lưu thiết bị trong lúc lượt sync cũ đang chạy, event `requestSync` có thể bị mất và phải chờ polling tiếp theo.
- Đã sửa `src/lib/syncEngine.ts`: ghi nhận `rerunRequested`, sau khi lượt hiện tại hoàn tất sẽ chạy thêm một lượt nếu tab còn active/visible và có mạng; nhiều yêu cầu trong cùng lượt được gộp thành một lượt kế tiếp.
- Bổ sung test `scripts/syncEngine.test.mjs` kiểm tra coalescing/rerun; test đồng thời giữ kiểm tra event listener `baotri:sync-request`.
- CI head cuối cùng `573d6ecdb6c6d7250dc2a760f8be09fce96b5e2d`: **Build and test SUCCESS** (Unit tests 110/110, Build SUCCESS); **Validate BAOTRI Mini SUCCESS**.
- Các commit sửa liên quan: `6547266cfb4274ddddc0fa4d246a6c5e813282fc` (scheduler rerun), `fab085aec3d0e40392b15c13b2e5a833af0212fe` (TypeScript visibility guard), `2a214df8fb22e144c108cf3206dbe17b81d0eb2d` (test assertion), `573d6ecdb6c6d7250dc2a760f8be09fce96b5e2d` (regex test correction).
- PR #35 vẫn Draft, chưa merge/deploy; browser E2E PC → Cloud → Mobile vẫn cần kiểm thử thực tế. Không truy cập/chỉnh sửa Supabase Production.


### Phát hành Production BAOTRI-Mini-New (24/11/2026)

- Đích dữ liệu chính thức: Supabase project `BAOTRI-Mini-New`, ID `dskeaiyvldiwlsfqkboq`, trạng thái `ACTIVE_HEALTHY`, region `ap-southeast-1`. Các migration hiện có đến `20261124042230`, gồm các migration PR #35: `20261124030549`, `20261124042123`, `20261124042150`, `20261124042230`.
- PR #35 `feat: automatic Local-to-Cloud asset synchronization` đã chuyển Ready for Review và được squash-merge vào `main`. Merge commit: `cda7332ca6a5f6a119bd11f1a15c9a4e06a17c26`.
- Vercel project `prj_De80PT3JC04b3NqtXHRL6JD8QMoo` đã đổi tên từ `baotri-mini-new-preview` thành `baotri-mini-new`.
- Đã cấu hình Production env `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY` trỏ đúng Supabase `BAOTRI-Mini-New`. Giá trị public key không ghi vào checkpoint.
- Đã gắn domain `baotri.vieclamhp247.com` vào Vercel project; Vercel trả `verified=true`.
- Đã bật `previewDeploymentsDisabled=true` cho Vercel project theo yêu cầu chỉ dùng Production; deployment Preview cũ vẫn nằm trong lịch sử/alias, không phải bản đang phát hành.
- Deployment Production: `dpl_EHNx9xRns4xiNxU1HyWYFWHRhMR9`, target `production`, branch `main`, commit `cda7332ca6a5f6a119bd11f1a15c9a4e06a17c26`, trạng thái `READY`. Alias đã được gán gồm `baotri.vieclamhp247.com`.
- Build Vercel chạy `tsc -b && vite build` thành công; Vite build thành công. Còn cảnh báo bundle JS khoảng 746.40 kB lớn hơn ngưỡng 500 kB; không làm build thất bại.
- Chưa thực hiện browser E2E thực tế PC → Cloud → Mobile và chưa xác nhận thao tác nghiệp vụ trực tiếp trên trình duyệt production. Cần kiểm tra đăng nhập, tạo/cập nhật thiết bị Local, tự đồng bộ Cloud, Mobile Pull, quyền Admin/KTV/Viewer và lịch sử thiết bị.
- Không truy cập/chỉnh sửa project Supabase cũ hoặc Test cũ; không chạy migration bổ sung trên dự án cũ.

### Sửa lỗi giải phóng Smart ID reservation đã Confirmed (24/11/2026)

- Nguyên nhân: `updateSmartDraft()` gọi `release_asset_id_sequence_reservation` khi draft còn giữ `idReservationId`, nhưng state giao diện có thể cũ và không phản ánh reservation đã được Cloud xác nhận sau khi Local commit.
- Đã sửa `src/App.tsx`: trước khi release, kiểm tra bản ghi bền vững trong IndexedDB. Nếu bản ghi đã tồn tại hoặc state đã `confirmed`, không gọi RPC release và chặn thay đổi các trường cấu thành mã đã cấp. Nếu không đọc được IndexedDB hoặc thiếu kết nối/organization, fail-closed và giữ nguyên dữ liệu.
- Với draft chưa lưu Local: chỉ xóa draft sau khi Cloud xác nhận release thành công; nếu release thất bại thì giữ reservation/draft để retry.
- Bổ sung `scripts/smartEquipmentReservationReleaseGuard.test.mjs` kiểm tra không release khi đã lưu/confirmed, fail-closed khi không xác minh được và chỉ cleanup sau Cloud acknowledgement.
- PR #36 đã squash-merge vào `main`: merge commit `26315965dc93d0224f062cd3c04db18f2b257514`.
- CI trên head `85de5aac052e7e4f1932069415ac47d2b625280c`: **Build and test SUCCESS (112/112 tests)**; **Validate BAOTRI Mini SUCCESS**. Vercel build cũng thành công; cảnh báo bundle JS khoảng 747 kB vượt ngưỡng 500 kB vẫn còn.
- Đã phát hành Vercel Production trên project `baotri-mini-new`: deployment `dpl_DCy46FNP7C5X7W5wJnvcgc6wdUD5`, target `production`, trạng thái `READY`, commit code `26315965dc93d0224f062cd3c04db18f2b257514`, alias `baotri.vieclamhp247.com`.
- Không tạo migration và không thay đổi dữ liệu Supabase. Đích dữ liệu vẫn là `BAOTRI-Mini-New` (`dskeaiyvldiwlsfqkboq)); không truy cập `old` hoặc Test cũ.
- Chưa kiểm thử browser E2E thao tác thực tế trên PC/Mobile. Sau khi phát hành, cần người dùng mở Production và thử chỉnh sửa một draft Smart ID chưa lưu cùng một thiết bị đã lưu/đã xác nhận để xác nhận UI phản hồi đúng.


### Cho phép sửa Ngày đưa vào sử dụng sau khi cấp Smart ID (24/11/2026)

- Đã thống nhất nghiệp vụ: sau khi thiết bị được lưu Local và reservation Smart ID ở trạng thái `confirmed`, Admin/KTV được sửa riêng trường `commissionedAt` theo quyền cập nhật thiết bị hiện có.
- Thay đổi ngày không giải phóng reservation, không cấp lại số thứ tự, không sửa mã quản lý và không thay đổi `idComponentsSnapshot`; phần MMYY tiếp tục phản ánh thời điểm cấp mã ban đầu.
- Các trường cấu thành mã (tên/loại/nhóm/mã cơ sở) vẫn bị khóa sau khi cấp; reservation chưa xác nhận vẫn yêu cầu hoàn tất xác nhận trước khi chỉnh sửa.
- Lịch sử thiết bị hiện đã theo dõi `commissionedAt` như trường “Ngày đưa vào sử dụng”; thay đổi được ghi nhận cùng người sửa và thời điểm.
- Đã bổ sung regression test cho nhánh chỉ sửa ngày trên thiết bị đã lưu/confirmed và kiểm tra không release hoặc xóa snapshot định danh.
- Thay đổi chỉ áp dụng mã nguồn; chưa merge/deploy và không truy cập/chỉnh sửa Supabase Production.


### Xác nhận thực tế sau triển khai sửa Ngày đưa vào sử dụng (24/11/2026)

- PR #37 cho phép Admin/KTV sửa riêng trường Ngày đưa vào sử dụng (`commissionedAt`) sau khi thiết bị đã lưu và Smart ID reservation ở trạng thái `confirmed` đã được squash-merge vào `main`; merge commit: `036705818c7db3136afad15d15854b81fa1ccf42`.
- Đã triển khai Vercel Production trên project `baotri-mini-new`; deployment `45UxqQt5L7vwUxBVJCCG2FymdQzQ`, trạng thái `READY`, domain `baotri.vieclamhp247.com`.
- Người dùng đã kiểm tra trực tiếp trên Production và xác nhận: sửa được ngày đưa vào sử dụng trên thiết bị đã có Smart ID; lưu thành công và dữ liệu tự động đồng bộ lên Cloud.
- Kết quả kiểm thử nghiệp vụ thực tế: **PASS** cho luồng sửa ngày → lưu Local → tự động đồng bộ Cloud.
- Quy tắc định danh được giữ nguyên: không giải phóng reservation, không cấp lại số thứ tự, không thay đổi mã quản lý hoặc `idComponentsSnapshot`; phần MMYY vẫn phản ánh thời điểm cấp mã ban đầu.
- Không chạy migration, không thay đổi dữ liệu Supabase hoặc cấu hình project cũ trong đợt sửa lỗi này.


### Thu gọn thông báo đồng bộ trong header trên mobile (24/11/2026)

- Từ ảnh người dùng cung cấp, xác định thông báo `.auth-note` hiển thị kết quả đồng bộ Cloud → Local dài và bị xuống nhiều dòng, làm header chiếm gần nửa màn hình điện thoại.
- PR #38 đã được squash-merge vào `main`; merge commit: `6c2cc09fdd6f869034fa22b5671b5496445b7e31`.
- CSS chỉ áp dụng ở viewport tối đa 680px: giới hạn thông báo còn 2 dòng, phần dư hiển thị ellipsis; cho phép ngắt chuỗi dài; bỏ border/padding thừa của kiểu `.auth-note`. Trên PC giữ nguyên nội dung đầy đủ.
- Đã triển khai Vercel Production trên đúng project `baotri-mini-new`; deployment `dpl_CDsP9b2DzbPGcAnDt3nzNACeajwG`, trạng thái `READY`, domain production `baotri.vieclamhp247.com`.
- Thay đổi chỉ gồm CSS; không thay đổi logic đồng bộ, không chạy migration, không sửa dữ liệu hoặc cấu hình Supabase. Chưa có xác nhận kiểm tra lại trên điện thoại sau triển khai; cần người dùng mở lại trang và kiểm tra chiều cao header.


### Đối chiếu và đồng bộ source migration với BAOTRI Mini New (24/11/2026)

- Đối chiếu trực tiếp migration history của Supabase project `BAOTRI Mini New` (`dskeaiyvldiwlsfqkboq`) với thư mục `supabase/migrations` trên `main`: database có 45 migration đã áp dụng; source ban đầu có 42 file, trong đó 12 file dùng version prefix không khớp và thiếu 3 source migration.
- Tạo nhánh `fix/reconcile-new-project-migration-inventory` để xử lý đúng theo history của project New; không lấy danh sách migration của Test làm chuẩn và không sửa project Test.
- Đổi tên 12 file SQL theo đúng version đã áp dụng, giữ nguyên nội dung SQL; khôi phục 3 file source đã có trong các PR trước: `20261122124403_add_cloud_asset_lock_anchor.sql`, `20261122125135_fix_asset_mutation_receipt_actor_column.sql`, `20261123105735_allow_stored_asset_status_in_cloud.sql`.
- Cập nhật các regression test đang tham chiếu tên file migration cũ; bổ sung `scripts/supabaseMigrationInventory.test.mjs` kiểm tra danh sách file nguồn khớp chính xác 45 migration đã áp dụng, không trùng version.
- Đây là đồng bộ source/test với database history đã tồn tại; không tạo migration mới, không chạy migration, không ghi dữ liệu Supabase, không thay đổi Edge Functions, Storage, Auth hoặc Vercel Production.
- PR #40 đã được squash-merge vào `main`, merge commit: `6d762a33dbcd856c327d290eb6ef2907110df09d`. CI trước merge: Build and test PASS; Validate BAOTRI Mini PASS.
- Sau merge, đối chiếu lại trực tiếp: source trên `main` có đúng 45 file migration; 45/45 version khớp chính xác với migration history của `BAOTRI Mini New`; không thiếu, không thừa, không trùng version.
- PR #39 đổi nhãn sidebar `Tổng quan thiết bị` thành `Trang tổng quan` đã được squash-merge vào `main`, merge commit: `dc849d080105abc450eb762313d551cb6a3e6e31`.
- Hai PR chỉ cập nhật repository. Chưa triển khai Vercel Production; chưa chạy migration và không thay đổi dữ liệu/cấu hình Supabase. PR #27/#28/#29 cũ chưa được merge riêng lẻ.


### Rà soát bảo vệ phát hành GitHub Pages và vệ sinh repository (24/11/2026)

- Kiểm tra workflow GitHub Pages trên `main`: phát hiện workflow trước đó cho phép push từ cả `main` và `feature/smart-equipment-id-engine`; đồng thời build production đặt `VITE_ENABLE_LOCAL_PREVIEW=true`, có thể làm lộ nút vào chế độ Local Preview trên trang đăng nhập chính thức.
- PR #41 trên nhánh `fix/release-hygiene-and-pages-guard` đã được người dùng phê duyệt và squash-merge vào `main`.
- Merge commit: `92112667ebb1906d672752267121e582549b9617`.
- Thay đổi đã phát hành: giới hạn deploy tự động chỉ từ `main`, bỏ biến bật Local Preview khỏi build production; giữ `workflow_dispatch`; thêm `.gitignore`; loại `.env.local` khỏi Git nhưng giữ `.env.example`; xóa 6.609 file thuộc `node_modules/` khỏi repository, giữ `package-lock.json`.
- Kiểm tra lại tree trên `main`: không còn `.env.local`, không còn file tracked trong `node_modules/`; `.env.example` và `package-lock.json` vẫn tồn tại; `CNAME` giữ nguyên `baotri.vieclamhp247.com`.
- Workflow sau merge: GitHub Pages run #297 (`45338121932`) **PASS**, gồm build, bảo toàn CNAME, upload Pages artifact và deploy; Build and test run #711 (`45338121991`) **PASS**, gồm npm ci, unit tests và build.
- Workflow Pages hiện chỉ tự deploy khi có push lên `main`; nhánh thử nghiệm không tự phát hành lên website chính thức.
- Giữ nguyên tên miền/DNS; không sửa Vercel, không chạy migration, không thay đổi dữ liệu hoặc cấu hình Supabase.
- Giới hạn xác minh: GitHub xác nhận deploy thành công, nhưng phiên kiểm tra này không phân giải được DNS của domain để tự kiểm tra HTTP trực tiếp. Cần người dùng mở website trên trình duyệt để xác nhận giao diện thực tế.


### Khắc phục lỗi Supabase Invalid API key trên GitHub Pages (24/11/2026)

- Người dùng phản ánh sau khi phát hành, giao diện báo `Không đọc được tổ chức/tư cách thành viên: Invalid API key`.
- Đã kiểm tra cấu hình của project Supabase chính thức `BAOTRI Mini New` (ID `dskeaiyvldiwlsfqkboq`): project ACTIVE_HEALTHY; URL khớp; publishable key dạng `sb_publishable_` đang active; legacy anon key cũng đang active và thuộc đúng project.
- Workflow production trước đó đã nhúng publishable key đúng theo kết quả API của Supabase. Do lỗi vẫn xuất hiện ở runtime, thay bằng legacy anon key đang active (khóa public tương thích ngược của chính project này) để loại trừ khác biệt tương thích giữa API gateway và publishable key.
- Đồng bộ `.env.example` với cấu hình key mới; giữ nguyên tên biến ứng dụng đang đọc để không làm thay đổi luồng khởi tạo Supabase.
- Thêm bước kiểm tra build: xác nhận URL và key Supabase thực sự được nhúng trong các asset đã build; không in giá trị key ra log.
- Chưa thay đổi database, migration, RLS, Auth users, dữ liệu tổ chức, Storage hoặc project Supabase.
- Thay đổi đang nằm trên nhánh `fix/supabase-api-key-compatibility`; cần CI PASS và review trước khi merge/deploy. Chưa khẳng định lỗi runtime đã hết cho đến khi bản sửa được phát hành và đăng nhập/tải membership được kiểm tra thực tế.



## Tích hợp phân hệ Kho vật tư từ dự án cũ (24/11/2026)

### Đối chiếu repository
- Repo tham khảo chỉ đọc: `Vodanhhp/DuAn_BaoTRi`.
- Repo triển khai: `Vodanhhp/BaoTri_Mini`.
- Tạo branch `feat/inventory-management-foundation` từ `main` tại commit `5446a4bce29614940d3921be2783cd7139b46849`.
- Không sửa repo cũ; không trộn source, migration hoặc Supabase project giữa hai dự án.

### Kết quả đọc nghiệp vụ cũ
- Đã đọc README, `src/db.ts`, các handler kho trong `src/App.tsx`, tài liệu `BAOTRI_TIENDO_VA_QUYETDINH.md` và các tài liệu thiết kế Inventory RPC.
- Chốt kế thừa các trường vật tư: mã người dùng nhập, tên, nhóm, đơn vị, mã phụ tùng, kích cỡ, số lượng tồn, tồn tối thiểu, vị trí, nhà cung cấp, đơn giá.
- Nhập/Xuất phải cập nhật số dư và movement lịch sử cùng transaction; không cho xuất vượt tồn.
- Tồn đầu kỳ > 0 tạo movement Nhập/Tồn đầu kỳ cùng transaction tạo vật tư; tồn đầu kỳ = 0 không tạo movement.
- Điều chỉnh là nhập số lượng thực tế sau kiểm kê; server tự tính delta; delta = 0 trả no_change và không tạo movement.
- Admin/Technician có quyền tạo/sửa và thao tác kho; Viewer chỉ xem; xóa vật tư Admin-only.
- Movement là lịch sử append-only; có thể liên kết Asset; không hard-delete lịch sử.
- Mã vật tư không dùng Smart Equipment ID; không tự cấp lại hoặc đổi mã vật tư cũ.

### Đối chiếu dự án mới
- `src/db.ts` hiện chỉ có Asset và các bảng liên quan; chưa có InventoryItem/InventoryMovement.
- `src/App.tsx` hiện chưa có mục điều hướng hoặc UI Kho vật tư.
- Permission catalog của dự án mới đã có `inventory.view/create/update/adjust/delete`; không cần tạo permission trùng. Cần tiếp tục xác minh role seed và server enforcement trong Phase 0.
- Supabase project đích vẫn là `BAOTRI Mini New` (`dskeaiyvldiwlsfqkboq`). Không dùng Supabase Test/cũ làm đích cho repo mới.

### Tài liệu và giới hạn hiện tại
- Đã tạo `docs/INVENTORY_MODULE_DESIGN.md` trên branch này, commit `d7d7c7dffae7938557c8afe3ece2241eb86f599c`.
- Tài liệu xác định kiến trúc Local-first, Local domain model, Cloud RPC/receipt/change-feed, UI, phân quyền và các phase kiểm thử.
- Thiết kế RPC trong repo cũ là tài liệu/draft, không phải migration đã triển khai; tuyệt đối không copy/chạy trực tiếp trên project New.
- Chưa sửa source code UI/DB, chưa tạo migration, chưa chạy test, chưa ghi dữ liệu Supabase Test/New, chưa thay đổi Auth/RLS/Storage/Edge Functions hoặc production.
- Bước tiếp theo: hoàn tất Phase 0 read-only trên schema/migration/source hiện hành của project New; sau đó mới triển khai Local domain + UI và Cloud vertical slice theo contract riêng của project New.
- Việc merge PR, apply migration lên Supabase hoặc phát hành production vẫn là các cổng riêng cần phê duyệt.

### Xác nhận sửa lỗi đăng nhập Production (24/11/2026)
- PR #42 đã được người dùng phê duyệt, squash-merge vào `main`, merge commit `5446a4bce29614940d3921be2783cd7139b46849`.
- GitHub Pages deployment và Build/Unit Test đều PASS.
- Người dùng đã xác nhận trực tiếp: đăng nhập Production hoạt động trở lại sau triển khai.



## Kho vật tư — Phase 0 và Local foundation (24/11/2026)

### Phase 0 read-only trên Supabase New
- Đã xác minh project ref `dskeaiyvldiwlsfqkboq`, ACTIVE_HEALTHY, PostgreSQL 17.12.
- Migration history trong DB khớp source đến `20261124042230_move_import_receipt_verifier_private`.
- 5 permission `inventory.*` đã tồn tại. Trên 4 organization hiện có: Admin đủ quyền; Technician view/create/update/adjust; Viewer chỉ view. Không thêm permission trùng.
- Database chưa có Inventory tables hoặc Inventory RPC. Asset Change Feed chỉ dành cho Asset; không tái sử dụng trực tiếp.
- Chỉ truy vấn đọc; không thay đổi DB, RLS, Auth, Storage hoặc dữ liệu.

### Local foundation đã code trên branch `feat/inventory-management-foundation`
- Dexie v10 thêm stores: `inventoryItems`, `inventoryMovements`, `inventoryMutations`, `inventoryCloudLinks`, `inventorySyncCursors`; giữ nguyên database name và các store/version Asset hiện có.
- Thêm `src/lib/inventory.ts`: tạo vật tư + tồn đầu kỳ nguyên tử, cập nhật metadata, nhập, xuất, điều chỉnh theo số kiểm kê, lưu trữ Admin.
- Mã vật tư chuẩn hóa và kiểm tra trùng theo organization; metadata form/service không cho sửa quantity.
- Movement lưu số lượng, delta có dấu, tồn trước/sau, lý do, người thực hiện, mutation ID; không cho xuất âm; kiểm kê không chênh lệch không tạo movement.
- Thêm `src/InventoryPanel.tsx` và điều hướng Kho vật tư theo `inventory.view`; Admin/KTV/Viewer được giới hạn theo các permission hiện có.
- UI ghi rõ kho mới chỉ lưu Local; chưa bật Cloud sync. Chưa có migration Cloud.

### Files
- `src/db.ts`, `src/lib/inventory.ts`, `src/InventoryPanel.tsx`, `src/App.tsx`, `src/style.css`, `scripts/inventoryLocalDomain.test.mjs`.
- Cập nhật `docs/INVENTORY_MODULE_DESIGN.md`.

### Chưa hoàn tất
- Chưa chạy GitHub CI trên branch; cần Draft PR để workflow Build/Unit Test chạy.
- Chưa test giao diện thực tế trên trình duyệt.
- Chưa xây Cloud SQL/RPC/change feed/worker.
- Không apply migration, không sửa Supabase New/Test, không merge hoặc deploy.

### Tiếp theo
- Mở Draft PR để CI chạy; xử lý lỗi build/test nếu có.
- Hoàn tất kiểm tra Local UI và permission.
- Sau đó thiết kế Cloud inventory schema/RPC/feed riêng cho project New, xin phê duyệt trước mọi thao tác apply migration.



### Cập nhật CI Kho vật tư (24/11/2026)
- Draft PR #43: https://github.com/Vodanhhp/BaoTri_Mini/pull/43.
- Build and test run #717 trên commit `4d956af20f0740a1aed2446cbd49bf2943aa6d62`: 123/123 test PASS, 0 fail; Vite production build PASS.
- Validate BAOTRI Mini run #374 cùng commit: `npm ci` và `npm run build` PASS.
- Bổ sung điều kiện an toàn: chỉ được lưu trữ vật tư khi tồn Local bằng 0; phải xử lý số tồn bằng giao dịch kho trước.
- Run #715 trước đó có một assertion test false-positive vì regex khớp `min_quantity`; đã thu hẹp regex và chạy lại thành công. Không phải lỗi sản phẩm.
- Chỉ xác nhận CI/build; chưa xác nhận browser runtime/E2E.



## Kho vật tư — Cloud client foundation (24/11/2026)

- Thêm `src/lib/inventoryCloud.ts`: client RPC create/update/movement/archive và Incremental Pull.
- Queue mutation theo từng vật tư, thứ tự Local tạo; mỗi RPC dùng timestamp mới nhất từ `InventoryCloudLink.cloudUpdatedAt`, không dùng timestamp cũ được lưu cùng mutation khi offline.
- Mutation conflict chặn các mutation sau của cùng vật tư; pull kiểm tra organization, event type, sequence, page cursor; không ghi đè Local còn pending và lưu `conflictSnapshot`.
- Movement đồng bộ theo ID ổn định, append-only; mutation UUID giữ nguyên khi retry timeout.
- Local inventory writes gọi `requestSync()`; App dùng chung scheduler hiện tại, hỗ trợ quyền `inventory.view` độc lập với `assets.view`; InventoryPanel refresh khi có event pull.
- Đã thêm `InventoryCloudLink.conflictSnapshot` và test contract `scripts/inventoryCloudContract.test.mjs`.
- **Feature gate `INVENTORY_CLOUD_SYNC_ENABLED = false`**: client Cloud chưa được phép chạy vì chưa có SQL migration được review/apply. Giao diện vẫn ghi rõ kho chỉ lưu Local.
- Chưa tạo migration file: workspace hiện không có checkout repo/Supabase CLI executable; không tự đặt tên migration. Cần tạo bằng `supabase migration new` trong checkout đúng repo rồi mới đưa SQL vào.
- Không chạy SQL, không apply migration, không sửa dữ liệu Supabase New/Test/Production.
- CI trên commit `5f0605e6a1285cba75d55236f90e838d1ac50aef`: 129/129 tests PASS, Vite build PASS, Validate PASS. Commit mới hơn có feature gate đang chờ CI xác nhận.
- Chưa có browser runtime/E2E PC-Mobile.



### Queue order hardening
- Thêm `InventoryMutation.localSequence`, tăng tuần tự theo từng vật tư trong Dexie transaction.
- Cloud worker sort theo `localSequence` trước, `createdAt` chỉ làm fallback; tránh sai thứ tự khi nhiều giao dịch cùng millisecond.
- Đây là sequence Local; sequence feed Cloud vẫn do server quản lý.



### Cloud SQL draft (24/11/2026)
- Tạo bản nháp SQL tại `docs/drafts/INVENTORY_CLOUD_MIGRATION_DRAFT.sql`, ngoài `supabase/migrations`.
- Có bảng item/movement, mutation receipt, audit append-only, feed sequence/event, RLS, revoke quyền truy cập bảng trực tiếp; private SECURITY DEFINER implementations và public SECURITY INVOKER wrappers.
- RPC contract khớp `src/lib/inventoryCloud.ts`; server tự chuẩn hóa mã, xác định actor, tính tồn và sequence.
- Local + Cloud thống nhất tối đa 6 chữ số thập phân; Local từ chối giá trị sẽ bị Cloud làm tròn.
- Đã đọc định nghĩa helper `private.has_org_permission` và `private.has_org_role` trên Supabase New bằng truy vấn read-only. Quyền role xác nhận: Admin đủ 5 quyền, Technician view/create/update/adjust, Viewer chỉ view.
- SQL hiện chỉ là draft; chưa được PostgreSQL 17 validate, chưa đưa vào `supabase/migrations`, chưa chạy hoặc apply lên bất kỳ Supabase project nào.
- Trước khi thành migration: review SQL, kiểm tra cú pháp bằng PostgreSQL 17 local, tạo tên migration bằng `supabase migration new` trong checkout đúng repo.



### Latest verification — Local + dormant Cloud client (24/11/2026)
- Sửa đúng giao dịch Tồn đầu kỳ: tồn trước = 0, tồn sau = số tồn đầu kỳ.
- Bổ sung `InventoryMutation.localSequence` theo từng vật tư, bảo đảm đúng thứ tự kể cả khi nhiều thao tác cùng millisecond.
- Giới hạn số lượng/tồn tối thiểu/đơn giá tối đa 6 chữ số thập phân; chuẩn hóa phép cộng/trừ để tránh lỗi floating-point tạo giao dịch kiểm kê giả.
- SQL draft cũng từ chối giá trị quá 6 chữ số; server vẫn là nguồn xác thực cuối cùng.
- Source commit đã xác minh: `8db7a157876952fea9da066b22684be3e3abbba6`.
- Build & Test run `45352426608`: 132/132 test PASS, 0 fail; TypeScript/Vite build PASS.
- Validate run `45352426021`: PASS.
- Chưa validate SQL draft trên PostgreSQL, chưa browser runtime/E2E.
- Feature gate Cloud vẫn OFF; không thay đổi Supabase, không apply migration, không merge/deploy.



### CI checkpoint mới nhất (24/11/2026)
- Branch head: `e12dbc70f668a32e80a0a3bb93212855c1cc7307`.
- Build & Test run `45352665344`: 132/132 test PASS, 0 fail; TypeScript/Vite build PASS.
- Validate run `45352665333`: PASS.
- Test SQL draft kiểm tra khai báo RPC, RLS, SECURITY INVOKER, idempotency, precision 6 số và constraint ledger. Đây là test contract/static, không chứng minh SQL syntax/runtime.
- SQL vẫn cần được validate bằng PostgreSQL 17 local trước khi chuyển thành migration.


## Điều chỉnh biểu mẫu vật tư và trang tổng quan chung (24/11/2026)

### Mục tiêu và phạm vi
- Làm gọn thao tác thêm vật tư: mã nội bộ tự sinh VT-001, VT-002…; người dùng không nhập mã quản lý.
- Giữ mã phụ tùng, tên, nhóm, đơn vị, kích cỡ/thông số và tồn tối thiểu ở phần chính; vị trí, nhà cung cấp, đơn giá chuyển vào phần thông tin bổ sung.
- Không nhập tồn đầu kỳ trong biểu mẫu mới; tồn chỉ thay đổi qua Nhập, Xuất hoặc Kiểm kê.
- Cho phép bổ sung nhóm vật tư riêng theo tổ chức, đồng thời giữ danh mục nhóm chuẩn hiện có.
- Trang Tổng quan hiển thị chung số liệu thiết bị + vật tư; dành khu vực tích hợp Checklist/công việc bảo trì trong giai đoạn sau.

### Thay đổi trên branch feat/inventory-codes-groups-overview
- src/db.ts: Dexie v11 thêm bảng inventoryGroups có phạm vi organization; không thay database name, không xóa hoặc đổi dữ liệu hiện có.
- src/lib/inventory.ts: sinh mã vật tư tuần tự theo số VT lớn nhất đã có trong tổ chức; không tái sử dụng mã cũ; mã tự sinh không được thay đổi khi sửa metadata. Thêm API tạo/liệt kê nhóm tùy chỉnh và kiểm tra trùng tên không phân biệt hoa thường.
- src/InventoryPanel.tsx: bỏ trường nhập mã và tồn đầu kỳ khỏi form; nhóm có lựa chọn thêm nhóm mới; trường ít dùng chuyển vào phần thông tin bổ sung.
- src/App.tsx: Trang Tổng quan là trang vào mặc định, tổng hợp thống kê thiết bị và vật tư; có vùng chờ Checklist/công việc bảo trì. Thống kê kho tự làm mới sau thao tác Local.
- src/style.css: bổ sung style responsive cho dashboard và form rút gọn.
- Tests: scripts/inventoryLocalDomain.test.mjs, scripts/inventoryOverviewUi.test.mjs.

### Ranh giới và giới hạn
- Kho vật tư vẫn Local-only; mã VT và nhóm tùy chỉnh được tạo trên từng trình duyệt/thiết bị. Cloud sync vẫn tắt; không khẳng định dữ liệu PC/Mobile đã dùng chung.
- Danh mục nhóm chuẩn hiện giữ nguyên 13 nhóm trong form hiện tại. Tài liệu Plan/Template của BAOTRI mới mô tả từ điển theo ngành/quy mô/doanh nghiệp, nhưng chưa có hợp đồng dữ liệu inventory-group theo từng Plan trong source hiện hành; vì vậy chưa tự suy diễn quota hoặc ẩn/hiện nhóm theo Plan. Phần này cần được nối với inventory dictionary trong Plan khi có cấu hình chính thức.
- Không thay đổi Supabase, migration, RLS, Auth, Storage, Vercel hoặc Production trong đợt này.
- Cần CI Build/Test PASS và kiểm tra giao diện thực tế PC/mobile trước khi merge/deploy. PR sẽ để riêng, không tự merge.


## Tối ưu giao diện Kho vật tư trên mobile — đang triển khai (24/11/2026)

- Nhánh riêng: `feat/inventory-mobile-cards`; không sửa trực tiếp `main`.
- Chuyển danh mục vật tư và lịch sử giao dịch sang dạng thẻ ở màn hình hẹp; bảng hiện tại vẫn giữ nguyên trên desktop.
- Thẻ vật tư ưu tiên mã/tên, trạng thái, nhóm/vị trí, tồn hiện tại/tồn tối thiểu và các thao tác theo đúng permission hiện có.
- Thẻ lịch sử ưu tiên ngày, mã/tên vật tư, loại giao dịch, số lượng, tồn trước/sau, lý do và người thực hiện.
- Tối ưu bộ lọc, nhóm nút thao tác, thẻ thống kê, nhóm vật tư tùy chỉnh và kích thước/cuộn modal trên mobile.
- Không thay đổi nghiệp vụ tồn kho, Local/Cloud sync, schema, quyền hoặc dữ liệu. Không thay đổi Supabase và không triển khai Production trong bước này.
- Cần chạy CI Build/Test; chưa xác nhận kiểm thử trực quan trên thiết bị thật. PR sẽ để người dùng kiểm tra; không tự merge.


## 24/11/2026 — Chuẩn hóa giao diện toàn ứng dụng (đang review)

- Người dùng phản ánh giao diện PC/mobile còn thiếu đồng bộ: nút và ô nhập không đều kích thước, bảng dài và có khoảng trắng dư.
- Đã rà soát quy chuẩn cũ tại `docs/UI_TABLE_STANDARD.md`. Quy chuẩn trước đó có các điểm chưa phù hợp với yêu cầu mới: nút thao tác nhỏ 30px, bảng phổ thông mặc định min-width 620px, nhiều CSS module tự ghi đè kích thước.
- Đã bổ sung lớp quy chuẩn dùng chung ở cuối `src/style.css`:
  - Nút thao tác 40px; nút biểu tượng 40×40px.
  - Input/select một dòng 40px; textarea tối thiểu 96px; checkbox/radio có kích thước riêng.
  - Hệ khoảng cách 4/8/12/16/24px.
  - Panel, form, modal và thống kê dùng mật độ/padding thống nhất; PC/mobile chỉ thay đổi bố cục.
  - Bảng tiêu chuẩn mặc định co theo vùng chứa, table-layout fixed, cell padding 8×10px; chỉ bảng nhiều cột có min-width riêng.
  - Giữ cỡ chữ dữ liệu 12px, thông tin phụ 11px; mobile dùng input 16px để tránh tự zoom khi focus.
- Cập nhật `docs/UI_TABLE_STANDARD.md` thành quy chuẩn giao diện chung toàn ứng dụng, không còn chỉ là quy chuẩn bảng.
- Thêm `scripts/uiConsistency.test.mjs` để khóa các quy tắc kích thước và mật độ cơ bản.
- Phạm vi chỉ là trình bày giao diện; không thay đổi nghiệp vụ, phân quyền, Local data, Cloud sync, Supabase, migrations hoặc Production.
- Các thay đổi đang nằm trên nhánh `feat/inventory-mobile-cards` / PR #45; chưa merge, chưa deploy.
- Cần chạy CI/build/unit test và kiểm tra trực quan trên desktop/tablet/mobile trước khi kết luận đạt. Chưa có xác nhận kiểm thử trên thiết bị thật.


## 24/11/2026 — Tinh gọn Quản trị tổ chức / Quản lý tài khoản

- Người dùng phản ánh khu vực quản lý thành viên có khoảng trắng lớn, danh sách tài khoản khó nhìn/không hiển thị hết rõ ràng.
- Nguyên nhân trong CSS cũ: `.member-list-wrap` có `max-height` 230–350px và `overflow:auto`, tạo vùng cuộn lồng bên trong modal; nhiều breakpoint ghi đè chiều cao danh sách, kích thước nút và form.
- Đã chỉnh `src/OrganizationMembersPanel.tsx`: thêm tiêu đề “Danh sách thành viên” và bộ đếm tổng số/đang lọc để nhìn rõ danh sách đã được nạp.
- Đã bổ sung lớp CSS cuối file để:
  - Bỏ giới hạn chiều cao và cuộn lồng của danh sách; modal là vùng cuộn chính, hiển thị đầy đủ các thành viên.
  - Thu gọn sáu thẻ thống kê thành lưới 3 cột trên PC, 2 cột trên mobile; cân bằng kích thước và khoảng cách.
  - Cân lại cột thông tin tài khoản, vai trò/trạng thái và nhóm nút; nút thao tác cao 40px đồng bộ.
  - Form mời tài khoản dùng các cột rõ ràng trên PC và một cột trên mobile; input/select cao 40px.
  - Giảm padding/khoảng trống dư ở header, toolbar, danh sách, phần mời và ghi chú.
- Thêm `scripts/organizationMembersUi.test.mjs` để kiểm tra không tái xuất hiện cuộn lồng/giới hạn chiều cao và kích thước không đồng bộ.
- Chỉ thay đổi trình bày; không thay đổi Edge Functions, Auth, quyền, dữ liệu thành viên hoặc Supabase.
- Đang nằm trên PR #45, chưa merge và chưa deploy. Cần CI và kiểm tra trực quan sau khi cập nhật.


## 24/11/2026 — Tinh chỉnh tổng thể giao diện Kho vật tư (nhánh review)

- Nhánh: `feat/inventory-compact-layout`, tách từ `main` sau commit merge PR #45.
- Thay phần banner lớn bằng tiêu đề trang gọn, mô tả ngắn và nhãn trạng thái lưu Local / Cloud chưa bật.
- Thu gọn ba thẻ thống kê, đưa về cùng một hàng trên desktop và bố cục 2 + 1 trên mobile.
- Tinh chỉnh khu vực Danh mục vật tư: giảm khoảng cách/padding, gom bộ lọc vào một dải nền nhẹ, làm rõ số lượng kết quả.
- Gom các thao tác Nhập, Xuất, Kiểm kê/Điều chỉnh, Sửa và Lưu trữ vào menu theo từng dòng để bảng không bị dính chữ/nút.
- Giữ các thẻ thao tác trên mobile; lịch sử giao dịch và nội dung nghiệp vụ không đổi.
- Thêm `scripts/inventoryCompactUi.test.mjs` để khóa các hợp đồng giao diện mới.
- Chỉ thay đổi React presentation/CSS/test và tài liệu tiến độ. Không đổi logic tồn kho, quyền, Local data, Cloud sync, Supabase, migrations hoặc Production.
- Chưa merge/deploy; cần CI Build & Test và kiểm tra trực quan desktop/mobile. Chưa có xác nhận kiểm tra trên thiết bị thật.

## 24/11/2026 — Rà soát giao diện Kho vật tư và Quản trị thành viên (nhánh review)
- Nhánh feat/full-ui-polish-inventory-members kế thừa phần tinh chỉnh Kho vật tư ở PR #46; không ghi trực tiếp lên main.
- Quản trị thành viên: loại bỏ chuỗi backslash-n bị chèn giữa tiêu đề danh sách và vùng danh sách; gom thao tác từng thành viên vào menu để tránh dồn nút; điều chỉnh bố cục PC/tablet/mobile.
- Giữ nguyên giới hạn nền tảng PC của màn hình quản trị thành viên; không đổi endpoint, Auth, quyền, dữ liệu hoặc quy tắc bảo vệ Admin/tài khoản đang đăng nhập.
- Kho vật tư: kế thừa tiêu đề gọn, thẻ thống kê, bộ lọc và menu thao tác theo PR #46; giữ nguyên nghiệp vụ nhập/xuất/điều chỉnh, lịch sử append-only, nhóm vật tư và Local-first.
- Bổ sung regression tests cho markup danh sách thành viên và menu thao tác responsive.
- Chỉ thay đổi giao diện, CSS, test và tài liệu. Không thay đổi Supabase, migrations, Edge Functions, dữ liệu Local/Cloud hoặc Production.
- Chưa merge/deploy; cần CI và kiểm tra trực quan ở PC/tablet/mobile. Chưa có browser/device visual test trong phiên này.


### 24/11/2026 — Thu gọn danh sách quản trị thành viên (PR #46)
- Thu hẹp cột danh tính, vai trò/trạng thái và cột thao tác; giảm chiều cao từng dòng, padding và khoảng cách.
- Avatar, tên/email/ngày tham gia và nhãn vai trò/trạng thái giảm nhẹ kích thước nhưng vẫn giữ đủ thông tin.
- Nút thao tác chuyển thành nút biểu tượng ba chấm nhỏ, có nhãn hỗ trợ truy cập; các lựa chọn vẫn nằm trong menu, không đổi chức năng.
- Màn hình hẹp tiếp tục xếp thông tin theo hai hàng; menu thao tác vẫn mở được mà không làm tràn dòng.
- Bổ sung regression test cho tỷ lệ cột, nút ba chấm và bố cục mobile.
- Chỉ thay đổi CSS/test/tài liệu; không đổi logic, Auth, phân quyền, dữ liệu, Supabase hoặc Production. Chưa kiểm tra trực quan trên trình duyệt.


### 24/11/2026 — Thu gọn giao diện Thuê bao doanh nghiệp (PR #46)
- Thu gọn modal Gói dịch vụ: giảm chiều rộng tối đa, padding, khoảng cách giữa các khối và chiều cao vùng nhập ghi chú.
- Thu gọn khu vực yêu cầu Reset: giảm khoảng cách đầu mục, tiêu đề và phần mô tả; giữ nguyên cảnh báo, checkbox xác nhận và nút gửi.
- Hai bảng Lịch sử yêu cầu Plan và Lịch sử yêu cầu Reset chuyển sang bố cục fixed theo chiều rộng modal, giảm padding ô và cỡ chữ phụ; bỏ min-width lớn gây cuộn ngang không cần thiết.
- Bảng Reset ưu tiên cột Lý do/phản hồi; cột số Cloud/Local căn giữa và gọn hơn. Màn hình nhỏ vẫn giữ đủ cột trong vùng hiển thị.
- Bổ sung regression tests cho CSS bố cục và xác nhận các hành động submit/cảnh báo vẫn hiện diện.
- Chỉ thay đổi React markup class, CSS, test và tài liệu; không thay đổi API, luồng duyệt Plan/Reset, dữ liệu, Auth, quyền, Supabase hoặc Production. Chưa kiểm tra trực quan trên trình duyệt.


### 24/11/2026 — Sửa lớp hiển thị menu Kho vật tư và chuẩn hóa nút đóng
- Khung bảng vật tư không còn cắt menu Thao tác; dòng đang mở menu được nâng lớp hiển thị, menu nổi phía trên nội dung bảng.
- Bỏ min-width cưỡng ép 850px của bảng vật tư để khung không bị kéo rộng chỉ vì cột thao tác; giữ nguyên dữ liệu và các hành động theo quyền.
- Đồng bộ nút X của các modal và hộp thoại thao tác về 36×36px, căn giữa và giữ kích thước ổn định trên PC/mobile. Nút đóng lightbox ảnh toàn màn hình giữ kiểu riêng.
- Bổ sung regression tests kiểm tra menu không bị khung bảng che và kích thước nút đóng.
- Chỉ sửa CSS, test và tài liệu; không thay đổi nghiệp vụ, phân quyền, dữ liệu, Auth, Supabase, Cloud sync hoặc Production. Chưa có kiểm tra trực quan trên trình duyệt/thiết bị thật.


#### Điều chỉnh phạm vi menu Kho vật tư và kích thước ký tự X — 24/11/2026
- Đối chiếu repo cũ `Vodanhhp/DuAn_BaoTRi`: bảng Kho vật tư trước đây dùng các nút Nhập/Xuất/Sửa trong từng dòng, không có menu xổ nổi; đây là căn cứ để giữ hiệu ứng menu mới trong đúng khu vực danh mục vật tư.
- Thu hẹp `overflow: visible` vào đúng khung danh mục vật tư và chỉ khi menu đang mở; bỏ nâng z-index toàn bộ dòng/cell để không đè các bảng khác.
- Chuẩn hóa cả khung nút đóng 36×36px, ký tự `×` 22px và biểu tượng SVG 18×18px; không áp dụng lên nút icon ở khu vực khác.
- Cập nhật regression tests để khóa phạm vi CSS và kiểm tra đồng nhất kích thước phần hiển thị X.
- Chỉ thay đổi CSS, test và tài liệu; không thay đổi nghiệp vụ, phân quyền, dữ liệu, Auth, Supabase, Cloud sync hoặc Production. CI cần chạy lại; chưa có kiểm tra trực quan trên trình duyệt/thiết bị thật.


### 24/11/2026 — Cân chỉnh riêng bảng Danh mục vật tư
- Gắn định danh riêng cho panel và wrapper của bảng Danh mục vật tư; phạm vi menu Thao tác chỉ áp dụng trong bảng này, không ảnh hưởng bảng Lịch sử giao dịch hoặc bảng ở phân hệ khác.
- Khai báo tỷ lệ cố định cho đủ 7 cột; thống nhất padding, chiều cao hàng, căn giữa dọc và cách ngắt dòng ở mã/tên vật tư.
- Nút mở menu Thao tác chiếm hết bề rộng cột và có chiều cao thống nhất; bảng có chiều rộng tối thiểu riêng để tránh ép méo cột ở viewport hẹp.
- Thêm regression test cho colgroup, tỷ lệ cột và phạm vi menu.
- Chỉ thay đổi JSX trình bày, CSS, test và tài liệu; không thay đổi logic kho, quyền, dữ liệu Local/Cloud, Supabase hoặc cấu hình đồng bộ. Chưa kiểm tra trực quan trên trình duyệt/thiết bị thật.


### 24/11/2026 — Thu gọn lịch sử giao dịch và sửa nút menu PC
- Bảng Lịch sử giao dịch kho có colgroup 8 cột, tỷ lệ riêng, table-layout cố định, bỏ min-width 850px kế thừa từ bảng rộng và giảm padding/line-height theo phong cách bảng gọn của dự án cũ.
- Nút hamburger trên header chỉ hiện ở mobile; thêm quy tắc desktop có độ ưu tiên đủ cao để không bị CSS icon-button chung ghi đè.
- Thêm regression tests cho bảng lịch sử và nút hamburger desktop.
- Chỉ thay đổi trình bày; giữ nguyên dữ liệu và nguyên tắc append-only, không sửa/xóa giao dịch; không thay đổi Supabase, Auth, RLS, Cloud sync hay nghiệp vụ kho.
- Chưa thực hiện visual QA trên trình duyệt/thiết bị thật.


### 24/11/2026 — Bổ sung xuất báo cáo Excel cho thiết bị và kho vật tư
- Tái sử dụng mẫu ExcelJS từ `Vodanhhp/DuAn_BaoTRi`: tiêu đề báo cáo, ngày xuất, tổng bản ghi, hàng tiêu đề định dạng, STT, zebra rows, bộ lọc, cố định phần đầu, in A4 ngang và footer số trang.
- Kho vật tư xuất danh sách đang hiển thị theo bộ lọc, gồm tồn, tồn tối thiểu, tình trạng, đơn giá và giá trị tồn; vật tư lưu trữ được xuất khi bật chế độ xem lưu trữ.
- Thiết bị xuất danh sách đang hiển thị theo bộ lọc, gồm mã, thông tin kỹ thuật, vị trí, trạng thái, lưu kho và xóa mềm; không đưa ảnh vào tệp.
- Nút xuất chỉ dành cho Admin/KTV hoặc Local Preview; Viewer không có nút xuất theo quy tắc dự án cũ. Chỉ đọc dữ liệu Local; không đổi dữ liệu, Supabase hay Cloud sync.
- Thêm ExcelJS 4.4.0 và dependency graph từ lockfile dự án cũ; có regression tests.
- Chờ CI/build và kiểm tra thực tế tệp Excel sau triển khai.


## Rà soát phát hành + favicon (24/11/2026)
- Đối chiếu dự án cũ `Vodanhhp/DuAn_BaoTRi`: sao chép nguyên bản `public/icon-247.svg` sang repo mới `public/icon-247.svg`; thêm `rel="icon"` trong `index.html`. Không chỉnh sửa repo cũ.
- Commit favicon: `7e67ed9efaa1bda9499012101ad9d14a458997ab`; commit gắn favicon: `d9ba64a154cb9648bc0783792f5a02b293f72e6e`.
- CI run #823: Unit tests và TypeScript/Vite build đều SUCCESS. GitHub Pages deploy run #330: build, xác minh cấu hình Supabase, giữ CNAME và deploy đều SUCCESS tại commit `d9ba64a154cb9648bc0783792f5a02b293f72e6e`.
- Rà soát tĩnh: xác nhận role Viewer không được cấp quyền mutation thiết bị; Admin-only soft delete; trạng thái thiết bị có quyền Admin/KTV; kho vật tư Cloud vẫn bị khóa bằng `INVENTORY_CLOUD_SYNC_ENABLED=false`; các workflow CI và Pages tách biệt, CI chạy unit tests trước build.
- Rủi ro cần xử lý riêng trước khi mở rộng quản trị nền tảng: email định danh Super Admin đang hard-code trong frontend và Edge Functions trong repo công khai. Các Edge Functions hiện cũng tự xác thực email đã xác minh và một luồng quản trị yêu cầu xác thực lại mật khẩu; tuy vậy email vẫn bị lộ trong mã nguồn. Đề xuất chuyển định danh này sang Supabase Function Secret/config, sau đó deploy và kiểm tra quyền lại. Chưa thay đổi vì đây là thay đổi backend/secret cần phê duyệt riêng.
- Chưa thực hiện kiểm thử trình duyệt end-to-end, thiết bị thật, invitation email hoặc thao tác trên Supabase Production; CI xanh không thay thế các kiểm thử này.
- Ghi chú cấu hình: workflow Pages hiện hành là `.github/workflows/pages.yml`; các ghi chú cũ trong phần TIENDO có nhắc `deploy-pages.yml` là lịch sử, không phải workflow đang chạy.


## 24/11/2026 — Chuyển định danh Super Admin sang Supabase Function Secret

- Người dùng đã đồng ý thực hiện chuyển định danh và rà soát.
- Rà soát toàn bộ 10 Edge Function trong repo: tìm thấy email hard-code trong 5 endpoint quản trị nền tảng; thêm một hằng số email không còn được sử dụng trong `manage-organization-members`. Không phát hiện thêm endpoint khác dùng email đó để cấp quyền.
- Rà soát thêm các vị trí frontend, test và tài liệu liên quan; đã loại email cụ thể khỏi cây mã hiện tại và các ghi chú TIENDO cũ. Các commit lịch sử trước đó vẫn có thể chứa email; chưa viết lại Git history để tránh ảnh hưởng các nhánh/PR đang mở.
- Frontend `src/App.tsx` trước đây tự so sánh email công khai để mở màn hình Super Admin. Thay bằng lời gọi endpoint `platform-check-access`; endpoint xác minh JWT và email đã xác nhận ở phía máy chủ.
- Năm Edge Functions quản trị đọc `PLATFORM_OWNER_EMAIL` từ môi trường máy chủ, chuẩn hóa chữ thường và từ chối đóng nếu secret chưa được cấu hình. Luồng xác thực lại mật khẩu của các thao tác nhạy cảm được giữ nguyên.
- Xóa hằng số email không dùng trong `manage-organization-members`; không thay đổi quyền thành viên tổ chức.
- Bổ sung regression test để khóa việc không hard-code email, xác thực token/email xác nhận và giữ xác thực lại mật khẩu cho các thao tác phá hủy/duyệt.
- Phạm vi thay đổi chỉ gồm frontend access gate, Edge Function source, regression test và tài liệu. Không sửa schema, migration, RLS, Auth user, dữ liệu, Storage hoặc bật Cloud sync.
- Nhánh thực hiện: `security/superadmin-secret-identity`. Chưa merge, chưa deploy frontend hoặc Edge Functions.
- Chưa thể cấu hình secret từ công cụ kết nối hiện có. Bước cần hoàn tất trên Supabase Dashboard: thêm Edge Function Secret `PLATFORM_OWNER_EMAIL` với email tài khoản Super Admin hiện tại. Không gửi giá trị secret trong chat hoặc commit vào repo.
- Sau khi secret được lưu, cần deploy các Edge Functions đã thay đổi (`platform-check-access`, `platform-get-overview`, `platform-create-customer`, `platform-manage-organization`, `platform-manage-plan-requests`, `platform-manage-asset-reset-requests`) và chạy kiểm thử quyền Super Admin/tài khoản thường. Chỉ hoàn tất triển khai sau khi secret đã được xác nhận.


### Bổ sung sau khi người dùng xác nhận đã lưu Secret — triển khai Production

- Người dùng xác nhận đã lưu `PLATFORM_OWNER_EMAIL` trong Edge Function Secrets của dự án BAOTRI Mini New. Giá trị Secret không được đọc hoặc hiển thị qua công cụ; không yêu cầu người dùng gửi lại.
- Theo tài liệu Supabase, secret mới có hiệu lực ngay; đã triển khai các function dùng biến môi trường đó.
- Deploy thành công trên project `dskeaiyvldiwlsfqkboq`, tất cả giữ `verify_jwt=true`:
  - `platform-check-access` v1 (mới)
  - `platform-get-overview` v6
  - `platform-create-customer` v5
  - `platform-manage-organization` v4
  - `platform-manage-plan-requests` v7
  - `platform-manage-asset-reset-requests` v5
  - `manage-organization-members` v8 (chỉ loại bỏ hằng số email cũ không dùng)
- Danh sách Edge Functions xác nhận các function trên đang ACTIVE sau deploy.
- Build & Test và Validate BAOTRI Mini trên commit trước lần cập nhật TIENDO này đều SUCCESS. Cần chạy lại CI cho commit tài liệu cuối cùng trước khi merge PR.
- Chưa thực hiện đăng nhập thực tế bằng trình duyệt; chưa xác minh endpoint bằng JWT người dùng Super Admin và tài khoản thường. Đây là bước kiểm thử sau khi frontend được deploy.

## 24/11/2026 — Đồng bộ thông tin Plan và banner Thiết bị / Kho vật tư (đang review)

- Trang Tổng quan hiển thị Plan hiện tại ngay dưới tên tổ chức; lấy từ Catalog Snapshot của tổ chức, không hardcode Plan A/B.
- Tách phần trình bày Plan/Catalog thành component dùng chung; trang Quản lý thiết bị tiếp tục giữ khung xanh hiện tại và dùng component chung.
- Trang Kho vật tư được bổ sung khung nền xanh cùng phong cách với trang Quản lý thiết bị, gồm tên phân hệ, mô tả, Plan/tên gói, hạn mức thiết bị, số nhóm/loại chuẩn và phiên bản Catalog; giữ nhãn trạng thái lưu Local / Cloud chưa bật.
- Cả hai trang dùng chung trạng thái tải/lỗi/chưa có Catalog, tránh hiển thị nhầm Plan mặc định. Dữ liệu được truyền từ Catalog Snapshot đã tải ở App; không phát sinh truy vấn mới.
- Chỉ thay đổi React presentation, CSS và regression test. Không thay đổi nghiệp vụ kho/thiết bị, quyền, dữ liệu Local/Cloud, Supabase, schema, migration hoặc cấu hình Cloud sync.
- Nhánh `feat/shared-organization-plan-banner`; chưa merge và chưa deploy. Cần chạy CI Build/Test và kiểm tra trực quan desktop/mobile trước khi kết luận hoàn tất.


## Đồng bộ Kho vật tư Local ↔ Cloud — 24/11/2026

- Người dùng đã cho phép thao tác trực tiếp trên Supabase chính thức `BAOTRI Mini New` (project `dskeaiyvldiwlsfqkboq`), không tạo Supabase Development Branch. Đây là môi trường đang phát triển, chưa đưa vào vận hành thực tế.
- Đã áp dụng migration `inventory_local_cloud_sync` (version `20261124125830`) trực tiếp lên project chính thức. Migration tạo:
  - `public.inventory_items`: hồ sơ vật tư theo tổ chức, mã chuẩn hóa duy nhất trong tổ chức.
  - `public.inventory_movements`: giao dịch nhập/xuất/điều chỉnh, chỉ ghi nối tiếp; số tồn được cập nhật cùng giao dịch.
  - `private.inventory_mutation_receipts`: chống áp dụng lặp mutation khi retry.
  - `private.inventory_sync_events`: change feed có sequence tăng dần để các máy Local pull.
  - 5 RPC: `create_inventory_item`, `update_inventory_item_metadata`, `apply_inventory_movement`, `archive_inventory_item`, `list_inventory_sync_changes`.
- Quyền Cloud kiểm tra lại ở server bằng `private.has_org_permission`; RLS cho phép đọc theo `inventory.view`; không cấp quyền ghi trực tiếp vào bảng cho authenticated. RPC kiểm tra quyền create/update/adjust/delete; chỉ Admin được lưu trữ vật tư và thay đổi tồn tối thiểu.
- Đồng bộ dùng Local-first: Local tạo mutation, Cloud xác thực và ghi nhận idempotent; các máy khác nhận event theo cursor. Update/movement/archive dùng `updated_at` kỳ vọng để phát hiện xung đột. Không có thao tác xóa cứng vật tư.
- Đã bật `INVENTORY_CLOUD_SYNC_ENABLED = true` trên nhánh tính năng; thay nhãn giao diện kho thành “Lưu tại thiết bị Local · Tự đồng bộ Cloud khi có mạng”.
- Đã thêm kiểm thử hợp đồng `scripts/inventoryCloudSync.test.mjs` và cập nhật `scripts/inventoryCompactUi.test.mjs`.
- Migration đã được kiểm tra lại sau áp dụng: hai bảng public, hai policy RLS và đủ 5 RPC tồn tại. Chưa chạy thử RPC có JWT người dùng, chưa kiểm thử hai trình duyệt/thiết bị thật; chưa được xem là xác nhận E2E.
- Nhánh mã nguồn: `feat/inventory-local-cloud-sync`. Chưa merge, chưa deploy frontend. Không thay đổi dữ liệu kho hiện có, không bật đồng bộ ở production frontend cho đến khi PR được review/merge và kiểm thử.

- Bổ sung migration hardening `20261124130401_inventory_cloud_sync_hardening.sql` (đã áp dụng trực tiếp, version `20261124130401`): khóa mã vật tư khi sửa metadata, kiểm tra số kiểm kê khớp tồn sau điều chỉnh, và thu hồi quyền gọi trực tiếp helper ghi change-feed.

- Kiểm tra tĩnh hợp đồng mã nguồn/migration: 8/8 điều kiện đạt. GitHub Actions chưa trả workflow run/status cho head commit; do đó chưa xác nhận `npm test` hoặc `npm run build` đã chạy. Không có kiểm thử RPC bằng JWT, browser hoặc thiết bị thật trong bước này.

## Cập nhật sau merge đồng bộ Kho vật tư Local ↔ Cloud — 24/11/2026

- PR #50 `feat: sync inventory Local ↔ Cloud ↔ Local` đã merge vào `main` bằng commit `78ea37777b133a1396a8ff370a2fc0e9d44742af`.
- Trước merge, đã sửa hai regression test cũ: cập nhật kỳ vọng feature flag sang `true`, bổ sung hai migration kho vật tư vào danh sách migration đã áp dụng.
- CI trên head cuối của PR: Unit tests 166/166 đạt; `npm run build` thành công; workflow Validate BAOTRI Mini thành công.
- Sau merge, workflow Build and test thành công; GitHub Pages build xác minh Supabase client configuration và CNAME thành công; job Deploy to GitHub Pages thành công (run `45400460174`).
- Đồng bộ vật tư đã được đưa lên frontend tại `https://baotri.vieclamhp247.com/`. Đây là triển khai bản phát triển; chưa xác nhận luồng đồng bộ thực tế bằng JWT người dùng hoặc hai trình duyệt/thiết bị.
- Chưa thay đổi dữ liệu kho Local hiện có; các bảng Cloud mới được tạo đang rỗng tại thời điểm kiểm tra migration. Tiếp theo cần kiểm thử tạo vật tư trên máy A, nhận trên máy B, nhập/xuất/điều chỉnh, lưu trữ, offline/retry và xử lý xung đột.


### Kiểm thử thực tế đồng bộ Kho vật tư Local ↔ Cloud ↔ Local — 24/11/2026

- Người dùng đã trực tiếp kiểm thử trên PC và Mobile, báo cáo cả 4 bước kiểm thử đều đạt.
- Xác nhận theo tình huống được mô tả cụ thể: tắt mạng Mobile; sửa thông tin vật tư trên PC; bật lại mạng Mobile; sau một lúc Mobile tự nhận được thay đổi và đồng bộ.
- Kết quả này xác nhận luồng Cloud pull và tiếp tục đồng bộ sau khi thiết bị Mobile kết nối lại mạng trong tình huống PC là máy phát sinh thay đổi.
- Đây là kết quả kiểm thử thực tế do người dùng thực hiện và báo cáo; không phải phép thử do CI hoặc trợ lý tự thực hiện.
- Chưa kết luận toàn bộ cơ chế retry/idempotency và xử lý xung đột đã được kiểm thử thực tế. Các tình huống còn cần kiểm tra: Mobile phát sinh thay đổi khi đang offline rồi reconnect để push; retry cùng mutation không tạo giao dịch trùng; hai máy cùng sửa một vật tư và xác minh xử lý conflict.
- Đề xuất UI đã được triển khai ngay trên main: danh sách desktop và thẻ mobile hiển thị **Tên vật tư ở dòng trên, nổi bật**; **Mã vật tư ở dòng dưới, nhỏ hơn**. Chỉ đổi thứ bậc hiển thị, giữ nguyên dữ liệu, mã, chức năng tìm kiếm và logic đồng bộ.


### Cập nhật thứ bậc Tên / Mã vật tư — 24/11/2026

- Điều chỉnh danh sách vật tư ở cả bảng desktop và thẻ mobile: tên vật tư là dòng chính, cỡ chữ nổi bật; mã vật tư chuyển xuống dòng phụ, cỡ chữ nhỏ hơn.
- Không thay đổi nội dung/cấu trúc dữ liệu, mã định danh, tìm kiếm theo mã hoặc tên, thao tác chọn hồ sơ, nghiệp vụ kho hay đồng bộ Local ↔ Cloud.
- Bổ sung regression test kiểm tra đúng thứ tự và kiểu hiển thị ở cả desktop/mobile.
- Đã commit trực tiếp trên main: 3fff1a5 (markup), 1ff34ff (CSS), b0cd36c (test). CI Build and test đã SUCCESS (run 45402482628); GitHub Pages build và deploy đã SUCCESS (run 45402482620). Chưa kiểm tra trực quan trên trình duyệt sau deploy.


### Rà soát mã nguồn đồng bộ vật tư sau kiểm thử thực tế — 24/11/2026

- Rà soát `src/lib/syncEngine.ts`: đồng bộ được kích hoạt khi có sự kiện online, focus, tab hiển thị trở lại, yêu cầu đồng bộ sau thao tác Local và chu kỳ định kỳ (mặc định 60 giây; tối thiểu 15 giây). Khi đang chạy mà có yêu cầu mới, engine đánh dấu chạy lại để tránh bỏ lỡ yêu cầu.
- Rà soát `src/lib/inventoryCloud.ts`: đẩy mutation theo thứ tự sequence từng vật tư; pull theo cursor và page 200 event; kiểm tra organization, event type, sequence và snapshot trước khi áp dụng. Mutation lỗi tạm thời có backoff; lỗi được phân loại conflict thì dừng chuỗi mutation của vật tư để không tự ghi đè.
- RPC dùng mutation ID làm khóa idempotency; movement được đối chiếu ID/nội dung trước khi thêm vào Local. Không phát hiện lỗi rõ ràng trong luồng pull/reconnect qua rà soát tĩnh này.
- Rà soát tĩnh không thay thế thử nghiệm mạng chập chờn, offline write/reconnect push, retry thực tế hoặc hai máy sửa đồng thời. Các trường hợp này vẫn nằm trong danh sách kiểm thử tiếp theo.
### Bổ sung phiếu in vật tư A4 dọc — 24/11/2026

- Thêm mục **In phiếu** trong menu Thao tác của từng vật tư; bổ sung nút tương ứng trên thẻ Mobile. Người có quyền xem kho có thể in phiếu, không cần quyền sửa hoặc xuất Excel.
- Phiếu in gồm thông tin vật tư: mã/tên, nhóm, đơn vị, mã phụ tùng, quy cách, số tồn, tồn tối thiểu, đơn giá, giá trị tồn, vị trí, nhà cung cấp, trạng thái, ngày tạo, người tạo, lần cập nhật cuối; vật tư đã lưu trữ có thêm thời điểm lưu trữ.
- Phần lịch sử in toàn bộ giao dịch nhập, xuất, kiểm kê/điều chỉnh theo thứ tự thời gian; hiển thị ngày giờ, loại nghiệp vụ, số lượng/số đếm sau kiểm kê, tồn trước/sau, lý do và người thực hiện. Vật tư lưu trữ có thêm dòng sự kiện lưu trữ theo thời điểm archivedAt.
- Thiết lập khổ giấy A4 dọc; bảng lịch sử lặp tiêu đề cột khi qua trang và tránh ngắt một dòng giao dịch giữa hai trang. Trình duyệt mở hộp thoại in để người dùng chọn máy in hoặc lưu PDF.
- Không thay đổi dữ liệu, quyền nghiệp vụ, lịch sử gốc, schema, migration hoặc đồng bộ Local ↔ Cloud. Lưu ý: hiện hệ thống không có nhật ký riêng cho từng lần sửa metadata, nên phiếu không thể liệt kê các phiên bản thông tin cũ; phần lịch sử bao gồm các giao dịch kho và sự kiện lưu trữ hiện có.
- Regression test bổ sung kiểm tra trường thông tin, lịch sử và định dạng A4. GitHub Actions Build and test SUCCESS (run 45404628830); GitHub Pages build/deploy SUCCESS (run 45404628906). Chưa kiểm tra trực quan bản in trên máy in vật lý; cần người dùng thử in/lưu PDF để xác nhận cách ngắt trang theo dữ liệu thực tế.

### Điều chỉnh phiếu in kho vật tư — 24/11/2026

- Mở rộng cột **Ngày giờ** trong bảng lịch sử từ 13% lên 21% chiều rộng bảng; giảm nhẹ các cột khác để tổng tỷ lệ vẫn bằng 100%, đồng thời giữ ngày giờ trên một dòng và giảm nhẹ cỡ chữ riêng ở ô thời gian để hạn chế tràn/chèn sang cột kế bên.
- Phần đầu phiếu hiển thị tên doanh nghiệp/đơn vị đang đăng nhập; dòng phụ nhận diện BAOTRI MINI và tên phiếu.
- Cuối phiếu bổ sung **Người yêu cầu in: [vai trò] — [tên tài khoản]**, lấy vai trò Admin/KTV/Viewer và tên hiển thị hoặc email tài khoản hiện hành.
- Chỉ thay đổi thông tin nhận diện và CSS bản in; không thay đổi dữ liệu kho, lịch sử giao dịch, quyền, schema, Supabase hoặc đồng bộ Local ↔ Cloud. Chưa kiểm tra trực quan bản in trên trình duyệt/máy in thật.


### Điều chỉnh lại bố cục phiếu in kho vật tư — 24/11/2026

- Thu hẹp cột Ngày giờ từ 21% xuống 14%; cho phép xuống dòng tự nhiên để không chiếm dư chiều rộng.
- Mở rộng cột Nghiệp vụ lên 16%; Tồn trước và Tồn sau lên 9% mỗi cột; cân đối các cột còn lại, tổng chiều rộng 100%.
- Căn giữa số liệu Tồn trước/Tồn sau; nhấn nhẹ nội dung cột Nghiệp vụ để dễ phân biệt.
- Chuyển dòng Người yêu cầu in xuống góc phải cuối phiếu; tăng khoảng cách với phần ghi chú và tạo khoảng đệm/đường phân cách để tách thành khối chữ ký riêng.
- Chỉ thay đổi CSS in và regression test; không đổi dữ liệu, nghiệp vụ, quyền, Supabase hoặc đồng bộ. Chưa kiểm tra trực quan bản in trên trình duyệt/máy in thật.


### Chuẩn hóa Bảng in chi tiết thiết bị theo phiếu in vật tư — 24/11/2026

- Thiết kế lại mục **In chi tiết** trong hồ sơ thiết bị theo cùng quy chuẩn trình bày đã chốt cho phiếu vật tư: A4 dọc, lề 14 mm, tên đơn vị ở đầu trang, dòng nhận diện BAOTRI MINI và tiêu đề biểu mẫu rõ ràng.
- Phần đầu phiếu có tên thiết bị, mã quản lý và QR để tra cứu nhanh. Mục I trình bày thông tin hồ sơ thiết bị: mã/tên, nhóm, người thêm, vị trí, hãng, model, serial, công suất/thông số, ngày đưa vào sử dụng, chu kỳ bảo trì, trạng thái, ngày lưu kho, thiết bị chuyển từ cơ sở khác, ngày tạo và cập nhật cuối; ghi chú được tách thành khu vực riêng.
- Mục II in lịch sử thiết bị theo thời gian tăng dần, gồm ngày giờ, sự kiện, nội dung tóm tắt, từng trường trước/sau thay đổi và người thực hiện. Bảng lịch sử lặp tiêu đề khi sang trang, không ngắt một dòng sự kiện giữa hai trang; tỷ lệ cột 5% / 15% / 17% / 43% / 20% (tổng 100%).
- Cuối phiếu có đường phân cách và dòng **Người yêu cầu in: [vai trò] — [tên tài khoản]** căn phải, lấy từ phiên đăng nhập hiện hành.
- Chỉ thay đổi giao diện in thiết bị, CSS và regression test. Không sửa dữ liệu, lịch sử, quyền, schema, Supabase, Cloud hoặc đồng bộ. Lịch sử hiển thị đúng những sự kiện đang được lưu; không tự tạo lịch sử cho các thay đổi cũ chưa từng được ghi nhận.
- Nhánh feat/equipment-print-form-standard; chưa merge và chưa deploy. Chưa kiểm tra trực quan trên trình duyệt hoặc máy in vật lý. Chờ CI Build/Test và TypeScript/Vite build.


### Bổ sung thông tin trên tem in mã QR thiết bị — 24/11/2026

- Giữ nguyên QR và kích thước tem 50 × 30 mm như trước.
- Bố trí bên phải QR hai dòng riêng: **MÃ ID** (mã quản lý thiết bị) và **TÊN THIẾT BỊ** (tên hiển thị của hồ sơ, bao gồm dấu * nếu là thiết bị chuyển từ cơ sở khác).
- Thu gọn cỡ chữ, cho phép tự xuống dòng để tên/mã dài không tràn khỏi tem.
- Chỉ thay đổi giao diện tem in, CSS và regression test; không thay đổi dữ liệu, mã QR được mã hóa, quyền, Supabase hoặc đồng bộ Local ↔ Cloud.
- Nhánh `feat/equipment-qr-sticker-id-name`; chờ CI và chưa triển khai lên app chính thức.


### Tinh giản chữ trên tem QR thiết bị — 24/11/2026

- Theo yêu cầu, bỏ hai nhãn **MÃ ID** và **TÊN THIẾT BỊ**; bên phải QR chỉ còn giá trị mã quản lý và tên thiết bị.
- Giữ nguyên nội dung được mã hóa trong QR, kích thước tem 50 × 30 mm và bố cục QR bên trái, thông tin bên phải.
- Chỉ chỉnh giao diện tem, CSS và regression test; không thay đổi dữ liệu, quyền, Supabase hoặc đồng bộ Local ↔ Cloud.


### Quy chuẩn thống nhất: In tem QR và in chi tiết thiết bị — 24/11/2026

Áp dụng làm chuẩn giao diện in cho các lần phát triển/chỉnh sửa tiếp theo. Khi sửa một trong hai biểu mẫu, cần giữ các nguyên tắc dưới đây trừ khi người dùng yêu cầu thay đổi rõ ràng.

#### 1. Tem QR thiết bị

- Khổ tem: **50 × 30 mm**.
- Bố cục: **mã QR ở bên trái**, thông tin thiết bị ở bên phải.
- Phần thông tin bên phải chỉ gồm đúng hai nội dung theo thứ tự:
  1. **Mã quản lý/Mã ID thiết bị**.
  2. **Tên thiết bị**.
- Không hiển thị nhãn mô tả “MÃ ID”, “TÊN THIẾT BỊ” hoặc các nhãn tương tự; chỉ in giá trị mã và tên.
- QR tiếp tục mã hóa bằng mã quản lý thiết bị (detailAsset.code); không tự ý đổi payload, kích thước QR hoặc cách tra cứu.
- Mã và tên phải dễ đọc, được phép tự xuống dòng khi nội dung dài nhưng không tràn khỏi diện tích tem.
- Không thay đổi dữ liệu thiết bị, quyền hoặc logic nghiệp vụ chỉ để phục vụ bố cục tem.

#### 2. Phiếu in chi tiết thiết bị

- Khổ giấy **A4 dọc**, lề in **14 mm**; hỗ trợ nhiều trang khi nội dung dài.
- Đầu phiếu: tên doanh nghiệp/đơn vị đang sử dụng, tiếp theo là nhận diện **BAOTRI MINI** và tiêu đề biểu mẫu rõ ràng.
- Phần thông tin thiết bị phải thể hiện các dữ liệu hiện có phù hợp hồ sơ: mã quản lý, tên, nhóm/loại, vị trí, hãng, model, serial, công suất/thông số, ngày đưa vào sử dụng, chu kỳ bảo trì, trạng thái (bao gồm Lưu kho khi có), thông tin tạo/cập nhật và các trường liên quan đang được hệ thống lưu.
- Có QR để nhận diện/tra cứu thiết bị và khu vực ghi chú riêng.
- Phần lịch sử trình bày theo thời gian tăng dần, thể hiện thời điểm, sự kiện, nội dung thay đổi (bao gồm giá trị trước/sau khi hệ thống có lưu) và người thực hiện. Không tự dựng lại lịch sử cho dữ liệu cũ chưa từng được ghi nhận.
- Bảng lịch sử phải có tiêu đề cột lặp lại khi sang trang; hạn chế ngắt một dòng sự kiện giữa hai trang. Giữ bố cục cột cân đối, dễ đọc, ưu tiên đủ chỗ cho nội dung thay đổi.
- Cuối phiếu có đường phân cách/khoảng đệm và thông tin **Người yêu cầu in: [vai trò] — [tên tài khoản]**, căn phải; lấy từ phiên đăng nhập hiện hành.
- Biểu mẫu phải in được nhiều trang và không làm thay đổi dữ liệu, lịch sử, quyền, schema, Supabase hay đồng bộ Local ↔ Cloud.

#### 3. Nguyên tắc duy trì

- Tem QR và phiếu chi tiết thiết bị là hai biểu mẫu khác nhau nhưng phải thống nhất về nhận diện, độ rõ ràng và tính gọn gàng.
- Mọi thay đổi giao diện in cần có regression test tương ứng; không coi test mã nguồn là bằng chứng đã kiểm tra bản in thực tế.
- Sau thay đổi, ghi rõ trạng thái CI/build/deploy. Chỉ xác nhận hình thức in đạt sau khi có kiểm tra trực quan bằng trình duyệt hoặc bản in/lưu PDF; không mặc định đã kiểm tra máy in vật lý.


### Gọn thao tác danh sách thiết bị — bỏ nút Lưu kho trùng chức năng — 24/11/2026

- Bỏ nút **Lưu kho** riêng ở cột Thao tác của danh sách Quản lý thiết bị. Việc chuyển thiết bị sang trạng thái **Lưu kho** được thực hiện thống nhất trong Hồ sơ thiết bị / Cập nhật thiết bị qua thanh chọn trạng thái đã có.
- Giữ nguyên thao tác **Sửa**, **Xóa mềm** và **Khôi phục** trong danh sách Lưu kho; không thay đổi quyền Admin/KTV, lịch sử thiết bị, trường trạng thái, dữ liệu Local/Cloud hay logic đồng bộ.
- Gỡ hàm xử lý lưu kho trực tiếp chỉ phục vụ nút đã bỏ; luồng cập nhật trạng thái trong hồ sơ và form cập nhật vẫn giữ nguyên, bao gồm ghi nhận trạng thái/lịch sử theo cơ chế hiện hành.
- Bổ sung regression test xác nhận danh sách không còn nút Lưu kho riêng và bộ chọn trạng thái trong hồ sơ/form vẫn tồn tại.
- Thay đổi nằm trên nhánh `ui/remove-duplicate-archive-action`; cần CI/build kiểm tra trước khi merge. Chưa kiểm tra trực quan trên trình duyệt.


### Chuẩn hóa ngày giờ toàn hệ thống theo Việt Nam — 24/11/2026

- Quy ước duy nhất cho giao diện BAOTRI Mini: múi giờ `Asia/Ho_Chi_Minh` (UTC+7). Mọi ngày giờ hiển thị ở thiết bị, vật tư, lịch sử, quản trị tổ chức, yêu cầu Plan, thông báo retry và báo cáo Excel phải đi qua helper dùng `Intl.DateTimeFormat` với `timeZone` chỉ định rõ; không phụ thuộc múi giờ máy tính hoặc trình duyệt.
- Dữ liệu thời điểm trên Local/Cloud tiếp tục lưu dưới dạng ISO timestamp/UTC để giữ đúng một thời điểm tuyệt đối; chỉ quy đổi sang giờ Việt Nam ở lớp hiển thị. Không cộng/trừ 7 giờ thủ công.
- Giá trị ngày thuần (SQL DATE/HTML date input) được xử lý như ngày lịch Việt Nam, tránh lệch ngày do parse UTC. Giới hạn ngày sinh cũng lấy ngày hiện tại theo UTC+7.
- Thêm regression test cho helper, xử lý ngày thuần, giới hạn ngày và các màn hình sử dụng định dạng ngày giờ. Chưa thay đổi schema, dữ liệu, RLS, Auth, migration hay logic đồng bộ.
- PR #55 đã merge vào `main` tại commit `b9cf8b09f25bb685b9167e392e3ad3e0c00f338f`; CI Build/Test và Validate đều thành công. Chưa xác nhận deploy production và chưa kiểm thử trực quan trên mọi thiết bị/múi giờ hệ điều hành.
- Quy ước chính thức được ghi riêng tại `docs/DATETIME_STANDARD.md` để áp dụng cho mọi thay đổi và phân hệ mới.


### Sửa các trường hợp biên ngày giờ Việt Nam — 24/11/2026

- Sửa ngày giao dịch nhập/xuất/điều chỉnh kho: hàm tạo ngày nghiệp vụ dùng trực tiếp `todayVNDateInput()` từ helper `Asia/Ho_Chi_Minh`, không đọc ngày theo múi giờ máy tính.
- Sửa ngày lưu kho và ngày xóa mềm trong danh sách xuất Excel/hồ sơ thiết bị: truyền nguyên timestamp vào `formatDateVN()`, không cắt `slice(0,10)` theo ngày UTC gây lệch ngày gần nửa đêm.
- Bổ sung regression tests bảo đảm ngày kho lấy theo UTC+7 và timestamp lưu kho/xóa mềm được định dạng như thời điểm tuyệt đối.
- Không thay đổi timestamp lưu trữ, dữ liệu, schema, quyền, Supabase hoặc luồng đồng bộ Local ↔ Cloud.


### Mở rộng Reset toàn bộ thiết bị kèm xóa sạch vật tư — 24/11/2026

- Mở rộng quy trình Reset có phê duyệt Admin doanh nghiệp → Superadmin: khi Superadmin duyệt, Cloud xóa hồ sơ thiết bị và toàn bộ miền dữ liệu kho vật tư của đúng tổ chức.
- Reset vật tư là **xóa sạch**, không giữ danh mục nhóm, vật tư, số lượng tồn, vật tư lưu trữ, lịch sử nhập/xuất/điều chỉnh, mutation receipts, sự kiện đồng bộ, liên kết Cloud hay cursor đồng bộ. Không có bảng nhóm vật tư trên Cloud; nhóm Local được xóa cùng vật tư.
- Local trên từng thiết bị đã đăng ký sẽ purge các bảng vật tư và cursor theo organization khi thiết bị online trở lại, trước khi chạy bất kỳ luồng đồng bộ thiết bị hoặc vật tư nào. Thiết bị offline chưa thể nhận lệnh; khi online sẽ áp dụng reset generation trước khi sync.
- Cloud reset ghi nhận số lượng vật tư/giao dịch đã xóa trong kết quả và lịch sử yêu cầu. Khóa hàng tổ chức trong trigger ghi vật tư giúp thao tác ghi đang chạy hoàn tất trước reset, tránh đan xen với transaction xóa.
- Giữ nguyên cơ chế reset generation, phê duyệt, xác thực lại mật khẩu Superadmin, nhật ký kiểm toán thiết bị, danh mục thiết bị dùng chung, tài khoản, phân quyền, Plan và lịch sử/sequence đặt mã thiết bị.
- Migration chính thức: `supabase/migrations/20261124150248_reset_equipment_and_inventory.sql`, khớp version `20261124150248` đã được ghi nhận trên Supabase chính thức `BAOTRI-Mini-New`. Migration đã áp dụng thành công; chỉ thay đổi schema/RPC/trigger, **không chạy Reset và không xóa dữ liệu hiện có**.
- Bổ sung regression tests cho Cloud purge, Local purge, reset barrier và nội dung xác nhận UI. CI trước khi áp dụng migration đã đạt 183/183 tests và build thành công; cần chạy lại sau khi đồng bộ migration vào thư mục chính thức. Chưa kiểm thử browser/device thực tế.


### Bổ sung yêu cầu đổi tên doanh nghiệp và thu gọn Thuê bao doanh nghiệp — 24/11/2026

- Bổ sung luồng **Yêu cầu đổi tên doanh nghiệp** trong cửa sổ Thuê bao doanh nghiệp. Admin đang hoạt động nhập tên mới và ghi chú; khi gửi chỉ tạo yêu cầu chờ duyệt, không đổi tên tổ chức ngay.
- Super Admin có danh sách riêng để đối chiếu tên hiện tại/tên đề nghị, người gửi và lý do; duyệt/từ chối yêu cầu bằng xác thực lại mật khẩu. Khi từ chối bắt buộc có lý do. Khi duyệt, transaction kiểm tra tên hiện tại chưa bị thay đổi rồi mới cập nhật organizations.name.
- Lưu lịch sử tên cũ/tên mới, người yêu cầu, người duyệt và ghi chú. Không đổi organization_id, thành viên, tài khoản, Plan, thiết bị, vật tư hoặc lịch sử nghiệp vụ.
- Mỗi doanh nghiệp chỉ có một yêu cầu đổi tên đang chờ. Tên mới phải có 2–160 ký tự và khác tên hiện tại.
- Thu gọn cửa sổ Thuê bao: Plan và đổi tên đặt cạnh nhau trên PC, xếp dọc trên điện thoại; trường nhập/ghi chú ngắn hơn; Reset và lịch sử tiếp tục là các khu vực riêng.
- Migration chính thức: `supabase/migrations/20261124153541_organization_name_change_requests.sql`, khớp version `20261124153541` đã áp dụng trên Supabase Production `BAOTRI-Mini-New`. Migration chỉ tạo bảng/RPC/index/quyền; không đổi tên doanh nghiệp hiện tại và không sửa dữ liệu nghiệp vụ.
- Hai Edge Functions `organization-name-change-requests` và `platform-manage-organization-name-requests` đã deploy ACTIVE version 1, `verify_jwt=true`. RPC public wrappers là `SECURITY INVOKER`, chỉ `service_role` được EXECUTE; hai bảng lịch sử private không cấp quyền truy cập trực tiếp cho client.
- Đã xác minh read-only: 2 bảng private, 3 private functions, 3 public wrappers; `authenticated` không có EXECUTE trên wrappers, `service_role` có. Không có dữ liệu tên doanh nghiệp nào được thay đổi.
- PR #59 đang OPEN, chưa merge. Sau khi đồng bộ migration source và inventory baseline, CI trên commit `5e255dc56cddcc3e8e9d1479f4e9e3cf1d2a2cda` đã SUCCESS: Build and test run `45427489523`; Validate run `45427489608`. Chưa kiểm tra trực quan UI trên trình duyệt PC/mobile; chờ phê duyệt merge để Pages triển khai giao diện.
- PR #59 đang OPEN, chưa merge. Build/Test SUCCESS (run 45424755831: 185 tests pass và Vite/TypeScript build thành công); Validate SUCCESS (run 45424755901). Chưa áp dụng migration/deploy Edge Functions lên Production và chưa kiểm tra trực quan trên trình duyệt PC/mobile.


### Chốt công việc đổi tên doanh nghiệp — 24/11/2026 (cập nhật sau merge)

- Đính chính các ghi chú trạng thái PR #59 ở phần trên: **PR #59 đã được merge vào `main`** theo xác nhận của người dùng; merge commit `eaa881e9f0241a9cecbf6024a2faf6f82912ddc1`. PR #60 trùng lặp đã đóng.
- Migration `20261124153541_organization_name_change_requests.sql` đã áp dụng trên Supabase Production `BAOTRI-Mini-New`; hai Edge Functions liên quan đang ACTIVE version 1, `verify_jwt=true`.
- CI Build/Test và Validate trên commit triển khai trước merge đều SUCCESS (runs `45427489523` và `45427489608`). Chưa xác minh được trạng thái GitHub Pages deployment sau merge và chưa kiểm tra trực quan UI qua trình duyệt; không coi hai việc này là đã hoàn tất.
- Kiểm tra read-only sau triển khai cho thấy các bảng yêu cầu/lịch sử chưa có bản ghi; không có tên doanh nghiệp nào bị thay đổi trong quá trình triển khai.
- Cửa sổ Thuê bao doanh nghiệp đã được người dùng mở kiểm tra và xác nhận **“ok rồi”** ngày 24/11/2026.

### Kế hoạch tiếp tục ngày 25/11/2026 — Checklist kiểm thử

- Tiếp tục rà soát và kiểm thử phân hệ **Checklist**; trước khi sửa code, xác định rõ luồng hiện tại, quyền Admin/KTV/Viewer, dữ liệu Local/Cloud và các điểm còn thiếu.
- Kiểm tra danh mục/mẫu checklist: tạo, xem, sửa, trạng thái hoạt động và phạm vi áp dụng; xác nhận quyền quản lý mẫu đúng vai trò.
- Kiểm tra thực hiện checklist: chọn thiết bị, ghi kết quả từng hạng mục, ghi chú/giá trị, lưu nháp hoặc hoàn tất (theo đúng chức năng hiện có), xem lại kết quả đã ghi.
- Kiểm tra lịch sử/kết quả checklist gắn đúng thiết bị, tổ chức, người thực hiện và thời điểm Việt Nam (Asia/Ho_Chi_Minh).
- Kiểm tra quyền Viewer chỉ xem; KTV thực hiện theo quyền được cấp; Admin quản lý mẫu và dữ liệu theo permission catalog.
- Rà soát Local-first và đồng bộ: offline/online, retry, tránh ghi trùng hoặc ghi đè; không tự ý thay đổi schema, migration, RLS, Auth hay dữ liệu Production khi chưa được người dùng phê duyệt.
- Bổ sung regression tests cho các lỗi/điểm thiếu được phát hiện; chạy CI Build/Test và Validate. Chỉ ghi nhận kiểm thử browser/PC/mobile thực tế khi đã thực hiện thật.
- Làm theo từng bước: khảo sát → thống nhất yêu cầu → triển khai nhánh riêng/PR → kiểm tra CI → trình người dùng duyệt. Không tự merge PR hoặc thay đổi dữ liệu Production khi chưa có chấp thuận rõ ràng.


## 27/11/2026 — Hoàn tất triển khai sửa Reset tương thích Cloud Checklist (PR #85)

### Mã nguồn và CI
- PR #85 **Fix selective Reset for Cloud Checklist dependencies** đã được chuyển sang Ready và squash-merge vào `main`.
- Merge commit: `b758304e1147b12bddb628529942f466bf169a3b`.
- Các thay đổi: Reset đếm đúng các bảng Cloud Checklist hiện hành (Definitions, Definition Versions, Runs, Tasks, Task Events); xử lý liên kết vòng giữa Checklist Runs/Tasks và Phiếu yêu cầu; xóa theo thứ tự FK an toàn khi chọn Reset Checklist; giữ Phiếu yêu cầu và lịch sử bảo trì; khi Reset thiết bị thì chuyển yêu cầu đang gắn thiết bị sang đối tượng hệ thống có nhãn/vị trí để không mất lịch sử.
- Có preflight chặn Reset thiết bị nếu còn mẫu Checklist gắn thiết bị mà người dùng không chọn Reset Checklist; chặn nếu còn lịch bảo trì `maintenance_tasks` gắn thiết bị. Trả lỗi tiếng Việt rõ ràng, không cố xóa cưỡng bức.
- CI sau merge: Build and test run `45984496129` **SUCCESS**; GitHub Pages Deploy run `45984496321` **SUCCESS**. Đây là kết quả workflow của commit merge ở trên.
- Vercel deployment context hiện không có Git-linked project cho repo này (`linkedProjects=[]`); không có Vercel deployment được tạo trong lượt triển khai này. Không tuyên bố Vercel đã deploy.

### Supabase Production
- Đã xác minh đúng project `BAOTRI-Mini-New`, project ID `dskeaiyvldiwlsfqkboq`, trạng thái `ACTIVE_HEALTHY`.
- Đã áp dụng theo đúng thứ tự hai migration:
  1. `20261127070000_checklist_non_equipment_maintenance_requests` — cho phép Phiếu yêu cầu có đối tượng hệ thống/khu vực, không cần thiết bị giả; vẫn giữ liên kết asset cho yêu cầu theo thiết bị.
  2. `20261127140000_fix_reset_checklist_cloud_dependencies` — sửa RPC Reset và thống kê Cloud Checklist.
- Supabase xác nhận cả hai migration áp dụng thành công; lịch sử migration hiện ghi nhận hai version tương ứng `20261127104402` và `20261127104407`.
- Kiểm tra SQL read-only sau triển khai: RPC Reset và RPC review tồn tại; 3 cột target của Phiếu yêu cầu và 2 constraint đúng đã tồn tại.
- Tổ chức `Bao Trì Test 03` (UUID `f11bb85f-0dbe-45f0-bffa-472e5f84f7bf`) vẫn nguyên dữ liệu sau triển khai: 30 assets, 7 Checklist Definitions, 5 Checklist Runs, 2.249 Checklist Tasks, 2 Maintenance Requests. Không thực hiện Reset, không xóa dữ liệu.
- Security/Performance Advisor vẫn có các findings tổng thể tồn tại trước đó ở nhóm bảng private/RPC/index; chưa tự ý mở rộng xử lý ngoài phạm vi PR #85. Cần rà soát riêng khi quay lại nếu muốn xử lý các cảnh báo nền tảng.

### Trạng thái và việc còn phải làm khi quay lại
- Phần code đã merge, migration đã áp dụng Production, CI và GitHub Pages Deploy đều xanh.
- **Chưa nghiệm thu chức năng Reset bằng thao tác thật trên giao diện.** Không retry yêu cầu Reset cũ đã failed. Khi quay lại, trước tiên kiểm tra giao diện/đếm số liệu; sau đó tạo yêu cầu Reset mới với phạm vi được cân nhắc kỹ và chỉ thực hiện khi người dùng chủ động xác nhận.
- Kiểm thử tối thiểu: (1) Reset Checklist-only; (2) Reset Assets + Checklist; (3) thử Reset Assets-only khi còn Definition gắn asset để xác nhận preflight từ chối an toàn; (4) trường hợp còn maintenance_tasks gắn asset để xác nhận chặn; (5) kiểm tra Phiếu yêu cầu và audit history còn nguyên sau Reset Assets.
- Không được tự động chạy Reset, không xóa dữ liệu tổ chức `Bao Trì Test 03` hoặc tổ chức thật.
- Môi trường: Production `dskeaiyvldiwlsfqkboq`; Test `oyzhxgzltpdebpymuicb`; project cũ `ahacxsrriwlfzrobrbmc` tuyệt đối không thao tác. Không thay đổi Production thêm nếu chưa có xác nhận rõ ràng cho phạm vi tiếp theo.
- Có thể tạm dừng dự án tại checkpoint này và chuyển sang dự án khác; khi quay lại đọc cả `TIENDO.md` và `BAOTRI_TIENDO.md` trước khi tiếp tục.


### Bổ sung kết quả kiểm thử thực tế — 27/11/2026
- Người dùng trực tiếp xác nhận trên giao diện: Checklist đã tạo thành công Phiếu yêu cầu cho hạng mục **Cơ sở hạ tầng không gắn với thiết bị**.
- Kết quả này xác nhận luồng Checklist → Phiếu yêu cầu cho đối tượng hệ thống/khu vực hoạt động thực tế, bổ sung cho việc migration và RPC đã triển khai thành công.
- Phạm vi xác nhận hiện tại chỉ là tạo Phiếu yêu cầu cho hạng mục Cơ sở hạ tầng không gắn thiết bị; chưa suy rộng thành đã nghiệm thu toàn bộ các kịch bản Reset hoặc toàn bộ Checklist.


## 27/11/2026 — Tạm dừng dự án và kế hoạch hoàn thiện tiếp theo

### Trạng thái tổng quan
- Phần lõi BAOTRI Mini đã được xây dựng qua nhiều giai đoạn: nền tảng tổ chức/tài khoản/3 vai trò và RBAC; quản lý tài sản; đồng bộ và khóa chỉnh sửa Cloud; lịch sử thao tác; Checklist; Phiếu yêu cầu bảo trì; lịch bảo dưỡng; báo cáo; quản trị nền tảng và các công cụ Reset.
- Ngày 27/11/2026, người dùng trực tiếp kiểm tra và xác nhận Checklist tạo được Phiếu yêu cầu cho hạng mục **Cơ sở hạ tầng không gắn với thiết bị**. Đây là kết quả kiểm thử UI thực tế đã xác nhận.
- PR #85 đã merge vào main; hai migration liên quan đã áp dụng thành công trên Supabase Production; CI Build/Test và GitHub Pages Deploy của commit merge đều SUCCESS.
- Chức năng Reset vẫn **chưa được nghiệm thu bằng thao tác thật trên UI**. Không chạy Reset khi quay lại nếu chưa có xác nhận riêng cho lần thử và phạm vi dữ liệu.
- Không được hiểu rằng toàn bộ ứng dụng đã nghiệm thu/production-ready chỉ từ các kết quả CI hoặc một luồng UI đã kiểm tra.

### Các hạng mục dự kiến triển khai khi quay lại
1. **Kế hoạch bảo trì**
   - Thiết kế chức năng lập kế hoạch bảo trì theo tài sản/hệ thống, chu kỳ hoặc thời điểm, người/nhóm phụ trách, hạn thực hiện và trạng thái tiến độ.
   - Liên kết kế hoạch với Checklist, lịch bảo dưỡng, Phiếu yêu cầu và lịch sử thực hiện; tránh tạo hai nguồn lịch công việc trùng nhau.
   - Trước khi code cần khảo sát các chức năng lịch bảo dưỡng/Checklist hiện có và thống nhất ranh giới nghiệp vụ.

2. **Checklist truy cập bằng QR hoặc nhập mã thủ công**
   - Cho phép KTV quét QR trên thiết bị/khu vực để mở đúng hồ sơ và Checklist phù hợp.
   - Có phương án nhập mã định danh thủ công khi camera không hoạt động, thiết bị không hỗ trợ hoặc không thể quét.
   - Kiểm tra quyền truy cập, tổ chức, trạng thái tài sản và trường hợp mã không tồn tại/trùng; không tự ghép sai đối tượng.
   - Phân biệt QR mở hồ sơ tài sản với QR khởi chạy đúng lượt/mẫu Checklist; chốt luồng trước khi triển khai.

3. **Kho ảnh dùng chung cho ứng dụng**
   - Hoàn thiện giải pháp lưu ảnh dùng chung, dự kiến tiếp tục đánh giá Cloudflare R2 đã định hướng trước đó.
   - Ảnh có thể đọc theo chính sách phù hợp, nhưng upload/xóa phải qua backend xác thực và kiểm tra quyền; không để secret/service-role ở frontend.
   - Xác định giới hạn dung lượng, nén/định dạng, quyền xem, vòng đời và cách xử lý khi upload lỗi/mất mạng.
   - Chưa tạo bucket hoặc thay đổi cấu hình R2 cho đến khi thiết kế được thống nhất và có phê duyệt.

4. **Ảnh hồ sơ thiết bị**
   - Lưu ảnh tổng thể, nhãn máy/serial, thông số và chi tiết nhận diện; gắn đúng asset, tổ chức, người tải và thời gian.
   - Ghi chú hiện trạng: ứng dụng đã có hỗ trợ ảnh thiết bị ở một số luồng Local; phần cần hoàn thiện là phương án lưu trữ Cloud/dùng chung, đồng bộ và quản lý ảnh bền vững. Cần khảo sát code hiện tại trước khi viết lại.

5. **Ảnh bằng chứng Checklist và sửa chữa**
   - Khi Checklist phát hiện hỏng hóc/Không đạt, cho phép chụp hoặc tải ảnh hiện trạng và gắn với đúng lần thực hiện, tiêu chí và thiết bị/khu vực.
   - Trong Phiếu yêu cầu/công việc sửa chữa, cho phép lưu ảnh trước sửa, ảnh trong quá trình nếu cần và ảnh sau sửa để chứng minh kết quả.
   - Lưu metadata: loại ảnh (hiện trạng/trước sửa/trong sửa/sau sửa), người tải, thời điểm, đối tượng liên quan; giữ liên kết lịch sử khi phiếu hoặc thiết bị thay đổi trạng thái.
   - Người dùng đã thống nhất trước đây rằng ảnh chưa cần đưa vào audit-history theo kiểu lưu ảnh phiên bản; tuy nhiên thao tác thêm/xóa ảnh và metadata cần được cân nhắc ghi nhận để truy vết.

### Thứ tự triển khai đề xuất
- Bước 0: Khi quay lại, đọc cả `TIENDO.md` và `BAOTRI_TIENDO.md`, kiểm tra trạng thái main/PR/CI và môi trường trước khi thao tác.
- Bước 1: Khảo sát hiện trạng code ảnh thiết bị, QR/Checklist, lịch bảo dưỡng và Phiếu yêu cầu; lập thiết kế tổng thể và chốt nghiệp vụ.
- Bước 2: Thiết kế kho ảnh và quyền truy cập trước, vì đây là nền cho ảnh thiết bị, Checklist và sửa chữa.
- Bước 3: Hoàn thiện QR + nhập mã thủ công và kiểm thử trên PC/điện thoại thật.
- Bước 4: Thiết kế/triển khai Kế hoạch bảo trì, tích hợp với các module hiện có.
- Bước 5: Tích hợp ảnh bằng chứng vào Checklist và quy trình sửa chữa; kiểm thử upload, xem ảnh, quyền truy cập, retry và liên kết lịch sử.

### Việc còn tồn tại phải kiểm tra riêng
- Nghiệm thu Reset trên UI theo kịch bản đã ghi ở checkpoint PR #85; không tự chạy và không xóa dữ liệu thật.
- PR #75 (Checklist Cloud/QR cùng các thay đổi Bảo dưỡng/Báo cáo) từng được ghi nhận OPEN/Draft trong checkpoint trước; phải kiểm tra trạng thái hiện tại và phạm vi PR khi quay lại, không giả định đã merge.
- Kiểm tra lại import dữ liệu Checklist Local/Dexie cũ lên Cloud và scope `local-preview`; chưa coi là đã hoàn tất.
- Chưa xác nhận đầy đủ E2E trên điện thoại vật lý, đặc biệt camera QR.
- Lịch bảo dưỡng hiện chưa tự sinh lượt kế tiếp sau khi hoàn thành; cần chốt nghiệp vụ trước khi làm.
- Các cảnh báo Advisor tổng thể ngoài phạm vi các migration đã xử lý vẫn cần được rà soát riêng, không tự ý mở rộng sửa.

### Nguyên tắc tiếp tục
- Tạm dừng BAOTRI Mini tại checkpoint ngày 27/11/2026; chuyển sang dự án khác theo yêu cầu người dùng.
- Khi quay lại, bắt đầu bằng việc đọc hai file tiến độ này và xác nhận trạng thái thực tế; không yêu cầu người dùng nhắc lại các quyết định đã ghi.
- Làm từng phần nhỏ, khảo sát → thống nhất yêu cầu → triển khai nhánh/PR → CI → kiểm thử Test/UI → xin duyệt.
- Tuyệt đối không tự merge PR, không chạy Reset/xóa dữ liệu, không áp dụng migration hoặc thay đổi Supabase Production, không tạo bucket/cấu hình kho ảnh nếu chưa có phê duyệt rõ ràng.
- Supabase Production: `dskeaiyvldiwlsfqkboq`; Test: `oyzhxgzltpdebpymuicb`; project cũ `ahacxsrriwlfzrobrbmc` tuyệt đối không thao tác.


## 28/11/2026 — Tiếp tục dự án: rà soát trạng thái GitHub và hiện trạng QR/ảnh

### Trạng thái repository
- Đã đọc lại cả `TIENDO.md` và `BAOTRI_TIENDO.md` trên `main` trước khi tiếp tục.
- HEAD `main` tại thời điểm rà soát: `274cf76067438ba575485f6510c7ffd1b75b1dd3` (commit cập nhật tiến độ ngày 27/11).
- CI trên HEAD này: Build and test run `45987674476` **SUCCESS**; GitHub Pages Deploy run `45987674579` **SUCCESS**.
- Đính chính checkpoint trước: PR #75 **đã đóng do MERGED**, không còn OPEN/Draft. Merge commit `f6235c6c3b41addda1cf7593722a74a313e07f97` (27/11/2026). PR #75 triển khai Checklist Cloud/QR và các thay đổi liên quan; không cần triển khai lại từ đầu.
- Các PR vẫn OPEN tại thời điểm kiểm tra: #78 (sửa statement terminators cho Checklist migration source), #49 (tài liệu chuẩn UI), #29 (đối chiếu migration history/source), #28 (trạng thái Lưu kho trên Cloud), #27 (khôi phục migration source Cloud asset), #19 (Cloud asset lock helper), #15 (bố cục bảng — Draft), #14 (quản lý tài khoản), #13 (smart equipment ID). Chưa merge PR nào trong lượt rà soát này; cần review trạng thái/độ lệch với main trước khi quyết định xử lý. Không coi các PR cũ là đã tích hợp chỉ vì main đang chạy tốt.
- Không thay đổi code, không merge/đóng PR, không chạy migration hay thao tác dữ liệu Supabase trong lượt rà soát này.

### Hiện trạng QR và Checklist
- Mã nguồn `main` đã có `src/ChecklistQrScanner.tsx`: camera quét QR bằng BarcodeDetector nếu trình duyệt hỗ trợ; đồng thời đã có ô nhập mã thiết bị thủ công và nút tìm Checklist. Khi camera không hỗ trợ/không truy cập được, giao diện có thông báo hướng dẫn nhập mã.
- `src/ChecklistPanel.tsx` đã tích hợp luồng Checklist Cloud và gọi `createMaintenanceRequestFromChecklist` khi tạo Phiếu yêu cầu từ kết quả Checklist.
- Vì vậy QR + nhập mã thủ công **đã có implementation trên main**; việc còn lại là kiểm thử E2E thực tế trên điện thoại/trình duyệt, xác nhận quyền, mã sai/trùng, thiết bị/khu vực và luồng mở đúng Checklist. Không tạo scanner thứ hai hoặc viết lại từ đầu.
- PR #75 đã merge nên trạng thái “QR chưa có” trong một số checkpoint cũ đã lỗi thời. Giữ lưu ý giới hạn/điều kiện Phase 1 theo mô tả PR và kiểm tra quyền thực tế trước khi mở rộng vai trò.

### Hiện trạng ảnh thiết bị và bằng chứng
- `src/db.ts` định nghĩa `Asset.images: string[]`; `src/App.tsx` có xử lý ảnh: chỉ nhận ảnh, chuyển đổi/nén thành JPEG data URL (quality 0.78), giới hạn tối đa 8 ảnh/thiết bị; đã có giao diện thêm, xem phóng to và xóa ảnh.
- UI hiện ghi rõ ảnh được thu nhỏ và lưu trong trình duyệt hiện tại, **chưa đồng bộ Cloud**.
- `src/lib/cloudAssets.ts` khi ánh xạ Cloud asset đang đặt `images: []`; điều này xác nhận ảnh chưa được đưa vào luồng Cloud asset hiện tại.
- `src/ImageLightbox.tsx` hiện chỉ đảm nhiệm xem ảnh phóng to; chưa phải kho lưu trữ.
- Chưa thấy luồng ảnh bằng chứng gắn với từng Checklist Run/tiêu chí Không đạt hoặc Phiếu yêu cầu/công việc sửa chữa. Cần khảo sát schema và luồng lưu kết quả trước khi thiết kế bảng metadata/quan hệ ảnh.
- Kết luận: không viết lại UI ảnh thiết bị hiện có. Ưu tiên thiết kế kho ảnh dùng chung và cách chuyển ảnh Local hiện tại sang Cloud an toàn, sau đó mở rộng sang ảnh bằng chứng Checklist và sửa chữa.

### Hướng công việc tiếp theo
1. Review an toàn các PR cũ đang OPEN, xác định PR nào còn cần thiết, PR nào đã lỗi thời/trùng hoặc đã được main thay thế; không merge/đóng nếu chưa có quyết định riêng.
2. Thiết kế kiến trúc kho ảnh dùng chung (tiếp tục đánh giá Cloudflare R2): metadata trong DB, object key theo tổ chức/đối tượng, upload qua backend xác thực, quyền xem/xóa, giới hạn kích thước, nén, retry và xử lý orphan object. Chưa tạo bucket hoặc cấu hình R2 khi chưa được duyệt.
3. Thiết kế tương thích ngược với ảnh Local hiện có: không xóa data URL trong IndexedDB; có quy trình chuyển ảnh lên Cloud có kiểm tra và retry idempotent, chỉ đánh dấu đồng bộ sau khi xác nhận thành công.
4. Sau khi chốt kiến trúc mới triển khai ảnh Cloud cho hồ sơ thiết bị; tiếp đó gắn ảnh hiện trạng vào Checklist và ảnh trước/trong/sau sửa vào Phiếu yêu cầu/công việc sửa chữa.
5. Kiểm thử QR + nhập mã thủ công trên điện thoại thật song song, không xây lại tính năng đã có.
6. Sau cùng khảo sát và thiết kế riêng module Kế hoạch bảo trì, tránh trùng chức năng với lịch bảo dưỡng/Checklist hiện hữu.

### An toàn
- Main HEAD và CI/Pages status ở trên chỉ là mốc rà soát ngày 28/11; trước mỗi lần sửa phải kiểm tra HEAD/PR mới nhất.
- Không merge PR, không chạy Reset, không xóa dữ liệu, không áp dụng migration hoặc thay đổi Supabase Production nếu chưa có phê duyệt rõ ràng.
- Production `dskeaiyvldiwlsfqkboq`; Test `oyzhxgzltpdebpymuicb`; project cũ `ahacxsrriwlfzrobrbmc` tuyệt đối không thao tác.


## Cập nhật 28/11/2026 — Bổ sung Reset Phiếu yêu cầu bảo trì

- Đã bổ sung phạm vi Reset thứ tư: **Phiếu yêu cầu bảo trì** (gồm phiếu Bảo dưỡng, Sửa chữa và lịch sử thao tác trong `maintenance_request_events`).
- Phạm vi này độc lập với Reset Thiết bị, Vật tư và Checklist. Khi được duyệt, hệ thống gỡ liên kết ngược từ Checklist Run, xóa lịch sử thao tác trước rồi mới xóa Phiếu yêu cầu.
- Không xóa lịch bảo trì định kỳ/công việc trong `maintenance_tasks`, không xóa Checklist Run/Definition nếu không chọn Reset Checklist. Nếu Reset Thiết bị riêng, các Phiếu yêu cầu vẫn được giữ theo cơ chế chuyển đích thiết bị thành hệ thống như logic hiện tại.
- Đã cập nhật giao diện Admin doanh nghiệp, hàng đợi duyệt Superadmin, Edge Function nhận phạm vi mới, thống kê số phiếu/lịch sử trước khi gửi và số đã xóa sau khi thực hiện.
- Đã thêm migration `20261128120000_reset_maintenance_requests_scope.sql` và test kiểm tra phạm vi xóa; cập nhật danh sách migration đang chờ áp dụng trong `scripts/supabaseMigrationInventory.test.mjs`.
- Nhánh: `feature/reset-maintenance-requests`; PR **#87 OPEN / Draft**: https://github.com/Vodanhhp/BaoTri_Mini/pull/87.
- CI tại commit `969bd941a0dd9477b9af7f0c508af6320930be0d`: Build and test **SUCCESS**; Validate BAOTRI Mini **SUCCESS**.
- PR chưa merge. Migration chưa được áp dụng vào Supabase Test hoặc Production; Edge Function chưa deploy. Không có Reset nào được chạy và không có dữ liệu nào bị xóa.
- Bước tiếp theo: review migration/PR; chỉ sau khi được duyệt mới áp dụng migration và deploy Edge Function lên **Supabase Test** để kiểm thử luồng tạo yêu cầu → Superadmin duyệt → thống kê xóa, đồng thời xác nhận lịch bảo trì và Checklist vẫn được giữ nguyên. Tuyệt đối không tác động Production nếu chưa có phê duyệt riêng.


## Bổ sung trạng thái triển khai Test — 28/11/2026

- Đã phát hiện Supabase Test còn thiếu migration nền `20261127140000_fix_reset_checklist_cloud_dependencies`; đã áp dụng migration nền này trước.
- Đã tách và sửa migration `20261128120000_reset_maintenance_requests_scope` thành migration tăng cường độc lập (không lặp lại toàn bộ migration nền), sau đó áp dụng thành công vào **Supabase Test** `oyzhxgzltpdebpymuicb`.
- Đã deploy Edge Function `organization-asset-reset-requests` lên Test: trạng thái ACTIVE, version 2, JWT verification bật.
- Kiểm tra SQL sau triển khai: RPC 7 tham số tồn tại; RPC 6 tham số cũ đã được gỡ; chỉ `service_role` được EXECUTE RPC tạo yêu cầu (authenticated/anon không được phép); các cột phạm vi và audit mới đã tồn tại.
- Kiểm tra dữ liệu Test sau migration: `maintenance_requests=0`, `maintenance_request_events=0`, `maintenance_tasks=0`, `checklist_runs=0`, hai bảng yêu cầu Reset đều 0. Không có thao tác Reset nào được chạy; migration chỉ thay đổi schema/function.
- Build and test và Validate BAOTRI Mini đều SUCCESS tại commit migration tăng cường `829ef3ce4d960f471bec97774ced38131b123862`.
- Supabase Security/Performance Advisors trả về một số cảnh báo tồn tại từ cấu trúc hiện có (RLS enabled/no policy trong private tables, SECURITY DEFINER RPCs, unindexed FKs, unused indexes, multiple permissive policies); chưa có kết luận rằng các cảnh báo này phát sinh do migration mới. Không tự ý thay đổi phạm vi bảo mật ngoài yêu cầu.
- **Chưa kiểm thử giao diện E2E** vì chưa gửi yêu cầu Reset hoặc duyệt thực thi. PR #87 vẫn OPEN / Draft, chưa merge. Production không bị tác động.
- Bước tiếp theo: mở bản Preview từ PR #87, kiểm tra checkbox/phạm vi hiển thị và số lượng trước duyệt; sau đó chỉ tạo một yêu cầu thử nghiệm có xác nhận riêng và không nhấn duyệt thực thi cho đến khi đã rà soát chính xác phạm vi xóa. Vì Test hiện không có dữ liệu Phiếu yêu cầu, cần tạo dữ liệu thử nghiệm rõ ràng hoặc dùng tổ chức Test phù hợp trước khi xác minh số bản ghi xóa.


## Rà soát toàn app và bổ sung sửa Reset Phiếu yêu cầu — 28/11/2026

### Phạm vi đã rà soát bằng mã nguồn và test
- Phân quyền Admin/KTV/Viewer; thiết bị (trạng thái, Lưu kho, lịch sử, xóa mềm/khôi phục); kho vật tư Local/Cloud, hàng đợi và đồng bộ; phân trang Cloud; Checklist (mẫu, lịch, thao tác PC/mobile theo hợp đồng mã); Phiếu yêu cầu và lịch bảo dưỡng; Reset theo từng phạm vi; UI/CSS, xuất Excel và các test hồi quy.
- Trên nhánh sửa, GitHub Actions **297/297 unit tests PASS**, Build PASS. Đây là kiểm tra tự động/mã nguồn, không thay thế kiểm thử thao tác thực tế trên trình duyệt PC và điện thoại.
- Rà soát trước đó đã sửa ghi chú số lượng quyền trong `TIENDO.md` từ 26 thành 27; bổ sung xuất Excel cho thiết bị/vật tư theo bộ lọc hiện tại, không xuất ảnh và Viewer không có quyền xuất.

### Lỗi mới phát hiện và đã sửa trong PR #88
- Khi thiết bị nhận Reset Phiếu yêu cầu, Local trước đây xóa toàn bộ `maintenanceHistory`, làm mất cả lịch sử của lịch bảo dưỡng định kỳ dù lịch vẫn còn.
- Đã đổi thành chỉ xóa `recordType='request'`; lịch sử `recordType='task'` được giữ nguyên.
- Vì vậy, đường nhập lịch sử cũ cũng được nâng lên RPC có kiểm tra generation hiện tại. Lịch sử lịch bảo dưỡng hợp lệ còn thiếu trên Cloud vẫn có thể nhập; phiên bản cũ không thể nhập lại lịch sử Phiếu yêu cầu sau Reset.
- Test hồi quy mới kiểm tra giữ lịch sử lịch bảo dưỡng. PR #88 hiện Draft, chưa merge: https://github.com/Vodanhhp/BaoTri_Mini/pull/88.
- Supabase Test `oyzhxgzltpdebpymuicb` đã áp dụng migration `20261128163856_maintenance_request_reset_generation` và `20261128164529_maintenance_history_reset_generation`; RPC mới có quyền authenticated, không có quyền anon. Không thực hiện Reset và không xóa dữ liệu.

### Những việc còn thiếu / chưa xác nhận — cần ghi nhận
1. **E2E trình duyệt PC và điện thoại:** chưa có lượt kiểm thử đầy đủ các luồng tạo/sửa/hoàn thành phiếu, lịch bảo dưỡng, Checklist, vật tư, phân quyền Viewer và xung đột nhiều tab/thiết bị trên bản Preview/Production. Cần kiểm tra sau khi PR được triển khai đúng môi trường.
2. **Reset đa thiết bị:** người dùng đã xác nhận thao tác Reset hiện tại trả số lượng về 0; vẫn cần kiểm tra riêng thiết bị/trình duyệt khác đang mở hoặc offline, sau đó online lại, xác nhận không phục hồi dữ liệu cũ và không xóa lịch sử lịch bảo dưỡng.
3. **Checklist Local cũ → Cloud:** giao diện hiện có thống kê các scope/dữ liệu Checklist Local, nhưng chưa xác nhận có quy trình nhập/chuyển dữ liệu Checklist Local cũ lên Cloud an toàn tương tự Phiếu yêu cầu. Cần quyết định/thiết kế riêng; không tự xóa Local.
4. **Lịch bảo dưỡng định kỳ:** Cloud đang lưu `frequency` và từng lịch bảo dưỡng; chưa xác nhận có cơ chế tự sinh lịch kỳ tiếp theo sau khi hoàn thành. Cần chốt nghiệp vụ trước khi triển khai, không tự tạo bản ghi lịch mới.
5. **Local Preview:** đã có nhánh xử lý riêng `local-preview`; cần E2E xác nhận chuyển giữa Preview và tổ chức Cloud không lẫn dữ liệu, đặc biệt khi đổi tổ chức/tài khoản.
6. **Bảo mật Production theo Supabase Advisors (đọc tại 28/11/2026):** 15 bảng schema `private` bật RLS nhưng không có policy (INFO; cần xác nhận tiếp tục giữ private-schema-only access); 28 hàm `SECURITY DEFINER` callable bởi authenticated (WARN; không tự động là lỗ hổng, cần rà từng hàm/điều kiện membership); Leaked Password Protection đang tắt (WARN). Chưa thay đổi cấu hình hay quyền Production.
7. **Hiệu năng Production theo Advisors:** 43 foreign key chưa có covering index, 14 index chưa được dùng, và 1 cảnh báo nhiều SELECT policy trên `public.profiles`. Đây là cảnh báo cần đo tải/đối chiếu truy vấn trước khi thay đổi, không tự ý thêm/xóa index hoặc policy.
8. **Triển khai Production Reset Phiếu yêu cầu:** Production migration history hiện mới tới `20261127104407`; chưa có migration Reset Phiếu yêu cầu `20261128120000`, hai migration generation trong PR #88, và chưa triển khai các thay đổi Edge Function tương ứng. Chỉ triển khai sau phê duyệt riêng; thứ tự migration phải là scope Reset (#87), generation (#88), history generation (#88), sau đó deploy Edge Functions và giao diện.
9. **Kiểm thử dữ liệu Reset có số lượng khác 0:** Supabase Test hiện không có dữ liệu Phiếu yêu cầu/lịch sử/lịch bảo dưỡng/Checklist để xác minh số đếm xóa và các liên kết được giữ. Chưa tạo dữ liệu thử và chưa chạy Reset; cần bộ dữ liệu test riêng có phạm vi được xác nhận.

### Trạng thái an toàn
- PR #88: Draft / chưa merge. Main vẫn ở commit `367f1ab38a073b9dc55d08949f10b1af2b6f9787`.
- Supabase Test đã có hai migration mới; Production chưa thay đổi.
- Không chạy Reset, không xóa dữ liệu, không thay đổi R2, không thay đổi quyền/bảo mật Production trong lượt rà soát này.


## Bổ sung giao diện Giới thiệu / Liên hệ — 29/11/2026

- Đã thêm mục **Giới thiệu / Liên hệ** trong menu **Cài đặt** (dành cho tài khoản đã đăng nhập).
- Nội dung giới thiệu ngắn BAOTRI MINI; số điện thoại liên hệ `0912 500 396` có liên kết gọi `tel:`, email `tuanluongpham@gmail.com` có liên kết `mailto:`.
- Hạng mục được thêm trên nhánh `fix/maintenance-reset-generation`, cùng PR #88; chưa được đưa vào `main` và chưa lên website chính thức.
- Cần xác nhận build/CI và kiểm tra giao diện desktop/mobile trước khi merge. Việc đưa mã Reset lên Production vẫn phụ thuộc các migration/Edge Function Production được phê duyệt và triển khai đúng thứ tự; không tự ý chạy Reset hoặc xóa dữ liệu.


## Ghi chú tích hợp lên nhánh main — 29/11/2026

- Mục **Giới thiệu / Liên hệ** đã được triển khai trực tiếp trên `main` tại commit `c0bcb20f539067006a87b67d15bc479d987dc7f8`, dùng component `src/AboutContactPanel.tsx` và menu **Cài đặt → Giới thiệu / Liên hệ**. Thông tin hiển thị: `0912 500 396`, `tuanluongpham@gmail.com`.
- Các sửa lỗi Reset generation và bảo toàn lịch sử bảo dưỡng đang được chuyển tiếp từ PR #88 sang nhánh release dựa trên HEAD `main` mới nhất; cần CI và review trước khi merge.
- Production Supabase chưa được cập nhật. Không đưa frontend gọi RPC mới lên production trước khi các migration phụ thuộc được áp dụng đúng thứ tự và Edge Function được triển khai sau phê duyệt riêng.


## Bổ sung tài liệu chuẩn giao diện Thiết bị và Kho vật tư — 29/11/2026

- Đã đưa hai tài liệu chuẩn giao diện vào `main`: `THIETBI.md` và `VATTU.md`.
- Đây là tài liệu tham chiếu cho cấu trúc banner, Plan/Catalog Snapshot, màu sắc, bảng, responsive desktop/tablet/mobile, ảnh và tem QR hiện hành.
- Các tài liệu không thay đổi code nghiệp vụ, giới hạn ảnh, dữ liệu, Supabase hay Cloud Sync.
- Component `src/OrganizationPlanSummary.tsx` hiện đã được dùng chung trên Dashboard, Thiết bị và Kho vật tư; thông tin Plan lấy từ Catalog Snapshot thực tế.


## Rà soát tổng thể và đồng bộ migration Production — 29/11/2026

- Supabase Production `BAOTRI Mini New` (`dskeaiyvldiwlsfqkboq`) đang ACTIVE_HEALTHY, có **92 migration đã ghi nhận**. Đối chiếu 99 file SQL trong repo cho thấy 92 file tương ứng Production; **39 file có prefix khác version thực tế** do lịch sử apply qua MCP. Đã đổi tên nguồn theo version Production, giữ nguyên nội dung SQL; cập nhật các đường dẫn trong test và inventory. Đây chỉ là sửa source/history mapping, không chạy SQL, không sửa schema hay dữ liệu.
- Còn **7 migration chưa áp dụng Production**: `maintenance_schedule_cloud_rpcs`, `maintenance_cloud_fk_indexes`, `fix_maintenance_task_generated_id`, `maintenance_legacy_local_import`, `preserve_legacy_maintenance_timestamps`, `maintenance_tasks_write_only_via_rpc`, `checklist_maintenance_fk_covering_indexes`. Một số đã được thay thế bởi migration Production khác; không tự đẩy bất kỳ migration nào trong số này.
- Reset Phiếu yêu cầu: PR #87 và #90 đã MERGED; migration scope Reset và hai migration generation đã được ghi nhận trên Production; Edge Functions liên quan đang ACTIVE. Không chạy Reset và không xóa dữ liệu.
- PR #88 là nhánh cũ chứa phần đã được đưa qua PR #90; PR #14 (quản lý tài khoản), #13 (Smart Equipment ID), #27/#28/#29/#19 (migration/Cloud asset source) là các nhánh cũ hoặc nội dung đã có trên main/Production; không cần merge lại. PR #15 còn Draft, nhưng main đã có chuẩn bảng dùng chung; không merge nhánh cũ bị phân kỳ. PR #49 chủ yếu là tài liệu cũ.
- Các cảnh báo Supabase Advisors là mục rà soát bảo mật/hiệu năng riêng; không tự ý thay policy, SECURITY DEFINER, index hoặc quyền Production trong đợt này.
- Kiểm thử E2E PC/mobile, camera QR trên điện thoại thật và kiểm thử Reset đa thiết bị vẫn chưa được xác nhận bằng thao tác thực tế. Không chạy Reset thật để kiểm thử.
- Phần ảnh được để dành cho buổi làm việc tiếp theo; không thay đổi kho ảnh hay dữ liệu ảnh trong đợt này.


## Audit checkpoint Production và repository — 29/11/2026

- Rà soát chỉ đọc trên Supabase Production `dskeaiyvldiwlsfqkboq`: **92 migration đã ghi nhận**; repo có 99 file SQL, trong đó 92 file khớp version Production và 7 file chưa áp dụng Production.
- PR #95 đã được merge tại `7ef5cc55f7e352821b1688632955a5b581fa1a9b`: đổi tên **39 file migration** để prefix version khớp lịch sử Production, giữ nguyên nội dung SQL và cập nhật test paths. Không chạy migration hoặc thay đổi database.
- Supabase Test hiện có 71 migration với lịch sử version khác Production; chỉ 7 prefix file hiện tại khớp Test. **Không chạy `supabase db push` hoặc áp dụng lại toàn bộ migration source lên Test** trước khi có kế hoạch reconcile riêng, vì có thể bị nhận diện là migration mới.
- Bảy file chưa áp dụng Production: `maintenance_schedule_cloud_rpcs`, `maintenance_cloud_fk_indexes`, `fix_maintenance_task_generated_id`, `maintenance_legacy_local_import`, `preserve_legacy_maintenance_timestamps`, `maintenance_tasks_write_only_via_rpc`, `checklist_maintenance_fk_covering_indexes`. Không tự động apply; một số hiệu ứng đã được thay thế/đưa vào migration Production khác. Quyền bảng `maintenance_tasks` đã xác minh read-only: authenticated có SELECT nhưng không có INSERT/UPDATE/DELETE.
- Production có các migration Reset Phiếu yêu cầu và hai migration generation; Edge Function `organization-asset-reset-requests` và `platform-manage-asset-reset-requests` đang ACTIVE, JWT verification bật. Không chạy Reset, không xóa dữ liệu.
- Các hạng mục UI/logic đã có trong main gồm Smart Equipment ID, quản lý tài khoản, Plan/Catalog dùng chung, Dashboard, Checklist Admin/KTV, Reset generation và cảnh báo kết nối Internet. PR cũ đã được đóng khi xác nhận nội dung đã có hoặc được thay thế.
- Không sửa schema, dữ liệu, quyền, Edge Functions hay cấu hình Supabase trong đợt audit này.
- Chưa nghiệm thu E2E đầy đủ trên trình duyệt PC/điện thoại thật; cần kiểm tra QR camera trên điện thoại, phân quyền Viewer, đồng bộ offline/nhiều thiết bị và Reset đa thiết bị trong phiên kiểm thử có kiểm soát.
- Phần ảnh để buổi tiếp theo: thiết kế kho ảnh Cloud và chuyển ảnh Local an toàn; không thay đổi dữ liệu ảnh hiện có.


## Khắc phục cảnh báo npm audit — 29/11/2026

- CI phát hiện 2 lỗ hổng Moderate theo chuỗi phụ thuộc `exceljs@4.4.0 → uuid@8.3.2` (GHSA-w5hq-g745-h8pq).
- Đã thêm npm override `uuid: ^11.1.1`, cập nhật `package-lock.json`, giữ nguyên `exceljs@4.4.0`; không dùng `npm audit fix --force` và không hạ major ExcelJS.
- Thêm test round-trip: tạo workbook, ghi buffer, đọc lại và kiểm tra dữ liệu tiếng Việt.
- PR #96 đã merge vào `main` tại `57ce91610cea31cfcf9cccff9346e837b5f3e9de`.
- Kết quả xác minh trên nhánh trước khi merge: `npm audit` 0 vulnerabilities; test và build pass. Sau merge, CI main **320/320 tests PASS**, Build PASS, GitHub Pages Deploy PASS.

## Cập nhật tiến độ phiên làm việc — 29/11/2026 (Checklist, Dashboard và trạng thái đồng bộ)

### Checklist: quyền Admin/KTV trên Production
- Người dùng đã xác nhận cho phép cập nhật phân quyền Checklist trên Supabase Production `dskeaiyvldiwlsfqkboq`.
- Đã áp dụng migration `20261129151527_checklist_admin_technician_access.sql` (version Production `20261129151527`).
- Cấp `checklist.template.manage` cho các role KTV hệ thống ở tất cả tổ chức hiện có; cập nhật hàm seed role để tổ chức mới cũng có quyền này.
- Các backend RPC `claim_checklist_task`, `complete_checklist_task`, `release_checklist_task`, `complete_checklist_manual_run` cho phép Admin hoặc KTV thực hiện; `save_checklist_definition` bỏ giới hạn Admin-only và mặc định người phụ trách `Admin, KTV`.
- Viewer vẫn chỉ xem: không có `checklist.template.manage` hoặc `checklist.result.create`. Đã kiểm tra permission matrix trên các tổ chức hiện có.
- Không cập nhật dữ liệu Checklist đang có, không đổi trạng thái vận hành và không xóa dữ liệu.
- Repo đã cập nhật migration và test tương ứng: `src/ChecklistPanel.tsx`, `scripts/checklistModule.test.mjs`, `scripts/supabaseMigrationInventory.test.mjs`. Migration được đánh dấu đã áp dụng Production.
- Build run `46277618888` và Deploy run `46277618880` đã SUCCESS tại commit `86079458`.

### Dashboard và lịch sử Checklist
- Tab Checklist: bổ sung nút **In phiếu A4** cho từng bản ghi lịch sử; định dạng ngày giờ `DD-MM-YYYY HH:mm`.
- Chuyển thông báo Checklist vào tab **Thông báo** cạnh Báo cáo; giữ dữ liệu Local hiện có, không thay đổi QR hoặc quyền.
- Tách 5 chỉ số Dashboard Checklist thành 5 ô riêng, không gộp Không đạt và Bỏ qua.
- Dashboard Tổng quan: từng khoang Thiết bị, Kho vật tư, Bảo dưỡng – Sửa chữa và Checklist có thể bấm trực tiếp; bỏ nút “Mở …”.
- Icon của các module đặt trong từng ô thống kê tương ứng. Người dùng đã xác nhận vị trí icon Checklist đúng ý.

### Cảnh báo mất kết nối Internet
- Đã triển khai thông báo trạng thái kết nối: mất kết nối hiển thị màu đỏ; kết nối lại hiển thị màu xanh và tự ẩn sau khoảng 4 giây; có cleanup event listeners/timer.
- Cần phân biệt trạng thái trình duyệt báo offline với trường hợp Internet còn nhưng Supabase/backend không truy cập được; không được báo lưu thành công khi backend chưa xác nhận.
- Commit được ghi nhận trong lịch sử trao đổi: `a849d6a`. Khi audit tiếp cần kiểm tra lại code và workflow thực tế, không mặc định `navigator.onLine` chứng minh backend đang hoạt động.

### Trạng thái dữ liệu thiết bị trên menu Trang chủ
- Thay nhãn tĩnh “Dữ liệu thiết bị Local” bằng trạng thái động theo đồng bộ:
  - Mất kết nối · Chưa thể đồng bộ
  - Đang đồng bộ dữ liệu…
  - Có dữ liệu chờ đồng bộ
  - Dữ liệu thiết bị · Đồng bộ đám mây
  - Dữ liệu thử nghiệm Local
  - Không xác nhận được trạng thái đồng bộ
- Đọc hàng đợi IndexedDB theo organization, gồm asset mutations/import queue/history/group changes và inventory mutations; trạng thái hiển thị được cập nhật khi có sự kiện online/offline, yêu cầu sync và khi luồng sync chạy.
- Hai commit đã ghi nhận trên `main`:
  - `1969d5f882e6a692ff5dfb5fe64f8ea45426c6e9` — cập nhật `src/App.tsx`.
  - `b42223a187509afe9a784be8f49e61ae37766b56` — cập nhật `src/style.css`.
- Tại thời điểm ghi mục này, Build/Test run `46283549441` đã ở trạng thái `in_progress`; Deploy run `46283573275` ở trạng thái `pending/queued`. Chưa xác nhận Build/Deploy hoàn tất. Run Deploy cũ `46283549428` bị cancelled sau commit tiếp theo.
- Các điểm cần kiểm tra trước khi kết luận hoàn tất:
  1. Kiểm tra import icon `WifiOff`/`Wifi` trong `src/App.tsx` và kết quả TypeScript build.
  2. Xác minh state “đã đồng bộ” chỉ hiển thị khi có bằng chứng sync Cloud thành công; không suy ra chỉ từ việc hàng đợi rỗng.
  3. Kiểm tra quyền Cloud, Local Preview, đổi organization/tài khoản và trường hợp không có quyền sync.
  4. Kiểm tra listener `baotri:sync-request`, cập nhật trạng thái pending và cleanup effect/dependency.
  5. Poll Build/Test và Deploy run mới nhất; chỉ ghi SUCCESS khi workflow đã completed với conclusion success.

### Việc còn tiếp tục
- Yêu cầu rà soát tổng thể lỗi và triển khai các sửa lỗi còn thiếu lên `main` vẫn chưa được hoàn tất trong phiên này; tiếp tục sau khi xác minh hai commit trạng thái đồng bộ ở trên.
- Buổi làm việc tiếp theo dự kiến tập trung thiết kế và triển khai phần hình ảnh. Định hướng đã thống nhất trước đó: đánh giá kho ảnh Cloud (tạm chọn Cloudflare R2), metadata và object key tách theo tổ chức/đối tượng; upload/xóa qua backend xác thực; ảnh Local hiện có phải được giữ nguyên và chuyển Cloud có kiểm tra/retry idempotent. Chưa tạo bucket, chưa cấu hình R2 và không tự ý thay đổi dữ liệu ảnh.
- Người dùng yêu cầu lưu lịch sử và quyết định quan trọng vào `TIENDO.md` để phiên sau tiếp tục đúng trạng thái.

### Ràng buộc không thay đổi
- Không chuyển hosting sang Cloudflare Pages; giữ nguyên hosting/domain/DNS hiện tại.
- Không tự ý thay đổi Supabase Production ngoài các thao tác đã được người dùng phê duyệt rõ ràng.
- Không merge PR, chạy Reset hoặc xóa dữ liệu nếu chưa có phê duyệt riêng.

## Quyết định quy trình phát triển sau khi có khách hàng — 29/11/2026

- Người dùng thống nhất định hướng: khi BAOTRI Mini có khách hàng thật, mọi thay đổi code/tính năng/sửa lỗi cần đi qua nhánh kiểm thử trước; chỉ sau khi kiểm thử và được chấp nhận mới tích hợp vào `main` và triển khai Production.
- Quy trình mục tiêu:
  1. Tạo nhánh công việc từ `main` cho từng tính năng hoặc nhóm sửa lỗi.
  2. Phát triển và chạy unit tests, type-check/build, kiểm tra migration inventory và các kiểm tra bảo mật liên quan.
  3. Đưa lên môi trường Test/Preview riêng, kết nối **Supabase Test**; không dùng dữ liệu khách hàng Production.
  4. Kiểm thử nghiệp vụ thực tế trên Test (PC/mobile, phân quyền Admin/KTV/Viewer, đồng bộ, dữ liệu và các tình huống lỗi phù hợp).
  5. Chỉ khi đạt yêu cầu và có phê duyệt mới merge Pull Request vào `main`.
  6. Triển khai Production theo release có kiểm soát; migration và Edge Function phải đúng thứ tự, có backup/rollback plan phù hợp. Xác minh deployment và smoke test sau phát hành.
- Phân tách môi trường mục tiêu:
  - Development: nhánh làm việc, dữ liệu/môi trường phát triển riêng khi cần.
  - Test/Staging: bản Preview để nghiệm thu, kết nối Supabase Test `oyzhxgzltpdebpymuicb`.
  - Production: `main` và Supabase Production `dskeaiyvldiwlsfqkboq`; chỉ nhận thay đổi đã được kiểm thử và phê duyệt.
- Không được hiểu rằng merge `main` tự động đồng nghĩa với việc đã kiểm thử đủ; cần có điều kiện bảo vệ nhánh và quy trình release rõ ràng.
- Trước khi có khách hàng, vẫn có thể tiếp tục sửa trực tiếp `main` theo cách hiện tại nếu phạm vi nhỏ và an toàn; nhưng cần kiểm tra CI và trạng thái triển khai. Khi bắt đầu onboarding khách hàng thật, phải chuyển quy trình trước khi đưa dữ liệu/vận hành thật vào Production.
- Đây là quyết định định hướng quy trình; **chưa thay đổi branch protection, workflow, hosting, domain, Supabase project hoặc cấu hình triển khai**. Việc thiết lập pipeline Test/Production sẽ được lên kế hoạch riêng và chỉ thực hiện sau khi rà soát toàn bộ cấu hình hiện tại, không tự ý chuyển hosting.

## Yêu cầu thiết kế sao lưu/khôi phục riêng từng doanh nghiệp — 29/11/2026

- Người dùng yêu cầu có chức năng **sao lưu và khôi phục riêng cho từng doanh nghiệp** trong trang Quản trị nền tảng của Super Admin.
- Hai chức năng này phải độc lập với các mục Reset dữ liệu khách hàng hiện có. Reset là nghiệp vụ xóa theo phạm vi; Backup/Restore là nghiệp vụ bảo vệ và phục hồi dữ liệu, tuyệt đối không dùng chung luồng xóa/reset để thực hiện restore.
- Phạm vi mong muốn:
  - Từ hồ sơ từng doanh nghiệp, Super Admin có thể tạo backup thủ công, xem danh sách các bản backup, thời điểm/trạng thái/dung lượng, tải bản backup và chọn bản để khôi phục.
  - Có thể thiết kế bổ sung backup định kỳ tự động, chính sách lưu giữ nhiều phiên bản và cảnh báo khi backup thất bại.
  - Restore phải giới hạn đúng organization/tenant được chọn; không làm ảnh hưởng dữ liệu doanh nghiệp khác.
  - Trước khi restore phải kiểm tra tính toàn vẹn, phiên bản schema/format, organization identity và quan hệ dữ liệu; yêu cầu xác nhận rõ ràng, ghi audit log đầy đủ. Có phương án backup trạng thái hiện tại trước khi ghi đè/khôi phục.
  - Cần quyết định rõ restore theo kiểu thay thế toàn bộ dữ liệu tenant hay phục hồi chọn lọc; không mặc định ghi đè khi chưa chốt nghiệp vụ.
- Các vùng dữ liệu phải khảo sát để đưa vào backup: dữ liệu nghiệp vụ trong database theo organization (thiết bị, lịch sử, vật tư, Checklist, phiếu yêu cầu, lịch bảo trì, thành viên/phân quyền và cấu hình tenant phù hợp); file/ảnh/object storage phải có manifest và cơ chế backup riêng, không giả định ảnh trong database.
- Nơi lưu trữ đang được cân nhắc: host riêng, Supabase Storage hoặc GitHub. Định hướng tư vấn ban đầu: GitHub chỉ nên lưu mã nguồn/tài liệu, không dùng làm kho backup dữ liệu khách hàng; Supabase Storage private hoặc object storage/host riêng có kiểm soát truy cập là các lựa chọn cần đánh giá. Nên có ít nhất một bản sao độc lập với Supabase Production để giảm rủi ro mất cả dữ liệu lẫn backup khi sự cố cấp project/provider.
- Yêu cầu an toàn: backup mã hóa khi lưu/truyền, quyền truy cập tối thiểu (backend/service role, không public), checksum/manifest, retention policy, audit log, chống tạo/xóa nhầm và kiểm thử restore định kỳ trên môi trường cách ly.
- Đây hiện là yêu cầu/định hướng thiết kế, **chưa triển khai code, chưa tạo bucket, chưa cấu hình host/storage, chưa xuất hoặc di chuyển dữ liệu Production**. Cần thiết kế chi tiết và phê duyệt riêng trước khi thực hiện.


## Chốt phạm vi giai đoạn đầu Backup/Restore — 29/11/2026

- Người dùng xác nhận giai đoạn hiện tại **chỉ xây dựng và chỉnh sửa trong trang Quản trị nền tảng (Super Admin)**.
- Không thay đổi các giao diện/trang dành cho doanh nghiệp, Admin, KTV hoặc Viewer trong giai đoạn này.
- Giai đoạn 1 tập trung thiết kế và triển khai backup riêng từng doanh nghiệp trên Supabase Storage private; định dạng backup cần độc lập với nơi lưu trữ để sau này có thể tải về hoặc chuyển sang kho khác.
- Chưa triển khai đồng bộ tự động với máy tính cá nhân. Trước mắt có thể cho Super Admin tải file backup thủ công về máy nếu cần; cơ chế đồng bộ vào thư mục riêng trên máy tính sẽ là giai đoạn sau.
- Restore được định hướng là **khôi phục chọn lọc theo nhóm dữ liệu**, có kiểm tra quan hệ/phụ thuộc, xem trước tác động, backup trạng thái hiện tại trước khi khôi phục và audit log. Chi tiết cách xử lý bản ghi xung đột (bổ sung bản ghi thiếu hay thay thế dữ liệu hiện tại) vẫn cần thiết kế và xác nhận riêng.
- Trong tương lai, sẽ có một đợt riêng để rà soát và chỉnh sửa mục Backup/Restore ở trang doanh nghiệp. Khi đó cần tái sử dụng cơ chế backup/restore dùng chung, nhưng không tự ý mở rộng phạm vi giao diện hiện tại.
- Các quyết định trên chỉ ghi nhận phạm vi và lộ trình; **chưa tạo bucket, chưa cấu hình Storage, chưa sửa schema/migration/Edge Function, chưa triển khai code và chưa thao tác dữ liệu Supabase Production**. Mọi thay đổi hạ tầng/dữ liệu cần thiết kế và phê duyệt riêng.


## Super Admin — khắc phục truy cập và xác nhận Tổng quan — 30/11/2026

### Phạm vi và môi trường
- Công việc tiếp tục trên repo `Vodanhhp/BaoTri_Mini`, Supabase project **BAOTRI Mini New** (`dskeaiyvldiwlsfqkboq`). Không dùng project Supabase cũ `BAOTRI-Mini-Test` cho các thao tác của phiên này.
- Môi trường kiểm thử là Preview của nhánh `feature/superadmin-new-project`; URL Preview đã dùng để xác minh: `https://baotri-mini-l3mtxc3vo-tuanluongpham-8256.vercel.app`.
- Production `https://baotri.vieclamhp247.com` không được thay đổi trong phiên này. Không merge PR, không chạy migration, không thay đổi dữ liệu tenant và không thực hiện thao tác Production ngoài phạm vi đã được phê duyệt.

### Sửa lỗi quyền truy cập Super Admin
- Tài khoản chủ nền tảng dự kiến: `tuanluongpham1980@gmail.com`; tài khoản này là platform owner, không cần và không được tự thêm vào membership của doanh nghiệp chỉ để mở trang Super Admin.
- Tài khoản `tuanluongpham@gmail.com` là tài khoản quản trị tenant ở các tổ chức; không nhầm hai tài khoản/loại quyền này.
- Nguyên nhân đã xác định ở luồng trước: CORS của Edge Function `platform-check-access` chưa chấp nhận Preview origin nên việc xác minh platform owner thất bại và ứng dụng có thể rơi xuống luồng tenant, gây thông báo chưa được cấp tổ chức.
- Edge Function `platform-check-access` đã được người dùng cho phép deploy riêng lên **BAOTRI Mini New**; trạng thái đã xác minh: **ACTIVE, version 3, verify_jwt=true**. CORS giữ production và localhost, đồng thời chấp nhận Preview origin dạng `https://baotri-mini-*.vercel.app`. Không đọc/hiển thị secret; chưa xác minh được giá trị/presence của `PLATFORM_OWNER_EMAIL` vì công cụ không cho đọc secret.
- PR #98 (`feature/superadmin-new-project` → `main`) vẫn **OPEN / DRAFT**, chưa merge. PR có xử lý lỗi ở App để không âm thầm biến lỗi xác minh platform access thành thông báo không có membership. CI/build đã xanh ở các run được ghi nhận trước đó; không xem việc này là phê duyệt merge.
- Link PR: https://github.com/Vodanhhp/BaoTri_Mini/pull/98

### Tổng quan Super Admin đã hiển thị dữ liệu thành công
- Người dùng đăng nhập bằng tài khoản Super Admin trên Preview và xác nhận trang Quản trị nền tảng đã tải được dữ liệu Tổng quan.
- Số liệu nhìn thấy trên giao diện tại thời điểm kiểm tra:
  - Tổ chức: **2** (đang hoạt động **2**, tạm ngưng **0**).
  - Tài khoản Auth duy nhất: **4** (đã xác nhận **4**, chưa xác nhận **0**).
  - Tổng membership: **3**.
  - Membership đang hoạt động: **3** (được mời/chờ xác nhận **0**, tạm ngưng **0**).
- Đây là bằng chứng luồng truy cập và tải dữ liệu của trang **Tổng quan** hoạt động trên Preview. Chưa được hiểu là các module Quản lý tổ chức, Duyệt yêu cầu, Cấp dịch vụ hoặc Công cụ dữ liệu đã được kiểm thử/nghiệm thu.

### Edge Function platform-get-overview
- Trên project **BAOTRI Mini New** (`dskeaiyvldiwlsfqkboq`), source được đọc xác nhận đang ở **version 7, ACTIVE, verify_jwt=true**.
- Version 7 đã có CORS regex chấp nhận Preview URL dạng `https://baotri-mini-[a-z0-9-]+.vercel.app`; source cũng giữ origin Production. Preview URL đã nêu ở trên phù hợp mẫu này.
- Lưu ý chính xác: trong lượt kiểm tra gần nhất, version 7 đã có thay đổi CORS nên **không thực hiện deploy mới** cho `platform-get-overview` ở lượt đó. Không ghi nhận nhầm là vừa deploy version mới.
- Function xác thực JWT qua Auth Admin API, kiểm tra email đã xác thực với `PLATFORM_OWNER_EMAIL`, sau đó tổng hợp organizations, memberships, catalog và số lượng Auth users. Không đưa service-role key hoặc secret ra frontend/Git.

### Việc tiếp theo khi mở lại dự án
1. Tiếp tục kiểm thử **chỉ trên Preview/Test**, bắt đầu từ các mục trong Super Admin: Quản lý tổ chức, Duyệt yêu cầu và Cấp dịch vụ; kiểm tra cả thao tác đọc, trạng thái rỗng, lỗi quyền và phản hồi khi backend lỗi.
2. Riêng mục **Công cụ dữ liệu** phải giữ đúng giới hạn Super Admin; kiểm tra nội dung và quyền truy cập trước khi thao tác. Không thực hiện backup/restore thật hoặc thay đổi dữ liệu nếu chưa có bước xác nhận/phê duyệt cụ thể.
3. Kiểm tra lại tài khoản owner và routing/guard trong Preview nếu xuất hiện sai lệch; không tự thêm owner vào tenant membership để né lỗi.
4. Giữ PR #98 ở trạng thái Draft/Open cho đến khi các phần liên quan được kiểm thử và người dùng cho phép merge.
5. Không thay đổi giao diện/nghiệp vụ tenant trong phạm vi công việc Super Admin hiện tại; không tác động Production, DNS, hosting hoặc cấu hình triển khai khi chưa được phê duyệt riêng.

### Trạng thái kết thúc phiên 30/11/2026
- Người dùng đã xác nhận màn hình Tổng quan hiển thị số liệu nêu trên và đồng ý kết quả kiểm tra bước này.
- Có thể tiếp tục từ mục **kiểm thử các chức năng còn lại của Super Admin trên Preview**. Không cần làm lại phần Tổng quan trừ khi phát sinh lỗi.


## Danh mục thiết bị — STT, phân trang và thao tác sửa dạng icon — 30/11/2026

- Người dùng yêu cầu thực hiện trực tiếp trên nhánh `main`; xác nhận dự án hiện chưa có khách hàng sử dụng. Phạm vi chỉ là giao diện danh mục thiết bị, không thay đổi nghiệp vụ hoặc dữ liệu.
- Đã rà soát chuẩn `THIETBI.md`: giữ banner xanh, typography, panel, CSS variables/theme sáng-tối và bố cục bảng/wrapper hiện hành; cập nhật chuẩn UI tương ứng trong file này.
- `src/App.tsx`: thêm cột STT; phân trang mặc định 10 thiết bị/trang, tùy chọn 10/25/50; số STT liên tục theo kết quả lọc/sắp xếp; tự về trang 1 khi thay đổi bộ lọc hoặc số dòng/trang; thay nút chữ “Sửa” bằng icon Pencil có tooltip và aria-label, giữ nguyên hàm mở form và quyền sửa.
- `src/style.css`: thêm nền luân phiên rất nhạt theo màu chủ đạo xanh lá, dùng token theme và giữ màu riêng cho trạng thái; bổ sung style phân trang/nút icon, cập nhật độ rộng cột sau khi thêm STT.
- Đã cập nhật quy chuẩn trong `THIETBI.md`. Không thay đổi Supabase, migration, dữ liệu, Production config hoặc quyền truy cập.
- Các commit trên main:
  - App: `e3bb9c3d1d4c1082d1bb85b9676e02d4ccc7407b`
  - CSS: `59a19dabc37376ecd3fe07ef0778f6919547e60a`
  - Chuẩn UI: `9ef0ee746c32dfb2f37ad008f4bdaeab91098e0a`
- GitHub Actions cho commit mới nhất đã được kích hoạt: Build and test run `46336627197`; Deploy to GitHub Pages run `46336627187`. Tại thời điểm ghi nhận, cả hai còn `in_progress`; chưa kết luận build/test hoặc deploy thành công. Cần kiểm tra kết quả Actions trước khi xác nhận hoàn tất.
- Chưa kiểm tra trực tiếp giao diện trên trình duyệt/điện thoại. Sau khi CI/Pages hoàn tất, người dùng cần mở trang danh mục để nghiệm thu thực tế.


### Bổ sung kiểm thử và trạng thái CI — 30/11/2026
- Lần CI đầu sau thay đổi UI phát hiện một test giao diện cũ đang cố định `colSpan={6}`; bảng hiện có thêm cột STT nên trạng thái rỗng hợp lệ cần `colSpan={7}`. Không phải lỗi nghiệp vụ; đã cập nhật assertion và thêm test kiểm tra STT/phân trang/icon Pencil trong `scripts/equipment-menu-ui.test.mjs`.
- Commit test: `ffeceb4d6fae785a56c1a1a8f9e8ce967bfcfabd`.
- CI rerun Build and test: `46336746603`; GitHub Pages: `46336746643`. Lần kiểm tra gần nhất cả hai còn đang chạy; không được coi là đã pass hoặc đã deploy cho đến khi kiểm tra kết quả cuối.


### Bổ sung icon xóa trong danh mục thiết bị — 30/11/2026
- Theo yêu cầu bổ sung, thay nút chữ **Xóa** bằng icon thùng rác, đặt ngay cạnh icon cây bút trong cột thao tác.
- Giữ nguyên điều kiện `canDelete`, chỉ hiện với thiết bị chưa xóa; giữ nguyên hàm `deleteAsset(asset)` nên không thay đổi nghiệp vụ xóa mềm và xác nhận hiện có. Nút có `aria-label` và tooltip để vẫn rõ nghĩa khi dùng icon.
- CSS dùng cùng kích thước/hình dạng với nút sửa, màu cảnh báo nhẹ; không thay đổi bố cục hoặc quyền sửa/xóa.
- Đã bổ sung test xác nhận icon Trash2, class nút xóa và nhãn trợ năng.
- Commit App: `7765ca535ee2990b496f228067e65e277594878f`; CSS: `9b8a8a82fa416a90e6bc8746e1e3ed96c7294adb`; test: `a8d900a27e5cfc1c3e1e169ee9278825ee5d42c2`.
- GitHub Actions sau các commit này cần được kiểm tra trạng thái cuối trước khi xác nhận build/deploy thành công; chưa kiểm thử trực tiếp giao diện trình duyệt.


## Chuẩn hóa bảng dữ liệu nghiệp vụ doanh nghiệp — 30/11/2026
- Phạm vi đã được người dùng xác nhận: màn hình nghiệp vụ doanh nghiệp; không áp dụng khu vực Superadmin. Thực hiện trên nhánh feature/business-table-standard, chưa merge và không tác động Production.
- Bảng phiếu yêu cầu/lịch bảo dưỡng và báo cáo dùng wrapper/class bảng chuẩn; giữ nguyên cột, thao tác, phân quyền và dữ liệu.
- Bổ sung màu hàng xen kẽ rất nhạt theo màu xanh chủ đạo, hover nhẹ và hỗ trợ theme sáng/tối. Bảng in và khu vực Superadmin không bị tác động.
- Lịch sử giao dịch kho giữ nguyên append-only, chỉ đọc; không thêm nút sửa/xóa.
- Cập nhật docs/UI_TABLE_STANDARD.md và scripts/uiConsistency.test.mjs. Cần chạy CI và kiểm tra trực quan desktop/tablet/mobile trước nghiệm thu.

- Danh mục vật tư: thêm STT theo kết quả lọc và phân trang mặc định 10 dòng, tùy chọn 10/25/50; đồng bộ giữa bảng desktop và thẻ mobile. Xuất Excel vẫn lấy toàn bộ kết quả lọc, không giới hạn ở trang hiện tại.


## Đưa chuẩn hóa bảng nghiệp vụ lên Production — 30/11/2026
- Theo xác nhận trực tiếp của người dùng, PR #99 đã được chuyển sang Ready và merge vào `main` bằng squash merge. Merge commit: `ec5c3dec2021ad6edcd7a8bb5abefbc594e9f900`.
- Phạm vi đã lên Production: chuẩn hóa bảng nghiệp vụ doanh nghiệp; danh mục vật tư có STT/phân trang; bảng phiếu yêu cầu, lịch bảo dưỡng và báo cáo dùng chuẩn giao diện chung. Superadmin không nằm trong phạm vi; không thay đổi nghiệp vụ, quyền, dữ liệu hoặc cấu hình Supabase.
- GitHub Actions trên merge commit: Build and test run `46338915078` — success; Deploy to GitHub Pages run `46338915210` — success.
- Vercel project `baotri-mini-new`, Production deployment `dpl_DLcLac2bt9LNFmM8qb7rqdsNvoHw` — READY; commit đúng merge SHA; domain `https://baotri.vieclamhp247.com` đã được gắn vào deployment.
- Việc merge/deploy đã hoàn tất. Còn nghiệm thu giao diện thực tế ở desktop/tablet/mobile; nếu phát hiện điểm chưa hợp lý, sửa tiếp theo yêu cầu.


## Gộp thao tác danh mục vật tư trên mobile — 30/11/2026
- Theo yêu cầu người dùng, giao diện thẻ vật tư trên điện thoại đã gom In phiếu, Nhập kho, Xuất kho, Kiểm kê/điều chỉnh, Sửa thông tin và Lưu trữ vật tư vào một menu “Thao tác”, thống nhất với bảng desktop.
- Giữ nguyên điều kiện quyền hiện có: giao dịch kho theo `canAdjust`, sửa theo `canUpdate`, lưu trữ theo `canDelete && isAdmin`; vật tư đã lưu trữ không hiện các thao tác thay đổi kho/sửa/lưu trữ. In phiếu vẫn giữ nguyên hành vi.
- Không tạo thêm chức năng xóa cứng; “Lưu trữ” tiếp tục dùng hàm lưu trữ hiện tại và giữ lịch sử giao dịch.
- Bổ sung CSS menu mobile và test UI consistency. Không thay đổi dữ liệu, schema, Supabase hoặc khu vực Superadmin.
- Commits: App `7cd13f7251b724651744a88d13ca0267432e9270`; CSS `5ae3d8ddafabec6bb31c6440615a9fbc51127fcc`; test `1ec2919758c7a4b428bec5550a9b1c780dea4636`.
- Chờ CI và Production deployment hoàn tất trước khi xác nhận phát hành.


## Tách riêng Checklist, Bảo trì và Sửa chữa — 30/11/2026
- Theo yêu cầu người dùng, đổi tên menu **Kiểm tra định kỳ** thành **Checklist**; đổi menu nghiệp vụ hiện tại thành **Sửa chữa** và bổ sung menu **Bảo trì** riêng.
- Menu Sửa chữa chỉ tạo/hiển thị phiếu phát sinh có loại nghiệp vụ **Sửa chữa**; không có lịch định kỳ.
- Menu Bảo trì hiển thị lịch/công việc bảo dưỡng định kỳ hiện có, cho phép thêm lịch, cập nhật trạng thái và xuất Excel. Dữ liệu lịch bảo dưỡng cũ được giữ nguyên, không migrate/xóa.
- Ba nghiệp vụ có lịch sử riêng; trong chi tiết thiết bị, lịch sử tổng hợp hiển thị các phiếu sửa chữa/bảo dưỡng cũ, công việc bảo trì định kỳ và kết quả Checklist gắn với thiết bị. Không thay đổi Supabase schema, migration, RLS, quyền hoặc dữ liệu.
- Các phiếu yêu cầu cũ có loại **Bảo dưỡng** vẫn được giữ nguyên trong dữ liệu và lịch sử thiết bị; không hiển thị như phiếu sửa chữa trong menu Sửa chữa.
- Chưa triển khai cây kế hoạch năm/quý/tháng hoặc phân cấp cấp độ 1/2/3; đây là bước thiết kế nghiệp vụ tiếp theo, không giả lập bằng lịch đơn lẻ hiện tại.
- Thay đổi đang ở nhánh `feature/separate-checklist-maintenance-repair`, chưa merge và chưa đưa lên Production. Cần kiểm tra CI/build và nghiệm thu giao diện trước khi phát hành.


## 2026-11-30 – Cấu hình bảo trì nhiều cấp độ và sinh kế hoạch

- Bổ sung bảng Cloud `maintenance_schedule_configs`, độc lập theo từng cấu hình/thiết bị, có cấp độ 1–3, chu kỳ tuần/tháng/quý/6 tháng/năm, ngày bắt đầu và ngày bảo trì đầu tiên do đơn vị tự chọn.
- Bổ sung liên kết `schedule_config_id`, `schedule_level`, `occurrence_date` trên `maintenance_tasks`; mỗi cấu hình và ngày đến hạn chỉ sinh một công việc (unique index), không sinh trùng khi chạy lại.
- Bổ sung RPC có kiểm tra quyền `maintenance.create` / `maintenance.update`, tenant scope và RLS; không cho client ghi trực tiếp bảng cấu hình. Các cấu hình thuộc từng doanh nghiệp.
- Màn hình Bảo trì có phần quản lý cấu hình, lọc theo thiết bị, thêm/sửa/tạm dừng; sinh kế hoạch tuần/tháng/quý/năm; danh sách công việc có bộ lọc theo tuần/tháng/quý/năm/toàn bộ.
- Cập nhật cấu hình không tự sửa các công việc đã sinh; tạm dừng cấu hình chỉ ngăn sinh thêm lịch mới. Công việc đã sinh và lịch sử hoàn thành được giữ lại. Công việc sinh tự động không cho sửa nội dung/ngày đến hạn trực tiếp; chỉ cập nhật trạng thái.
- Migration đã áp dụng vào Supabase `BAOTRI Mini New` (ref `dskeaiyvldiwlsfqkboq`) và lưu trong `supabase/migrations/20261130035536_maintenance_multi_level_schedule_configs.sql`.
- Giữ nguyên các trường chu kỳ cũ trên hồ sơ thiết bị để tương thích dữ liệu cũ; chưa tự động chuyển chúng thành cấu hình mới vì chưa có đủ thông tin về ngày bắt đầu/ngày bảo trì đầu tiên. Không xóa hay sửa lịch sử bảo trì hiện có.
- Ghi chú triển khai: màn hình quản lý tổng hợp nằm trong phân hệ Bảo trì; đồng thời cấu hình được hiển thị ngay trong chi tiết từng thiết bị (chỉ các thiết bị đang quản lý), tự khóa theo thiết bị đang xem.

- Migration tiếp theo `20261130035744_maintenance_completed_task_immutability.sql`: khóa mọi thay đổi đối với công việc đã hoàn thành; đồng thời tính mỗi lần lặp từ ngày bảo trì đầu tiên (không cộng dồn ngày tháng qua từng lần, tránh trôi ngày ở chu kỳ tháng có 28/29/30/31 ngày).

- Migration `20261130035901_maintenance_schedule_config_asset_cleanup.sql`: cấu hình gắn với vòng đời thiết bị; khi thiết bị bị xóa vật lý trong quy trình Reset/giải thể tổ chức, cấu hình tương ứng được dọn theo FK cascade. Các công việc bảo trì còn tồn tại vẫn chặn Reset thiết bị theo quy tắc hiện hành.


### Sửa lỗi hiển thị khi thêm cấu hình bảo trì (30/11/2026)
- Người dùng báo thao tác Thêm cấu hình hiển thị [object Object] khi lưu thất bại.
- Nguyên nhân xác định ở frontend: các nhánh catch dùng String(error) với lỗi PostgREST/Supabase dạng object, làm mất message, details, hint, code và che nguyên nhân thực tế.
- Sửa MaintenanceScheduleManager bằng formatter chuẩn hóa lỗi có cấu trúc; thông báo sẽ hiển thị nội dung lỗi và mã lỗi (nếu có), áp dụng cả tải danh sách, lưu cấu hình và sinh kế hoạch.
- Bổ sung test hồi quy để ngăn lỗi [object Object] tái xuất hiện. Đây là sửa hiển thị/chẩn đoán; không thay đổi dữ liệu, schema, quyền, RPC hoặc cấu hình hosting.


### Sửa ánh xạ mã quản lý thiết bị và UUID khi cấu hình bảo trì (30/11/2026)
- Điều tra lỗi thêm cấu hình trên thiết bị `QG-HVAC-01-001-1126` tại Test04: Cloud asset list chuẩn hóa `asset_key` thành mã quản lý (`code`) để dùng làm ID phía giao diện, trong khi `maintenance_schedule_configs.asset_id` và RPC lưu yêu cầu UUID thật của `public.assets.id`. QR tiếp tục mã hóa trực tiếp mã quản lý; đây không phải lỗi QR hoặc thiết bị bị lưu kho.
- `MaintenanceScheduleManager` nay tải cặp `assets.id + assets.code` theo đúng organization để ánh xạ UUID trong cấu hình hiện có về mã quản lý khi hiển thị/lọc/sửa. Trước khi gọi RPC, frontend tra UUID theo `organization_id + code`, đồng thời loại trừ thiết bị lưu kho/xóa; RPC nhận UUID Cloud chuẩn.
- Không đổi mã QR, không đổi ID thiết bị, không sửa dữ liệu, schema, migration, RLS, RPC hay quyền trên Supabase. Phạm vi chỉ là frontend và kiểm thử hồi quy.
- Bổ sung test bảo đảm ánh xạ hai chiều giữa UUID Cloud và mã quản lý.


### Hiển thị cấu hình bảo trì trong chi tiết và bản in thiết bị (30/11/2026)
- Sửa bộ lọc của màn hình cấu hình nhúng trong chi tiết thiết bị: truyền mã quản lý (detailAsset.code) thay vì ID giao diện (detailAsset.id), đồng nhất với mã mà MaintenanceScheduleManager dùng sau khi ánh xạ UUID Cloud sang mã quản lý. Nhờ đó cấu hình của đúng thiết bị được tải và hiển thị ngay trong hồ sơ chi tiết.
- Bổ sung mục “Cấu hình bảo trì theo cấp độ” vào bản in chi tiết thiết bị; tái sử dụng danh sách cấu hình đã tải trong MaintenanceScheduleManager (nơi ánh xạ UUID Cloud sang mã quản lý), không đọc trực tiếp bảng assets từ App. Bản in gồm cấp độ, tên, chu kỳ, ngày bắt đầu, ngày bảo trì đầu tiên, trạng thái, checklist, thông số và người phụ trách.
- Không thay đổi dữ liệu, schema, migration, RPC, quyền hoặc QR thiết bị.


### Chuẩn hóa bảng cấu hình bảo trì trong chi tiết thiết bị (30/11/2026)
- Riêng màn hình chi tiết thiết bị dùng bảng gọn 6 cột: Chu kỳ, Cấp độ, Ngày bắt đầu, Ngày bảo trì đầu tiên, Trạng thái, Thao tác; không cần STT vì Cấp độ đã phân biệt các cấu hình 1–3. Bỏ tên/mã thiết bị và tên cấu hình lặp lại. Bảng tổng hợp ở phân hệ Bảo trì vẫn giữ cột thiết bị và tên cấu hình.
- Ngày bắt đầu và ngày bảo trì đầu tiên hiển thị theo chuẩn dd/MM/yyyy của ứng dụng; đây là hai mốc đã cấu hình, không phải ranh giới chu kỳ tính toán. Sang kỳ mới, hệ thống tự sinh lịch kỳ tiếp theo; dữ liệu cấu hình và lịch sử kỳ cũ không bị xóa.
- Không thay đổi schema hoặc dữ liệu Supabase.


### Phân công người phụ trách cấu hình bảo trì (30/11/2026)
- Thay trường nhập tự do “Người phụ trách” bằng lựa chọn vai trò: Admin hoặc KTV; sau đó chọn tài khoản đang hoạt động tương ứng trong cùng đơn vị.
- Danh sách tài khoản được lấy từ thành viên tổ chức, vai trò được xác định qua `member_roles` và `roles`; không cho chọn tài khoản đã ngừng hoạt động hoặc không còn đúng vai trò.
- Lưu đồng thời vai trò và mã thành viên phụ trách vào cấu hình bảo trì. Khi sinh kế hoạch, công việc được tạo sẽ nhận đúng người phụ trách từ cấu hình; snapshot sự kiện tạo công việc giữ lại thông tin tại thời điểm phát sinh.
- Migration production `20261130071702_maintenance_schedule_assignee_members` đã áp dụng và được bổ sung vào `supabase/migrations` để đồng bộ mã nguồn.

- Chi tiết thiết bị – bảng cấu hình bảo trì theo cấp độ: đổi cột `Ngày kết thúc` thành `Ngày bảo trì đầu tiên`; hiển thị đúng `start_date` và `first_due_date` đã cấu hình, không lấy ngày đầu/cuối của chu kỳ đang hiển thị thay cho mốc cấu hình.


- Bảng cấu hình bảo trì trong chi tiết thiết bị sau khi bỏ STT phải chia lại độ rộng 6 cột: Chu kỳ 18%, Cấp độ 10%, Ngày bắt đầu 17%, Ngày bảo trì đầu tiên 22%, Trạng thái 21%, Thao tác 12%; giữ chữ Chu kỳ trên một dòng. Trên màn hình hẹp cho phép cuộn ngang thay vì ép chữ/cột quá nhỏ.

- Khắc phục dứt điểm bảng cấu hình bảo trì trong chi tiết thiết bị: dùng colgroup 6 cột với tỷ lệ cố định, table-layout fixed và min-width 900px; ghi đè min-width 1060px chung của maintenance-table. Cột Chu kỳ 20%, chữ không xuống dòng; bảng cuộn ngang khi khung hiển thị hẹp.


## 30/11/2026 — Thiết kế thử nghiệm cây Kế hoạch Bảo trì và bản in A4
- Bổ sung giao diện **Cây kế hoạch** trong phân hệ Bảo trì, bên cạnh **Danh sách công việc** hiện có.
- Cây kế hoạch tổng hợp các công việc bảo trì đã có theo mốc ngày đến hạn: tuần → tháng → quý → năm; chọn tuần/tháng/quý/năm hoặc toàn bộ lịch.
- Bổ sung bản in A4 ngang, có tên đơn vị, kỳ kế hoạch, tổng số công việc/thiết bị, bảng công việc theo cây thời gian và khu vực ký người lập/người phê duyệt.
- Bản in lấy dữ liệu công việc hiện có, không tạo bản ghi mới; không thay đổi schema, migration, dữ liệu hay cấu hình Supabase.
- Đây là bản giao diện thử nghiệm để người dùng xem và góp ý. Cây hiện tại phân nhóm theo ngày đến hạn của từng công việc; chưa bổ sung nghiệp vụ lập công việc trực tiếp tại nút Năm/Quý/Tháng/Tuần độc lập.


### Khắc phục triển khai Cây kế hoạch Bảo trì (30/11/2026)
- Điều tra việc người dùng không thấy giao diện mới: file `MaintenancePlanTree.tsx` đã được tạo nhưng nội dung bị ghi thiếu phần JSX kết thúc component; một số ký tự xuống dòng bị ghi thành chuỗi literal `\\n`, khiến TypeScript build thất bại. Vì build thất bại nên GitHub Pages không thể triển khai giao diện mới, dẫn đến mục Bảo trì vẫn hiển thị như cũ.
- Viết lại hoàn chỉnh component Cây kế hoạch, gồm phân cấp tuần/tháng/quý/năm, tổng số công việc theo nhánh, bảng in A4 ngang, tiêu đề đơn vị/kỳ kế hoạch, thống kê và khu vực ký xác nhận.
- Không thay đổi luồng dữ liệu, schema, migration, RPC, quyền hoặc cấu hình hosting. Chỉ sửa frontend và cập nhật tài liệu tiến độ.

### Chuẩn hóa nhận diện biểu mẫu in A4 toàn ứng dụng — 30/11/2026

- Giữ phiếu vật tư A4 dọc làm mẫu chuẩn gốc: tên đơn vị ở đầu trang, nhận diện BAOTRI MINI và tiêu đề biểu mẫu rõ ràng, nội dung có bảng kẻ gọn, lịch sử lặp tiêu đề khi qua trang và dòng người yêu cầu in ở cuối.
- Phiếu chi tiết thiết bị tiếp tục giữ A4 dọc, lề 14 mm, QR, thông tin hồ sơ và lịch sử; chỉ bổ sung class nhận diện chung cho tên đơn vị và dòng BAOTRI MINI, không đổi nội dung hay bố cục đã duyệt.
- Phiếu Checklist tiếp tục dùng cùng cấu trúc nhận diện đầu phiếu của biểu mẫu thiết bị; giữ nguyên bố cục kết quả, nội dung kiểm tra và chữ ký đã được người dùng duyệt, không làm thay đổi quy cách lề riêng hiện tại.
- Phiếu kế hoạch Bảo trì được chuẩn hóa đầu trang theo nhận diện chung (tên đơn vị → BAOTRI MINI → tên phân hệ), dùng lề 14 mm và bổ sung **Người yêu cầu in: [vai trò] — [tên tài khoản]**. Giữ A4 ngang riêng cho kế hoạch vì bảng tổng hợp có sáu cột; đây là ngoại lệ về hướng giấy, không phải ngoại lệ về nhận diện biểu mẫu.
- Truyền vai trò và tên người dùng từ phiên đăng nhập xuống phân hệ kế hoạch; không suy đoán vai trò từ quyền thao tác. Không thay đổi dữ liệu, nghiệp vụ, quyền, schema, Supabase hoặc đồng bộ.
- Đã cập nhật các file: `src/App.tsx`, `src/InventoryPanel.tsx`, `src/MaintenancePanel.tsx`, `src/MaintenancePlanTree.tsx`, `src/style.css`.
- Cần xác minh TypeScript/build, regression và GitHub Pages deploy; chưa coi là đã kiểm tra trực quan trên bản in/PDF cho tới khi người dùng thử in thực tế.

- Bổ sung nhận diện chung cho phiếu Checklist và phiếu Sửa chữa; phiếu Sửa chữa hiển thị thêm vai trò/tài khoản yêu cầu in ở cuối, đồng thời giữ nguyên các vùng chữ ký nghiệp vụ.
- Các mẫu A4 đang được rà soát gồm: vật tư, chi tiết thiết bị, Checklist, phiếu Sửa chữa và kế hoạch Bảo trì. Không áp dụng thay đổi lên tem QR 50 × 30 mm vì đây không phải biểu mẫu A4.

### Mở rộng Reset toàn bộ phân hệ Bảo trì — 30/11/2026

- Phạm vi checkbox Reset Bảo trì được mở rộng từ riêng Phiếu yêu cầu bảo trì/sửa chữa thành toàn bộ phân hệ Bảo trì:
  - Cấu hình bảo trì theo cấp độ và chu kỳ (`maintenance_schedule_configs`).
  - Lịch/công việc đã sinh, gồm cả chờ thực hiện, đang thực hiện, quá hạn và hoàn thành (`maintenance_tasks`).
  - Toàn bộ lịch sử/sự kiện công việc (`maintenance_task_events`).
  - Phiếu yêu cầu bảo trì/bảo dưỡng/sửa chữa và lịch sử thao tác (`maintenance_requests`, `maintenance_request_events`).
- Thực hiện theo một giao dịch Reset đã được Superadmin duyệt; xóa sự kiện trước bản ghi cha, gỡ liên kết Checklist–phiếu yêu cầu trước khi xóa, sau đó xóa cấu hình chu kỳ. Khi đồng thời Reset Thiết bị, dữ liệu bảo trì được xóa trước để không còn khóa ngoại trỏ tới thiết bị.
- Nếu chỉ Reset Thiết bị mà không chọn Reset Bảo trì, hệ thống chặn khi còn công việc hoặc cấu hình chu kỳ gắn với thiết bị.
- Tăng generation Bảo trì để các phiên/thiết bị Local cũ không thể đẩy lại lịch sử yêu cầu đã Reset; generation vẫn được đồng bộ/acknowledge qua cơ chế hiện có.
- Lưu số lượng cấu hình, công việc và sự kiện tại thời điểm gửi yêu cầu, đồng thời ghi số lượng thực tế đã xóa trong lịch sử duyệt Reset.
- Giao diện đổi nhãn thành “Reset toàn bộ Bảo trì”, nêu rõ cấu hình, lịch đã sinh, công việc, lịch sử, phiếu bảo trì/sửa chữa.
- Migration `20261130083722_reset_full_maintenance_module.sql` đã được apply lên Supabase Production sau khi chạy thử toàn bộ DDL trong transaction rollback thành công. Migration chỉ cập nhật cấu trúc/RPC/trigger, không thực hiện Reset dữ liệu doanh nghiệp.
- Kiểm tra sau cập nhật mã nguồn: GitHub Actions Build and test run `46382035348` và GitHub Pages deploy run `46382035097` đều Success. Migration vẫn chưa được áp dụng vào Supabase Production; chưa thực hiện xóa dữ liệu.
- Sau khi đồng bộ tên file migration với version Supabase thực tế, đã chạy lại GitHub Actions trên main: Build and test `46383485157` Success; GitHub Pages deploy `46383485294` Success.


## 30/11/2026 — Thu gọn menu điều hướng chính
- Gom menu doanh nghiệp thành 5 nhóm: Tổng quan; Tài sản (Thiết bị, Kho vật tư); Công việc (Checklist, Sửa chữa); Kế hoạch (Bảo trì); Báo cáo.
- Các nhóm Tài sản, Công việc và Kế hoạch có thể mở/thu gọn; tự mở nhóm chứa phân hệ đang xem để người dùng nhận biết vị trí hiện tại.
- Giữ nguyên các phân hệ và activeModule; Checklist, Sửa chữa, Bảo trì vẫn độc lập. Giữ nguyên điều kiện quyền hiển thị từng mục; Cài đặt và Quản trị nền tảng tiếp tục ở khu vực riêng.
- Tối ưu menu con cho sidebar desktop thu gọn và ngăn kéo menu trên điện thoại. Không thay đổi dữ liệu, schema, migration, Supabase hoặc nghiệp vụ.
- Bổ sung kiểm thử hồi quy cho cấu trúc nhóm, trạng thái mở/đóng và điều kiện quyền.


## 30/11/2026 — Tập trung các loại báo cáo tại menu Báo cáo
- Menu chính Báo cáo được mở rộng quyền hiển thị cho tài khoản chỉ có quyền xem Checklist.
- Bên trong Báo cáo có hai nhóm: Báo cáo tổng hợp (thiết bị/vật tư/bảo trì–sửa chữa theo quyền hiện có) và Báo cáo Checklist.
- Chuyển màn hình báo cáo Checklist ra khỏi menu con của Checklist; Checklist vẫn giữ Tổng quan, Quản lý mẫu, Lịch sử và Thông báo. Dùng lại component, bộ lọc, dữ liệu, xuất Excel và quyền hiện có, không sao chép nghiệp vụ báo cáo.
- Không thay đổi dữ liệu, schema, migration, Supabase hoặc lịch sử.


## 30/11/2026 — Chốt cấu trúc 5 tab trang Báo cáo
- Theo xác nhận của người dùng, trang Báo cáo được tổ chức thành 5 tab: **Tổng hợp**, **Checklist**, **Nhập xuất vật tư**, **Bảo trì – Sửa chữa**, **Tình trạng thiết bị**.
- Mỗi tab báo cáo chuyên biệt chỉ hiển thị nội dung đúng nhóm; tab Tổng hợp hiển thị các chỉ số tổng quan theo quyền truy cập. Báo cáo Checklist tiếp tục tái sử dụng ChecklistPanel ở chế độ reportOnly.
- Trên PC, các tab nằm ngang; trên mobile, thanh tab cuộn ngang, giữ nhãn trên một dòng và không ép vỡ bố cục. Nội dung, bộ lọc kỳ và xuất Excel hiện có được giữ lại theo từng nhóm.
- Chỉ thay đổi frontend và tài liệu tiến độ; không thay đổi dữ liệu, schema, migration, Supabase hoặc quyền nghiệp vụ.
- Đã cập nhật src/App.tsx, src/ReportsPanel.tsx, src/style.css.
- Cần chạy kiểm thử/build và kiểm tra GitHub Pages trước khi xác nhận giao diện đã sẵn sàng.


## 30/11/2026 — Điều chỉnh tab Báo cáo theo kiểu thẻ Windows
- Theo phản hồi người dùng, bỏ khung nền/viền bao quanh toàn bộ dãy tab; các tab được tách rời, bo góc phía trên.
- Tab đang chọn có nền liền với vùng nội dung bên dưới, cạnh đáy được hòa vào vùng nội dung để tạo cảm giác một trang đang mở.
- Vùng nội dung không có thêm nền/viền bao quanh gây cảm giác lồng khung; trên mobile vẫn cuộn ngang và giữ nhãn một dòng.
- Chỉ thay đổi CSS và wrapper giao diện ở `src/App.tsx`, không thay đổi nghiệp vụ hoặc dữ liệu.


### Nối tab Báo cáo với khung nội dung — 30/11/2026
- Bỏ khoảng hở giữa hàng tab và khung báo cáo; tab đang chọn có cạnh dưới hòa vào cạnh trên của khung nội dung, tạo cảm giác tab mở liền xuống trang bên dưới.
- Ẩn thanh cuộn hiển thị phụ của hàng tab; chức năng cuộn ngang trên màn hình hẹp vẫn được giữ.
- Chỉ điều chỉnh CSS giao diện, không thay đổi nội dung báo cáo, dữ liệu, quyền hoặc nghiệp vụ.


### Bổ sung số liệu Checklist vào Báo cáo tổng hợp — 30/11/2026
- Theo chốt của người dùng, Báo cáo tổng hợp chỉ hiển thị số liệu, không liệt kê bất kỳ phiếu hay công việc cụ thể nào; các nội dung chi tiết tiếp tục nằm ở tab báo cáo nghiệp vụ tương ứng.
- Bổ sung thống kê Checklist theo cùng kỳ lọc Ngày/Tuần/Tháng/Quý/Năm: tổng lượt đã thực hiện, lượt Đạt, lượt Không đạt, lượt Bỏ qua và số lượt đến hạn nhưng không thực hiện (Không Checklist).
- Lấy kết quả đã lưu từ Checklist Cloud theo tổ chức đang chọn; dữ liệu lịch Không Checklist được lọc theo ngày đến hạn trong kỳ. Local Preview dùng dữ liệu Checklist Local.
- Chỉ bổ sung số liệu vào vùng tổng hợp; không thay đổi nghiệp vụ Checklist, dữ liệu, schema, migration, RPC hoặc quyền. Số liệu Checklist chỉ hiển thị với tài khoản có quyền xem Checklist.


### Bỏ trường Chu kỳ bảo trì khỏi trang cập nhật thiết bị — 30/11/2026
- Đã bỏ trường chọn “Chu kỳ bảo trì” khỏi form cập nhật thiết bị vì lịch bảo trì hiện được quản lý bằng các cấu hình độc lập nhiều cấp độ.
- Chỉ thay đổi giao diện form cập nhật thiết bị; không xóa cột/dữ liệu chu kỳ cũ, không thay đổi dữ liệu thiết bị, lịch bảo trì, cấu hình chu kỳ hoặc database.
- Các khu vực khác như dữ liệu xuất Excel và thông tin chi tiết thiết bị không nằm trong phạm vi yêu cầu này.


## CHECKPOINT TẠM DỪNG — 30/11/2026

### Trạng thái mã nguồn và kiểm tra tự động
- Nhánh làm việc: `main`; commit mới nhất tại thời điểm lưu: `ff20c9b2ae72f9b40fe37619813713b5b01b286d`.
- Thay đổi chức năng gần nhất: bỏ trường legacy “Chu kỳ bảo trì” khỏi form cập nhật thiết bị. Cấu hình bảo trì nhiều cấp độ vẫn là nơi quản lý chu kỳ; dữ liệu legacy và các khu vực hiển thị khác không bị xóa/sửa.
- Đã rà soát phần thay đổi gần nhất và so sánh commit: commit `ff20c9b` chỉ cập nhật tài liệu TIENDO sau commit code `c4f84c4`; không phát hiện thêm thay đổi mã nguồn ngoài phạm vi yêu cầu.
- GitHub Actions **Build and test** run `46408652878`: Success. Cả Unit tests và Build đều Success.
- GitHub Actions **Deploy to GitHub Pages** run `46408652816`: Success, cùng commit `ff20c9b`.
- Website GitHub Pages đã được workflow triển khai thành công theo commit trên. Chưa thực hiện kiểm tra trực quan thủ công trên PC/điện thoại sau deploy.

### Các nội dung đã hoàn tất trong phiên 30/11
- Cấu hình bảo trì nhiều cấp độ độc lập theo thiết bị; các migration liên quan đã được apply Production như ghi ở phần trên.
- Reset toàn bộ phân hệ Bảo trì: migration `20261130083722_reset_full_maintenance_module.sql` đã apply Production; mới cập nhật chức năng reset, **chưa thực hiện reset/xóa dữ liệu của tổ chức nào**.
- Chuẩn hóa mẫu in A4 ở trạng thái tạm chấp nhận; vẫn cần người dùng kiểm tra bản in/PDF thực tế.
- Menu chính đã gom nhóm; trang Báo cáo có 5 tab độc lập.
- Báo cáo tổng hợp chỉ hiển thị chỉ số, không liệt kê công việc/phiếu cụ thể; đã bổ sung 5 chỉ số Checklist theo kỳ lọc và theo quyền xem Checklist.
- Đã bỏ trường “Chu kỳ bảo trì” khỏi form cập nhật thiết bị; không xóa dữ liệu legacy hoặc thay đổi cấu hình bảo trì.

### Việc cần kiểm tra khi tiếp tục
1. Mở website trên PC và điện thoại; kiểm tra đăng nhập, menu, 5 tab Báo cáo và form cập nhật thiết bị không còn trường “Chu kỳ bảo trì”.
2. Kiểm tra số liệu Báo cáo tổng hợp theo từng kỳ, đặc biệt nhóm Checklist: tổng lượt, Đạt, Không đạt, Bỏ qua, Không Checklist; đối chiếu tab Báo cáo Checklist.
3. Kiểm tra in/PDF thực tế các mẫu A4 sau khi chuẩn hóa; chưa coi là đã nghiệm thu chỉ dựa vào build.
4. Kiểm tra luồng Super Admin: checkpoint trước ghi nhận tài khoản Super Admin đăng nhập nhưng bị đưa vào giao diện doanh nghiệp thông thường. Vấn đề này **chưa được xác nhận đã khắc phục**; khi tiếp tục cần kiểm tra session, role/claims, organization mapping và route guard trên môi trường Test Preview trước.
5. Nếu cần thử chức năng Reset toàn bộ Bảo trì, phải chọn đúng tổ chức test và xác nhận phạm vi dữ liệu trước khi thực hiện; không suy ra rằng migration đã tự xóa dữ liệu.

### Giới hạn của lần rà soát này
- Đã kiểm tra trạng thái commit, phần thay đổi gần nhất và kết quả CI/deploy trên GitHub.
- Chưa chạy phiên kiểm thử tương tác thực tế trên trình duyệt, chưa đăng nhập tài khoản doanh nghiệp/Super Admin, chưa tạo hoặc xóa dữ liệu nghiệp vụ, chưa kiểm tra in giấy.
- Không có migration, thay đổi database, quyền, secrets, hosting hay cấu hình domain nào được thực hiện thêm trong bước lưu checkpoint này.
- Điểm dừng an toàn: mã nguồn `main` đã build và deploy thành công; các bước còn lại là kiểm tra giao diện/nghiệp vụ thực tế, không cần tự ý merge hoặc thay đổi Production để lưu checkpoint.


## Thuê bao doanh nghiệp — sắp xếp lại bố cục (30/11/2026)
- Gom các thao tác đổi Plan, đổi tên doanh nghiệp và khu vực Sao lưu & Khôi phục thành lưới hai cột; tự chuyển một cột trên màn hình nhỏ.
- Đặt yêu cầu Reset thành khu vực riêng, có khung và khoảng cách thống nhất.
- Thu gọn bảng lịch sử, cho phép nội dung dài xuống dòng; trên điện thoại giữ cuộn ngang có kiểm soát.
- Bổ sung vị trí Sao lưu & Khôi phục trong Thuê bao doanh nghiệp. Hiện chỉ là phần giới thiệu/định vị giao diện; chưa có thao tác backup hoặc restore thực tế, chưa bao gồm ảnh.
- Không thay đổi nghiệp vụ thuê bao, quyền, dữ liệu, schema, migration hoặc Production.

### Sắp xếp lại màn hình Thuê bao doanh nghiệp — 30/11/2026
- Đưa khu vực đổi tên doanh nghiệp lên phần thông tin đầu trang; khu vực thao tác chính còn ba thẻ ngang hàng: Thay đổi Plan, Sao lưu & Khôi phục, Reset dữ liệu.
- Lịch sử được chia thành bốn tab: Thuê bao/Đổi Plan, Sao lưu, Khôi phục và Yêu cầu Reset. Hai tab Sao lưu/Khôi phục hiển thị trạng thái chưa triển khai, không tạo dữ liệu lịch sử giả.
- Chốt bố cục theo ba khu vực: thông tin thuê bao ở đầu cửa sổ; các chức năng quản lý được gom thành thẻ đồng nhất; lịch sử được tách riêng ở cuối.
- Đưa biểu mẫu yêu cầu Reset vào cùng lưới chức năng với đổi Plan, đổi tên doanh nghiệp và Sao lưu & Khôi phục; thu gọn biểu mẫu Reset để tránh chiếm toàn bộ chiều ngang.
- Tách lịch sử đổi Plan và lịch sử yêu cầu Reset thành hai tab; chỉ hiển thị phần lịch sử đang chọn, tránh nhiều bảng dài xuất hiện cùng lúc.
- Thẻ Sao lưu & Khôi phục vẫn chỉ là thẻ giới thiệu trạng thái đang hoàn thiện; không tạo lịch sử giả hoặc thay đổi nghiệp vụ backup/restore.
- Chỉ thay đổi bố cục React/CSS; không thay đổi schema, migration, dữ liệu, quyền hoặc xử lý nghiệp vụ Reset/Plan.


## Sao lưu & Khôi phục dữ liệu doanh nghiệp — đang xây dựng (30/11/2026)
- Tạo nhánh riêng `feature/organization-backup-restore`; chưa merge vào `main`.
- Bổ sung migration `20261130120000_organization_data_backup_restore.sql` để tạo lịch sử sao lưu/khôi phục và các RPC server-side. Migration mới **chưa apply vào Supabase Production**.
- Bổ sung Edge Function `organization-data-backup` để xác thực JWT, kiểm tra membership Admin đang hoạt động, sau đó gọi RPC bằng service role. Function mới **chưa deploy lên Supabase Production**.
- Giao diện Thuê bao doanh nghiệp đã có nút tải file JSON, chọn file khôi phục, kiểm tra định dạng/đúng tổ chức, tự tạo và tải file dự phòng hiện tại trước khi khôi phục, yêu cầu xác nhận lần hai; hai tab Sao lưu/Khôi phục đọc lịch sử thực tế khi backend hoạt động.
- Phạm vi file gồm thiết bị và lịch sử, nhóm thiết bị đã thay đổi, biên nhận đồng bộ/nhập thiết bị, vật tư và giao dịch, Checklist (mẫu/phiên bản/lịch/kết quả/sự kiện), Bảo trì–Sửa chữa (cấu hình chu kỳ, kế hoạch/công việc/phiếu/sự kiện), Catalog tùy chỉnh và bộ đếm mã thiết bị.
- Không sao lưu/ghi đè tên doanh nghiệp, ID doanh nghiệp, tài khoản đăng nhập, thành viên, vai trò/quyền, Plan, dữ liệu Super Admin, lịch sử yêu cầu thuê bao/Reset, các cursor/event feed đồng bộ nội bộ hoặc file ảnh/đính kèm. Bộ đếm mã thiết bị khi restore chỉ tăng theo giá trị lớn hơn, không lùi số.
- Restore kiểm tra version, đúng organization_id và cấu trúc từng mảng; thay thế dữ liệu trong một transaction; xử lý riêng các liên kết vòng Checklist/Sửa chữa; lỗi FK/khóa trùng làm rollback toàn bộ. Sau restore tăng generation của Thiết bị/Vật tư/Checklist/Bảo trì để các thiết bị khác bỏ cache cũ và tải lại.
- Backup đọc tất cả bảng nghiệp vụ trong một câu lệnh SQL duy nhất để dùng chung một MVCC snapshot, không khóa chặn các thao tác ghi của tổ chức trong thời gian xuất file; restore tạm ngăn event từng thiết bị và chỉ phát một reset barrier sau khi khôi phục xong.
- Feed Thiết bị: restore phát reset barrier trước, sau đó phát upsert snapshot cho toàn bộ thiết bị (kể cả thiết bị xóa mềm) để incremental pull dựng lại cache Local; không phát event rời rạc trong lúc đang thay dữ liệu.
- Riêng Vật tư: restore xóa feed sự kiện cũ rồi dựng lại item_upsert/item_archive và movement_append từ snapshot đã khôi phục; reset generation làm client xóa inventory cursor Local trước khi pull lại feed mới. `src/lib/assetReset.ts` hiện đã có thao tác xóa cursor này.
- Lịch sử backup/restore được lưu ngoài gói backup nên không bị xóa khi restore.
- Rà soát schema hiện tại chưa thấy bảng cài đặt bật/tắt tổng thể từng phân hệ; file hiện lưu các cấu hình nghiệp vụ thực tế đang có (đặc biệt Checklist category settings), không tự tạo trạng thái bật/tắt giả.
- Giới hạn xử lý hiện đặt 50 MB cho request/file JSON. Cần đánh giá lại khi dữ liệu tổ chức lớn hơn; chưa kiểm thử khối lượng lớn.
- Đã thêm test tĩnh `scripts/organizationBackupRestore.test.mjs`. GitHub Actions `Build and test` run `46456823075` và `Validate BAOTRI Mini` run `46456823071` đều Success tại commit `62b734727d67c5a3bdf9fc7d98d1b74b5ecf9a7a`.
- Chưa kiểm thử migration trên DB độc lập: Supabase project hiện không có development branch; tạo branch cần xác nhận chi phí theo giờ nên chưa tạo. Edge Function chưa deploy, migration chưa apply Production, chưa chạy backup/restore dữ liệu thật.
- Vercel preview check bị giới hạn 100 deployments/ngày (`build-rate-limit`); không ảnh hưởng kết quả GitHub Actions, chưa có deployment mới.
- Không có thay đổi nào được áp dụng lên Supabase Production hoặc website Production trong giai đoạn này.
