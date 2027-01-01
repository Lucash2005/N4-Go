# Quiet Ring

四人秘密留言交換：paul、wenchi、joanne、lucas 登入後各自留下訊息，並讀到系統永久指定的另一人留言（不顯示名字）。

## 本機

```bash
npm install
npm run dev
```

管理員重設配對需要環境變數 `ADMIN_PASSWORD`。未設定時，重設會被拒絕。
正式環境請在 Apps > App Secrets 設定 `ADMIN_PASSWORD`。

## 帳號

密碼就是名字（不分大小寫）：`paul` / `wenchi` / `joanne` / `lucas`
