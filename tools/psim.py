"""平行模擬：在同一個無頭瀏覽器裡開多個分頁，各跑一份工作，最後合併（實作在 psim_core.py）。
用法：python tools/psim.py <工作.js> [--n 4] [--mods example]
工作.js 會收到全域變數 W（第幾份，0 起算）與 N（總份數），最後一個運算式要回傳 JSON 陣列。"""
import json, sys
import psim_core

for r in psim_core.run(sys.argv[1:]): print(r if isinstance(r, str) else json.dumps(r, ensure_ascii=False))
