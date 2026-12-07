import chalk from "chalk";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.js";
import object_ from "../response/response.js";
import { sendVerificationCode } from "../email/sendCodeNodemailer.js";
import { verificationEmail } from "../email/emailTemplates.js";
import { generateToken } from "../libs/jwt.js";

class UserController {
  // 1. (Opcional) El constructor se usa para inyectar dependencias (servicios, repositorios), no req/res.
  // constructor(userService: UserService) { ... }

  // 2. Los métodos reciben req, 3, y next como parámetros.
  // Express se encarga de llamar a este método con los objetos correctos.
  /**
   *
   * @param {object} req
   * @param {object} res
   * @returns
   */
  async register(req, res) {
    try {
      const existingUser = await User.findOne({ email: req.body.email });
      let info = {};
      let status = "register";
      if (existingUser) {
        info = JSON.parse(existingUser.data);
        status = info.status;
      }

      let code = Math.floor(100000 + Math.random() * 900000);
      console.log(code);
      const unixSector = Math.floor(Date.now() / 1000);
      // Nunca guardar la contraseña en texto plano
      if (req.body.password) {
        req.body.password = await bcrypt.hash(req.body.password, 10);
      }
      req.body.data = JSON.stringify({
        code: code,
        status: "pending",
        dateCode: unixSector,
      });
      if (status === "register") {
        const response = new User(req.body);
        await response.save();
      } else if (status === "pending") {
        info.code = code;
        info.dateCode = unixSector;
        await User.updateOne(
          { _id: existingUser._id },
          {
            $set: {
              data: JSON.stringify(info),
              phone: req.body.phone,
              name: req.body.name,
              role: req.body.role,
              password: req.body.password,
            },
          },
        );
      } else if (status === "user") {
        return res
          .status(400)
          .json({ message: "El usuario ya se encuentra verificado" });
      }
      // Date.now() devuelve milisegundos desde 1970. Se divide por 1000
      // para obtener el timestamp en segundos.
      // Ejemplo: 1705345678
      const { html, text } = verificationEmail({
        code,
        name: req.body.nombre || req.body.name,
        minutes: 10,
      });
      // Orden de parámetros: (destinatario, asunto, texto, remitente, html)
      sendVerificationCode(
        req.body.email,
        "Tu código de verificación",
        text,
        process.env.EMAIL_FROM,
        html,
      );
      res
        .status(201)
        .json({ success: true, message: "User registered successfully" });
    } catch (error) {
      console.log(chalk.red(error));
      res
        .status(500)
        .json({ success: false, message: "Error registering user" });
    }
  }

  async verifyEmail(req, res) {
    try {
      const { email, code } = req.body;
      let id = await User.findOne({ email: email });

      if (!id) {
        return res
          .status(404)
          .json({ success: false, message: "Usuario no encontrado" });
      }
      console.log(id);
      let info = JSON.parse(id.data);

      let date = Math.floor(Date.now() / 1000);
      if (date - info.dateCode > 600) {
        return res.status(400).json({ message: "Código expirado" });
      }

      if (info.status === "pending") {
        if (info.code != code) {
          return res.status(400).json({ message: "Código incorrecto" });
        }

        info.status = "user";
      } else if (info.status === "user") {
        return res.status(400).json({ message: "Usuario ya verificado" });
      }
      let response_code = info.code;
      console.log(response_code);

      await User.updateOne(
        {
          _id: id._id,
        },
        {
          $set: {
            data: JSON.stringify(info),
          },
        },
      );

      res
        .status(200)
        .json({ message: "gmail verificado correctamente", success: true });
    } catch (error) {
      console.log(chalk.red(error));
      res.status(500).json({ message: "Error verifying email" });
    }
    // 'req' y 'res' aquí son específicos de la petición actual
  }

  static async updateUser(id, updateObject) {
    try {
      let updateUser = await User.updateOne(
        { _id: id },
        {
          $set: updateObject,
        },
      );

      console.log(updateUser);
    } catch (error) {
      console.log(error);
    }
  }

  static async deleteUser(_id) {
    try {
      let user = await User.findByIdAndDelete(_id);

      if (user) {
        console.log("usuario eliminado correctamente");

        return object_(true, 200, "Usuario eliminado correctamente");
      }

      return {
        status: false,
        message: "Usuario no encontrado",
        res: 404,
      };
    } catch (error) {
      console.log(chalk.red(error));

      return {
        status: false,
        message: "Error al eliminar el usuario",
        res: 500,
      };
    }
  }

  static async findUserById(email) {
    try {
      let user = await User.findOne({ email: email });

      if (user) {
        return {
          status: true,
          message: "Usuario encontrado",
          res: 200,
          user: user,
        };
      }

      return {
        status: false,
        message: "Usuario no encontrado",
        res: 404,
      };
    } catch (error) {
      console.log(chalk.red(error));

      return {
        status: false,
        message: "Error al buscar el usuario",
        res: 500,
      };
    }
  }

  async login(req, res) {
    try {
      const { email, password } = req.body;

      let user = await User.findOne({ email: email });

      if (!user) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      const isHash = /^\$2[aby]\$/.test(user.password || "");
      const okPassword = isHash
        ? await bcrypt.compare(password, user.password)
        : user.password === password; // cuenta antigua en texto plano
      if (!okPassword) {
        return res.status(401).json({ message: "Contraseña incorrecta" });
      }
      if (!isHash) {
        // Migrar a hash en el primer login correcto
        await User.updateOne(
          { _id: user._id },
          { $set: { password: await bcrypt.hash(password, 10) } },
        );
      }

      // Exigir correo verificado. Los usuarios antiguos sin estado
      // (data = "1") se consideran verificados para no bloquearlos.
      let info = {};
      try {
        info = JSON.parse(user.data) || {};
      } catch {
        info = {};
      }
      if (info.status === "pending") {
        return res.status(403).json({
          message: "Debes verificar tu correo antes de iniciar sesión",
          needsVerification: true,
        });
      }

      const token = await generateToken(user);
      const user_ = {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
      };
      res.status(200).json({ message: "Login exitoso", token, user_ });
    } catch (error) {
      console.log(chalk.red(error));
      res.status(500).json({ message: "Error en el login" });
    }
  }

  async logout(req, res) {
    try {
      res.clearCookie("token");
      res.status(200).json({ message: "Logout exitoso" });
    } catch (error) {
      console.log(chalk.red(error));
      res.status(500).json({ message: "Error en el logout" });
    }
  }

  static async validationToken(req, res) {
    const found = await UserController.findUserById(req.user.email);
    if (!found.status) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }
    const user = found;
    res.status(200).json({
      message: "Token válido",
      user_: {
        _id: user.user._id,
        email: user.user.email,
        name: user.user.name,
        role: user.user.role,
      },
    });
  }
}

export default UserController;
