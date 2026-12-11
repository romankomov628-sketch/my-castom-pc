const {contextBridge,ipcRenderer:I}=require('electron');
contextBridge.exposeInMainWorld('api',{get:()=>I.invoke('get'),set:p=>I.invoke('set',p),pick:k=>I.invoke('pick',k),inv:(c,...a)=>I.invoke(c,...a),on:(c,f)=>I.on(c,(e,...a)=>f(...a))});
