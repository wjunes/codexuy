const { app, BrowserWindow, Menu, Tray, nativeImage, ipcMain, clipboard, shell } = require('electron');
const path = require('path');

let mainWindow;
let tray;

const iconPath = path.join(__dirname, 'assets',
  process.platform === 'win32' ? 'icon.ico' :
  process.platform === 'darwin' ? 'icon.icns' : 'icon.png'
);

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 800,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile('index.html');

  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: 'Archivo',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    }
  ]));

  mainWindow.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  // Enviar mensaje para reactivar contexto si la ventana se vuelve a mostrar
  mainWindow.on('show', () => {
    console.log('[Main] Ventana mostrada, reenviando evento reinit-context');
    mainWindow.webContents.send('reinit-context');
  });
}

// Menú contextual
ipcMain.on('show-context-menu', (event, { x, y }) => {
  const menu = Menu.buildFromTemplate([
    { label: 'Cortar', role: 'cut' },
    { label: 'Copiar', role: 'copy' },
    { label: 'Pegar', role: 'paste' },
    { label: 'Seleccionar todo', role: 'selectAll' },
    { type: 'separator' },
    {
      label: 'Buscar en Google',
      click: () => {
        const text = clipboard.readText();
        if (text) {
          shell.openExternal(`https://www.google.com/search?q=${encodeURIComponent(text)}`);
        }
      }
    }
  ]);

  const win = BrowserWindow.fromWebContents(event.sender);
  if (win && !win.isDestroyed()) {
    menu.popup({ window: win, x, y });
    console.log('[Main] Menú contextual desplegado en:', x, y);
  } else {
    console.warn('[Main] No se pudo mostrar el menú contextual: ventana inválida.');
  }
});

// Handler diagnóstico: prueba de conexión entre renderer y main
ipcMain.handle('ping', () => {
  console.log('[Main] Recibido ping desde el renderer');
  return 'pong';
});

// Bandeja del sistema
function createTray() {
  const trayIcon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(trayIcon);

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Mostrar Consultas Legales', click: () => mainWindow.show() },
    { type: 'separator' },
    { label: 'Salir', click: () => { app.isQuitting = true; app.quit(); } }
  ]);

  tray.setToolTip('Consultas Legales');
  tray.setContextMenu(contextMenu);
  tray.on('click', () => mainWindow.show());
}

// Inicialización
app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  app.isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
