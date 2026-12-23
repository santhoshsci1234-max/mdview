// Original panoramic print. Reproducible contours and grain at Retina resolution.
function landscape() {
  const canvas=document.createElement('canvas')
  canvas.id='art';canvas.width=2100;canvas.height=500
  canvas.setAttribute('aria-label','A copper sun over a forested mountain lake')
  canvas.setAttribute('role','img')
  const c=canvas.getContext('2d')
  c.scale(2,2)
  let seed=783
  const r=()=> (seed=seed*16807%2147483647)/2147483647
  function gradient(y,to,a,b){
    const g=c.createLinearGradient(0,y,0,to);g.addColorStop(0,a);g.addColorStop(1,b);return g
  }
  c.fillStyle=gradient(0,188,'#f1e4c8','#fff0c9');c.fillRect(0,0,1050,250)
  c.fillStyle='#df7745';c.beginPath();c.arc(670,77,45,0,7);c.fill()
  for(let i=0;i<85;i++){
    c.fillStyle='rgba(255,249,221,'+(r()*.48)+')'
    c.fillRect(r()*1110-100,29+r()*105,20+r()*170,r()*2)
  }
  function pine(x,y,h,ink){
    c.fillStyle=ink
    c.beginPath();c.moveTo(x,y-h)
    for(let s of [-1,1]){
      c.moveTo(x,y-h)
      for(let j=1;j<13;j++){
        let t=j/14,w=h*t*(.12+.14*r())*s
        c.lineTo(x+w,y-h+h*t);c.lineTo(x+w*.4,y-h+h*t-h*.022)
      }
      c.lineTo(x,y);c.closePath()
    }
    c.fill();c.fillRect(x-h*.018,y-h*.94,h*.036,h)
  }
  function ridge(points,top,bottom,rough=5,trees=0){
    let heights=[]
    function segment(x,y,u,v,k){
      if(Math.abs(u-x)<1.1){heights.push([x,y]);return}
      const m=(x+u)/2,n=(y+v)/2+(r()-.5)*k
      segment(x,y,m,n,k*.66);segment(m,n,u,v,k*.66)
    }
    for(let i=2;i<points.length;i+=2)segment(...points.slice(i-2,i+2),rough)
    c.beginPath();c.moveTo(points[0],265)
    for(let [x,y] of heights)c.lineTo(x,y)
    c.lineTo(points[points.length-2],points[points.length-1]);c.lineTo(points[points.length-2],265);c.closePath()
    c.fillStyle=gradient(72,224,top,bottom);c.fill()
    if(trees)for(let [x,y] of heights)if(r()<.55)pine(x,y+1,trees*(.15+r()*.85),bottom)
  }
  ridge([-3,60,103,88,195,55,249,78,279,65,359,100,469,51,514,74,552,62,643,118,755,80,814,96,948,45,1054,66],'#c3b89b','#e9d5ae',24)
  ridge([-3,73,150,108,284,73,333,100,375,81,563,131,652,110,690,126,820,70,892,86,1054,55],'#99a493','#e1d8b2',19)
  ridge([-3,45,81,68,173,100,264,95,363,134,412,118,568,151,732,130,858,93,989,114,1054,85],'#729083','#bad0b2',16,4)
  ridge([-3,80,92,83,210,123,320,141,425,139,561,163,602,165,720,155,832,125,930,129,1054,74],'#4d766c','#91aa94',12,7)
  c.fillStyle=gradient(169,250,'#eedfb5','#89afa1');c.fillRect(0,168,1050,90)
  for(let i=0;i<1400;i++){
    c.fillStyle=r()<.5?'#48746522':'#fff9d960'
    c.fillRect(r()*1050,168+r()*87,r()*76,.15+r()*.85)
  }
  for(let i=0;i<100;i++){
    c.fillStyle='#fff0bb99';c.fillRect(670+(r()-.64)*110,168+r()*85,r()*45,1)
  }
  ridge([-2,89,54,108,170,123,236,149,345,154,471,179,463,180,399,184,0,210],'#2d594e','#4f7664',8,10)
  ridge([1056,108,1054,95,968,108,821,157,739,175,695,184,789,188,1054,187],'#31594c','#426b59',5,9)
  ridge([-3,127,95,156,189,162,266,191,386,214,0,218],'#153f35','#275647',11,20)
  ridge([1055,125,1054,137,962,155,906,185,773,212,1055,216],'#134237','#215246',7,22)
  for(let i=0;i<135;i++){
    let x=r()*305
    pine(x,259,x<65?80+r()*145:(309-x)*r()*.53+20,'#133e34')
    pine(1054-x*.82,258,(314-x)*r()*.54+18,'#123d34')
  }
  for(let [x,y,s] of [[333,43,1],[359,34,.68],[376,51,.53],[313,60,.45]]){
    c.strokeStyle='#334e40';c.lineWidth=1.7*s;c.beginPath();c.moveTo(x-11*s,y-3*s);c.quadraticCurveTo(x-3*s,y-3*s,x,y+3*s);c.quadraticCurveTo(x+2*s,y-3*s,x+11*s,y-5*s);c.stroke()
  }
  const im=c.getImageData(0,0,2100,500)
  for(let i=0;i<im.data.length;i+=4){
    let n=(r()+r()-1)*20
    for(let j=0;j<3;j++)im.data[i+j]+=n
  }
  c.putImageData(im,0,0);return canvas
}
