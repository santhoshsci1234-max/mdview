import Cocoa
import WebKit
import UniformTypeIdentifiers

let formats = ["md", "markdown", "mkd", "mkdn", "mdown", "txt"]

let defaults = UserDefaults.standard
let maxBytes = 16 * 1024 * 1024

final class ReaderWindow: NSWindow {
    var sidebar = true
    override func sendEvent(_ e: NSEvent) {
        let p = e.locationInWindow
        let y = frame.height - p.y
        if e.type == .leftMouseDown, y >= 0, y < 54 {
            let x = p.x, width = frame.width
            let left: CGFloat = sidebar ? 246 : 0
            let mid = (width + left)/2
            if (x > 88 && x < left - 48) ||
               (x > max(145, left) && x < mid - 133) ||
               (x > mid + 133 && x < width - 142) {
                if e.clickCount == 2 { performZoom(nil) } else { performDrag(with:e) }
                return
            }
        }
        super.sendEvent(e)
    }
}

final class Reader: WKWebView {
    var drop: (([URL])->Void)?
    func dropped(_ info:NSDraggingInfo) -> [URL] {
        let urls = info.draggingPasteboard.readObjects(forClasses:[NSURL.self], options:[.urlReadingFileURLsOnly:true]) as? [URL] ?? []
        return urls.filter { formats.contains($0.pathExtension.lowercased()) }
    }
    override func draggingEntered(_ sender:NSDraggingInfo)->NSDragOperation {
        guard !dropped(sender).isEmpty else { return [] }
        evaluateJavaScript("document.body.classList.add('dropping')")
        return .copy
    }
    override func draggingUpdated(_ sender:NSDraggingInfo)->NSDragOperation { dropped(sender).isEmpty ? [] : .copy }
    override func draggingExited(_ sender:NSDraggingInfo?) { evaluateJavaScript("document.body.classList.remove('dropping')") }
    override func prepareForDragOperation(_ sender:NSDraggingInfo)->Bool { !dropped(sender).isEmpty }
    override func performDragOperation(_ sender:NSDraggingInfo)->Bool {
        draggingExited(sender)
        let urls = dropped(sender)
        drop?(urls)
        return !urls.isEmpty
    }
}

final class MDViewApp: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, NSWindowDelegate {
    var window: ReaderWindow!
    var web: Reader!
    var ready = false
    var pending = [URL]()
    var opened = [String:URL]()
    var stamps = [String:Date]()
    var active = "guide"
    var sequence = 0
    var recent = NSMenu(title:"Open Recent")
    var recentURLs: [URL] {
        (defaults.stringArray(forKey:"recent") ?? []).map { URL(fileURLWithPath:$0) }
    }

    func application(_ application: NSApplication, open urls: [URL]) { load(urls) }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        window.makeKeyAndOrderFront(nil)
        return true
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationDidFinishLaunching(_ notification:Notification) {
        menu()
        window = ReaderWindow(contentRect:NSRect(x:0,y:0,width:1150,height:790),
            styleMask:[.titled,.resizable,.miniaturizable,.closable,.fullSizeContentView],backing:.buffered,defer:false)
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.isMovableByWindowBackground = false
        window.title = "mdview"
        window.minSize = NSSize(width:740,height:480)
        window.backgroundColor = NSColor(calibratedWhite:0.98,alpha:1)
        window.delegate = self
        window.center()
        window.setFrameAutosaveName("mdviewReader")
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .nonPersistent()
        cfg.userContentController.add(self,name:"mdview")
        web = Reader(frame:window.contentView!.bounds,configuration:cfg)
        web.autoresizingMask = [.width,.height]
        web.navigationDelegate = self
        web.allowsMagnification = false
        web.drop = { [weak self] in self?.load($0) }
        web.registerForDraggedTypes([.fileURL])
        window.contentView!.addSubview(web)
        let root = Bundle.main.resourceURL!
        web.loadFileURL(root.appendingPathComponent("index.html"),allowingReadAccessTo:root)
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
        positionControls()
        NSApp.activate(ignoringOtherApps:true)
        Timer.scheduledTimer(withTimeInterval:1.25,repeats:true) { [weak self] _ in self?.refresh() }
    }
    func positionControls() {
        guard !window.styleMask.contains(.fullScreen) else { return }
        for (i,kind) in [NSWindow.ButtonType.closeButton,.miniaturizeButton,.zoomButton].enumerated() {
            if let b = window.standardWindowButton(kind), let parent = b.superview {
                b.setFrameOrigin(NSPoint(x:16+20*CGFloat(i),y:parent.bounds.height-19))
            }
        }
    }
    func windowDidResize(_ notification:Notification) { positionControls() }
    func windowDidExitFullScreen(_ notification:Notification) { positionControls() }

    func menu() {
        let bar = NSMenu()
        func group(_ name:String) -> NSMenu {
            let m = NSMenu(title:name); bar.addItem(withTitle:name,action:nil,keyEquivalent:"").submenu=m
            return m
        }
        func item(_ menu:NSMenu,_ title:String,_ key:String,_ action:Selector,_ flags:NSEvent.ModifierFlags = .command,_ cmd:String? = nil) {
            let i = menu.addItem(withTitle:title,action:action,keyEquivalent:key)
            i.keyEquivalentModifierMask = flags
            if let c=cmd { i.representedObject=c; i.target=self }
        }
        let a = group("mdview")
        item(a,"About mdview","",#selector(NSApplication.orderFrontStandardAboutPanel(_:)))
        a.addItem(.separator())
        item(a,"Hide mdview","h",#selector(NSApplication.hide(_:)))
        item(a,"Quit mdview","q",#selector(NSApplication.terminate(_:)))
        let f = group("File")
        item(f,"Open…","o",#selector(command(_:)),.command,"open")
        f.addItem(withTitle:"Open Recent",action:nil,keyEquivalent:"").submenu=recent
        fillRecent()
        item(f,"Reload","r",#selector(command(_:)),.command,"reload")
        item(f,"Reveal in Finder","r",#selector(command(_:)),[.command,.shift],"reveal")
        f.addItem(.separator())
        item(f,"Print / Save as PDF…","p",#selector(command(_:)),.command,"print")
        item(f,"Close Document","w",#selector(command(_:)),.command,"close")
        item(f,"Close Window","w",#selector(NSWindow.performClose(_:)),[.command,.shift])
        let e = group("Edit")
        for (s,k,sel) in [("Undo","z","undo:"),("Cut","x","cut:"),("Copy","c","copy:"),("Paste","v","paste:"),("Select All","a","selectAll:")] {
            item(e,s,k,Selector(sel))
        }
        e.addItem(.separator())
        item(e,"Find…","f",#selector(command(_:)),.command,"find")
        item(e,"Find Next","g",#selector(command(_:)),.command,"next")
        item(e,"Find Previous","g",#selector(command(_:)),[.command,.shift],"prev")
        let v = group("View")
        for (s,k,cmd) in [("Read","1","read"),("Split","2","split"),("Source","3","source"),("Toggle Sidebar","\\","sidebar"),("Larger Text","=","plus"),("Smaller Text","-","minus"),("Actual Size","0","reset")] {
            item(v,s,k,#selector(command(_:)),.command,cmd)
        }
        item(v,"Next Document","]",#selector(command(_:)),[.command,.shift],"forward")
        item(v,"Previous Document","[",#selector(command(_:)),[.command,.shift],"back")
        item(v,"Toggle Full Screen","f",#selector(NSWindow.toggleFullScreen(_:)),[.command,.control])
        let w = group("Window");NSApp.windowsMenu=w
        item(w,"Minimize","m",#selector(NSWindow.performMiniaturize(_:)))
        item(w,"Zoom","",#selector(NSWindow.performZoom(_:)))
        let h = group("Help")
        item(h,"Welcome to mdview","",#selector(command(_:)),.command,"guide")
        NSApp.mainMenu = bar
    }
    func fillRecent() {
        recent.removeAllItems()
        for url in recentURLs {
            let i = recent.addItem(withTitle:url.lastPathComponent,action:#selector(openRecent(_:)),keyEquivalent:"")
            i.toolTip=url.path; i.representedObject=url; i.target=self
        }
        if !recent.items.isEmpty { recent.addItem(.separator()) }
        let clear=recent.addItem(withTitle:"Clear Menu",action:#selector(clearRecent),keyEquivalent:""); clear.target=self
    }
    @objc func clearRecent() { defaults.removeObject(forKey:"recent"); fillRecent() }
    @objc func openRecent(_ sender:NSMenuItem) { if let u=sender.representedObject as? URL { load([u]) } }
    @objc func command(_ sender:NSMenuItem) {
        guard let cmd=sender.representedObject as? String else { return }
        if cmd=="open" { choose() } else { send("command",["name":cmd]) }
    }
    func choose() {
        let p=NSOpenPanel()
        p.allowedContentTypes=formats.compactMap { UTType(filenameExtension:$0) }
        p.allowsMultipleSelection=true
        p.beginSheetModal(for:window) { response in if response == .OK { self.load(p.urls) } }
    }
    func send(_ kind:String,_ data:[String:Any] = [:]) {
        web.callAsyncJavaScript("window.receive(kind, data)",arguments:["kind":kind,"data":data],in:nil,in:.page) { result in
            if case .failure(let e) = result { NSLog("mdview: %@", e.localizedDescription) }
        }
    }
    func read(_ url:URL,id:String,update:Bool=false,anchor:String="") {
        do {
            let info = try url.resourceValues(forKeys:[.fileSizeKey,.contentModificationDateKey,.isRegularFileKey])
            guard info.isRegularFile==true,(info.fileSize ?? 0) <= maxBytes else {
                send("notice",["text":"Choose a Markdown file up to 16 MB."]);return
            }
            let contents = try Data(contentsOf:url)
            let utf16 = contents.starts(with:[0xff,0xfe]) || contents.starts(with:[0xfe,0xff])
            guard var text=String(data:contents,encoding:utf16 ? .utf16 : .utf8), !text.contains("\0") else {
                send("notice",["text":"Use UTF-8 or UTF-16 for \(url.lastPathComponent)."]); return
            }
            if text.first=="\u{feff}" { text.removeFirst() }
            stamps[id]=info.contentModificationDate
            opened[id]=url
            if !update {
                let paths=[url.path]+recentURLs.filter{$0 != url}.map{$0.path}
                defaults.set(Array(paths.prefix(12)),forKey:"recent"); fillRecent()
            }
            send("file",["id":id,"name":url.lastPathComponent,"text":text,"path":url.path,"update":update,"anchor":anchor])
        } catch { send("notice",["text":error.localizedDescription]) }
    }
    func load(_ files:[URL],anchor:String="") {
        if !ready { pending += files;return }
        window.makeKeyAndOrderFront(nil)
        for url in files where url.isFileURL && formats.contains(url.pathExtension.lowercased()) {
            let u=url.standardizedFileURL.resolvingSymlinksInPath()
            sequence += 1
            read(u,id:opened.first(where:{$0.value==u})?.key ?? "file\(sequence)",anchor:anchor)
        }
    }
    func refresh() {
        guard ready, let u=opened[active],let stamp=stamps[active] else {return}
        if let date=try? u.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate {
            if stamp != date { stamps[active]=date; read(u,id:active,update:true) }
        } else if stamp != .distantPast {
            stamps[active] = .distantPast
            send("notice",["text":"File unavailable. Showing the last copy."])
        }
    }
    // Accept document-relative paths only. Canonicalize symlinks before checking the folder.
    func relative(_ path:String,for id:String)->URL? {
        guard let base=opened[id]?.deletingLastPathComponent(), !path.hasPrefix("/"),
              URLComponents(string:path)?.scheme == nil else { return nil }
        let file=base.appendingPathComponent(path.removingPercentEncoding ?? path).standardizedFileURL.resolvingSymlinksInPath()
        guard file.path.hasPrefix(base.path+"/") else { return nil }
        return file
    }
    func picture(_ path:String,id:String,token:String) {
        let types=["png":"png","jpg":"jpeg","jpeg":"jpeg","webp":"webp","gif":"gif","svg":"svg+xml","avif":"avif"]
        guard let u=relative(path,for:id),let mime=types[u.pathExtension.lowercased()],
              let info=try? u.resourceValues(forKeys:[.fileSizeKey,.isRegularFileKey]),
              info.isRegularFile==true, (info.fileSize ?? maxBytes+1)<=maxBytes,
              let d=try? Data(contentsOf:u) else { return }
        send("image",["token":token,"url":"data:image/\(mime);base64,"+d.base64EncodedString()])
    }
    func printPage() {
        let info=NSPrintInfo.shared.copy() as! NSPrintInfo
        info.horizontalPagination = .fit
        info.verticalPagination = .automatic
        info.isVerticallyCentered=false
        info.topMargin=42;info.bottomMargin=42;info.leftMargin=45;info.rightMargin=45
        let op=web.printOperation(with:info)
        op.view?.frame=NSRect(origin:.zero,size:info.imageablePageBounds.size)
        op.jobTitle=window.title
        op.runModal(for:window,delegate:nil,didRun:nil,contextInfo:nil)
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
        decisionHandler(!ready && action.request.url==Bundle.main.url(forResource:"index",withExtension:"html") ? .allow : .cancel)
    }
    func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage) {
        guard message.frameInfo.isMainFrame,let msg=message.body as? [String:String],let kind=msg["kind"] else{return}
        let value=msg["value"] ?? "", id=msg["id"] ?? ""
        switch kind {
        case "ready":
            ready=true
            let guide = (try? String(contentsOf:Bundle.main.url(forResource:"Welcome",withExtension:"md")!,encoding:.utf8)) ?? ""
            send("init",["text":guide,"settings":defaults.string(forKey:"settings") ?? "{}"])
            let waiting=pending;pending.removeAll();if !waiting.isEmpty {load(waiting)}

        case "open":choose()
        case "active":
            active=id;window.title=opened[id]?.lastPathComponent ?? "Welcome.md"
            window.representedURL=opened[id]
        case "forget":opened[id]=nil;stamps[id]=nil
        case "reload":if let u=opened[active] { read(u,id:active,update:true) }
        case "settings":
            window.sidebar = msg["sidebar"]=="true"
            defaults.set(value,forKey:"settings")
        case "quit":window.performClose(nil)
        case "copy":NSPasteboard.general.clearContents(); NSPasteboard.general.setString(value,forType:.string)
        case "image":picture(value,id:id,token:msg["token"] ?? "")
        case "link":
            if let u=URL(string:value),["http","https","mailto"].contains(u.scheme?.lowercased() ?? "") {
                NSWorkspace.shared.open(u)
            } else if let u=relative(value.components(separatedBy:"#")[0],for:id),formats.contains(u.pathExtension.lowercased()){
                load([u],anchor:msg["anchor"] ?? "")
            } else {send("notice",["text":"Only web links and Markdown files in this folder can be opened."])}
        case "reveal":if let u=opened[active] { NSWorkspace.shared.activateFileViewerSelecting([u]) }
        case "print":printPage()
        default:break
        }
    }


}

let app=NSApplication.shared
let delegate=MDViewApp()
app.delegate=delegate
app.setActivationPolicy(.regular)
app.run()
