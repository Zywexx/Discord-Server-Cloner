const translations = {
    tr: {
        ready: "Hazır",
        deleteFirst: "Hedef temizleniyor...",
        deletingChannels: "Kanallar siliniyor...",
        deletingRoles: "Roller siliniyor...",
        fetching: "Kaynak alınıyor...",
        cloningRoles: "Roller kopyalanıyor...",
        cloningCategories: "Kategoriler oluşturuluyor...",
        cloningChannels: "Kanallar oluşturuluyor...",
        completed: "Tamamlandı!",
        error: "Hata",
        stopped: "Durduruldu",
        enterYes: "EVET",
        fillAll: "Tüm alanları doldurun!",
        invalidToken: "Geçersiz Token!"
    },
    en: {
        ready: "Ready",
        deleteFirst: "Clearing target...",
        deletingChannels: "Deleting channels...",
        deletingRoles: "Deleting roles...",
        fetching: "Fetching source...",
        cloningRoles: "Cloning roles...",
        cloningCategories: "Creating categories...",
        cloningChannels: "Creating channels...",
        completed: "Completed!",
        error: "Error",
        stopped: "Stopped",
        enterYes: "YES",
        fillAll: "Fill all fields!",
        invalidToken: "Invalid Token!"
    }
};

let currentLang = 'tr';
let acceptedRisk = false;
let isRunning = false;
let pendingData = null;

document.addEventListener('DOMContentLoaded', async () => {
    const riskAccepted = await getStorage('riskAccepted');
    if (!riskAccepted) {
        document.getElementById('riskModal').style.display = 'flex';
    } else {
        acceptedRisk = true;
    }

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            currentLang = e.target.dataset.lang;
            updateLanguage();
            document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
        });
    });

    document.getElementById('autoTokenBtn').addEventListener('click', requestTokenPermission);
    document.getElementById('token').addEventListener('blur', verifyToken);
    document.getElementById('startBtn').addEventListener('click', startProcess);
    
    document.getElementById('acceptRisk').addEventListener('change', (e) => {
        document.getElementById('acceptBtn').disabled = !e.target.checked;
    });
    
    document.getElementById('acceptBtn').addEventListener('click', () => {
        acceptedRisk = true;
        setStorage('riskAccepted', true);
        document.getElementById('riskModal').style.display = 'none';
    });

    document.getElementById('confirmText').addEventListener('input', (e) => {
        const yesText = currentLang === 'tr' ? 'EVET' : 'YES';
        document.getElementById('confirmDeleteBtn').disabled = e.target.value !== yesText;
    });

    document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
        document.getElementById('deleteModal').style.display = 'none';
        if (pendingData) {
            beginCloning(pendingData, true);
        }
    });

    document.getElementById('cancelDeleteBtn').addEventListener('click', () => {
        document.getElementById('deleteModal').style.display = 'none';
        pendingData = null;
        isRunning = false;
        updateButton();
    });

    chrome.runtime.onMessage.addListener((request) => {
        if (request.action === "updateProgress") {
            document.getElementById('progressFill').style.width = request.progress + '%';
            document.getElementById('statusText').textContent = request.status;
            if (request.detail) {
                document.getElementById('detailText').textContent = request.detail;
            }
        } else if (request.action === "complete" || request.action === "error") {
            isRunning = false;
            updateButton();
            if (request.action === "complete") {
                document.getElementById('progressFill').style.width = '100%';
                document.getElementById('detailText').textContent = "";
            }
        }
    });

    updateLanguage();
});

async function startProcess() {
    if (!acceptedRisk) {
        document.getElementById('riskModal').style.display = 'flex';
        return;
    }

    if (isRunning) {
        chrome.runtime.sendMessage({ action: "stopCloning" });
        isRunning = false;
        updateButton();
        return;
    }

    const token = document.getElementById('token').value.trim();
    const sourceId = document.getElementById('sourceId').value.trim();
    const targetId = document.getElementById('targetId').value.trim();
    const rateLimit = parseInt(document.getElementById('rateLimit').value) || 1500;
    const deleteFirst = document.getElementById('deleteFirst').checked;

    if (!token || !sourceId || !targetId) {
        alert(translations[currentLang].fillAll);
        return;
    }

    const data = { token, sourceId, targetId, rateLimit, lang: currentLang };

    if (deleteFirst) {
        pendingData = data;
        document.getElementById('confirmTargetId').textContent = targetId;
        document.getElementById('confirmText').value = '';
        document.getElementById('confirmDeleteBtn').disabled = true;
        document.getElementById('deleteModal').style.display = 'flex';
        document.getElementById('confirmText').placeholder = currentLang === 'tr' ? "EVET yazın" : "Type YES";
    } else {
        beginCloning(data, false);
    }
}

function beginCloning(data, willDelete) {
    isRunning = true;
    updateButton();
    document.getElementById('progressSection').classList.remove('hidden');
    document.getElementById('progressFill').style.width = '0%';
    document.getElementById('detailText').textContent = "";

    chrome.runtime.sendMessage({
        action: "startCloning",
        data: { ...data, deleteFirst: willDelete }
    }, (response) => {
        if (response && response.error) {
            alert(response.error);
            isRunning = false;
            updateButton();
        }
    });
}

function updateButton() {
    const btn = document.getElementById('btnStart');
    const button = document.getElementById('startBtn');
    btn.textContent = isRunning ? (currentLang === 'tr' ? "DURDUR" : "STOP") : (currentLang === 'tr' ? "BAŞLAT" : "START");
    button.className = isRunning ? "btn btn-danger" : "btn btn-primary";
}

async function requestTokenPermission() {
    try {
        const tabs = await chrome.tabs.query({ url: ["https://discord.com/*", "https://canary.discord.com/*", "https://ptb.discord.com/*"] });
        if (tabs.length === 0) {
            alert(currentLang === 'tr' ? "Discord sekmesi bulunamadı!" : "Discord tab not found!");
            return;
        }
        
        let targetTab = tabs.find(tab => tab.active) || tabs[0];
        
        try {
            await chrome.scripting.executeScript({
                target: { tabId: targetTab.id },
                files: ['content.js']
            });
        } catch (e) {}
        
        await sleep(500);
        
        const response = await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error("Timeout")), 5000);
            chrome.tabs.sendMessage(targetTab.id, { action: "getToken" }, (response) => {
                clearTimeout(timeout);
                if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
                else resolve(response);
            });
        });
        
        if (response && response.token) {
            document.getElementById('token').value = response.token;
            verifyToken();
        }
    } catch (error) {
        alert(currentLang === 'tr' ? "Token alınamadı!" : "Token grab failed!");
    }
}

async function verifyToken() {
    const token = document.getElementById('token').value.trim();
    if (!token) return;

    try {
        const response = await fetch('https://discord.com/api/v10/users/@me', {
            headers: { 'Authorization': token }
        });
        
        if (response.ok) {
            const user = await response.json();
            const username = user.global_name || `${user.username}#${user.discriminator || '0'}`;
            document.getElementById('accountName').textContent = username;
            document.getElementById('tokenStatus').classList.remove('hidden');
        } else {
            throw new Error('Invalid');
        }
    } catch (error) {
        document.getElementById('tokenStatus').classList.add('hidden');
        alert(translations[currentLang].invalidToken);
    }
}

function updateLanguage() {
    const t = translations[currentLang];
    document.getElementById('lblToken').textContent = "Token";
    document.getElementById('lblSource').textContent = currentLang === 'tr' ? "Kaynak Sunucu ID" : "Source Server ID";
    document.getElementById('lblTarget').textContent = currentLang === 'tr' ? "Hedef Sunucu ID" : "Target Server ID";
    document.getElementById('lblRate').textContent = currentLang === 'tr' ? "Rate Limit Gecikmesi (ms)" : "Rate Limit Delay (ms)";
    document.getElementById('note').textContent = currentLang === 'tr' ? "Düşük süre ban riski!" : "Low delay = ban risk!";
    document.getElementById('btnStart').textContent = isRunning ? (currentLang === 'tr' ? "DURDUR" : "STOP") : (currentLang === 'tr' ? "BAŞLAT" : "START");
    document.getElementById('statusText').textContent = t.ready;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getStorage(key) {
    return new Promise(resolve => {
        chrome.storage.local.get([key], result => resolve(result[key]));
    });
}

function setStorage(key, value) {
    return new Promise(resolve => {
        chrome.storage.local.set({ [key]: value }, resolve);
    });
}