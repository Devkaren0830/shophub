// Agrega descripción a los productos de ejemplo que no tienen una.
// Uso: node scripts/add-descriptions.js   (usa la base del .env actual)
import "dotenv/config";
import pool from "../src/config/db_conection.js";

const D = {
  "Audífonos Bluetooth Inalámbricos": "Audífonos inalámbricos con Bluetooth 5.0, sonido envolvente y graves profundos. Hasta 20 horas de batería, micrófono integrado para llamadas y estuche de carga compacto.",
  "Cargador Rápido USB-C 65W": "Cargador de pared USB-C de 65W con carga rápida para portátiles, tablets y celulares. Diseño compacto, protección contra sobrecalentamiento y sobrecarga.",
  "Teclado Mecánico RGB": "Teclado mecánico con switches de respuesta rápida e iluminación RGB personalizable. Construcción resistente, ideal para juegos y escritura prolongada.",
  "Mouse Gamer Inalámbrico": "Mouse inalámbrico de baja latencia con sensor de alta precisión, DPI ajustable y botones programables. Batería recargable de larga duración.",
  "Parlante Bluetooth Portátil": "Parlante portátil con sonido potente y graves marcados. Resistente a salpicaduras, hasta 12 horas de reproducción y conexión Bluetooth estable.",
  "Camiseta Algodón Oversize": "Camiseta de corte oversize en algodón suave y transpirable. Cuello reforzado y tela que mantiene su forma lavado tras lavado.",
  "Jean Clásico Hombre": "Jean de corte clásico en denim resistente con elasticidad cómoda. Cinco bolsillos, cierre metálico y acabado duradero para el día a día.",
  "Buzo con Capota Unisex": "Buzo unisex con capota ajustable y bolsillo canguro. Interior afelpado que abriga sin pesar, perfecto para clima fresco.",
  "Zapatillas Urbanas Blancas": "Zapatillas blancas de estilo urbano con suela flexible y plantilla acolchada. Combinan con cualquier outfit y son cómodas todo el día.",
  "Sandalias Cómodas de Verano": "Sandalias ligeras con plantilla anatómica y correas ajustables. Suela antideslizante, ideales para el calor y los paseos.",
  "Mochila Antirrobo Impermeable": "Mochila impermeable con cierres ocultos antirrobo, compartimento acolchado para portátil y puerto de carga USB. Espaldar ergonómico.",
  "Gafas de Sol Polarizadas": "Gafas de sol con lentes polarizados y protección UV400. Montura liviana y resistente, reducen el reflejo y cuidan tu vista.",
  "Billetera de Cuero Genuino": "Billetera de cuero genuino con espacio para tarjetas, billetes y monedas. Costuras reforzadas y acabado elegante que mejora con el uso.",
  "Licuadora de 1.5 Litros": "Licuadora de 1.5 litros con motor potente y cuchillas de acero inoxidable. Varias velocidades y vaso resistente, fácil de limpiar.",
  "Set de Sábanas Queen": "Set de sábanas para cama Queen: sábana ajustable, sábana plana y dos fundas. Tela suave, fresca y de fácil lavado.",
  "Lámpara LED de Escritorio": "Lámpara LED de escritorio con brazo flexible, tres tonos de luz y brillo regulable. Bajo consumo y cuidado para tus ojos.",
  "Termo de Acero Inoxidable 1L": "Termo de acero inoxidable de 1 litro con doble pared al vacío. Mantiene tus bebidas calientes por 12 horas o frías por 24.",
  "Balón de Fútbol Profesional": "Balón de fútbol tamaño 5 con costuras reforzadas y cubierta resistente. Buen rebote y vuelo estable para partidos y entrenamientos.",
  "Set de Pesas Ajustables 20kg": "Set de pesas ajustables de hasta 20 kg con barra y discos intercambiables. Cierre seguro para entrenar fuerza en casa.",
  "Tablet 10 Pulgadas 64GB": "Tablet de 10 pulgadas con 64 GB de almacenamiento, pantalla nítida y batería para todo el día. Ideal para estudiar, ver series y trabajar.",
  "Cámara de Seguridad WiFi 2K": "Cámara WiFi con resolución 2K, visión nocturna y detección de movimiento. Ve las imágenes en vivo desde tu celular y recibe alertas.",
  "Impresora Multifuncional WiFi": "Impresora multifuncional con impresión, copia y escaneo. Conexión WiFi para imprimir desde el celular o el computador.",
  "Monitor 24 Pulgadas Full HD": "Monitor de 24 pulgadas Full HD con panel IPS, colores vivos y ángulos de visión amplios. Entradas HDMI y bordes delgados.",
  "Disco Duro Externo 1TB": "Disco duro externo portátil de 1 TB con conexión USB 3.0. Transferencia rápida para respaldar fotos, videos y documentos.",
  "Memoria USB 128GB": "Memoria USB de 128 GB con alta velocidad de lectura y escritura. Diseño compacto y resistente para llevar tus archivos a todas partes.",
  "Router WiFi 6 Doble Banda": "Router WiFi 6 de doble banda con mayor velocidad y cobertura. Conecta muchos dispositivos a la vez sin perder estabilidad.",
  "Silla de Oficina Ergonómica": "Silla ergonómica con soporte lumbar, altura regulable y respaldo de malla transpirable. Comodidad para largas jornadas de trabajo.",
  "Escritorio Esquinero": "Escritorio esquinero en forma de L con amplia superficie de trabajo y estructura resistente. Aprovecha el espacio de tu rincón.",
  "Cafetera Eléctrica 12 Tazas": "Cafetera eléctrica de 12 tazas con filtro reutilizable y función mantener caliente. Prepara café para toda la familia en minutos.",
  "Freidora de Aire 5L": "Freidora de aire de 5 litros que cocina con poco o nada de aceite. Temperatura y tiempo ajustables, cesta antiadherente fácil de lavar.",
  "Ventilador de Torre": "Ventilador de torre silencioso con varias velocidades y oscilación. Diseño delgado que ocupa poco espacio y refresca toda la habitación.",
  "Chaqueta Impermeable": "Chaqueta impermeable y cortavientos con capucha ajustable y bolsillos con cierre. Liviana y fácil de guardar, ideal para días de lluvia.",
  "Tenis Running Hombre": "Tenis de running para hombre con amortiguación en la suela, malla transpirable y buen agarre. Ligeros para correr y entrenar.",
  "Reloj Digital Deportivo": "Reloj digital deportivo con cronómetro, alarma y luz de fondo. Resistente a golpes y salpicaduras, con correa cómoda.",
  "Bicicleta Estática": "Bicicleta estática con resistencia ajustable, pantalla de seguimiento y asiento regulable. Entrena en casa sin salir.",
  "Colchoneta de Yoga": "Colchoneta de yoga antideslizante con grosor cómodo para articulaciones. Ligera, fácil de enrollar y de limpiar.",
  "Guantes de Entrenamiento": "Guantes de entrenamiento con palma acolchada y cierre de velcro. Mejoran el agarre y protegen tus manos en el gimnasio.",
  "Perfume Floral 100ml": "Perfume de aroma floral fresco y delicado en presentación de 100 ml. Fragancia de buena duración para el día a día.",
  "Set de Maquillaje": "Set de maquillaje con sombras, rubor, labiales y brochas. Tonos versátiles para looks de día y de noche.",
  "Smartwatch Deportivo Resistente al Agua": "Smartwatch deportivo resistente al agua con monitor de ritmo cardíaco, contador de pasos y notificaciones. Batería de varios días.",
};

let n = 0;
for (const [name, desc] of Object.entries(D)) {
  const [r] = await pool.query(
    "UPDATE Products SET description = ? WHERE (name = ? OR name = ?) AND (description IS NULL OR description = '')",
    [desc, name, `${name} (prueba)`],
  );
  n += r.affectedRows;
}
console.log(`Descripciones agregadas: ${n}`);
const [rest] = await pool.query("SELECT id, name FROM Products WHERE description IS NULL OR description = ''");
console.log("Sin descripción:", rest);
process.exit(0);
