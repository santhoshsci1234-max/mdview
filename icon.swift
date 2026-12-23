import AppKit
let folder="mdview.iconset"
try? FileManager.default.createDirectory(atPath:folder,withIntermediateDirectories:true)
for base in [16,32,128,256,512] {
 for scale in [1,2] {
    let n=base*scale
    let bitmap=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:n,pixelsHigh:n,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
    let ctx=NSGraphicsContext(bitmapImageRep:bitmap)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current=ctx
    ctx.cgContext.scaleBy(x:CGFloat(n)/1024,y:CGFloat(n)/1024)
    func color(_ r:CGFloat,_ g:CGFloat,_ b:CGFloat)->NSColor {
        NSColor(srgbRed:r/255,green:g/255,blue:b/255,alpha:1)
    }
    let tile=NSBezierPath(roundedRect:NSRect(x:100,y:100,width:824,height:824),xRadius:188,yRadius:188)
    NSGraphicsContext.saveGraphicsState()
    let shadow=NSShadow()
    shadow.shadowColor=NSColor.black.withAlphaComponent(0.3)
    shadow.shadowOffset=NSSize(width:0,height:-12);shadow.shadowBlurRadius=22;shadow.set()
    color(17,64,51).setFill();tile.fill()
    NSGraphicsContext.restoreGraphicsState()
    NSGradient(starting:color(16,69,62),ending:color(58,132,106))!.draw(in:tile,angle:90)
    NSColor.white.withAlphaComponent(0.2).setStroke(); tile.lineWidth=4;tile.stroke()
    func page(_ points:[(Int,Int)],_ ink:NSColor){
        let path=NSBezierPath()
        for (i,p) in points.enumerated(){
            let q=NSPoint(x:p.0,y:p.1)
            if i==0{path.move(to:q)}else{path.line(to:q)}
        }
        path.close();path.lineJoinStyle = .round;path.lineWidth=16
        ink.set();path.stroke();path.fill()
    }
    page([(246,692),(472,594),(472,238),(246,339)],color(255,248,223))
    page([(536,591),(766,692),(766,339),(536,238)],color(182,213,180))
    page([(333,797),(563,693),(507,660),(333,735)],color(255,210,130))
    page([(536,591),(692,769),(692,428),(536,238)],color(255,250,229))
    NSGraphicsContext.restoreGraphicsState()
    let suffix=scale==2 ? "@2x":""
    try! bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"\(folder)/icon_\(base)x\(base)\(suffix).png"))
 }
}
