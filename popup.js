document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('toggleBtn');
    const cinematicBtn = document.getElementById('cinematicBtn');
    const resetBtn = document.getElementById('resetBtn');
    const feedbackBtn = document.getElementById('feedbackBtn');

    function checkStatus() {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs[0] || !tabs[0].url || tabs[0].url.startsWith('chrome://') || tabs[0].url.startsWith('edge://')) {
                toggleBtn.disabled = true;
                toggleBtn.innerText = 'Unavailable on this Page';
                toggleBtn.style.opacity = '0.5';
                return;
            }

            chrome.tabs.sendMessage(tabs[0].id, { action: 'getStatus' }, (response) => {
                if (chrome.runtime.lastError) {
                    // Script might not be injected, try to inject it
                    console.log('Script not found, attempting injection...');
                    injectAndRetry(tabs[0].id);
                    return;
                }
                
                // Update Curtain UI
                if (response && response.active) {
                    updateUI(true);
                } else {
                    updateUI(false);
                }

                // Update Fullscreen UI
                chrome.windows.getCurrent((win) => {
                    updateCinematicUI(win.type === 'popup');
                });
            });
        });
    }

    function injectAndRetry(tabId) {
        chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js']
        }, () => {
            if (chrome.runtime.lastError) {
                toggleBtn.disabled = true;
                toggleBtn.innerText = 'Please Refresh Page';
            } else {
                // Briefly wait for injection to finish then update UI
                setTimeout(() => {
                    toggleBtn.disabled = false;
                    toggleBtn.style.opacity = '1';
                    // After injection, the script defaults to 'inactive'
                    updateUI(false);
                }, 200);
            }
        });
        
        chrome.scripting.insertCSS({
            target: { tabId: tabId },
            files: ['styles.css']
        });
    }

    toggleBtn.addEventListener('click', () => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'toggle' }, (response) => {
                if (response) {
                    updateUI(response.status);
                }
            });
        });
    });

    cinematicBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'toggle-cinematic' });
        window.close();
    });

    resetBtn.addEventListener('click', () => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'reset' });
        });
    });

    feedbackBtn.addEventListener('click', () => {
        window.open('https://forms.gle/hy8dNYsF1NsvfKBK7', '_blank');
    });

    function updateUI(isActive) {
        toggleBtn.disabled = false;
        toggleBtn.style.opacity = '1';
        if (isActive) {
            toggleBtn.innerText = 'Disable Curtains';
            toggleBtn.classList.add('active');
        } else {
            toggleBtn.innerText = 'Enable Curtains';
            toggleBtn.classList.remove('active');
        }
    }

    function updateCinematicUI(isActive) {
        if (isActive) {
            cinematicBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
                </svg>
                Exit Full Screen
            `;
            cinematicBtn.classList.add('active');
        } else {
            cinematicBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
                </svg>
                Full Screen Mode
            `;
            cinematicBtn.classList.remove('active');
        }
    }

    checkStatus();
});
