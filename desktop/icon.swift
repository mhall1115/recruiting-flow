import AppKit
import CoreGraphics
let w=1024
let ctx=CGContext(data:nil,width:w,height:w,bitsPerComponent:8,bytesPerRow:w*4,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
func color(_ r:CGFloat,_ g:CGFloat,_ b:CGFloat,_ a:CGFloat=1)->CGColor{ CGColor(red:r,green:g,blue:b,alpha:a) }
let tile=CGPath(roundedRect:CGRect(x:48,y:48,width:928,height:928),cornerWidth:208,cornerHeight:208,transform:nil)
ctx.addPath(tile);ctx.clip()
let colors=[color(0.11,0.16,0.25),color(0.018,0.028,0.063)] as CFArray
let grad=CGGradient(colorsSpace:CGColorSpaceCreateDeviceRGB(),colors:colors,locations:[0,1])!
ctx.drawRadialGradient(grad,startCenter:CGPoint(x:512,y:526),startRadius:0,endCenter:CGPoint(x:512,y:526),endRadius:670,options:.drawsAfterEndLocation)
ctx.translateBy(x:512,y:512)
for (i,angle) in [0.25,1.3,2.4].enumerated(){
 ctx.saveGState();ctx.rotate(by:angle)
 ctx.setStrokeColor(color(0.22,0.42,0.58,0.25));ctx.setLineWidth(22);ctx.strokeEllipse(in:CGRect(x:-350,y:-161,width:700,height:322))
 ctx.setStrokeColor(i==1 ? color(0.37,0.75,0.96,0.95):color(0.95,0.78,0.45,0.95));ctx.setLineWidth(10);ctx.strokeEllipse(in:CGRect(x:-350,y:-161,width:700,height:322))
 ctx.setFillColor(i==1 ? color(0.5,0.84,1):color(1,0.86,0.56));ctx.fillEllipse(in:CGRect(x:330,y:-20,width:40,height:40));ctx.restoreGState()
}
ctx.setFillColor(color(0.96,0.78,0.45));ctx.setShadow(offset:.zero,blur:35,color:color(0.96,0.72,0.3,0.7));ctx.fillEllipse(in:CGRect(x:-64,y:-64,width:128,height:128))
let rep=NSBitmapImageRep(cgImage:ctx.makeImage()!)
try rep.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:CommandLine.arguments[1]))
