
export default async function handler(req, res) {
  // Aceita somente requisições POST
  if (req.method !== "POST") {
    return res.status(405).json({
      erro: "Metodo nao permitido"
    });
  }

  // Verifica o token do dispositivo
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

  // Valida os dados recebidos
  if (
    !Number.isFinite(tensao_l1) ||
    !Number.isFinite(corrente_l1) ||
    !Number.isFinite(temperatura)
  ) {
    return res.status(400).json({
      erro: "Dados invalidos"
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;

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
        erro: "Falha ao salvar medicao"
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

