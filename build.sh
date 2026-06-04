#!/bin/bash
# 词源探索 - Safari 插件构建脚本
# 将 extension/ 目录打包为可直接加载的 Safari .app

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$SCRIPT_DIR/词源探索.app"
EXT_DIR="$APP_DIR/Contents/PlugIns/词源探索 Extension.appex"
WEB_DIR="$EXT_DIR/Contents/Resources/app"

echo "🔨 开始构建词源探索 Safari 插件..."

# 清理旧构建
rm -rf "$APP_DIR"

# 创建目录结构
mkdir -p "$APP_DIR/Contents/MacOS"
mkdir -p "$EXT_DIR/Contents/MacOS"
mkdir -p "$WEB_DIR"

# ---------- 编译宿主 App ----------
echo "  编译宿主 App..."
cat > /tmp/ety_host.swift << 'SWIFT'
import Cocoa
let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.activate(ignoringOtherApps: true)
app.run()
class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationDidFinishLaunching(_ notification: Notification) {
        let alert = NSAlert()
        alert.messageText = "词源探索"
        alert.informativeText = "Safari 扩展已安装。\n\n请在 Safari → 设置 → 扩展 中启用「词源探索」。\n\n启用后点击工具栏图标即可使用。"
        alert.addButton(withTitle: "好的")
        alert.runModal()
        NSApplication.shared.terminate(nil)
    }
}
SWIFT
swiftc -target arm64-apple-macosx13.0 -o "$APP_DIR/Contents/MacOS/词源探索" /tmp/ety_host.swift -framework Cocoa

# ---------- 编译 Extension ----------
echo "  编译 Safari Extension..."
cat > /tmp/ety_ext.swift << 'SWIFT'
import SafariServices
class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        let request = context.inputItems.first as? NSExtensionItem
        let message = request?.userInfo?[SFExtensionMessageKey]
        let response = NSExtensionItem()
        response.userInfo = [SFExtensionMessageKey: message as Any]
        context.completeRequest(returningItems: [response], completionHandler: nil)
    }
}
SWIFT
swiftc -target arm64-apple-macosx13.0 -o "$EXT_DIR/Contents/MacOS/词源探索 Extension" /tmp/ety_ext.swift -framework SafariServices -framework Foundation

# ---------- Info.plist ----------
echo "  生成配置文件..."
cat > "$APP_DIR/Contents/Info.plist" << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>词源探索</string>
<key>CFBundleIdentifier</key><string>com.luzhe.etymology</string>
<key>CFBundleName</key><string>词源探索</string>
<key>CFBundleDisplayName</key><string>词源探索</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSPrincipalClass</key><string>NSApplication</string>
<key>LSUIElement</key><true/>
</dict></plist>
PLIST

cat > "$EXT_DIR/Contents/Info.plist" << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>词源探索 Extension</string>
<key>CFBundleIdentifier</key><string>com.luzhe.etymology.Extension</string>
<key>CFBundleName</key><string>词源探索 Extension</string>
<key>CFBundleDisplayName</key><string>词源探索 Extension</string>
<key>CFBundlePackageType</key><string>XPC!</string>
<key>CFBundleShortVersionString</key><string>1.0.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSExtension</key><dict>
<key>NSExtensionPointIdentifier</key><string>com.apple.Safari.web-extension</string>
<key>NSExtensionPrincipalClass</key><string>SafariWebExtensionHandler</string>
</dict></dict></plist>
PLIST

# ---------- 复制 Web Extension 文件 ----------
echo "  复制扩展文件..."
cp -R "$SCRIPT_DIR/extension/"* "$WEB_DIR/"

# ---------- 签名 ----------
echo "  签名..."
codesign --force --deep --sign - "$EXT_DIR"
codesign --force --deep --sign - "$APP_DIR"

# ---------- 验证 ----------
codesign --verify --deep --strict "$APP_DIR"

echo ""
echo "✅ 构建完成！"
echo "   产物: $APP_DIR"
echo ""
echo "   双击 词源探索.app → Safari → 设置 → 扩展 → 启用"
