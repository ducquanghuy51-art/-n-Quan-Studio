# Ô Ăn Quan Studio

Trò chơi Ô Ăn Quan bằng React, Vite và Three.js. Chơi với AI ở ba mức độ hoặc hai người trên cùng thiết bị. Bốn giao diện, góc nhìn 3D/nhìn từ trên, tùy chỉnh màu, dự đoán, hoàn tác và lịch sử được giữ lại.

## Android

Ứng dụng dùng Capacitor để đóng gói bản web. Nội dung và phông chữ được đóng gói trong ứng dụng, có thể chơi khi không có mạng. Bản lưu ván, cài đặt và tối đa 100 kết quả nằm trong bộ nhớ ứng dụng trên thiết bị. Ván được lưu sau mỗi lượt hoàn chỉnh. Khi chuyển ứng dụng, lượt đang diễn hoạt sẽ trở về trạng thái đã lưu gần nhất và ván tạm dừng.

Mã ứng dụng là `com.ducquanghuy51.oanquanstudio`. Phiên bản đầu tiên là 1.0.0, mã phiên bản 1.

### Tải từ GitHub Actions

1. Mở tab **Actions** của repository, chọn **Android build**, rồi mở lượt chạy thành công của nhánh cần dùng.
2. Trong **Artifacts**, tải `o-an-quan-android` và giải nén. Dùng tệp `app-debug.apk` để cài thử.
3. Trên Galaxy Tab S10 FE, chép hoặc tải APK vào máy, mở tệp và cho phép nguồn cài đặt tương ứng nếu Android yêu cầu. Xác nhận cài đặt. Chỉ cài APK từ lượt build bạn tin cậy.
4. Nếu dùng máy tính với ADB, bật gỡ lỗi USB hoặc gỡ lỗi không dây và ghép nối trước, sau đó chạy `adb install -r app-debug.apk`. Không cần kết nối PC để tạo bản dựng.

APK debug dùng khóa debug của máy dựng. Nếu Android báo chữ ký khác với bản đã cài, cần gỡ bản cũ trước khi cài, thao tác này xóa dữ liệu ứng dụng. AAB trong artifact là bản release chưa ký để ký bằng khóa phát hành của bạn.

### Build bằng Android Studio

1. Cài Node.js 22.12 trở lên, JDK 21 và Android Studio. Trong SDK Manager cài Android SDK Platform 36, Build Tools 36 và Platform Tools.
2. Clone repository, chuyển sang nhánh cần dùng, chạy `npm ci` rồi `npm run android:sync`.
3. Mở thư mục `android` bằng Android Studio, đợi đồng bộ Gradle. Chọn thiết bị hoặc trình giả lập để chạy.
4. Dùng **Build > Build APK(s)** để tạo APK thử nghiệm. Với AAB phát hành, chọn **Build > Generate Signed Bundle / APK**, tạo hoặc chọn keystore của bạn và chọn Android App Bundle.

### Build bằng dòng lệnh

Sau khi cài các công cụ trên và đặt `JAVA_HOME`, `ANDROID_HOME`:

```sh
npm ci
npm run lint
npm test
npm run android:sync
cd android
./gradlew assembleDebug bundleRelease
```

Trên Windows dùng `gradlew.bat`. APK nằm ở `android/app/build/outputs/apk/debug/`, AAB ở `android/app/build/outputs/bundle/release/`. Cấu hình khóa ký riêng cho bản phát hành và giữ khóa ngoài Git.

### Chạy bản web gốc

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite hiển thị. Có thể chạy `npm run build` và `npm run preview` để xem bản production. `npm run lint` kiểm tra TypeScript, `npm test` chạy kiểm thử luật và lưu trữ.

## Giao diện và điều khiển

Trên máy tính bảng, bàn 3D tự điều chỉnh theo kích thước màn hình. Chạm ô Dân hợp lệ, sau đó chọn Trái hoặc Phải. Trên điện thoại và màn hình thấp, bàn cảm ứng gọn hiển thị đủ 12 ô và số quân. Có thể xem lịch sử, đổi màu và hoàn tác. Nút Back ưu tiên đóng bảng đang mở, bỏ chọn ô, rồi tạm dừng ván. Khi ứng dụng ra nền, ván đang chơi được tạm dừng.

## Cloud

Workflow `.github/workflows/android-build.yml` chạy kiểm tra và tạo APK/AAB trên GitHub Actions mỗi khi đẩy nhánh. Không đưa keystore hoặc thông tin bí mật vào repository.
