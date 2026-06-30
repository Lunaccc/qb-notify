-- ============================================================
--  Luna Notify — client
--  qb-core'a DOKUNMADAN: QBCore.Functions.Notify'ı override eder,
--  bildirimleri Luna NUI'sine yollar.
-- ============================================================
local QBCore = exports['qb-core']:GetCoreObject()

-- Bildirimi Luna NUI'sine yolla (tek giriş noktası)
local function show(text, ntype, length, icon)
    local data = {
        type   = ntype or 'primary',
        length = length or Config.DefaultDuration,
        icon   = icon,
    }

    if type(text) == 'table' then
        -- qb-core'un { text = ..., caption = ... } varyantı
        data.text  = text.text or 'Bildirim'
        data.title = text.caption or text.title
    else
        data.text = text
    end

    SendNUIMessage({ action = 'notify', data = data })
end

-- NUI hazır olduğunda konfigürasyonu gönder (yüklenme yarışını önler)
RegisterNUICallback('ready', function(_, cb)
    SendNUIMessage({
        action = 'config',
        data = {
            position    = Config.Position,
            maxVisible  = Config.MaxVisible,
            animMs      = Config.AnimMs,
            newestOnTop = Config.NewestOnTop,
            sound       = Config.Sound,
        },
    })
    cb('ok')
end)

-- qb-core hazır olunca Notify'ı override et.
-- Not: 'QBCore:Notify' event'i ve doğrudan QBCore.Functions.Notify(...) çağrıları
-- bu tabloyu ÇAĞRI ANINDA okur → otomatik bize düşer, çift bildirim olmaz.
-- (exports['qb-core']:Notify eski referansı yakalar; bu sunucuda kullanılmıyor.)
CreateThread(function()
    QBCore.Functions.Notify = function(text, ntype, length, icon)
        show(text, ntype, length, icon)
    end
end)

-- ── Kendi scriptlerimiz için doğrudan zengin export (satış değeri) ──
-- exports['qb-notify']:Notify('Merhaba', 'success', 4000)
exports('Notify', function(text, ntype, length, icon)
    show(text, ntype, length, icon)
end)

-- exports['qb-notify']:ShowAdvanced({ title = 'Banka', text = '500$ yatırıldı', type = 'success' })
exports('ShowAdvanced', function(opts)
    opts = opts or {}
    show({ text = opts.text or 'Bildirim', caption = opts.title }, opts.type, opts.length, opts.icon)
end)

-- ── Test komutu: /lunatest (sadece Config.Debug açıkken) ──
if Config.Debug then
    RegisterCommand('lunatest', function()
        show({ caption = 'Başarılı', text = 'İşlem tamamlandı, her şey yolunda.' }, 'success', 5000)
        SetTimeout(450, function()
            show('Yetersiz bakiye, işlem iptal edildi.', 'error', 5000)
        end)
        SetTimeout(900, function()
            show({ caption = 'Uyarı', text = 'Aracın yakıtı azalıyor (%15).' }, 'warning', 5000)
        end)
        SetTimeout(1350, function()
            show('Sunucuya hoş geldin! İyi oyunlar.', 'primary', 6000)
        end)
    end, false)

    -- Tek tip test: /lunatest1 <tip> <metin>
    RegisterCommand('lunatest1', function(_, args)
        local ntype = args[1] or 'primary'
        local text  = table.concat(args, ' ', 2)
        if text == '' then text = 'Luna Notify test bildirimi (' .. ntype .. ').' end
        show(text, ntype, 5000)
    end, false)
end
