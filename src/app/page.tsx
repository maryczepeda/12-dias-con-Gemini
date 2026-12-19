"use client";

import { useEffect, useRef, useState } from "react";
import { ReproductorCampanas } from "@/lib/bells";
import type { CartaRecord } from "@/lib/santa";

const SUGERENCIAS_RAPIDAS = [
  "Este año me porté muy bien y ayudé mucho en casa.",
  "Quiero pedir salud, alegría y momentos bonitos para mi familia.",
  "Me gustaría recibir un libro de aventuras o un juego de mesa.",
  "¡Mándale un saludo especial a Rodolfo y a los elfos del taller!",
];

const MAX_CARTA_LENGTH = 500;

const COPOS_NIEVE = [
  { left: "3%", size: 8, duration: "13s", delay: "-2s", drift: "18px", mobile: true },
  { left: "7%", size: 6, duration: "15s", delay: "-9s", drift: "-12px", mobile: false },
  { left: "11%", size: 7, duration: "16s", delay: "-8s", drift: "-14px", mobile: true },
  { left: "15%", size: 9, duration: "12s", delay: "-4s", drift: "16px", mobile: false },
  { left: "19%", size: 10, duration: "11s", delay: "-5s", drift: "22px", mobile: true },
  { left: "23%", size: 6, duration: "14s", delay: "-1s", drift: "-18px", mobile: false },
  { left: "27%", size: 7, duration: "15s", delay: "-11s", drift: "-16px", mobile: true },
  { left: "31%", size: 8, duration: "13s", delay: "-6s", drift: "14px", mobile: false },
  { left: "35%", size: 8, duration: "14s", delay: "-3s", drift: "12px", mobile: true },
  { left: "39%", size: 6, duration: "16s", delay: "-12s", drift: "-15px", mobile: false },
  { left: "43%", size: 9, duration: "12s", delay: "-9s", drift: "-20px", mobile: true },
  { left: "48%", size: 7, duration: "15s", delay: "-5s", drift: "17px", mobile: false },
  { left: "52%", size: 7, duration: "17s", delay: "-1s", drift: "15px", mobile: true },
  { left: "56%", size: 9, duration: "11s", delay: "-7s", drift: "-19px", mobile: false },
  { left: "61%", size: 8, duration: "13s", delay: "-7s", drift: "-12px", mobile: true },
  { left: "65%", size: 6, duration: "16s", delay: "-2s", drift: "13px", mobile: false },
  { left: "69%", size: 10, duration: "11s", delay: "-4s", drift: "20px", mobile: true },
  { left: "73%", size: 7, duration: "14s", delay: "-10s", drift: "-14px", mobile: false },
  { left: "77%", size: 6, duration: "15s", delay: "-10s", drift: "-18px", mobile: true },
  { left: "81%", size: 9, duration: "12s", delay: "-3s", drift: "19px", mobile: false },
  { left: "85%", size: 8, duration: "14s", delay: "-6s", drift: "14px", mobile: true },
  { left: "89%", size: 6, duration: "17s", delay: "-8s", drift: "-16px", mobile: false },
  { left: "93%", size: 7, duration: "16s", delay: "-12s", drift: "-15px", mobile: true },
  { left: "97%", size: 8, duration: "13s", delay: "-5s", drift: "12px", mobile: false },
];

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [postalActual, setPostalActual] = useState<CartaRecord | null>(null);

  const [pestanaActiva, setPestanaActiva] = useState<"postal" | "recientes">(
    "postal"
  );
  const [cartasRecientes, setCartasRecientes] = useState<CartaRecord[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(false);
  const [musicaActiva, setMusicaActiva] = useState(false);
  const reproductorRef = useRef<ReproductorCampanas | null>(null);

  async function cargarCartasRecientes() {
    setCargandoRecientes(true);
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCartasRecientes(Array.isArray(data.cartas) ? data.cartas : []);
      }
    } catch {
      // Silencioso para no interrumpir la experiencia si falla la recarga
    } finally {
      setCargandoRecientes(false);
    }
  }

  useEffect(() => {
    cargarCartasRecientes();
    return () => {
      reproductorRef.current?.destruir();
    };
  }, []);

  function alternarMusica() {
    if (!reproductorRef.current) {
      reproductorRef.current = new ReproductorCampanas();
    }
    if (musicaActiva) {
      reproductorRef.current.detener();
      setMusicaActiva(false);
    } else {
      reproductorRef.current.iniciar();
      setMusicaActiva(true);
    }
  }

  function aplicarSugerencia(texto: string) {
    setError(null);
    setCarta((prev) => {
      const base = prev.trim();
      if (!base) return texto.slice(0, MAX_CARTA_LENGTH);
      const combinado = `${base} ${texto}`;
      return combinado.slice(0, MAX_CARTA_LENGTH);
    });
  }

  async function manejarEnvio(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!nombre.trim() || !ciudad.trim() || !carta.trim()) {
      setError("Por favor completa tu nombre, tu ciudad y tu carta para Santa.");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombre.trim(),
          ciudad: ciudad.trim(),
          carta: carta.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ocurrió un problema al enviar tu carta.");
        return;
      }

      const postal: CartaRecord = data.carta ?? {
        id: String(Date.now()),
        nombre: nombre.trim(),
        ciudad: ciudad.trim(),
        carta: carta.trim(),
        respuesta: data.respuesta,
        createdAt: new Date().toISOString(),
      };
      setPostalActual(postal);
      setPestanaActiva("postal");
      await cargarCartasRecientes();
    } catch {
      setError("No pudimos conectar con el Polo Norte. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,_#1b4d37_0%,_#123526_55%,_#0b2218_100%)] text-[#2b1d16]">
      {/* Nieve sutil en el fondo */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {COPOS_NIEVE.map((copo, idx) => (
          <span
            key={idx}
            className={`snowflake ${copo.mobile ? "" : "hidden sm:block"}`}
            style={
              {
                left: copo.left,
                width: `${copo.size}px`,
                height: `${copo.size}px`,
                opacity: 0.85,
                "--duration": copo.duration,
                "--delay": copo.delay,
                "--drift": copo.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Encabezado */}
      <header className="relative z-10 overflow-hidden border-b border-amber-900/10 bg-[#fdf6e7]">
        <div
          className="reindeer-flight flex items-center gap-2 text-4xl opacity-90 sm:text-5xl"
          aria-hidden="true"
        >
          {Array.from({ length: 7 }).map((_, idx) => (
            <span key={idx}>🦌</span>
          ))}
          <svg
            viewBox="0 0 80 56"
            className="h-10 w-14 shrink-0 sm:h-12 sm:w-16"
            aria-hidden="true"
          >
            {/* Patines dorados del trineo (mirando a la izquierda) */}
            <path
              d="M12 40 C6 40 4 33 9 30 M10 44 L68 44 C73 44 76 40 74 36"
              fill="none"
              stroke="#b45309"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M24 38 L22 44 M54 38 L56 44"
              stroke="#b45309"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Saco de regalos */}
            <circle cx="52" cy="24" r="10" fill="#15803d" />
            <path
              d="M46 16 L58 16"
              stroke="#fbbf24"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Santa Claus en el trineo */}
            <circle cx="34" cy="18" r="6" fill="#fde68a" />
            <path d="M27 16 C28 9 39 9 40 16 Z" fill="#b91c1c" />
            <circle cx="41" cy="12" r="2.2" fill="#ffffff" />
            <path d="M28 20 C30 26 38 26 40 20 Z" fill="#ffffff" />
            {/* Cuerpo rojo del trineo con borde dorado */}
            <path
              d="M14 26 L62 26 C66 26 68 31 64 36 C60 40 24 40 18 36 C13 33 11 29 14 26 Z"
              fill="#b91c1c"
              stroke="#fbbf24"
              strokeWidth="2"
            />
          </svg>
        </div>
        <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 pt-14 pb-5 sm:flex-row sm:px-6 sm:pt-16 lg:px-8">
          <div className="flex items-center gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full bg-red-700 text-xl text-amber-100 shadow-sm"
              aria-hidden="true"
            >
              ✉️
            </span>
            <div>
              <h1 className="font-serif text-2xl font-bold tracking-tight text-red-900 sm:text-3xl">
                La Correspondencia de Santa
              </h1>
              <p className="text-sm text-stone-600">
                Servicio Postal del Polo Norte • Edición Navideña
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={alternarMusica}
              aria-pressed={musicaActiva}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                musicaActiva
                  ? "border-red-700/30 bg-red-700 text-white shadow-sm"
                  : "border-amber-900/20 bg-amber-50 text-stone-800 hover:bg-amber-100"
              }`}
            >
              <span aria-hidden="true">{musicaActiva ? "🔔" : "🔕"}</span>
              {musicaActiva ? "Campanas: Encendidas" : "Música de campanas"}
            </button>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-800/20 bg-emerald-900/10 px-3.5 py-1 text-xs font-semibold text-emerald-900">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Taller de Elfos Activo
            </div>
          </div>
        </div>
      </header>

      {/* Contenido principal en dos paneles */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Panel izquierdo: Formulario */}
          <section
            aria-label="Escribe tu carta para Santa"
            className="lg:col-span-6"
          >
            <div className="rounded-2xl border border-[#c2ad6b] bg-[#e3d296] p-6 shadow-md shadow-amber-950/10 sm:p-8">
              <div className="mb-6">
                <h2 className="font-serif text-2xl font-semibold text-red-900">
                  Escribe tu carta
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  Cuéntale a Santa quién eres, desde dónde escribes y qué
                  deseas para esta Navidad.
                </p>
              </div>

              <form onSubmit={manejarEnvio} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="nombre"
                      className="mb-1.5 block text-sm font-semibold text-stone-800"
                    >
                      Tu nombre
                    </label>
                    <input
                      id="nombre"
                      name="nombre"
                      type="text"
                      required
                      maxLength={80}
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej. Sofía"
                      className="w-full rounded-xl border border-stone-300 bg-[#fffcf8] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ciudad"
                      className="mb-1.5 block text-sm font-semibold text-stone-800"
                    >
                      Tu ciudad
                    </label>
                    <input
                      id="ciudad"
                      name="ciudad"
                      type="text"
                      required
                      maxLength={80}
                      value={ciudad}
                      onChange={(e) => setCiudad(e.target.value)}
                      placeholder="Ej. Monterrey"
                      className="w-full rounded-xl border border-stone-300 bg-[#fffcf8] px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="carta"
                      className="block text-sm font-semibold text-stone-800"
                    >
                      Tu carta para Santa
                    </label>
                    <span
                      className={`text-xs font-medium ${
                        carta.length >= MAX_CARTA_LENGTH
                          ? "text-red-700"
                          : "text-stone-500"
                      }`}
                    >
                      {carta.length}/{MAX_CARTA_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="carta"
                    name="carta"
                    required
                    rows={5}
                    maxLength={MAX_CARTA_LENGTH}
                    value={carta}
                    onChange={(e) => setCarta(e.target.value)}
                    placeholder="Querido Santa, este año..."
                    className="w-full resize-none rounded-xl border border-stone-300 bg-[#fffcf8] px-3.5 py-2.5 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                  />
                </div>

                {/* Chips de sugerencias rápidas */}
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Sugerencias rápidas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                      <button
                        key={sugerencia}
                        type="button"
                        onClick={() => aplicarSugerencia(sugerencia)}
                        className="rounded-full border border-amber-900/15 bg-amber-50/80 px-3 py-1.5 text-left text-xs font-medium text-stone-700 transition hover:border-red-700/40 hover:bg-red-50 hover:text-red-900"
                      >
                        + {sugerencia}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={enviando}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-400"
                >
                  {enviando ? (
                    <>
                      <span
                        className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
                        aria-hidden="true"
                      />
                      Los elfos están entregando tu carta...
                    </>
                  ) : (
                    "Enviar carta al Polo Norte"
                  )}
                </button>
              </form>
            </div>
          </section>

          {/* Panel derecho: Buzón postal navideño */}
          <section
            aria-label="Buzón postal navideño"
            className="lg:col-span-6"
          >
            <div className="flex h-full flex-col rounded-2xl border border-[#c2ad6b] bg-[#e3d296] p-6 shadow-md shadow-amber-950/10 sm:p-8">
              {/* Pestañas */}
              <div
                role="tablist"
                aria-label="Vistas del buzón"
                className="mb-6 flex rounded-xl bg-stone-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={pestanaActiva === "postal"}
                  onClick={() => setPestanaActiva("postal")}
                  className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    pestanaActiva === "postal"
                      ? "bg-white text-red-900 shadow-sm"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Postal de Santa
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pestanaActiva === "recientes"}
                  onClick={() => {
                    setPestanaActiva("recientes");
                    cargarCartasRecientes();
                  }}
                  className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    pestanaActiva === "recientes"
                      ? "bg-white text-red-900 shadow-sm"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Cartas recientes ({cartasRecientes.length})
                </button>
              </div>

              {/* Contenido de pestaña: Postal de Santa */}
              {pestanaActiva === "postal" && (
                <div className="flex flex-1 flex-col justify-center">
                  {enviando ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-900/20 bg-[#fffaf4] p-10 text-center">
                      <div className="mb-3 text-4xl" aria-hidden="true">
                        🛷
                      </div>
                      <p className="font-serif text-lg font-semibold text-red-900">
                        Los elfos están entregando tu carta...
                      </p>
                      <p className="mt-1 text-sm text-stone-600">
                        Preparando el sello del Polo Norte.
                      </p>
                    </div>
                  ) : postalActual ? (
                    <article className="postcard-border rounded-2xl p-2.5 shadow-md">
                      <div className="rounded-xl border border-amber-900/15 bg-[#fffcf7] p-6 sm:p-7">
                        <div className="mb-5 flex items-start justify-between gap-4 border-b border-amber-900/15 pb-4">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-emerald-800">
                              Correo Aéreo Oficial • Polo Norte
                            </p>
                            <h3 className="mt-1 font-serif text-xl font-bold text-red-900">
                              Para: {postalActual.nombre} ({postalActual.ciudad})
                            </h3>
                          </div>
                          <div className="flex items-center gap-2" aria-hidden="true">
                            <div className="hidden h-12 w-12 items-center justify-center rounded-full border border-dashed border-red-900/35 text-center text-[8px] font-bold uppercase leading-tight text-red-900/70 sm:flex">
                              Polo
                              <br />
                              Norte
                            </div>
                            <div className="flex h-16 w-14 flex-col items-center justify-center rounded-sm border-[3px] border-dotted border-red-800/60 bg-red-50/90 p-1 text-center shadow-xs">
                              <span className="text-xl">🎄</span>
                              <span className="text-[9px] font-bold uppercase tracking-tighter text-red-900">
                                25 DIC
                              </span>
                            </div>
                          </div>
                        </div>

                        <p className="font-handwriting whitespace-pre-line text-[22px] leading-relaxed text-stone-800 sm:text-2xl">
                          {postalActual.respuesta}
                        </p>

                        <div className="mt-6 flex items-end justify-between border-t border-amber-900/15 pt-4">
                          <div>
                            <p className="text-xs uppercase tracking-wider text-stone-500">
                              Con todo mi cariño,
                            </p>
                            <p className="font-handwriting text-2xl font-bold text-red-900">
                              Santa Claus, Polo Norte
                            </p>
                          </div>
                          <span className="text-xs text-stone-500">
                            {new Date(postalActual.createdAt).toLocaleTimeString(
                              "es-MX",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </span>
                        </div>
                      </div>
                    </article>
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-900/20 bg-[#fffaf4] p-10 text-center">
                      <div className="mb-3 text-4xl" aria-hidden="true">
                        📬
                      </div>
                      <h3 className="font-serif text-lg font-semibold text-stone-800">
                        Tu buzón está esperando
                      </h3>
                      <p className="mt-1 max-w-sm text-sm text-stone-600">
                        Envía tu carta desde el panel izquierdo y aquí aparecerá
                        la postal de respuesta de Santa Claus.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Contenido de pestaña: Cartas recientes */}
              {pestanaActiva === "recientes" && (
                <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                  {cargandoRecientes && cartasRecientes.length === 0 ? (
                    <p className="py-8 text-center text-sm text-stone-500">
                      Revisando el buzón del Polo Norte...
                    </p>
                  ) : cartasRecientes.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-amber-900/20 bg-[#fffaf4] p-8 text-center">
                      <p className="text-sm text-stone-600">
                        Aún no hay cartas en el buzón. ¡Sé el primero en
                        escribirle a Santa!
                      </p>
                    </div>
                  ) : (
                    cartasRecientes.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#c2ad6b] bg-[#e3d296] p-4 transition hover:border-red-700/40"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-red-900">
                            {item.nombre}{" "}
                            <span className="font-normal text-stone-500">
                              de {item.ciudad}
                            </span>
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setPostalActual(item);
                              setPestanaActiva("postal");
                            }}
                            className="text-xs font-semibold text-emerald-800 hover:underline"
                          >
                            Ver postal
                          </button>
                        </div>
                        <p className="line-clamp-2 text-sm text-stone-700">
                          “{item.respuesta}”
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
