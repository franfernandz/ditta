export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Envío de email transaccional vía Resend.
 *
 * La app no depende de una librería: Resend expone una API HTTP simple. Sin
 * `RESEND_API_KEY` y `EMAIL_FROM` el envío se omite y se registra en el log;
 * el flujo de recuperación sigue respondiendo de forma genérica.
 */
export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim(),
  );
}

export async function sendEmail(message: EmailMessage): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    console.warn(
      "email: faltan RESEND_API_KEY y/o EMAIL_FROM; no se envió el mensaje.",
    );
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("email: Resend respondió", response.status, detail);
      return false;
    }

    return true;
  } catch (error) {
    console.error("email: no pudimos enviar el mensaje", error);
    return false;
  }
}
