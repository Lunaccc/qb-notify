-- ============================================================
--  Luna Notify — Konfigürasyon (shared)
-- ============================================================
Config = {}

-- Toast konumu: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
Config.Position = 'top-right'

-- Aynı anda görünebilecek en fazla bildirim (fazlası kuyrukta bekler)
Config.MaxVisible = 4

-- Süre verilmediğinde varsayılan açık kalma süresi (ms)
Config.DefaultDuration = 5000

-- Giriş/çıkış animasyon süresi (ms)
Config.AnimMs = 350

-- Yeni bildirim listenin üstünde mi belirsin
Config.NewestOnTop = true

-- NUI içi kısa bildirim sesi ('tik'). Varsayılan kapalı.
Config.Sound = false

-- Test komutu (/lunatest) — sadece geliştirme için. Yayında 'false' yap.
Config.Debug = true
