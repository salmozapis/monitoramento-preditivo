
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      erro: "Configuracao incompleta"
    });
  }

  // CONSULTAR AS ULTIMAS 30 MEDICOES
  // GET não exige token
  if (req.method === "GET") {
    try {
      const resposta = await fetch(
        `${supabaseUrl}/rest/v1/medicoes_motor?select=id,criado_em,tensao_l1,corrente_l1,temperatura,estado_temperatura,dispositivo&order=criado_em.desc&limit=30`,
        {
          method: "GET",
          headers: {
            "apikey": supabaseKey,
            "Authorization": `Bearer ${supabaseKey}`
          }
        }
      );

      if (!resposta.ok) {
        const detalhe = await resposta.text();
        console.error("Erro Supabase:", detalhe);

        return res.status(502).json({
          erro: "Falha ao consultar medicoes",
          detalhe
        });
      }

      const medicoes = await resposta.json();

      return res.status(200).json(medicoes);

    } catch (erro) {
      console.error("Erro:", erro);

      return res.status(500).json({
        erro: "Erro interno"
      });
    }
  }

  // RECEBER MEDICOES DO ESP32
  // POST continua protegido pelo token
  if (req.method === "POST") {
    const token = req.headers.authorization;

    if (token !== `Bearer ${process.env.DEVICE_TOKEN}`) {
      return res.status(401).json({
        erro: "Nao autorizado"
      });
    }

    const {
      tensao_l1,
      corrente_l1,
      temperatura,
      estado_temperatura
    } = req.body || {};

    if (
      !Number.isFinite(tensao_l1) ||
      !Number.isFinite(corrente_l1) ||
      (temperatura !== null &&
       !Number.isFinite(temperatura))
    ) {
      return res.status(400).json({
        erro: "Dados invalidos"
      });
    }

    try {
      const resposta = await fetch(
        `${supabaseUrl}/rest/v1/medicoes_motor`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": supabaseKey,
            "Authorization": `Bearer ${supabaseKey}`,
            "Prefer": "return=minimal"
          },
          body: JSON.stringify({
            tensao_l1,
            corrente_l1,
            temperatura,
            estado_temperatura,
            dispositivo: "ESP32"
          })
        }
      );

      if (!resposta.ok) {
        const detalhe = await resposta.text();
        console.error("Erro Supabase:", detalhe);

        return res.status(502).json({
          erro: "Falha ao salvar medicao",
          detalhe
        });
      }

      return res.status(200).json({
        sucesso: true,
        mensagem: "Medicao armazenada"
      });

    } catch (erro) {
      console.error("Erro:", erro);

      return res.status(500).json({
        erro: "Erro interno"
      });
    }
  }

  return res.status(405).json({
    erro: "Metodo nao permitido"
  });
}
