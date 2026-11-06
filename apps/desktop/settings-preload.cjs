const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("assistantDesktop", {
  getKeyStatus: () => ipcRenderer.invoke("desktop:key-status"),
  saveKey: (value) => ipcRenderer.invoke("desktop:save-key", value),
  clearKey: () => ipcRenderer.invoke("desktop:clear-key"),
});
