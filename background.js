let isCloning = false;
let shouldStop = false;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "startCloning") {
        if (isCloning) {
            sendResponse({ error: "Already running" });
            return true;
        }
        runCloningProcess(request.data);
        sendResponse({ status: "started" });
    } else if (request.action === "stopCloning") {
        shouldStop = true;
        sendResponse({ status: "stopped" });
    }
    return true;
});

async function runCloningProcess(data) {
    isCloning = true;
    shouldStop = false;
    const { token, sourceId, targetId, rateLimit, lang, deleteFirst } = data;
    
    const t = {
        tr: {
            verifying: "Kontrol ediliyor...",
            deleting: "Hedef temizleniyor...",
            deletingCh: "Kanallar siliniyor...",
            deletingRo: "Roller siliniyor...",
            fetching: "Kaynak alınıyor...",
            roles: "Roller kopyalanıyor...",
            categories: "Kategoriler oluşturuluyor...",
            channels: "Kanallar oluşturuluyor...",
            done: "Tamamlandı!",
            error: "Hata",
            stopped: "Durduruldu"
        },
        en: {
            verifying: "Checking...",
            deleting: "Clearing target...",
            deletingCh: "Deleting channels...",
            deletingRo: "Deleting roles...",
            fetching: "Fetching source...",
            roles: "Cloning roles...",
            categories: "Creating categories...",
            channels: "Creating channels...",
            done: "Completed!",
            error: "Error",
            stopped: "Stopped"
        }
    }[lang || 'tr'];

    try {
        updateProgress(0, t.verifying);
        
        if (deleteFirst && !shouldStop) {
            await deleteTargetContent(token, targetId, rateLimit, t);
        }
        
        if (shouldStop) throw new Error("stopped");
        
        await cloneProcess(token, sourceId, targetId, rateLimit, t);
        
    } catch (error) {
        if (error.message === "stopped") {
            updateProgress(0, t.stopped);
        } else {
            updateProgress(0, `${t.error}: ${error.message}`);
        }
    } finally {
        isCloning = false;
        chrome.runtime.sendMessage({ action: "complete" });
    }
}

async function deleteTargetContent(token, targetId, delay, t) {
    updateProgress(5, t.deleting);
    
    const headers = { 'Authorization': token, 'Content-Type': 'application/json' };
    
    const channelsRes = await fetch(`https://discord.com/api/v10/guilds/${targetId}/channels`, { headers });
    if (!channelsRes.ok) throw new Error("Cannot access target");
    const channels = await channelsRes.json();
    
    const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${targetId}/roles`, { headers });
    const roles = rolesRes.ok ? await rolesRes.json() : [];
    const deletableRoles = roles.filter(r => r.name !== "@everyone");
    
    updateProgress(10, t.deletingCh);
    
    const sortedChannels = channels.sort((a, b) => b.position - a.position);
    
    let deletedCount = 0;
    for (const ch of sortedChannels) {
        if (shouldStop) break;
        
        try {
            await sleep(delay);
            
            const res = await fetch(`https://discord.com/api/v10/channels/${ch.id}`, {
                method: 'DELETE',
                headers: headers
            });
            
            if (res.status === 429) {
                const retry = res.headers.get('retry-after') || 5;
                await sleep(retry * 1000);
                continue;
            }
            
            deletedCount++;
            const progress = 10 + (deletedCount / channels.length) * 20;
            updateProgress(progress, t.deletingCh, `${deletedCount}/${channels.length}: ${ch.name}`);
            
        } catch (e) {}
    }
    
    updateProgress(30, t.deletingRo);
    
    let deletedRoles = 0;
    for (const role of deletableRoles) {
        if (shouldStop) break;
        
        try {
            await sleep(delay);
            
            const res = await fetch(`https://discord.com/api/v10/guilds/${targetId}/roles/${role.id}`, {
                method: 'DELETE',
                headers: headers
            });
            
            if (res.status === 429) {
                const retry = res.headers.get('retry-after') || 5;
                await sleep(retry * 1000);
                continue;
            }
            
            deletedRoles++;
            const progress = 30 + (deletedRoles / deletableRoles.length) * 10;
            updateProgress(progress, t.deletingRo, `${deletedRoles}/${deletableRoles.length}: ${role.name}`);
            
        } catch (e) {}
    }
    
    await sleep(2000);
}

async function cloneProcess(token, sourceId, targetId, delay, t) {
    const headers = { 'Authorization': token, 'Content-Type': 'application/json' };
    
    updateProgress(40, t.fetching);
    const guildRes = await fetch(`https://discord.com/api/v10/guilds/${sourceId}`, { headers });
    if (!guildRes.ok) throw new Error("Source not found");
    const guild = await guildRes.json();
    
    const [channelsRes, rolesRes] = await Promise.all([
        fetch(`https://discord.com/api/v10/guilds/${sourceId}/channels`, { headers }),
        fetch(`https://discord.com/api/v10/guilds/${sourceId}/roles`, { headers })
    ]);
    
    guild.channels = channelsRes.ok ? await channelsRes.json() : [];
    guild.roles = rolesRes.ok ? await rolesRes.json() : [];
    
    updateProgress(50, t.roles);
    const roleMap = {};
    const sortedRoles = guild.roles.filter(r => r.name !== "@everyone").sort((a, b) => a.position - b.position);
    
    for (const role of sortedRoles) {
        if (shouldStop) break;
        await sleep(delay);
        
        try {
            const res = await fetch(`https://discord.com/api/v10/guilds/${targetId}/roles`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({
                    name: role.name,
                    color: role.color,
                    hoist: role.hoist,
                    mentionable: role.mentionable,
                    permissions: role.permissions,
                    icon: role.icon,
                    unicode_emoji: role.unicode_emoji
                })
            });
            
            if (res.ok) {
                const newRole = await res.json();
                roleMap[role.id] = newRole.id;
            }
        } catch (e) {}
    }
    
    updateProgress(65, t.categories);
    const categoryMap = {};
    const categories = guild.channels.filter(c => c.type === 4).sort((a, b) => a.position - b.position);
    
    for (const cat of categories) {
        if (shouldStop) break;
        await sleep(delay);
        
        try {
            const res = await fetch(`https://discord.com/api/v10/guilds/${targetId}/channels`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({
                    name: cat.name,
                    type: 4,
                    position: cat.position,
                    permission_overwrites: cat.permission_overwrites || []
                })
            });
            
            if (res.ok) {
                const newCat = await res.json();
                categoryMap[cat.id] = newCat.id;
            }
        } catch (e) {}
    }
    
    updateProgress(80, t.channels);
    const channelTypes = [0, 2, 5, 13, 15];
    const channels = guild.channels
        .filter(c => channelTypes.includes(c.type))
        .sort((a, b) => a.position - b.position);
    
    let completed = 0;
    for (const ch of channels) {
        if (shouldStop) break;
        await sleep(delay);
        
        try {
            const body = {
                name: ch.name,
                type: ch.type,
                position: ch.position,
                topic: ch.topic || undefined,
                nsfw: ch.nsfw || undefined,
                bitrate: ch.bitrate,
                user_limit: ch.user_limit,
                rate_limit_per_user: ch.rate_limit_per_user,
                parent_id: ch.parent_id ? categoryMap[ch.parent_id] : undefined,
                permission_overwrites: ch.permission_overwrites ? 
                    ch.permission_overwrites.map(p => ({
                        id: roleMap[p.id] || p.id,
                        type: p.type,
                        allow: p.allow,
                        deny: p.deny
                    })) : []
            };
            
            Object.keys(body).forEach(key => {
                if (body[key] === undefined || body[key] === null) delete body[key];
            });
            
            const res = await fetch(`https://discord.com/api/v10/guilds/${targetId}/channels`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(body)
            });
            
            if (res.ok) {
                completed++;
                const progress = 80 + Math.round((completed / channels.length) * 20);
                updateProgress(progress, t.channels, `${completed}/${channels.length}: ${ch.name}`);
            }
        } catch (e) {}
    }
    
    updateProgress(100, t.done);
}

function updateProgress(percent, status, detail = "") {
    chrome.runtime.sendMessage({
        action: "updateProgress",
        progress: percent,
        status: status,
        detail: detail
    }).catch(() => {});
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}