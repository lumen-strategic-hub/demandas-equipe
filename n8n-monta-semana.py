"""Cria/atualiza no N8N o robo 'Lumen — Minha semana (registro de horas)'.
Guarda tudo nos dados do proprio workflow (staticData). Uso: N8N_KEY=... python3 n8n-monta-semana.py [id]"""
import json, os, sys, uuid, urllib.request
BASE = "https://n8neditor.paulamunhoz.online/api/v1"
PATH = "minha-semana-7731"
JS = r"""
const s = $getWorkflowStaticData('global');
const PADRAO = {
  Paula:  { 'Construir Lumen': 12, 'Rahysa': 7, 'Giovana': 6, 'Outros clientes': 6, 'Operação': 9 },
  Denise: { 'Construir Lumen': 10, 'Rahysa': 8, 'Giovana': 6, 'Outros clientes': 4, 'Operação': 2 },
};
s.log = s.log || []; s.orc = s.orc || JSON.parse(JSON.stringify(PADRAO));
const q = $input.first().json.query || {};
const agora = Date.now();
const p = PADRAO[q.p] ? q.p : null, b = p && PADRAO[p][q.b] !== undefined ? q.b : null;
let aviso = '';
// cronometro esquecido (mais de 10h ligado) e descartado
for (const e of s.log) if (!e.fim && agora - e.ini > 10 * 3600e3) { e.fim = e.ini; e.esq = 1; }
const fecha = (quem) => { for (const e of s.log) if (e.p === quem && !e.fim) e.fim = agora; };
if (q.a === 'start' && p && b) { fecha(p); s.log.push({ p, b, ini: agora, fim: null }); }
else if (q.a === 'stop' && p) { fecha(p); }
else if (q.a === 'ajuste' && p && b) { const m = Math.max(-600, Math.min(600, parseInt(q.min) || 0)); if (m) s.log.push({ p, b, ini: agora, fim: agora, adj: m }); }
else if (q.a === 'orc' && p && b) { const h = parseFloat(String(q.h).replace(',', '.')); if (h >= 0 && h <= 80) s.orc[p][b] = h; }
else if (q.a && q.a !== 'get') aviso = 'pedido não entendido';
// semana = segunda 00:00 (horario de Brasilia, UTC-3)
const br = new Date(agora - 3 * 3600e3);
const dia = (br.getUTCDay() + 6) % 7;
const seg = Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate() - dia) + 3 * 3600e3;
const hoje = Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate()) + 3 * 3600e3;
s.log = s.log.filter(e => !e.fim || e.fim > agora - 40 * 86400e3);
return [{ json: { agora, seg, hoje, orc: s.orc, aviso, log: s.log.filter(e => !e.fim || e.fim >= seg) } }];
"""
nodes = [
 {"parameters": {"httpMethod": "GET", "path": PATH, "responseMode": "responseNode", "options": {}},
  "name": "Webhook", "type": "n8n-nodes-base.webhook", "typeVersion": 2, "position": [0, 0], "webhookId": PATH, "id": str(uuid.uuid4())},
 {"parameters": {"jsCode": JS}, "name": "Registra", "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [220, 0], "id": str(uuid.uuid4())},
 {"parameters": {"respondWith": "json", "responseBody": "={{ $json }}", "options": {"responseHeaders": {"entries": [
     {"name": "Access-Control-Allow-Origin", "value": "*"}, {"name": "Cache-Control", "value": "no-store"}]}}},
  "name": "Responde", "type": "n8n-nodes-base.respondToWebhook", "typeVersion": 1.1, "position": [440, 0], "id": str(uuid.uuid4())},
]
conn = {"Webhook": {"main": [[{"node": "Registra", "type": "main", "index": 0}]]}, "Registra": {"main": [[{"node": "Responde", "type": "main", "index": 0}]]}}
wf = {"name": "Lumen — Minha semana (registro de horas)", "nodes": nodes, "connections": conn,
      "settings": {"executionOrder": "v1", "timezone": "America/Sao_Paulo", "saveDataSuccessExecution": "none"}}
def api(method, path, body=None):
    req = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
          headers={"X-N8N-API-KEY": os.environ["N8N_KEY"], "Content-Type": "application/json"})
    with urllib.request.urlopen(req) as r: return json.load(r)
if len(sys.argv) > 1:
    wid = sys.argv[1]
    atual = api("GET", "/workflows/" + wid)
    if atual.get("staticData"): wf["staticData"] = atual["staticData"]   # nao perder o registro de horas
    api("PUT", "/workflows/" + wid, wf)
else:
    wid = api("POST", "/workflows", wf)["id"]
api("POST", f"/workflows/{wid}/activate")
print(wid, "https://n8nwebhook.paulamunhoz.online/webhook/" + PATH)
