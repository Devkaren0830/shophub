// Plantillas HTML para correos. Usan tablas y estilos en línea porque
// Gmail, Outlook y otros clientes ignoran casi todo el CSS moderno.

const STORE_NAME = process.env.STORE_NAME || "Mi Tienda";

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Correo con el código de verificación.
 * @param {object} opts
 * @param {string|number} opts.code Código de 6 dígitos
 * @param {string} [opts.name] Nombre del usuario
 * @param {number} [opts.minutes] Minutos de validez del código
 * @returns {{ html: string, text: string }}
 */
export const verificationEmail = ({ code, name = "", minutes = 10 }) => {
  const store = escapeHtml(STORE_NAME);
  const greeting = name ? `Hola, ${escapeHtml(name)}` : "Hola";
  const digits = String(code).split("");

  const digitCells = digits
    .map(
      (d) => `
        <td align="center" style="padding:0 4px;">
          <div style="width:46px;height:58px;line-height:58px;background:#f4f3ff;border:1px solid #ddd9fb;border-radius:12px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:30px;font-weight:700;color:#4f46e5;text-align:center;">${escapeHtml(d)}</div>
        </td>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>Código de verificación</title>
</head>
<body style="margin:0;padding:0;background:#eef0f7;">
  <!-- Texto de vista previa que se ve en la bandeja de entrada -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#eef0f7;">
    Tu código de verificación es ${escapeHtml(code)}. Vence en ${minutes} minutos.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f7;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

          <!-- Tarjeta principal -->
          <tr>
            <td style="background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(79,70,229,0.12);">

              <!-- Cabecera con degradado -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="background:#4f46e5;background-image:linear-gradient(135deg,#4f46e5 0%,#7c3aed 55%,#db2777 100%);padding:40px 24px 34px;">
                    <div style="width:64px;height:64px;line-height:64px;margin:0 auto 14px;background:rgba(255,255,255,0.18);border-radius:18px;font-size:30px;text-align:center;">&#128717;</div>
                    <div style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:22px;font-weight:700;letter-spacing:0.3px;color:#ffffff;">${store}</div>
                  </td>
                </tr>
              </table>

              <!-- Contenido -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:36px 32px 8px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#1e1b4b;">${greeting} &#128075;</h1>
                    <p style="margin:0;font-size:15px;line-height:1.65;color:#52525b;">
                      Gracias por registrarte en <strong style="color:#1e1b4b;">${store}</strong>.
                      Para activar tu cuenta, escribe este código de verificación en la página:
                    </p>
                  </td>
                </tr>

                <!-- Código -->
                <tr>
                  <td align="center" style="padding:26px 24px 8px;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>${digitCells}
                      </tr>
                    </table>
                  </td>
                </tr>

                <tr>
                  <td align="center" style="padding:18px 32px 6px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <span style="display:inline-block;background:#fff7ed;border:1px solid #fed7aa;border-radius:999px;padding:7px 16px;font-size:13px;color:#c2410c;">
                      &#9203; Este código vence en <strong>${minutes} minutos</strong>
                    </span>
                  </td>
                </tr>

                <!-- Aviso de seguridad -->
                <tr>
                  <td style="padding:26px 32px 36px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:12px;">
                      <tr>
                        <td style="padding:16px 18px;font-size:13px;line-height:1.6;color:#64748b;">
                          &#128274; <strong style="color:#334155;">Cuida tu cuenta.</strong>
                          Nunca compartas este código con nadie. ${store} no te lo pedirá por teléfono ni por mensaje.
                          Si no creaste esta cuenta, ignora este correo.
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Pie -->
          <tr>
            <td align="center" style="padding:22px 16px 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#94a3b8;">
              Recibiste este correo porque alguien usó esta dirección para registrarse en ${store}.<br>
              &copy; ${new Date().getFullYear()} ${store}. Todos los derechos reservados.
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `${greeting},`,
    "",
    `Tu código de verificación en ${STORE_NAME} es: ${code}`,
    `Vence en ${minutes} minutos.`,
    "",
    "No compartas este código con nadie.",
    "Si no creaste esta cuenta, ignora este correo.",
  ].join("\n");

  return { html, text };
};
