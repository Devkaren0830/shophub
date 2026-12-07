import nodemailer from 'nodemailer';
import object_ from '../response/response.js';

// Brevo (antes Sendinblue) por SMTP relay.
// BREVO_SMTP_USER: login SMTP que aparece en Brevo > SMTP & API (no es tu contraseña)
// BREVO_SMTP_KEY:  clave SMTP generada en Brevo
// EMAIL_FROM:      remitente verificado en Brevo (Senders & IP)
const transporter = nodemailer.createTransport({
    host: process.env.BREVO_SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(process.env.BREVO_SMTP_PORT) || 587,
    secure: false, // STARTTLS en el puerto 587
    auth: {
        user: process.env.BREVO_SMTP_USER,
        pass: process.env.BREVO_SMTP_KEY
    }
})

// Orden de parámetros: (destinatario, asunto, texto, remitente, html)
// Si se pasa `html`, se envía como correo con diseño y `text` queda como alternativa.
export const sendVerificationCode = async (
    emailSend,
    message,
    text = "Codigo de verificación",
    email = process.env.EMAIL_FROM,
    html = undefined
) => {

    let sendMessage = {
        from: email,
        to: emailSend,
        subject: message,
        text: text,
        html: html
    }

    try {
        await transporter.sendMail(sendMessage);
        return object_(
            true,
            200
        )
    } catch (error) {
        console.log(error);

        return {
            status: false,
            res: 500,
            error: error
        }
    }
}
