import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";

const COLLECTION_NAME = "cartas";

let firestoreInstance: Firestore | null = null;

function getFirestore(): Firestore {
  if (!firestoreInstance) {
    firestoreInstance = new Firestore();
  }
  return firestoreInstance;
}

export interface NuevaCartaFirestore {
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
}

export interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string | null;
}

export async function guardarCartaEnFirestore(
  datos: NuevaCartaFirestore
): Promise<string> {
  const db = getFirestore();
  const docRef = await db.collection(COLLECTION_NAME).add({
    nombre: datos.nombre,
    ciudad: datos.ciudad,
    carta: datos.carta,
    respuesta: datos.respuesta,
    createdAt: FieldValue.serverTimestamp(),
  });
  return docRef.id;
}

export async function obtenerCartasRecientesDeFirestore(
  limite = 20
): Promise<CartaReciente[]> {
  const db = getFirestore();
  const snapshot = await db
    .collection(COLLECTION_NAME)
    .orderBy("createdAt", "desc")
    .limit(limite)
    .select("nombre", "ciudad", "respuesta", "createdAt")
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    const createdAt =
      data.createdAt instanceof Timestamp
        ? data.createdAt.toDate().toISOString()
        : null;

    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt,
    };
  });
}
