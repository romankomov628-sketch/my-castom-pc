const {app,BrowserWindow,ipcMain,screen,Tray,Menu,nativeImage,dialog}=require('electron');
const {execFile,execFileSync,spawn}=require('child_process'),fs=require('fs'),path=require('path');
if(!app.requestSingleInstanceLock())app.quit();
const SR=process.env.SystemRoot||'C:\\Windows',PSX=path.join(SR,'System32','WindowsPowerShell','v1.0','powershell.exe'),REGX=path.join(SR,'System32','reg.exe');
const U=app.getPath('userData'),CF=path.join(U,'cfg.json'),PL=path.join(__dirname,'preload.js');fs.mkdirSync(U,{recursive:true});
let S={ui:'glass',snow:'off',dens:140,melt:6,clock:'digital',wp:'g1',cur:'sys',cs:32,hue:0,br:100,rot:0,flip:0,ny:0,decor:'none',acc:'#7c5cff',curFile:'',pack:'arrow',wpFile:'',wpPng:'',startup:0};
try{Object.assign(S,JSON.parse(fs.readFileSync(CF,'utf8')))}catch(e){}
let ui,ov,wl,tray,quitting=0,wallFail=0,tbY=0;
const enc=c=>Buffer.from(c,'utf16le').toString('base64');
const ps=(c,cb)=>{try{const p=execFile(PSX,['-NoProfile','-ExecutionPolicy','Bypass','-EncodedCommand',enc(c)],{windowsHide:true},cb||(()=>{}));p.on('error',()=>{})}catch(e){cb&&cb(e,'')}};
const psS=c=>{try{execFileSync(PSX,['-NoProfile','-EncodedCommand',enc(c)],{windowsHide:true})}catch(e){}};
const reg=(k,v,t,d)=>{try{execFileSync(REGX,['add',k,'/v',v,'/t',t,'/d',String(d),'/f'],{windowsHide:true})}catch(e){}};
const API=`Add-Type -Name U -Namespace N -MemberDefinition '[DllImport("user32.dll",CharSet=CharSet.Auto)]public static extern int SystemParametersInfo(int a,int b,string c,int d);[DllImport("user32.dll",CharSet=CharSet.Auto)]public static extern IntPtr SendMessageTimeout(IntPtr h,uint m,IntPtr w,string l,uint f,uint t,out IntPtr r);';`;
const RELOAD=API+'[N.U]::SystemParametersInfo(0x57,0,$null,0)|Out-Null';
const BCAST=API+"$r=[IntPtr]::Zero;[N.U]::SendMessageTimeout([IntPtr]0xffff,0x1A,[IntPtr]::Zero,'ImmersiveColorSet',2,5000,[ref]$r)|Out-Null";
const save=()=>{try{fs.writeFileSync(CF,JSON.stringify(S))}catch(e){}};
// курсоры
const CK='HKCU\\Control Panel\\Cursors';
function setCur(f){['Arrow','Hand','IBeam'].forEach(n=>reg(CK,n,'REG_SZ',f));ps(RELOAD)}
const DEF={Arrow:'aero_arrow.cur',Help:'aero_helpsel.cur',AppStarting:'aero_working.ani',Wait:'aero_busy.ani',Crosshair:'',IBeam:'',NWPen:'aero_pen.cur',No:'aero_unavail.cur',SizeNS:'aero_ns.cur',SizeWE:'aero_ew.cur',SizeNWSE:'aero_nwse.cur',SizeNESW:'aero_nesw.cur',SizeAll:'aero_move.cur',UpArrow:'aero_up.cur',Hand:'aero_link.cur'};
function resetCur(sync){Object.entries(DEF).forEach(([n,v])=>reg(CK,n,'REG_EXPAND_SZ',v?'%SystemRoot%\\cursors\\'+v:''));sync?psS(RELOAD):ps(RELOAD)}
const ROLES={Help:'arrow-snow.cur',AppStarting:'working.ani',Wait:'busy.ani',Crosshair:'precision.cur',IBeam:'text.cur',SizeNS:'resize-ns.cur',SizeWE:'resize-we.cur',SizeNWSE:'resize-nwse.cur',SizeNESW:'resize-nesw.cur',Hand:'link.cur'};
function packApply(v){const src=path.join(__dirname,'assets','cursors'),dir=path.join(U,'pack'+Date.now());fs.mkdirSync(dir,{recursive:true});
const put=(role,f)=>{try{fs.writeFileSync(path.join(dir,f),fs.readFileSync(path.join(src,f)));reg(CK,role,'REG_SZ',path.join(dir,f))}catch(e){}};
put('Arrow',(['arrow','arrow-santa','arrow-candy'].includes(v)?v:'arrow')+'.cur');Object.entries(ROLES).forEach(([r,f])=>put(r,f));ps(RELOAD)}
function mkCur(png,w,h,hx,hy){const b=Buffer.alloc(22);b.writeUInt16LE(2,2);b.writeUInt16LE(1,4);b[6]=w>255?0:w;b[7]=h>255?0:h;b.writeUInt16LE(hx,10);b.writeUInt16LE(hy,12);b.writeUInt32LE(png.length,14);b.writeUInt32LE(22,18);return Buffer.concat([b,png])}
function putCur(png,w,h,hx,hy){const f=path.join(U,'cur'+Date.now()+'.cur');fs.writeFileSync(f,mkCur(png,w,h,hx,hy));setCur(f)}
const hide=()=>putCur(nativeImage.createFromBitmap(Buffer.alloc(32*32*4),{width:32,height:32}).toPNG(),32,32,0,0);
// окна
function push(){const wa=screen.getPrimaryDisplay().workArea;tbY=wa.y+wa.height;[ov,wl].forEach(w=>w&&!w.isDestroyed()&&w.webContents.send('cfg',S,tbY))}
function mkUi(){ui=new BrowserWindow({width:520,height:720,title:'My Custom PC',icon:path.join(__dirname,'assets/logo/icon-256.png'),autoHideMenuBar:true,backgroundColor:'#14142a',webPreferences:{preload:PL}});ui.loadFile('ui.html');
ui.on('close',e=>{if(!quitting){e.preventDefault();ui.hide()}});glass()}
function glass(){try{ui.setBackgroundMaterial(S.ui=='glass'?'acrylic':'none')}catch(e){}}
function mkOv(){const b=screen.getPrimaryDisplay().bounds;ov=new BrowserWindow({x:b.x,y:b.y,width:b.width,height:b.height,transparent:true,frame:false,alwaysOnTop:true,skipTaskbar:true,focusable:false,hasShadow:false,resizable:false,title:'',webPreferences:{preload:PL}});
ov.on('page-title-updated',e=>e.preventDefault());ov.setIgnoreMouseEvents(true);ov.setAlwaysOnTop(true,'screen-saver');ov.loadFile('overlay.html');ov.webContents.on('did-finish-load',push)}
const ATT=['Add-Type -TypeDefinition @\'','using System;using System.Runtime.InteropServices;public class P{public delegate bool EP(IntPtr h,IntPtr l);',
'[DllImport("user32.dll")]static extern IntPtr FindWindow(string c,string t);[DllImport("user32.dll")]static extern IntPtr FindWindowEx(IntPtr p,IntPtr a,string c,string t);',
'[DllImport("user32.dll")]static extern IntPtr SendMessageTimeout(IntPtr h,uint m,IntPtr w,IntPtr l,uint f,uint t,out IntPtr r);[DllImport("user32.dll")]static extern bool EnumWindows(EP e,IntPtr l);[DllImport("user32.dll")]static extern IntPtr SetParent(IntPtr c,IntPtr p);',
'public static string Go(long hw){IntPtr pm=FindWindow("Progman",null);IntPtr r;SendMessageTimeout(pm,0x52C,IntPtr.Zero,IntPtr.Zero,0,1000,out r);IntPtr wk=IntPtr.Zero;',
'EnumWindows((h,l)=>{if(FindWindowEx(h,IntPtr.Zero,"SHELLDLL_DefView",null)!=IntPtr.Zero)wk=FindWindowEx(IntPtr.Zero,h,"WorkerW",null);return true;},IntPtr.Zero);',
'if(wk==IntPtr.Zero)return "fail";SetParent((IntPtr)hw,wk);return "ok";}}',"'@",'[P]::Go(HWND)'].join('\n');
function mkWall(){const b=screen.getPrimaryDisplay().bounds;wl=new BrowserWindow({x:b.x,y:b.y,width:b.width,height:b.height,show:false,frame:false,skipTaskbar:true,focusable:false,resizable:false,backgroundColor:'#000',webPreferences:{preload:PL}});
wl.setIgnoreMouseEvents(true);wl.loadFile('wall.html');wl.webContents.on('did-finish-load',push);
wl.once('ready-to-show',()=>{const h=wl.getNativeWindowHandle().readBigUInt64LE(0).toString();ps(ATT.replace('HWND',h),(e,o)=>{if(!wl||wl.isDestroyed())return;
if(/ok/.test(o||'')){wl.setBounds({x:0,y:0,width:b.width,height:b.height});wl.showInactive()}else{wallFail=1;wl.destroy();wl=null;ui&&ui.webContents.send('note','Живые обои и часы на рабочем столе не поддерживаются на этой версии Windows.')}})})}
function syncWall(){const need=['aurora','stars','media'].includes(S.wp)||S.clock!='off';if(!need||wallFail){if(wl){wl.destroy();wl=null}return}if(wl)push();else mkWall()}
// опрос окон Windows
const POLL=['Add-Type -TypeDefinition @\'','using System;using System.Text;using System.Runtime.InteropServices;public class W{public delegate bool EP(IntPtr h,IntPtr l);',
'[DllImport("user32.dll")]static extern bool EnumWindows(EP e,IntPtr l);[DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr h);[DllImport("user32.dll")]static extern bool IsIconic(IntPtr h);',
'[DllImport("user32.dll")]static extern bool GetWindowRect(IntPtr h,out R r);[DllImport("user32.dll")]static extern int GetWindowTextLength(IntPtr h);[DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();',
'[DllImport("user32.dll")]static extern int GetClassName(IntPtr h,StringBuilder s,int n);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("dwmapi.dll")]static extern int DwmGetWindowAttribute(IntPtr h,int a,out int v,int s);',
'public struct R{public int L,T,Rt,B;}',
'public static string Run(){var sb=new StringBuilder();int d=0;var c=new StringBuilder(64);GetClassName(GetForegroundWindow(),c,64);string cn=c.ToString();if(cn=="Progman"||cn=="WorkerW")d=1;',
'sb.Append("{\\"d\\":"+d+",\\"w\\":[");bool first=true;',
'EnumWindows((h,l)=>{if(!IsWindowVisible(h)||IsIconic(h)||GetWindowTextLength(h)==0)return true;int cl=0;DwmGetWindowAttribute(h,14,out cl,4);if(cl!=0)return true;R r;GetWindowRect(h,out r);',
'if(r.Rt-r.L<150||r.B-r.T<80||r.T<20)return true;if(!first)sb.Append(",");first=false;sb.Append("["+r.L+","+r.T+","+r.Rt+","+r.B+"]");return true;},IntPtr.Zero);',
'sb.Append("]}");return sb.ToString();}}',"'@",'[W]::SetProcessDPIAware()|Out-Null','while($true){[Console]::Out.WriteLine([W]::Run());[Console]::Out.Flush();Start-Sleep -Milliseconds 400}'].join('\n');
function poll(){let p;try{p=spawn(PSX,['-NoProfile','-EncodedCommand',enc(POLL)],{windowsHide:true})}catch(e){return}p.on('error',()=>{});let buf='';app.on('before-quit',()=>{try{p.kill()}catch(e){}});
p.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);try{const o=JSON.parse(l),f=screen.getPrimaryDisplay().scaleFactor;ov&&!ov.isDestroyed()&&ov.webContents.send('r',{d:o.d,w:o.w.map(r=>r.map(v=>v/f))})}catch(e){}}})}
// IPC
ipcMain.handle('get',()=>S);
ipcMain.handle('set',(e,p)=>{Object.assign(S,p);save();push();syncWall();if('startup' in p)app.setLoginItemSettings({openAtLogin:!!S.startup});if('ui' in p)glass()});
ipcMain.handle('pick',async(e,k)=>{const r=await dialog.showOpenDialog(ui,{properties:['openFile'],filters:[k=='cur'?{name:'Картинки',extensions:['png','gif','webp','jpg']}:{name:'Обои',extensions:['png','jpg','jpeg','webp','gif','mp4','webm']}]});return r.canceled?'':r.filePaths[0]});
ipcMain.handle('cur-png',(e,url,w,h,hx,hy)=>putCur(Buffer.from(url.split(',')[1],'base64'),w,h,hx,hy));
ipcMain.handle('pack-apply',(e,v)=>{packApply(v);S.cur='pack';S.pack=v;save();push()});ipcMain.handle('cur-hide',hide);ipcMain.handle('cur-reset',()=>resetCur());
ipcMain.handle('wp-png',(e,url)=>{const f=path.join(U,'wp'+Date.now()+'.png');fs.writeFileSync(f,Buffer.from(url.split(',')[1],'base64'));S.wpPng=f;save();push();ps(API+`[N.U]::SystemParametersInfo(20,0,'${f.replace(/'/g,"''")}',3)|Out-Null`)});
ipcMain.handle('theme',(e,{ui:u,acc})=>{const P='HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize',D='HKCU\\Software\\Microsoft\\Windows\\DWM',X='HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Accent';
reg(P,'AppsUseLightTheme','REG_DWORD',0);reg(P,'SystemUsesLightTheme','REG_DWORD',0);reg(P,'EnableTransparency','REG_DWORD',u=='glass'?1:0);reg(P,'ColorPrevalence','REG_DWORD',1);
const n=parseInt(acc.slice(1),16),a=((255<<24)|((n&255)<<16)|(((n>>8)&255)<<8)|((n>>16)&255))>>>0;
reg(D,'AccentColor','REG_DWORD',a);reg(D,'ColorPrevalence','REG_DWORD',1);reg(X,'AccentColorMenu','REG_DWORD',a);reg(X,'StartColorMenu','REG_DWORD',a);ps(BCAST)});
app.whenReady().then(()=>{mkUi();mkOv();poll();syncWall();if(S.cur=='gif')hide();
tray=new Tray(nativeImage.createFromPath(path.join(__dirname,'assets/logo/icon-256.png')).resize({width:16,height:16}));tray.setToolTip('My Custom PC');tray.on('click',()=>ui.show());
tray.setContextMenu(Menu.buildFromTemplate([{label:'Открыть настройки',click:()=>ui.show()},{label:'Выход',click:()=>app.quit()}]))});
app.on('before-quit',()=>{quitting=1;if(S.cur=='gif'){S.cur='sys';save();resetCur(true)}});
app.on('window-all-closed',()=>{});

process.on('uncaughtException',e=>{try{ui&&ui.webContents.send('note','Ошибка: '+e.message)}catch(_){}});
