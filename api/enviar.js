const ids = require('../lib/ids.json');

const URL_ENVIO =
  'https://prod-us-west-2-2.clickup.com/ui/v3/workspaces/12928530/forms/cahgj-1603/submit?token=88MAJVZOCMRR5LMAD6&ngsw-bypass=true';

const DESLOCAMENTO = 'Deslocamento até o escritório';

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, erro: 'Método não permitido.' });

  // Código de acesso opcional: defina ACCESS_CODE nas variáveis de ambiente da Vercel
  const codigo = process.env.ACCESS_CODE;
  if (codigo && req.headers['x-access-code'] !== codigo) {
    return res.status(401).json({ ok: false, erro: 'Código de acesso incorreto.' });
  }

  const b = req.body || {};
  const colaboradorId = ids.colaboradores[b.colaborador];
  const motivoId = ids.motivos[b.motivo];
  const cidadeId = b.motivo === DESLOCAMENTO ? ids.cidades[b.cidade] : null;

  if (!b.titulo || typeof b.titulo !== 'string') return res.status(400).json({ ok: false, erro: 'Título inválido.' });
  if (!colaboradorId) return res.status(400).json({ ok: false, erro: 'Colaborador não encontrado.' });
  if (!motivoId) return res.status(400).json({ ok: false, erro: 'Motivo inválido.' });
  if (b.motivo === DESLOCAMENTO && !cidadeId) return res.status(400).json({ ok: false, erro: 'Cidade inválida.' });
  if (!(Number(b.valor) > 0)) return res.status(400).json({ ok: false, erro: 'Valor inválido.' });
  if (!Number.isFinite(Number(b.dataMs))) return res.status(400).json({ ok: false, erro: 'Data inválida.' });

  const payload = {
    customFields: [
      { id: '1e2cbd1b-ef5b-46e8-8edc-a620d6458c26', value: null },           // Solicitante
      { id: '371ea124-46bf-4da2-9a47-4f92143d1ee2', value: colaboradorId },    // Colaborador
      { id: '3b2bb946-2d5f-4456-af82-c86fc5373031', value: motivoId },         // Motivo
      { id: 'acf6cbbd-461c-4f60-b427-437897d623a9', value: cidadeId },         // Cidade
      { id: '681602ae-08fd-4227-a040-2420788cc2cb', value: String(Number(b.valor)) }, // Valor
      { id: '661a2254-8213-4dd2-bf21-bd231ded7f2e', value: String(Number(b.dataMs)) }, // Data do gasto
    ],
    timezone: 'America/Sao_Paulo',
    assignees: [],
    group_assignees: [],
    name: b.titulo.trim(),
    content: b.comentarios || null,
  };

  if (b.simular) return res.status(200).json({ ok: true, simulado: true, payload });

  try {
    const r = await fetch(URL_ENVIO, {
      method: 'POST',
      headers: {
        accept: 'application/json, text/plain, */*',
        'content-type': 'application/json',
        origin: 'https://forms.clickup.com',
        referer: 'https://forms.clickup.com/',
        'x-csrf': '1',
        'x-workspace-id': '12928530',
        'build-version': '4.24.3',
        sessionid: Math.random().toString(36).slice(2, 11),
        'user-agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/150 Mobile Safari/537.36',
      },
      body: JSON.stringify(payload),
    });
    const texto = await r.text();
    if (!r.ok) {
      return res.status(502).json({ ok: false, erro: `ClickUp recusou (${r.status}): ${texto.slice(0, 160)}` });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, erro: 'Falha ao falar com o ClickUp: ' + e.message });
  }
};
