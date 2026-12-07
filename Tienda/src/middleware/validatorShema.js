export const validateSchema = (Schema) => (req, res, next) => {
  try {
    Schema.parse(req.body);
    next();
  } catch (error) {
    // IMPORTANTE: Zod guarda los errores en la propiedad .errors
    console.log("✖ Errores de Zod:");
    console.log("Errores encontrados:", error.issues);

    // TODO:: Eliminar este if
    if (!error.issues) {
      // Si por alguna razón no es un error de Zod
      return res.status(500).json({ zmessage: "Error interno del servidor" });
    }

    const listaDeErrores = error.issues;

    return res.status(400).json({
      menssage: "Errores de validación",
      errors: listaDeErrores.map((e) => ({
        campo: e.path[0],
        mensaje: e.message,
      })),
    });
  }
};
