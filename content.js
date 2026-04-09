(function() {
    if (window.movieCurtainInjected) return;
    window.movieCurtainInjected = true;

    const curtains = ['top', 'bottom', 'left', 'right'];
    const elements = {};

    // 1. Create and inject elements
    const container = document.createElement('div');
    container.className = 'movie-curtain-container';
    document.documentElement.appendChild(container);

    curtains.forEach(dir => {
        const curtain = document.createElement('div');
        curtain.className = 'movie-curtain';
        curtain.id = `movie-curtain-${dir}`;
        
        const handle = document.createElement('div');
        handle.className = 'curtain-handle';
        
        const indicator = document.createElement('div');
        indicator.className = 'handle-indicator';
        handle.appendChild(indicator);
        
        curtain.appendChild(handle);
        container.appendChild(curtain);
        elements[dir] = curtain;

        setupDragging(dir, curtain, handle);
    });

    // Add Exit Cinematic Button (Subtle)
    const exitBtn = document.createElement('div');
    exitBtn.className = 'movie-curtain-exit';
    exitBtn.innerHTML = 'Exit Full Screen';
    exitBtn.style.display = 'none';
    container.appendChild(exitBtn);

    exitBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'toggle-cinematic' });
    });

    // 2. Dragging Logic
    function setupDragging(dir, curtain, handle) {
        let isDragging = false;

        handle.addEventListener('mousedown', (e) => {
            isDragging = true;
            document.body.style.userSelect = 'none';
            document.body.style.cursor = (dir === 'top' || dir === 'bottom') ? 'ns-resize' : 'ew-resize';
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;

            if (dir === 'top') {
                const newHeight = Math.max(0, e.clientY);
                curtain.style.height = `${newHeight}px`;
            } else if (dir === 'bottom') {
                const newHeight = Math.max(0, window.innerHeight - e.clientY);
                curtain.style.height = `${newHeight}px`;
            } else if (dir === 'left') {
                const newWidth = Math.max(0, e.clientX);
                curtain.style.width = `${newWidth}px`;
            } else if (dir === 'right') {
                const newWidth = Math.max(0, window.innerWidth - e.clientX);
                curtain.style.width = `${newWidth}px`;
            }
        });

        window.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                document.body.style.userSelect = '';
                document.body.style.cursor = '';
                saveState();
            }
        });
    }

    // 3. State Management
    function saveState() {
        const state = {
            active: elements.top.classList.contains('active'),
            top: elements.top.style.height,
            bottom: elements.bottom.style.height,
            left: elements.left.style.width,
            right: elements.right.style.width
        };
        chrome.storage.local.set({ movieCurtainState: state });
    }

    function loadState() {
        chrome.storage.local.get(['movieCurtainState'], (result) => {
            if (result.movieCurtainState) {
                const state = result.movieCurtainState;
                if (state.active) {
                    curtains.forEach(dir => elements[dir].classList.add('active'));
                }
                elements.top.style.height = state.top || '100px';
                elements.bottom.style.height = state.bottom || '100px';
                elements.left.style.width = state.left || '0px';
                elements.right.style.width = state.right || '0px';
            } else {
                // Default initial positions
                elements.top.style.height = '100px';
                elements.bottom.style.height = '100px';
            }
        });
    }

    // 4. Message Listener
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'toggle') {
            const isActive = elements.top.classList.contains('active');
            curtains.forEach(dir => {
                if (isActive) elements[dir].classList.remove('active');
                else elements[dir].classList.add('active');
            });
            saveState();
            sendResponse({ status: !isActive });
        } else if (request.action === 'reset') {
            elements.top.style.height = '100px';
            elements.bottom.style.height = '100px';
            elements.left.style.width = '0px';
            elements.right.style.width = '0px';
            saveState();
        } else if (request.action === 'enable') {
            curtains.forEach(dir => elements[dir].classList.add('active'));
            exitBtn.style.display = 'block';
            saveState();
            sendResponse({ status: true });
        } else if (request.action === 'disable') {
            curtains.forEach(dir => elements[dir].classList.remove('active'));
            exitBtn.style.display = 'none';
            saveState();
            sendResponse({ status: false });
        } else if (request.action === 'getStatus') {
            sendResponse({ active: elements.top.classList.contains('active') });
        }
    });

    loadState();
})();
