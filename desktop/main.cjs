'use strict';
const {app,BrowserWindow,Menu,dialog,shell,session}=require('electron');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {once}=require('node:events');
const {createStudylineServer}=require('../server.cjs');

const appName='Studyline';
const home=os.homedir();
function xdgPath(variable,fallback){const candidate=process.env[variable];return candidate&&path.isAbsolute(candidate)?candidate:path.join(home,fallback)}
const configDir=path.join(xdgPath('XDG_CONFIG_HOME','.config'), 'studyline');
const dataDir=path.join(xdgPath('XDG_DATA_HOME','.local/share'), 'studyline');
const stateDir=path.join(xdgPath('XDG_STATE_HOME','.local/state'), 'studyline');
const cacheDir=path.join(xdgPath('XDG_CACHE_HOME','.cache'), 'studyline');
for(const dir of [configDir,dataDir,stateDir,cacheDir])fs.mkdirSync(dir,{recursive:true});
app.setName(appName);
app.setAppUserModelId('com.studyline.app');
app.setPath('userData',configDir);
app.setPath('sessionData',dataDir);
app.setAppLogsPath(stateDir);
app.commandLine.appendSwitch('disk-cache-dir',cacheDir);
const hasSingleInstance=app.requestSingleInstanceLock();
if(!hasSingleInstance)app.quit();
let mainWindow=null,server=null,ownsServer=false,closing=false;
const configFile=path.join(configDir,'desktop.json');
function readDesktopConfig(){try{const v=JSON.parse(fs.readFileSync(configFile,'utf8'));return {width:bounded(v.width,900,2400,1240),height:bounded(v.height,620,1800,860),maximized:v.maximized===true}}catch{return {width:1240,height:860,maximized:false}}}
function bounded(value,min,max,fallback){return Number.isFinite(value)?Math.min(max,Math.max(min,Math.round(value))):fallback}
function saveDesktopConfig(){if(!mainWindow)return;const b=mainWindow.getBounds(),old=readDesktopConfig();const isMax=mainWindow.isMaximized();const next={width:isMax?old.width:b.width,height:isMax?old.height:b.height,maximized:isMax};const temp=configFile+'.tmp';try{fs.writeFileSync(temp,JSON.stringify(next),'utf8');fs.renameSync(temp,configFile)}catch(e){console.error('Could not save window preferences:',e.message)}}
async function startLocalAppServer(){const port=Number(process.env.STUDYLINE_PORT||4173);server=createStudylineServer({root:app.getAppPath(),host:'127.0.0.1',port,env:process.env,desktop:true});server.listen(port,'127.0.0.1');await once(server,'listening');ownsServer=true;return `http://127.0.0.1:${server.address().port}`}
function installMenu(){const menu=Menu.buildFromTemplate([
  {label:'Studyline',submenu:[{label:'About Studyline',click:()=>dialog.showMessageBox(mainWindow,{type:'info',title:'About Studyline',message:'Studyline',detail:`Version ${app.getVersion()} · Your study, in motion.`})},{type:'separator'},{role:'quit'}]},
  {label:'Edit',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
  {label:'View',submenu:[{role:'reload'},{role:'forceReload'},{role:'toggleDevTools',visible:process.env.STUDYLINE_DEVTOOLS==='1',enabled:process.env.STUDYLINE_DEVTOOLS==='1'},{type:'separator'},{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{type:'separator'},{role:'togglefullscreen'}]},
  {label:'Help',submenu:[{label:'Keyboard shortcuts',click:()=>mainWindow?.webContents.executeJavaScript("document.querySelector('[data-shortcut-help]')?.click()")},{label:'CBSE Class X curriculum',click:()=>shell.openExternal('https://cbseacademic.nic.in/curriculum_2027.html')} ]}
]);Menu.setApplicationMenu(menu)}
async function createMainWindow(origin){
  const config=readDesktopConfig();
  mainWindow=new BrowserWindow({
    width:config.width,height:config.height,minWidth:900,minHeight:620,show:false,backgroundColor:'#101114',
    title:appName,icon:path.join(app.getAppPath(),'assets/icons/512x512.png'),autoHideMenuBar:false,
    webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,spellcheck:true}
  });
  installMenu();
  mainWindow.webContents.setWindowOpenHandler(({url})=>{try{const u=new URL(url);if(u.protocol==='https:'||u.protocol==='mailto:')shell.openExternal(url)}catch{}return {action:'deny'}});
  mainWindow.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith(origin+'/')&&!url.startsWith(origin+'?'))event.preventDefault()});
  mainWindow.webContents.session.on('will-download',(event,item)=>{
    item.pause();const defaultPath=path.join(app.getPath('downloads'),item.getFilename());
    dialog.showSaveDialog(mainWindow,{title:'Save Studyline file',defaultPath}).then(result=>{if(result.canceled)item.cancel();else{item.setSavePath(result.filePath);item.resume()}}).catch(()=>item.cancel());
  });
  mainWindow.once('ready-to-show',()=>{if(config.maximized)mainWindow.maximize();mainWindow.show()});
  mainWindow.on('resize',saveDesktopConfig);mainWindow.on('maximize',saveDesktopConfig);mainWindow.on('unmaximize',saveDesktopConfig);mainWindow.on('closed',()=>{mainWindow=null});
  await mainWindow.loadURL(origin);
}
if(hasSingleInstance){
  app.whenReady().then(async()=>{try{session.defaultSession.setCodeCachePath(path.join(cacheDir,'Code Cache'));const origin=await startLocalAppServer();console.log(`Studyline desktop service ready at ${origin}`);await createMainWindow(origin)}catch(e){console.error('Studyline desktop startup failed:',e);await dialog.showMessageBox({type:'error',title:'Studyline could not start',message:'Studyline could not start its local app service.',detail:`${e.message}\n\nClose another Studyline development server using port ${process.env.STUDYLINE_PORT||4173}, then launch Studyline again.`});app.quit()}});
  app.on('second-instance',()=>{if(mainWindow){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.focus()}});
  app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
  app.on('before-quit',event=>{if(closing)return;if(server&&ownsServer){event.preventDefault();closing=true;server.close(()=>{server=null;app.quit()})}});
}else app.quit();
