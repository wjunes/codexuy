const { contextBridge, ipcRenderer } = require('electron');

const isRendererReady = () => {
  try {
    return typeof window !== 'undefined';
  } catch {
    return false;
  }
};

contextBridge.exposeInMainWorld('electronAPI', {
  showContextMenu: (x, y) => {
    if (!isRendererReady()) {
      console.warn('[electronAPI] Renderer no disponible al invocar showContextMenu.');
      return;
    }

    if (typeof x !== 'number' || typeof y !== 'number') {
      console.error('[electronAPI] Coordenadas inválidas para showContextMenu:', x, y);
      return;
    }

    console.log('[electronAPI] Enviando evento show-context-menu con coordenadas:', x, y);
    ipcRenderer.send('show-context-menu', { x, y });
  },

  // Diagnóstico: Verificar si la conexión IPC sigue activa
  ping: () => ipcRenderer.invoke('ping'),
});
