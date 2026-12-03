(()=>{if(window.__rwImg)return;window.__rwImg=1;const MODES=['normale','8K→4K','netteté'];let mode=0;try{mode=+localStorage.rwImg||0}catch(x){}
let gl=null,cv=null,P={},TX,FT,FB,rid=0,vid=null,toastT=0;window.__rwNf=0;
const VS=`#version 300 es
in vec2 p;uniform float fl;out vec2 uv;void main(){uv=p*.5+.5;if(fl>.5)uv.y=1.-uv.y;gl_Position=vec4(p,0,1);}`;
const HD=`#version 300 es
precision highp float;uniform sampler2D t;uniform vec2 sz;in vec2 uv;out vec4 o;`;
const FS={bic:HD+`vec4 cr(float x){float x2=x*x,x3=x2*x;return vec4(-.5*x3+x2-.5*x,1.5*x3-2.5*x2+1.,-1.5*x3+2.*x2+.5*x,.5*x3-.5*x2);}
void main(){vec2 q=uv*sz-.5,f=fract(q),b=floor(q);vec4 wx=cr(f.x),wy=cr(f.y),c=vec4(0);for(int j=0;j<4;j++)for(int i=0;i<4;i++)c+=texture(t,(b+vec2(i-1,j-1)+.5)/sz)*wx[i]*wy[j];o=vec4(clamp(c.rgb,0.,1.),1);}`,
cop:HD+`void main(){o=texture(t,uv);}`,
cas:HD+`void main(){vec2 d=1./sz;vec3 e=texture(t,uv).rgb,b=texture(t,uv-vec2(0,d.y)).rgb,h=texture(t,uv+vec2(0,d.y)).rgb,l=texture(t,uv-vec2(d.x,0)).rgb,r=texture(t,uv+vec2(d.x,0)).rgb;
vec3 mn=min(e,min(min(b,h),min(l,r))),mx=max(e,max(max(b,h),max(l,r)));vec3 a=sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(1e-4)),0.,1.)),w=-a/mix(8.,5.,.8);o=vec4(clamp((e+w*(b+h+l+r))/(1.+4.*w),0.,1.),1);}`};
function initGL(){if(gl)return true;gl=cv.getContext('webgl2',{alpha:false,antialias:false});if(!gl)return false;
 const sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x};
 for(const k in FS){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS[k]));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);P[k]=p}
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 TX=tex();FT=tex();gl.texStorage2D(gl.TEXTURE_2D,6,gl.RGBA8,7680,4320);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 FB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,FB);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,FT,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return true}
function passe(p,t,sz,fl){gl.useProgram(P[p]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(gl.getUniformLocation(P[p],'t'),0);gl.uniform2f(gl.getUniformLocation(P[p],'sz'),sz[0],sz[1]);gl.uniform1f(gl.getUniformLocation(P[p],'fl'),fl);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function cadre(){rid=0;const v=vid;if(!mode||!gl||!v)return;
 try{if(v.readyState>=2&&v.videoWidth){const W=Math.round(cv.clientWidth*devicePixelRatio),H=Math.round(cv.clientHeight*devicePixelRatio);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  const sz=[v.videoWidth,v.videoHeight],s=Math.min(W/sz[0],H/sz[1]),vw=Math.round(sz[0]*s),vh=Math.round(sz[1]*s);
  gl.bindTexture(gl.TEXTURE_2D,TX);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  if(mode===1){gl.bindFramebuffer(gl.FRAMEBUFFER,FB);gl.viewport(0,0,7680,4320);passe('bic',TX,sz,1);gl.bindTexture(gl.TEXTURE_2D,FT);gl.generateMipmap(gl.TEXTURE_2D);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport((W-vw)>>1,(H-vh)>>1,vw,vh);passe('cop',FT,[7680,4320],0)}
  else{gl.viewport((W-vw)>>1,(H-vh)>>1,vw,vh);passe('cas',TX,sz,1)}window.__rwNf++}}
 catch(e){mode=0;maj();toast('mode image impossible sur cette vidéo');return}
 rid=v.requestVideoFrameCallback(cadre)}
function lance(){if(vid&&rid)try{vid.cancelVideoFrameCallback(rid)}catch(x){}rid=0;if(mode&&gl&&vid)rid=vid.requestVideoFrameCallback(cadre)}
function toast(t){const pl=document.querySelector('.html5-video-player');if(!pl)return;let d=pl.querySelector('#rwToast');if(!d){d=document.createElement('div');d.id='rwToast';d.style.cssText='position:absolute;top:14px;left:14px;z-index:70;background:rgba(0,0,0,.75);color:#fff;font:600 15px system-ui;padding:6px 12px;border-radius:8px;pointer-events:none';pl.appendChild(d)}d.textContent=t;d.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>d.style.display='none',1800)}
function maj(){if(mode&&!initGL()){mode=0;toast('WebGL2 indisponible')}try{localStorage.rwImg=mode}catch(x){}const b=document.querySelector('#rwImgB');if(b){b.title='Image René Web : '+MODES[mode];b.style.opacity=mode?'1':'.75';b.style.color=mode?'#ffd54a':'#fff'}if(cv)cv.style.display=mode?'block':'none';lance()}
function garde(){const pl=document.querySelector('.html5-video-player');if(!pl)return;const v=pl.querySelector('video');
 if(!cv||!pl.contains(cv)){cv=document.createElement('canvas');cv.id='rwImgC';cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:10;pointer-events:none;background:#000;display:none';pl.appendChild(cv);gl=null;P={}}
 const rc=pl.querySelector('.ytp-right-controls');if(rc&&!rc.querySelector('#rwImgB')){const b=document.createElement('button');b.id='rwImgB';b.className='ytp-button';b.textContent='🖼';b.style.cssText='font-size:20px;vertical-align:top;text-align:center;width:44px';b.onclick=e=>{e.stopPropagation();mode=(mode+1)%3;maj();toast('🖼 Image : '+MODES[mode])};rc.insertBefore(b,rc.firstChild)}
 if(v&&v!==vid){vid=v;vid.addEventListener('loadeddata',lance)}maj()}
setInterval(garde,1500);garde()})();
