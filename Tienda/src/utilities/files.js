export default class Files {
  // Aquí puedes agregar métodos relacionados con la gestión de archivos
  getFilePath(req) {
    return {
      files: req.files,
      body: req.body,
    };
  }
}
