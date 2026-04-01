/**
 * ⚠️ SITE LOCK - Enhanced Website Protection Script
 * 
 * Features:
 * - Disable right-click
 * - Block DevTools shortcuts
 * - Prevent text selection and copying
 * - Detect console opening
 * - Screenshot prevention (deterrent)
 * - Print screen blocking
 * - Screen recording detection
 */

(function() {
  'use strict';

  // ============================================================================
  // CONFIGURATION
  // ============================================================================
  
  const CONFIG = {
    disableRightClick: true,
    disableDevTools: true,
    disableTextSelection: true,
    disableCopy: true,
    detectConsole: true,
    preventScreenshot: true,
    preventPrintScreen: true,
    
    messages: {
      rightClick: '⚠️ Right-click is disabled.',
      devTools: '⚠️ Developer tools are disabled.',
      copy: '⚠️ Copying is disabled.',
      console: '⚠️ Console detected! Close developer tools.',
      screenshot: '⚠️ Screenshots are not allowed.',
      printScreen: '⚠️ Print Screen is disabled.'
    },
    
    consoleAction: 'warn',
    redirectUrl: '/warning.html',
    showOnce: false,
    allowInputs: true
  };

  const shownWarnings = new Set();

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  function showWarning(message, type = 'default') {
    const key = `${type}_${message}`;
    
    if (CONFIG.showOnce && shownWarnings.has(key)) {
      return;
    }
    
    shownWarnings.add(key);
    
    const popup = document.createElement('div');
    popup.textContent = message;
    popup.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ff4444;
      color: white;
      padding: 15px 25px;
      border-radius: 8px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.4);
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      font-size: 14px;
      font-weight: 600;
      animation: slideIn 0.3s ease-out, fadeOut 0.3s ease-in 2.7s;
      pointer-events: none;
    `;
    
    if (!document.getElementById('lockWarningStyles')) {
      const style = document.createElement('style');
      style.id = 'lockWarningStyles';
      style.textContent = `
        @keyframes slideIn {
          from { transform: translateX(400px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes fadeOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }
    
    document.body.appendChild(popup);
    
    setTimeout(() => {
      if (popup.parentNode) {
        popup.parentNode.removeChild(popup);
      }
    }, 3000);
  }

  function isInputField(element) {
    if (!element) return false;
    const tagName = element.tagName.toLowerCase();
    return (
      tagName === 'input' ||
      tagName === 'textarea' ||
      element.isContentEditable ||
      element.getAttribute('contenteditable') === 'true' ||
      element.closest('[contenteditable="true"]') !== null
    );
  }

  // ============================================================================
  // PROTECTION: DISABLE RIGHT-CLICK
  // ============================================================================

  if (CONFIG.disableRightClick) {
    document.addEventListener('contextmenu', function(e) {
      if (CONFIG.allowInputs && isInputField(e.target)) {
        return;
      }
      e.preventDefault();
      showWarning(CONFIG.messages.rightClick, 'rightClick');
      return false;
    }, false);
  }

  // ============================================================================
  // PROTECTION: DISABLE DEVTOOLS SHORTCUTS
  // ============================================================================

  if (CONFIG.disableDevTools) {
    document.addEventListener('keydown', function(e) {
      if (CONFIG.allowInputs && isInputField(e.target)) {
        if (e.keyCode === 123 || 
            (e.ctrlKey && e.shiftKey && (e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67))) {
          e.preventDefault();
          showWarning(CONFIG.messages.devTools, 'devTools');
          return false;
        }
        return;
      }

      // F12
      if (e.keyCode === 123) {
        e.preventDefault();
        showWarning(CONFIG.messages.devTools, 'devTools');
        return false;
      }

      // Ctrl+Shift+I
      if (e.ctrlKey && e.shiftKey && e.keyCode === 73) {
        e.preventDefault();
        showWarning(CONFIG.messages.devTools, 'devTools');
        return false;
      }

      // Ctrl+Shift+J
      if (e.ctrlKey && e.shiftKey && e.keyCode === 74) {
        e.preventDefault();
        showWarning(CONFIG.messages.devTools, 'devTools');
        return false;
      }

      // Ctrl+Shift+C
      if (e.ctrlKey && e.shiftKey && e.keyCode === 67) {
        e.preventDefault();
        showWarning(CONFIG.messages.devTools, 'devTools');
        return false;
      }

      // Ctrl+U
      if (e.ctrlKey && e.keyCode === 85) {
        e.preventDefault();
        showWarning(CONFIG.messages.devTools, 'devTools');
        return false;
      }

      // Ctrl+S
      if (e.ctrlKey && e.keyCode === 83) {
        e.preventDefault();
        showWarning(CONFIG.messages.devTools, 'devTools');
        return false;
      }
    }, false);
  }

  // ============================================================================
  // PROTECTION: DISABLE TEXT SELECTION
  // ============================================================================

  if (CONFIG.disableTextSelection) {
    const style = document.createElement('style');
    style.textContent = `
      * {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
      }
      input, textarea, [contenteditable="true"], .tiptap {
        -webkit-user-select: text !important;
        -moz-user-select: text !important;
        -ms-user-select: text !important;
        user-select: text !important;
      }
    `;
    document.head.appendChild(style);

    document.addEventListener('selectstart', function(e) {
      if (CONFIG.allowInputs && isInputField(e.target)) {
        return;
      }
      e.preventDefault();
      return false;
    }, false);

    document.addEventListener('dragstart', function(e) {
      if (CONFIG.allowInputs && isInputField(e.target)) {
        return;
      }
      e.preventDefault();
      return false;
    }, false);
  }

  // ============================================================================
  // PROTECTION: DISABLE COPY/CUT
  // ============================================================================

  if (CONFIG.disableCopy) {
    document.addEventListener('copy', function(e) {
      if (CONFIG.allowInputs && isInputField(e.target)) {
        return;
      }
      e.preventDefault();
      showWarning(CONFIG.messages.copy, 'copy');
      return false;
    }, false);

    document.addEventListener('cut', function(e) {
      if (CONFIG.allowInputs && isInputField(e.target)) {
        return;
      }
      e.preventDefault();
      showWarning(CONFIG.messages.copy, 'cut');
      return false;
    }, false);

    document.addEventListener('keydown', function(e) {
      if (CONFIG.allowInputs && isInputField(e.target)) {
        return;
      }

      // Ctrl+C
      if (e.ctrlKey && e.keyCode === 67) {
        e.preventDefault();
        showWarning(CONFIG.messages.copy, 'copyKey');
        return false;
      }

      // Ctrl+X
      if (e.ctrlKey && e.keyCode === 88) {
        e.preventDefault();
        showWarning(CONFIG.messages.copy, 'cutKey');
        return false;
      }
    }, false);
  }

  // ============================================================================
  // PROTECTION: PREVENT PRINT SCREEN
  // ============================================================================

  if (CONFIG.preventPrintScreen) {
    document.addEventListener('keyup', function(e) {
      // Print Screen key
      if (e.keyCode === 44 || e.key === 'PrintScreen') {
        showWarning(CONFIG.messages.printScreen, 'printScreen');
        
        // Clear clipboard (doesn't always work)
        navigator.clipboard.writeText('').catch(() => {});
      }
    }, false);

    // Detect Print Screen with Ctrl/Alt/Shift
    document.addEventListener('keydown', function(e) {
      if (e.keyCode === 44 || e.key === 'PrintScreen') {
        e.preventDefault();
        showWarning(CONFIG.messages.printScreen, 'printScreen');
        return false;
      }
    }, false);
  }

  // ============================================================================
  // PROTECTION: SCREENSHOT PREVENTION (DARK OVERLAY)
  // ============================================================================

  if (CONFIG.preventScreenshot) {
    // Create dark overlay (hidden by default)
    const darkOverlay = document.createElement('div');
    darkOverlay.id = 'screenshot-dark-overlay';
    darkOverlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: #000;
      z-index: 999999;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.1s;
      display: none;
    `;
    document.body.appendChild(darkOverlay);

    // Function to activate dark overlay
    function activateDarkOverlay() {
      darkOverlay.style.display = 'block';
      darkOverlay.style.opacity = '1';
      
      // Keep dark for 2 seconds
      setTimeout(() => {
        darkOverlay.style.opacity = '0';
        setTimeout(() => {
          darkOverlay.style.display = 'none';
        }, 100);
      }, 2000);
    }

    // ONLY detect Print Screen key (not tab switching or blur)
    document.addEventListener('keyup', function(e) {
      if (e.keyCode === 44 || e.key === 'PrintScreen') {
        activateDarkOverlay();
        showWarning(CONFIG.messages.printScreen, 'printScreen');
      }
    });

    document.addEventListener('keydown', function(e) {
      if (e.keyCode === 44 || e.key === 'PrintScreen') {
        activateDarkOverlay();
      }
    });
  }

  // ============================================================================
  // PROTECTION: DETECT CONSOLE OPENING
  // ============================================================================

  if (CONFIG.detectConsole) {
    let consoleOpen = false;

    const devtools = {
      isOpen: false,
      orientation: undefined
    };

    const threshold = 160;

    const emitEvent = (isOpen, orientation) => {
      if (devtools.isOpen !== isOpen || devtools.orientation !== orientation) {
        devtools.isOpen = isOpen;
        devtools.orientation = orientation;
        
        if (isOpen && !consoleOpen) {
          consoleOpen = true;
          handleConsoleDetection();
        }
      }
    };

    const checkDevTools = () => {
      const widthThreshold = window.outerWidth - window.innerWidth > threshold;
      const heightThreshold = window.outerHeight - window.innerHeight > threshold;
      const orientation = widthThreshold ? 'vertical' : 'horizontal';

      if (
        !(heightThreshold && widthThreshold) &&
        ((window.Firebug && window.Firebug.chrome && window.Firebug.chrome.isInitialized) ||
          widthThreshold ||
          heightThreshold)
      ) {
        emitEvent(true, orientation);
      } else {
        emitEvent(false, undefined);
      }
    };

    function handleConsoleDetection() {
      if (CONFIG.consoleAction === 'redirect') {
        window.location.href = CONFIG.redirectUrl;
      } else if (CONFIG.consoleAction === 'warn') {
        showWarning(CONFIG.messages.console, 'console');
        
        if (typeof console.clear === 'function') {
          console.clear();
        }
      }
    }

    setInterval(checkDevTools, 1000);
    window.addEventListener('resize', checkDevTools);

    Object.defineProperty(console, '_commandLineAPI', {
      get: function() {
        handleConsoleDetection();
      }
    });
  }

  // ============================================================================
  // TOGGLE CONTROL (Listen for messages from React component)
  // ============================================================================

  window.addEventListener('message', function(event) {
    if (event.data.type === 'SITE_LOCK_TOGGLE') {
      const enabled = event.data.enabled;
      const overlay = document.getElementById('screenshot-dark-overlay');
      
      if (overlay) {
        if (enabled) {
          overlay.style.display = 'block';
          console.log('🔒 Screenshot protection ENABLED');
        } else {
          overlay.style.display = 'none';
          overlay.style.opacity = '0';
          console.log('🔓 Screenshot protection DISABLED');
        }
      }
      
      // Update config
      CONFIG.preventScreenshot = enabled;
    }
  });

  // Check localStorage for saved setting
  const savedSetting = localStorage.getItem('siteLockEnabled');
  if (savedSetting === 'false') {
    CONFIG.preventScreenshot = false;
    const overlay = document.getElementById('screenshot-dark-overlay');
    if (overlay) {
      overlay.style.display = 'none';
    }
  }

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  // Silent initialization - no console logs

})();
