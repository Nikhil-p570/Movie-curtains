chrome.commands.onCommand.addListener((command) => {
  if (command === "toggle-curtains") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: "toggle" });
      }
    });
  } else if (command === "toggle-cinematic") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        toggleCinematic(tabs[0]);
      }
    });
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggle-cinematic') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        toggleCinematic(tabs[0]);
      }
    });
  }
});

async function toggleCinematic(tab) {
  try {
    const win = await chrome.windows.get(tab.windowId);
    const bounds = {
      left: win.left,
      top: win.top,
      width: win.width,
      height: win.height
    };

    if (win.type === 'normal') {
      // Switch TO Cinematic (Popup Window)
      await chrome.windows.create({
        tabId: tab.id,
        type: 'popup',
        ...bounds
      });
      // Ensure curtains are enabled
      chrome.tabs.sendMessage(tab.id, { action: 'enable' });
    } else {
      // Switch BACK to Normal Window
      await chrome.windows.create({
        tabId: tab.id,
        type: 'normal',
        ...bounds
      });
      // Ensure curtains and exit button are disabled
      chrome.tabs.sendMessage(tab.id, { action: 'disable' });
    }
  } catch (err) {
    console.error('Error toggling cinematic mode:', err);
  }
}
