import AppKit
import WebKit

final class Desktop: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    var window: NSWindow!
    var web: WKWebView!
    var server: Process?
    var output: Pipe?
    var base: URL?
    var buffer = ""
    var quitting = false
    let token = UUID().uuidString + UUID().uuidString
    let fm = FileManager.default
    var data: URL {
        if let value = ProcessInfo.processInfo.environment["FLOW_DESKTOP_DATA_DIR"], !value.isEmpty { return URL(fileURLWithPath: value, isDirectory:true) }
        return fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Recruiting Flow", isDirectory:true)
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .nonPersistent()
        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self; web.uiDelegate = self
        window = NSWindow(contentRect: NSRect(x:0,y:0,width:1280,height:850), styleMask:[.titled,.closable,.miniaturizable,.resizable,.fullSizeContentView], backing:.buffered, defer:false)
        window.title = "Recruiting Flow"; window.minSize = NSSize(width:860,height:600)
        window.titlebarAppearsTransparent = false
        window.contentView = web
        window.center(); window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps:true)
        setupMenu()
        show("Starting Recruiting Flow…", detail:"Launching your private local database and automation engine.")
        start()
    }
    func show(_ title: String, detail: String) {
        let escaped = detail.replacingOccurrences(of:"&",with:"&amp;").replacingOccurrences(of:"<",with:"&lt;").replacingOccurrences(of:">",with:"&gt;")
        web.loadHTMLString("<html><body style='background:#080d17;color:#f1e9d6;font:16px -apple-system;display:flex;align-items:center;justify-content:center;height:95vh'><div style='max-width:520px;padding:28px'><h1>\(title)</h1><p style='color:#a5b0c7'>\(escaped)</p></div></body></html>", baseURL:nil)
    }
    func start() {
        guard let resource = Bundle.main.resourceURL else { show("Unable to start",detail:"App resources missing."); return }
        do {
            try fm.createDirectory(at:data, withIntermediateDirectories:true, attributes:[.posixPermissions:0o700])
            let p = Process(), pipe = Pipe()
            p.executableURL = resource.appendingPathComponent("runtime/node")
            p.arguments = [resource.appendingPathComponent("engine/supervisor.mjs").path]
            // No shell, npm, or preinstalled Node required.
            p.currentDirectoryURL = resource.appendingPathComponent("engine")
            var env = ProcessInfo.processInfo.environment.filter { !($0.key.hasPrefix("GRAPH_") || $0.key.hasPrefix("GHL_") || $0.key.hasPrefix("CALENDLY_") || $0.key.hasPrefix("N8N_") || $0.key.hasPrefix("NODE_")) }
            env["FLOW_DATA_DIR"] = data.path
            env["FLOW_DESKTOP_TOKEN"] = token
            env["FLOW_PDF_HELPER"] = resource.appendingPathComponent("runtime/pdf-helper").path
            env["FLOW_DESKTOP_PARENT"] = String(ProcessInfo.processInfo.processIdentifier)
            p.environment = env
            p.standardOutput = pipe; p.standardError = pipe
            pipe.fileHandleForReading.readabilityHandler = { [weak self] h in
                let d = h.availableData; if d.isEmpty { h.readabilityHandler=nil; return }
                let t = String(decoding:d,as:UTF8.self)
                DispatchQueue.main.async { self?.handle(t) }
            }
            p.terminationHandler = { [weak self] _ in DispatchQueue.main.async {
                guard let s=self, !s.quitting else {return}
                s.base=nil
                s.show("Engine stopped",detail:"The local engine exited. Quit Recruiting Flow and reopen it. Live outreach is not automatically resumed.")
            }}
            server=p; output=pipe; try p.run()
        } catch { show("Unable to launch",detail:error.localizedDescription) }
    }
    func handle(_ text:String) {
        buffer += text
        while let n=buffer.firstIndex(of:"\n") {
            let line=String(buffer[..<n]); buffer.removeSubrange(...n)
            if line.hasPrefix("FLOW_READY "), let url=URL(string:String(line.dropFirst(11))), url.host=="127.0.0.1", url.scheme=="http" {
                base=url; loadHome()
            }
        }
    }
    @objc func loadHome() {
        guard let url=base else{return}
        var request=URLRequest(url:url); request.setValue(token,forHTTPHeaderField:"X-Flow-Desktop-Token")
        web.load(request)
    }
    @objc func openData() { NSWorkspace.shared.open(data) }
    func setupMenu() {
        let bar=NSMenu(); let appItem=NSMenuItem(); bar.addItem(appItem)
        let app=NSMenu(); appItem.submenu=app
        app.addItem(withTitle:"About Recruiting Flow", action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        let dataItem=NSMenuItem(title:"Open Data Folder",action:#selector(openData),keyEquivalent:""); dataItem.target=self; app.addItem(dataItem)
        app.addItem(.separator()); app.addItem(withTitle:"Quit Recruiting Flow",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let editItem=NSMenuItem(); bar.addItem(editItem); let edit=NSMenu(title:"Edit"); editItem.submenu=edit
        for (title, action, key) in [("Cut","cut:","x"),("Copy","copy:","c"),("Paste","paste:","v"),("Select All","selectAll:","a")] { edit.addItem(withTitle:title,action:Selector(action),keyEquivalent:key) }
        let viewItem=NSMenuItem(); bar.addItem(viewItem); let view=NSMenu(title:"View"); viewItem.submenu=view
        let reload=NSMenuItem(title:"Reload Workspace",action:#selector(loadHome),keyEquivalent:"r"); reload.target=self; view.addItem(reload)
        NSApp.mainMenu=bar
    }
    func isLocal(_ url:URL) -> Bool { url.scheme=="http" && url.host=="127.0.0.1" && url.port==base?.port }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy)->Void) {
        guard let u=navigationAction.request.url else {decisionHandler(.cancel);return}
        if navigationAction.shouldPerformDownload && (isLocal(u) || u.scheme=="blob") { decisionHandler(.download);return }
        if isLocal(u) || u.scheme=="about" { decisionHandler(.allow);return }
        let authHosts = ["login.microsoftonline.com", "accounts.google.com", "marketplace.gohighlevel.com", "auth.calendly.com"]
        if u.scheme=="https" && (navigationAction.navigationType == .linkActivated || authHosts.contains(u.host ?? "")) { NSWorkspace.shared.open(u) }
        decisionHandler(.cancel)
    }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy)->Void) {
        if let response = navigationResponse.response as? HTTPURLResponse, response.value(forHTTPHeaderField:"Content-Disposition")?.contains("attachment") == true { decisionHandler(.download) } else { decisionHandler(.allow) }
    }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let panel=NSSavePanel(); panel.nameFieldStringValue=suggestedFilename; panel.beginSheetModal(for:window){ result in completionHandler(result == .OK ? panel.url : nil) }
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration:WKWebViewConfiguration, for navigationAction:WKNavigationAction, windowFeatures:WKWindowFeatures)->WKWebView? {
        if let u=navigationAction.request.url, u.scheme=="https" { NSWorkspace.shared.open(u) }; return nil
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert=NSAlert(); alert.messageText=message; alert.addButton(withTitle:"Continue"); alert.addButton(withTitle:"Cancel")
        alert.beginSheetModal(for:window) { response in completionHandler(response == .alertFirstButtonReturn) }
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert=NSAlert(); alert.messageText=message; alert.addButton(withTitle:"OK"); alert.beginSheetModal(for:window) { _ in completionHandler() }
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel=NSOpenPanel(); panel.canChooseFiles=true; panel.canChooseDirectories=parameters.allowsDirectories; panel.allowsMultipleSelection=parameters.allowsMultipleSelection
        panel.beginSheetModal(for:window) { response in completionHandler(response == .OK ? panel.urls : nil) }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool { true }
    func applicationWillTerminate(_ notification:Notification) { quitting=true; if let p=server,p.isRunning {p.terminate()} }
}
if CommandLine.arguments.contains("--version") { print("Recruiting Flow 2.0 Complete Edition (Apple Silicon)"); exit(0) }
let app=NSApplication.shared
let desktop=Desktop(); app.delegate=desktop; app.run()
