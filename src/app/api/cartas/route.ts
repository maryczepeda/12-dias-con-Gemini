import { NextResponse } from "next/server";
import { obtenerCartasRecientesDeFirestore } from "@/lib/firestore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cartas = await obtenerCartasRecientesDeFirestore(20);
    return NextResponse.json({ cartas });
  } catch (error) {
    console.error("Error al obtener cartas recientes de Firestore:", error);
    return NextResponse.json(
      { error: "No se pudieron obtener las cartas recientes." },
      { status: 500 }
    );
  }
}
