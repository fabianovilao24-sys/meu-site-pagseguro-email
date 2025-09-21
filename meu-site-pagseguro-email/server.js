import express from "express";
import bodyParser from "body-parser";
import nodemailer from "nodemailer";
import axios from "axios";

const app = express();
app.use(bodyParser.json());

// Configuração do Gmail (usa variáveis de ambiente)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Função para enviar e-mail
async function enviarEmail(destinatario, plano) {
  let assunto = "";
  let texto = "";
  let anexo = "";

  if (plano === "iniciante") {
    assunto = "Seu Guia Free Fire Iniciante";
    texto = "Obrigado pela compra! Segue em anexo seu Guia Iniciante.";
    anexo = "guia_freefire_iniciante.pdf";
  } else if (plano === "intermediario") {
    assunto = "Seu Guia Free Fire Pro Player";
    texto = "Parabéns pela compra! Segue em anexo o Guia Intermediário + links exclusivos de vídeos.";
    anexo = "guia_freefire_intermediario.pdf";
  } else if (plano === "avancado") {
    assunto = "Seu Guia Free Fire Streamer Plus";
    texto = "Você desbloqueou o pacote completo! Guia Avançado em anexo + acesso à área de membros.";
    anexo = "guia_freefire_avancado.pdf";
  }

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: destinatario,
    subject: assunto,
    text: texto,
    attachments: [
      { filename: anexo, path: `./pdfs/${anexo}` },
    ],
  });

  console.log("✅ Email enviado para " + destinatario);
}

// Rota de notificação do PagSeguro
app.post("/notificacao", async (req, res) => {
  const { notificationCode } = req.body;

  try {
    // Buscar detalhes da transação no PagSeguro
    const resposta = await axios.get(
      `https://ws.pagseguro.uol.com.br/v3/transactions/notifications/${notificationCode}?email=${process.env.PAGSEGURO_EMAIL}&token=${process.env.PAGSEGURO_TOKEN}`
    );

    const dados = resposta.data;
    const emailCliente = dados.sender.email;

    let plano = "";
    if (dados.grossAmount === "9.00") plano = "iniciante";
    else if (dados.grossAmount === "29.00") plano = "intermediario";
    else if (dados.grossAmount === "49.00") plano = "avancado";

    if (plano) {
      await enviarEmail(emailCliente, plano);
    }

    res.status(200).send("OK");
  } catch (err) {
    console.error(err);
    res.status(500).send("Erro na notificação");
  }
});

// Iniciar servidor
app.listen(3000, () => {
  console.log("Servidor rodando na porta 3000");
});
