/**
 * App Store Connect 批量截图上传模板
 * 
 * 用法:
 *   1. 复制此文件到项目目录，重命名为 upload_screenshots.js
 *   2. 修改 files 数组中的路径为实际截图路径
 *   3. 确保截图尺寸符合要求（iPhone: 1284×2778 或 1242×2688）
 *   4. 在 App Store Connect 版本页面执行:
 *      npx -y @playwright/cli@latest -s=appstore run-code --filename=upload_screenshots.js
 * 
 * 截图尺寸调整命令（macOS）:
 *   mkdir -p resized
 *   for f in *.png; do sips -z 2778 1284 "$f" --out "resized/$f"; done
 */
async page => {
    const files = [
        // 替换为实际的截图绝对路径
        '/absolute/path/to/screenshot_01.png',
        '/absolute/path/to/screenshot_02.png',
        '/absolute/path/to/screenshot_03.png',
        '/absolute/path/to/screenshot_04.png',
        '/absolute/path/to/screenshot_05.png',
    ];

    console.log(`准备上传 ${files.length} 张截图...`);
    
    // 使用 .first() 避免 strict mode violation
    // 页面上有 3 个 input[type="file"]，第一个是截图上传区域
    await page.locator('input[type="file"]').first().setInputFiles(files);
    
    console.log('文件已设置，等待 App Store Connect 处理上传...');
    // 等待足够时间让大文件上传完成（按需调整）
    await page.waitForTimeout(15000);
    
    console.log('上传完成！');
}
