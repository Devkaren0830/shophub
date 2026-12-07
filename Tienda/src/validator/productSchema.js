import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(1).optional(),
  price: z.string().optional(),
  description: z.string().optional(),
});

export const validateData = (req, res, next) => {
  const validation = productSchema.safeParse(req.body);
  console.log(validation);

  if (!validation.success) {
    return res.status(400).json({ error: validation.error.errors });
  }

  validation.data.files = req.files; // Agregar los archivos al objeto de datos validados
  req.validated = validation.data;
  next();
};
