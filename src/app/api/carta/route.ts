import { NextResponse } from "next/server";
import {
  generarRespuesta,
  guardarCarta,
  obtenerCartasRecientes,
} from "@/lib/santa";
import { guardarCartaEnFirestore } from "@/lib/firestore";

const MAX_CARTA_LENGTH = 500;

export async function GET() {
  return NextResponse.json({
    cartas: obtenerCartasRecientes(),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const nombre = typeof body?.nombre === "string" ? body.nombre.trim() : "";
    const ciudad = typeof body?.ciudad === "string" ? body.ciudad.trim() : "";
    const carta = typeof body?.carta === "string" ? body.carta.trim() : "";

    if (!nombre || !ciudad || !carta) {
      return NextResponse.json(
        { error: "Por favor completa tu nombre, tu ciudad y tu carta para Santa." },
        { status: 400 }
      );
    }

    if (carta.length > MAX_CARTA_LENGTH) {
      return NextResponse.json(
        {
          error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`,
        },
        { status: 400 }
      );
    }

    const respuesta = await generarRespuesta({ nombre, ciudad, carta });
    const registro = guardarCarta({ nombre, ciudad, carta }, respuesta);

    try {
      await guardarCartaEnFirestore({ nombre, ciudad, carta, respuesta });
    } catch (firestoreError) {
      console.error("Error al guardar la carta en Firestore:", firestoreError);
    }

    return NextResponse.json({ respuesta, carta: registro }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar tu carta. Inténtalo de nuevo." },
      { status: 400 }
    );
  }
}



