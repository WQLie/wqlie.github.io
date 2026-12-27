// The zonal initial temperature ((1 + p·x)/2)^24 has only 25 Legendre modes.
function heatSeries(t) {
  const coeff=[1/25]
  let c=coeff[0]
  for(let l=1;l<=24;l++){
    c*=(2*l+1)/(2*l-1)*(25-l)/(25+l)
    coeff.push(c*Math.pow(1-2*t,l*(l+1)/2))
  }
  return function (s){
    let a=1,b=s,total=coeff[0]+s*coeff[1]
    for(let l=2;l<=24;l++){
      const q=((2*l-1)*s*b-(l-1)*a)/l
      total+=q*coeff[l];a=b;b=q
    }
    return Math.max(0,Math.min(1,total))
  }
}
function heatColor(u){
  const palette=[[0,46,101,146],[.16,100,167,200],[.32,199,224,219],[.405,253,234,177],[.54,250,165,81],[.78,228,82,43],[1,164,29,36]]
  const v=Math.log1p(90*u)/Math.log(91)
  let i=1
  while(i<palette.length-1&&v>palette[i][0])i++
  const a=palette[i-1],b=palette[i],w=(v-a[0])/(b[0]-a[0])
  return [1,2,3].map(k=>a[k]+w*(b[k]-a[k]))
}
function paintSphere(time,units) {
  const {sqrt,cos,sin,asin,atan2,PI,abs,pow,min,max,round}=Math
  const kernel=heatSeries(time),radius=sqrt(1-2*time)
  const colorTable=Array.from({length:8193},(_,i)=>heatColor(kernel(i/4096-1)))
  const p=[-.34,.32,sqrt(1-.34*.34-.32*.32)],tilt=.42,yaw=.38
  const ct=cos(tilt),st=sin(tilt),cy=cos(yaw),sy=sin(yaw)
  function grid(angle,N,fac){
    const a=angle*N/PI
    const dist=abs(a-round(a))*(PI/N)*fac*units*radius
    return max(0,1-dist/.76)
  }
  return (X,Y)=>{
    const x=X/radius,y=Y/radius,z2=1-x*x-y*y
    if(z2<=0)return null
    const z=sqrt(z2),q=x*p[0]+y*p[1]+z*p[2]
    const col=colorTable[round((q+1)*4096)]
    const dx=x*ct-y*st,dy=x*st+y*ct,d=dy*cy+z*sy,k=z*cy-dy*sy
    const longitude=atan2(dx,k),lat=asin(min(1,max(-1,d)))
    const mesh=max(grid(longitude+.07,14,sqrt(max(.0001,1-d*d))),grid(lat,14,1))
    const light=max(0,-.41*x+.60*y+.685*z)
    const lum=Math.min(1,.67+.30*light+.045*z)
    const shade=pow(max(0,-.28*x+.45*y+.845*z),9)*.096
    const dark=max(.73*max(0,1-z2*units*radius*.51),mesh*(.47-.22*light))
    return col.map((v,i)=>((v*lum)*(1-shade)+255*shade)*(1-dark)+[15,47,75][i]*dark)
  }
}
(()=>{
  const model=document.getElementById('model')
  const view=document.getElementById('explore'),range=document.getElementById('time')
  const canvas=view.querySelector('canvas'),ctx=canvas.getContext('2d')
  const n=canvas.width,buffer=ctx.createImageData(n,n)
  let pending=false
  function frame(){
    pending=false
    const t=Number(range.value),sample=paintSphere(t,84)
    document.getElementById('value').textContent=t.toFixed(3)
    document.getElementById('radius').textContent=Math.sqrt(1-2*t).toFixed(3)
    document.getElementById('peak').textContent=heatSeries(t)(1).toFixed(3)
    let offset=0
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const color=sample((i+.5-n/2)/(n*.49),(n/2-j-.5)/(n*.49))
      if(color){buffer.data[offset]=color[0];buffer.data[offset+1]=color[1];buffer.data[offset+2]=color[2]}
      buffer.data[offset+3]=color?255:0;offset+=4
    }
    ctx.putImageData(buffer,0,0)
  }
  range.addEventListener('input',()=>{if(!pending){pending=true;requestAnimationFrame(frame)}})
  model.addEventListener('toggle',()=>{if(model.open&&!view.hidden)frame()})
  if(ctx){view.hidden=false;if(model.open)frame()}
})()
