import { encodeFrame, decodeFrame } from "/src/index.js";
import { sampleWebXRFrame } from "/src/webxr.js";
const by=id=>document.getElementById(id), canvas=by("scene"), ctx=canvas.getContext("2d");
let sessionInfo, peers=[], lastLocal, seq=0, total=0, moving=0, latestXR=null, activeXR=null;
const pose=(x,y,z)=>({position:[x,y,z],rotation:[0,0,0,1]});
function simulated(){
  if(by("moving").checked) moving+=.085;
  let x=Math.sin(moving)*.65, z=Math.cos(moving)*.35, y=1.65+Math.sin(moving*2)*.12;
  return {sequence:seq,timestamp:Math.floor(performance.now())>>>0,head:pose(x,y,z),
    left:pose(x-.35,y-.5,z-.25),right:by("tracking").checked?pose(x+.35,y-.5,z-.25):null,
    rightTrigger:(Math.sin(moving)+1)/2};
}
function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="#213647";ctx.lineWidth=1;
  for(let x=0;x<1000;x+=50){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,490);ctx.stroke();}
  for(let y=0;y<490;y+=49){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1000,y);ctx.stroke();}
  const players=[{id:"YOU",frame:lastLocal},...peers];
  const step=1000/players.length;
  const point=(p,i)=>[step*(i+.5)+p.position[0]*step*.26,390-p.position[1]*160+p.position[2]*16];
  players.forEach(({id,frame},i)=>{
    if(!frame) return;
    const color=i===0?"#58e9cf":"#fbb86c";
    ctx.font="16px system-ui";ctx.textAlign="center";ctx.fillStyle=color;ctx.fillText(id,step*(i+.5),450);
    if(frame.head){
      const [hx,hy]=point(frame.head,i);
      for(const hand of ["left","right"]) if(frame[hand]){
        const [x,y]=point(frame[hand],i);
        ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(hx,hy+30);ctx.lineTo(x,y);ctx.stroke();
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle=color;ctx.fillRect(hx-25,hy-17,50,34);
      ctx.fillStyle="#101827";ctx.fillRect(hx-17,hy-9,34,18);
    }
  });
}
async function join(){
  const res=await fetch("/join",{method:"POST"});
  if(!res.ok) throw new Error("Room unavailable");
  sessionInfo=await res.json();seq=0;peers=[];
}
async function step(){
  try {
    if(!sessionInfo) await join();
    const snapshot=activeXR ? {...(latestXR ?? {timestamp:Math.floor(performance.now())>>>0,head:null,left:null,right:null}),sequence:seq} : simulated();
    const packet=encodeFrame(snapshot); seq=(seq+1)&65535;
    lastLocal=decodeFrame(packet);
    const start=performance.now();
    const res=await fetch("/frame",{method:"POST",headers:{"Content-Type":"application/octet-stream","X-Peer-Token":sessionInfo.token},body:packet});
    if(res.status===401){sessionInfo=null;throw new Error("Reconnecting…");}
    if(!res.ok) throw new Error("Relay rejected snapshot");
    peers=(await res.json()).peers;total++;
    by("peers").textContent=peers.length;
    by("remote-poses").textContent=peers.map(({id,frame}) =>
      `${id}: sequence ${frame.sequence}; right controller ${frame.right ? "tracked" : "not tracked"}`
    ).join(" · ") || "No remote peers";
    by("rtt").textContent=(performance.now()-start).toFixed(1);
    by("sent").textContent=total;by("status").textContent=activeXR?"XR session active":"Live · simulated tracked poses";
    draw();
  }catch(e){by("status").textContent=e.message;peers=[];by("peers").textContent=0;draw();}
  setTimeout(step,50);
}
if(navigator.xr){
  navigator.xr.isSessionSupported("immersive-vr").then(ok=>by("xr").hidden=!ok).catch(()=>{});
  by("xr").addEventListener("click",async()=>{
    try{
      if(activeXR){await activeXR.end();return;}
      activeXR=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor"]});
      const surface=document.createElement("canvas");
      const gl=surface.getContext("webgl",{xrCompatible:true});if(!gl)throw new Error("WebGL unavailable");
      await gl.makeXRCompatible();
      activeXR.updateRenderState({baseLayer:new XRWebGLLayer(activeXR,gl)});
      const space=await activeXR.requestReferenceSpace("local-floor").catch(()=>activeXR.requestReferenceSpace("local"));
      const render=(time,frame)=>{
        const layer=frame.session.renderState.baseLayer;
        gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
        gl.clearColor(.06,.09,.14,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        try{latestXR=sampleWebXRFrame(frame,space,seq,time);}catch{latestXR=null;}
        frame.session.requestAnimationFrame(render);
      };
      by("xr").textContent="Exit VR";
      activeXR.addEventListener("end",()=>{activeXR=null;latestXR=null;by("xr").textContent="Enter VR (experimental)";});
      activeXR.requestAnimationFrame(render);
    }catch(e){if(activeXR) await activeXR.end().catch(()=>{});activeXR=null;latestXR=null;by("status").textContent=e.message;}
  });
}
step();
