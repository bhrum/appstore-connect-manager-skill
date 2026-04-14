# App Store Connect Manager Skill

这个仓库包含了用于自动化操作 App Store Connect 后台的 Antigravity Skill 定义和相关脚本。

## 功能特性

- **描述与备注管理**：修改应用描述、推广文本、审核备注。
- **截图自动化管理**：
  - 自动删除所有旧版本截图。
  - 自动调整截图尺寸以满足苹果要求（1284×2778）。
  - 支持多图批量上传（绕过网页端单选限制）。
- **流程自动化**：绑定构建版本、提交审核、回复审核消息。

## 包含内容

- `SKILL.md`: Skill 定义文件，可直接集成。
- `scripts/upload_screenshots.template.js`: 批量上传截图的 Playwright 脚本模板。

## 使用说明

请确保您已安装 `playwright-cli`。

1. **登录并保存会话**：
   ```bash
   npx -y @playwright/cli@latest open https://appstoreconnect.apple.com
   # 登录后执行
   npx -y @playwright/cli@latest save-session appstore
   ```

2. **集成 Skill**：
   将 `SKILL.md` 的内容添加到您的 AI 助手的 Skill 系统中。

3. **批量上传截图**：
   - 准备好截图路径。
   - 运行：
     ```bash
     npx -y @playwright/cli@latest -s=appstore run-code --filename=scripts/upload_screenshots.template.js
     ```

## 维护者

- [bhrum](https://github.com/bhrum)

## 许可证

[MIT License](LICENSE)
