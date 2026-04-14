---
name: appstore-connect-manager
description: 使用 playwright-cli 自动化操作 App Store Connect 后台。支持更新应用描述、推广文本、审核备注、截图管理（删除/上传/替换）、构建版本绑定、提交审核等全流程操作。当用户提到"更新 App Store 信息"、"修改应用描述"、"替换截图"、"提交审核"、"回复审核团队"时使用。
---

# App Store Connect 自动化管理 Skill

## 前置条件

1. 必须已安装 `playwright-cli` skill（参见 `playwright-cli` SKILL.md）
2. 必须已有 App Store Connect 的持久化登录会话，会话名称为 `appstore`
3. 如果没有会话，先执行初始化：

```bash
# 使用 playwright-cli 打开 App Store Connect 并手动登录一次
npx -y @playwright/cli@latest open https://appstoreconnect.apple.com
# 登录完成后保存会话
npx -y @playwright/cli@latest save-session appstore
```

> **重要**: 所有后续命令都使用 `-s=appstore` 参数来复用登录态。

---

## 核心 URL 模板

```
# App 版本页面（修改描述、截图、备注等）
https://appstoreconnect.apple.com/apps/{APP_ID}/distribution/ios/version/inflight

# App 信息页面（分类、隐私政策等）
https://appstoreconnect.apple.com/apps/{APP_ID}/distribution/info

# App 审核页面（提交审核、查看审核状态）
https://appstoreconnect.apple.com/apps/{APP_ID}/distribution/reviewsubmissions

# App 审核具体提交详情
https://appstoreconnect.apple.com/apps/{APP_ID}/distribution/reviewsubmissions/details/{SUBMISSION_ID}
```

---

## 操作流程

### 1. 导航到目标页面

```bash
CLI="npx -y @playwright/cli@latest"
APP_ID="6758606957"  # 替换为实际 App ID

# 导航到版本编辑页面
$CLI -s=appstore goto "https://appstoreconnect.apple.com/apps/${APP_ID}/distribution/ios/version/inflight"
```

### 2. 获取页面快照（查看当前状态）

```bash
# 获取完整快照（用于定位元素 ref）
$CLI -s=appstore --raw snapshot 2>/dev/null | grep -A3 "描述\|推广\|备注\|截屏\|保存\|审核"

# 获取特定区域的快照
$CLI -s=appstore --raw snapshot 2>/dev/null | grep -A5 "张截屏"
```

### 3. 修改文本字段

#### 修改应用描述
```bash
$CLI -s=appstore fill {描述_ref} "新的应用描述内容"
```

#### 修改推广文本
```bash
$CLI -s=appstore fill {推广文本_ref} "新的推广文本"
```

#### 修改审核备注
```bash
$CLI -s=appstore fill {备注_ref} "审核备注内容"
```

> **注意**: ref 值（如 e335, e509）是动态的，每次需要先通过 `snapshot` 获取当前页面的 ref 值。

### 4. 保存修改

```bash
# 先检查保存按钮是否可用
$CLI -s=appstore --raw snapshot 2>/dev/null | grep "保存"

# 点击保存（ref 从快照中获取）
$CLI -s=appstore click {保存按钮_ref}
```

> 保存成功后，"保存"按钮会变为 `disabled` 状态。

---

## 截图管理

### 删除所有旧截图

```bash
# 1. 找到"全部删除"按钮
$CLI -s=appstore --raw snapshot 2>/dev/null | grep "全部删除"

# 2. 点击"全部删除"
$CLI -s=appstore click {全部删除_ref}

# 3. 确认删除对话框
$CLI -s=appstore --raw snapshot 2>/dev/null | grep -A5 "dialog"
$CLI -s=appstore click {确认删除_ref}
```

### 上传新截图

#### 截图尺寸要求（iPhone 6.5 英寸）
- `1242 × 2688px` 或 `2688 × 1242px`（iPhone XS Max）
- `1284 × 2778px` 或 `2778 × 1284px`（iPhone 13 Pro Max）

#### 步骤 1: 检查并调整截图尺寸

```bash
# 检查原始尺寸
file /path/to/screenshots/*.png

# 如果尺寸不符合要求，使用 sips 调整（macOS 原生工具）
mkdir -p /path/to/screenshots/resized
for file in /path/to/screenshots/*.png; do
    sips -z 2778 1284 "$file" --out "/path/to/screenshots/resized/$(basename "$file")"
done
```

#### 步骤 2: 通过 run-code 批量上传

> **关键技巧**: `upload` 命令只支持单文件且需要 modal 状态。批量上传必须使用 `run-code` + `setInputFiles`。

创建上传脚本 `upload_screenshots.js`：

```javascript
async page => {
    const files = [
        '/absolute/path/to/resized/IMG_001.png',
        '/absolute/path/to/resized/IMG_002.png',
        '/absolute/path/to/resized/IMG_003.png',
        // ... 更多文件
    ];
    // 使用 .first() 避免 strict mode violation（页面有多个 file input）
    await page.locator('input[type="file"]').first().setInputFiles(files);
    // 等待 App Store Connect 处理上传
    await page.waitForTimeout(15000);
}
```

执行上传：

```bash
$CLI -s=appstore run-code --filename=upload_screenshots.js
```

#### 常见错误及解决方案

| 错误 | 原因 | 解决方案 |
|------|------|----------|
| `strict mode violation: resolved to 3 elements` | 页面有多个 `input[type="file"]` | 使用 `.first()` 选择第一个（截图上传区域的） |
| `截屏尺寸存在错误` | 图片不是 1242×2688 或 1284×2778 | 用 `sips -z 2778 1284` 调整 |
| `setTimeout is not defined` | run-code 沙箱中无全局 setTimeout | 改用 `page.waitForTimeout()` |
| `The tool can only be used when modal state present` | upload 命令需要先触发文件选择对话框 | 改用 `run-code` + `setInputFiles` 方案 |
| `too many arguments` | upload 命令不支持多文件参数 | 改用 `run-code` + `setInputFiles` 方案 |

---

## 构建版本管理

### 移除旧构建版本

```bash
# 在版本页面找到构建版本区域
$CLI -s=appstore --raw snapshot 2>/dev/null | grep -A5 "构建版本"

# 点击移除/替换按钮
$CLI -s=appstore click {移除构建_ref}
```

### 添加新构建版本

```bash
# 1. 找到"添加构建版本"区域
$CLI -s=appstore --raw snapshot 2>/dev/null | grep -A5 "添加构建"

# 2. 在弹出的构建列表中选择目标版本
$CLI -s=appstore click {目标构建_ref}

# 3. 确认选择
$CLI -s=appstore click {完成_ref}
```

---

## 提交审核

### 从版本页面提交

```bash
# 检查"更新审核"按钮状态
$CLI -s=appstore --raw snapshot 2>/dev/null | grep "更新审核\|提交审核"

# 如果按钮可用（非 disabled），点击提交
$CLI -s=appstore click {提交审核_ref}
```

### 从审核页面重新提交

```bash
# 导航到审核页面
$CLI -s=appstore goto "https://appstoreconnect.apple.com/apps/${APP_ID}/distribution/reviewsubmissions"

# 找到"重新提交至 App 审核"按钮
$CLI -s=appstore --raw snapshot 2>/dev/null | grep "重新提交"
$CLI -s=appstore click {重新提交_ref}
```

### 回复审核团队

```bash
# 在审核详情页面找到回复按钮
$CLI -s=appstore --raw snapshot 2>/dev/null | grep "回复"
$CLI -s=appstore click {回复_ref}

# 填写回复内容
$CLI -s=appstore fill {回复文本框_ref} "回复内容..."

# 提交回复
$CLI -s=appstore click {提交回复_ref}
```

---

## 出口合规性管理

当构建版本显示"缺少出口合规证明"时：

```bash
# 1. 导航到构建版本详情（通过 TestFlight）
$CLI -s=appstore goto "https://appstoreconnect.apple.com/apps/${APP_ID}/testflight/ios"

# 2. 找到并点击目标构建版本号
$CLI -s=appstore click {构建版本号_ref}

# 3. 在合规性信息页面选择"否"（标准 HTTPS/TLS 加密）
$CLI -s=appstore click {否_radio_ref}
$CLI -s=appstore click {开始内部测试_ref}
```

---

## 完整操作示例：一键更新描述+截图+提交审核

```bash
#!/bin/bash
CLI="npx -y @playwright/cli@latest"
APP_ID="6758606957"
VERSION_URL="https://appstoreconnect.apple.com/apps/${APP_ID}/distribution/ios/version/inflight"

echo "=== Step 1: 导航到版本页面 ==="
$CLI -s=appstore goto "$VERSION_URL"

echo "=== Step 2: 获取页面元素 ==="
$CLI -s=appstore --raw snapshot 2>/dev/null | grep -A2 "描述\|备注\|保存\|截屏\|全部删除"

echo "=== Step 3: 更新描述 ==="
# 用 snapshot 获得的 ref 替换下面的 eXXX
# $CLI -s=appstore fill eXXX "新描述内容"

echo "=== Step 4: 更新备注 ==="
# $CLI -s=appstore fill eXXX "新备注内容"

echo "=== Step 5: 保存 ==="
# $CLI -s=appstore click eXXX  # 保存按钮

echo "=== Step 6: 删除旧截图 ==="
# $CLI -s=appstore click eXXX  # 全部删除
# $CLI -s=appstore click eXXX  # 确认删除

echo "=== Step 7: 上传新截图 ==="
# 先调整尺寸
# sips -z 2778 1284 原图.png --out 调整后.png
# $CLI -s=appstore run-code --filename=upload_screenshots.js

echo "=== Step 8: 保存并提交 ==="
# $CLI -s=appstore click eXXX  # 保存
# $CLI -s=appstore click eXXX  # 更新审核/提交审核
```

---

## 注意事项

1. **ref 值是动态的**：每次页面加载后 ref 值都会变化，必须先通过 `snapshot` 获取当前的 ref。
2. **保存时机**：修改文本后需要点击"保存"，保存成功后"保存"按钮会变为 `disabled`。
3. **截图尺寸**：上传前务必检查尺寸是否符合苹果要求，否则会报错。使用 macOS 内置的 `sips` 工具最为方便。
4. **文件上传**：不要用 `upload` 命令批量上传，必须使用 `run-code` + `setInputFiles` 方案。
5. **审核状态**：当版本处于"正在等待审核"状态时，部分字段可能不可编辑。需要先取消审核或等待退回后才能修改。
6. **iPad 截图**：iPad 截图需要切换到 iPad tab 后单独上传，流程与 iPhone 相同。
7. **会话过期**：如果 `-s=appstore` 报 401 或跳转到登录页，需要重新手动登录并保存会话。
