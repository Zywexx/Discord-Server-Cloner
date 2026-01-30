function findToken() {
    try {
        let token = localStorage.getItem('token');
        if (token) return token.replace(/^"|"$/g, '');
        return null;
    } catch (e) {
        return null;
    }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "getToken") {
        try {
            const token = findToken();
            sendResponse({ token: token, success: !!token });
        } catch (error) {
            sendResponse({ token: null, success: false });
        }
        return true;
    }
});