import { z } from "zod";


export const validatorRegister = z.object({
    // Nombre: mín 3 caracteres, solo letras
    nombre: z.string()
        .min(3, { message: "El nombre debe tener al menos 3 caracteres" })
        .regex(/^[a-záéíóúñA-ZÁÉÍÓÚÑ\s]+$/, {
            message: "El nombre solo debe contener letras"
        }),

    // Apellido: mín 3 caracteres, solo letras
    apellido: z.string()
        .min(3, { message: "El apellido debe tener al menos 3 caracteres" })
        .regex(/^[a-záéíóúñA-ZÁÉÍÓÚÑ\s]+$/, {
            message: "El apellido solo debe contener letras"
        }),

    // Teléfono: 10 dígitos
    telefono: z.string()
        .regex(/^\d{10}$/, {
            message: "El teléfono debe tener 10 dígitos"
        }),

    // Email: Zod ya valida el @ y el dominio con .email()
    email: z.string()
        .email({ message: "Formato de correo inválido (ejemplo@dominio.com)" }),

    // Password: Mayúsculas, minúsculas y números
    password: z.string()
        .min(8, { message: "La contraseña debe tener al menos 8 caracteres" })
        // Regex para: Al menos una mayúscula, una minúscula y un número
        .regex(/^(?=.*[A-Z])/, {
            message: "La contraseña debe incluir mayúsculas"
        }).regex(/^(?=.*[a-z])/, {
            message: "la contraseña debe incluir minusculas"
        }).regex(/^(?=.*[0-9])/, {
            message: "la contraseña debe incluir números"
        }).regex(/^(?=.*[^a-zA-Z0-9])/, {
            message: "La contraseña debe incluir al menos un caracter especial"
        })
});

export const validatorVerifyEmail = z.object({
    email: z.string()
        .email({ message: "Correo ivalido" }),
    code: z.string()
        .length(6, { message: "El código debe tener 6 dígitos" })
});
