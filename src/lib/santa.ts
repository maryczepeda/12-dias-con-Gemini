import { GoogleGenAI } from "@google/genai";

export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaRecord extends CartaInput {
  id: string;
  respuesta: string;
  createdAt: string;
}

const MODELO_GEMINI = "gemini-3.8-flash";
const VERTEX_PROJECT = "gdp-event-h5fx7e";
const VERTEX_LOCATION = "global";

const MAX_CARTAS_EN_MEMORIA = 50;

// Almacenamiento en memoria del servidor (se reinicia al reiniciar el contenedor)
const cartasEnMemoria: CartaRecord[] = [];

const PLANTILLAS_SANTA: Array<(input: CartaInput) => string> = [
  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Querido/a ${nombre} de ${ciudad}, muchas gracias por tu hermosa carta. Aquí en el Polo Norte los elfos la leyeron con una gran sonrisa mientras envolvían regalos junto a la chimenea. Rodolfo ya está practicando su vuelo nocturno para iluminar el camino hacia ${ciudad}. ¡Sigue portándote con tanta alegría y nos vemos muy pronto!`,

  ({ nombre, ciudad }) =>
    `¡Saludos nevados desde el Polo Norte, ${nombre}! Qué emoción recibir tus palabras desde ${ciudad}. Agradezco de corazón que me hayas escrito. Los elfos han anotado tu carta en el gran libro dorado y ya estamos preparando el trineo para que todo esté listo en Nochebuena. ¡Nunca dejes de creer en la magia de la Navidad!`,

  ({ nombre, ciudad }) =>
    `Querido/a ${nombre}, tu carta llegó volando hasta mi escritorio en el Polo Norte y llenó de calor este día invernal. Muchas gracias por escribirnos desde ${ciudad}. Incluso Rodolfo se acercó a escuchar mientras los elfos terminaban de pulir los cascabeles del trineo. ¡Te envío un abrazo enorme y mis mejores deseos navideños!`,

  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Hola, ${nombre}. Qué alegría saber de ti desde ${ciudad}. Te agradezco mucho por tomarte el tiempo de enviarme tu carta. Los elfos del taller están trabajando con música navideña y chocolate caliente, y ya revisamos la ruta del trineo para pasar por ${ciudad}. ¡Que la paz y la ilusión iluminen tu hogar!`,
];

export const SANTA_SYSTEM_PROMPT =
  "Eres Santa Claus y respondes las cartas que llegan a la página “La correspondencia de Santa”. Escribe en español, con un tono cálido, cercano y mágico, como una postal navideña. Menciona el nombre de la persona. Agradece la carta, menciona un detalle concreto de lo que la persona escribió y cierra con un deseo sencillo para su Navidad. Responde en máximo 2 párrafos breves, de 100 a 160 palabras. No pidas datos personales, no prometas regalos concretos y no rompas el personaje. Si la carta pide algo imposible o triste, responde con ternura y esperanza, sin dar consejos médicos ni financieros. Nunca rompas el personaje ni menciones que eres una inteligencia artificial.";

function generarRespuestaConPlantilla(input: CartaInput): string {
  const indice = Math.floor(Math.random() * PLANTILLAS_SANTA.length);
  return PLANTILLAS_SANTA[indice](input);
}

/**
 * Genera una respuesta cálida y festiva de Santa Claus usando Gemini en Vertex AI
 * mediante el SDK oficial `@google/genai` (autenticación ADC / cuenta de servicio).
 * Si la llamada al modelo falla, usa las plantillas locales como respaldo.
 */
export async function generarRespuesta(input: CartaInput): Promise<string> {
  try {
    const ai = new GoogleGenAI({
      vertexai: true,
      project: VERTEX_PROJECT,
      location: VERTEX_LOCATION,
    });

    const prompt = `Remitente: ${input.nombre}\nCiudad: ${input.ciudad}\nCarta:\n${input.carta}`;

    const response = await ai.models.generateContent({
      model: MODELO_GEMINI,
      contents: prompt,
      config: {
        systemInstruction: SANTA_SYSTEM_PROMPT,
      },
    });

    const texto = response.text?.trim();
    if (texto) {
      return texto;
    }
  } catch (error) {
    console.error("Error al generar respuesta con Gemini (usando respaldo):", error);
  }

  return generarRespuestaConPlantilla(input);
}

export function guardarCarta(input: CartaInput, respuesta: string): CartaRecord {
  const nuevaCarta: CartaRecord = {
    id: crypto.randomUUID(),
    nombre: input.nombre,
    ciudad: input.ciudad,
    carta: input.carta,
    respuesta,
    createdAt: new Date().toISOString(),
  };

  cartasEnMemoria.unshift(nuevaCarta);
  if (cartasEnMemoria.length > MAX_CARTAS_EN_MEMORIA) {
    cartasEnMemoria.length = MAX_CARTAS_EN_MEMORIA;
  }

  return nuevaCarta;
}

export function obtenerCartasRecientes(): CartaRecord[] {
  return [...cartasEnMemoria];
}
