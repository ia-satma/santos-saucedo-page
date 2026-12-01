import { cmsPlainText } from "@shared/cmsText";
import { cmsText, cmsTextLabel } from "@/components/editorial/CmsText";
/* Lámina viva de una práctica: la figura interactiva a la izquierda, en su propio documento
   (public/v3/laminas/<id>.html, el mismo lienzo y motor del carnero de «Nuestra firma»), y a la derecha el
   texto que cambia con lo que hace el visitante. La lista le dice a la figura a qué pieza ir y la figura
   avisa en cuál está (también durante su recorrido al entrar). En el teléfono la figura queda fija arriba
   y el detalle se abre bajo el renglón elegido.
   Tres maneras de lista (24-11-2026, láminas comerciales, comerciales.ts):
   - piezas: una a la vez, con su detalle (compra, estancias y las de la demo del 9-11);
   - diagnóstico: el visitante marca varias situaciones; la figura cierra esos bloques y el resultado dice
     qué queda abierto;
   - despido: sueldo y antigüedad del caso, y la cuenta en cada parada del juicio.
   Las comerciales cierran con un enlace discreto a Contacto. */
import "./laminas-vivas.css";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { useCmsMedia } from "@/lib/cmsMedia";
import { useV3Content } from "@/v3/useV3Content";
import type { LanguageCode } from "@shared/constants";
import { cuentaDespido, MESES_DESPIDO } from "./comerciales";
import { obligaciones, editableVivasTexto, type VivaId, type VivaTexto, type VivasComun } from "./vivas";

/** Sube cuando cambie una figura: /v3 se guarda 30 días en el navegador */
const VERSION = 2;

/** El caso del despido: sueldo mensual y años de antigüedad que escribe el visitante */
type Caso = { sueldo: number; anios: number };

function Detalle({ L, C, i, caso }: { L: VivaTexto; C: VivasComun; i: number; caso: Caso }) {
  if (L.meses) {
    return (
      <>
        <h3>{cmsText(C.meses[i])}</h3>
        <ul>
          {obligaciones(i, C).map(([t, ley]) => <li key={t}>{cmsText(t)}<span className="lv-ley">{cmsText(ley)}</span></li>)}
        </ul>
        <dl className="lv-anio">
          <div><dt>{cmsText(C.todoElAnio)}</dt><dd>{cmsText(C.idse[0])}<span className="lv-ley">{cmsText(C.idse[1])}</span></dd></div>
        </dl>
      </>
    );
  }
  const p = L.piezas?.[i];
  if (!p) return null;
  if (L.despido) {
    const D = L.despido;
    const m = MESES_DESPIDO[i] ?? 0;
    const c = cuentaDespido(caso.sueldo, caso.anios, m);
    const vencidos = `${D.partes.vencidos} (${Math.min(m, 12)} × ${D.moneda(caso.sueldo)})`;
    return (
      <>
        <h3>{cmsText(p[0])}</h3>
        <p className="lv-monto"><span className="lv-monto__k">{cmsText(D.total)}</span><span className="lv-monto__n">{cmsText(D.moneda(c.total))}</span></p>
        <dl className="lv-cuenta">
          <div><dt>{cmsText(D.partes.indemnizacion)}</dt><dd>{cmsText(D.moneda(c.indemnizacion))}</dd></div>
          <div><dt>{cmsText(D.partes.prima)}</dt><dd>{cmsText(D.moneda(c.prima))}</dd></div>
          {m > 0 ? <div><dt>{cmsText(vencidos)}</dt><dd>{cmsText(D.moneda(c.vencidos))}</dd></div> : null}
          {c.intereses > 0 ? <div><dt>{cmsText(D.partes.intereses)}</dt><dd>{cmsText(D.moneda(c.intereses))}</dd></div> : null}
        </dl>
        <p className="lv-msj">{cmsText(p[1])}</p>
      </>
    );
  }
  return (
    <>
      <h3>{cmsText(p[0])}</h3>
      <dl>
        {(L.etiquetas || []).map((et, k) => (p[k + 1] ? <div key={et}><dt>{cmsText(et)}</dt><dd>{cmsText(p[k + 1])}</dd></div> : null))}
      </dl>
    </>
  );
}

/** Resultado del diagnóstico: cuántas situaciones están resueltas y qué entra por las abiertas */
function Resultado({ L, marcadas, tocado }: { L: VivaTexto; marcadas: boolean[]; tocado: boolean }) {
  const D = L.diagnostico;
  if (!D || !tocado) return null;
  const t = D.preguntas.length;
  const n = marcadas.filter(Boolean).length;
  const abiertas = D.preguntas.filter((_, i) => !marcadas[i]);
  return (
    <>
      <h3>{cmsText(D.resueltas.replace("{n}", String(n)).replace("{t}", String(t)))}</h3>
      {abiertas.length ? (
        <>
          <p className="lv-msj">{cmsText(D.abiertas.replace("{k}", String(abiertas.length)))}</p>
          <ul>{abiertas.map(([q, entra, ley]) => <li key={q}>{cmsText(entra)}<span className="lv-ley">{cmsText(ley)}</span></li>)}</ul>
        </>
      ) : <p className="lv-msj">{cmsText(D.cerrado)}</p>}
    </>
  );
}

export function LaminaViva({ id, n, total, lang, attrs, pestanas, oculta }: {
  id: VivaId;
  n: number;
  total: number;
  lang: LanguageCode;
  attrs: { lang?: string; dir?: "ltr" | "rtl" };
  /** varias láminas en una sola sección: la barra de pestañas va arriba y las demás quedan ocultas */
  pestanas?: ReactNode;
  oculta?: boolean;
}) {
  const { locale } = useV3Content();
  const { brand } = useCmsMedia();
  const editable = (locale as { laminasVivas?: unknown }).laminasVivas;
  const { L: textos, C, lang: idioma } = useMemo(() => editableVivasTexto(lang, editable), [lang, editable]);
  const L = textos[id];
  const D = L.diagnostico;
  const nombres = L.meses ? C.meses : D ? D.preguntas.map((p) => p[0]) : (L.piezas || []).map((p) => p[0]);
  const marco = useRef<HTMLIFrameElement>(null);
  const [activa, setActiva] = useState(0);
  const [cargada, setCargada] = useState(false);
  const [marcadas, setMarcadas] = useState<boolean[]>(() => nombres.map(() => false));
  const [tocado, setTocado] = useState(false);
  const [caso, setCaso] = useState<Caso>({ sueldo: 30000, anios: 5 });
  const comercial = !!L.cap;

  const enviar = (msg: Record<string, unknown>) => marco.current?.contentWindow?.postMessage({ lamina: id, ...msg }, "*");

  useEffect(() => {
    const oir = (e: MessageEvent) => {
      const d = e.data;
      if (!marco.current || e.source !== marco.current.contentWindow || !d || d.lamina !== id) return;
      if (typeof d.activa === "number" && d.activa >= 0) setActiva(Math.min(d.activa, nombres.length - 1));
    };
    window.addEventListener("message", oir);
    return () => window.removeEventListener("message", oir);
  }, [id, nombres.length]);

  // la figura del despido dibuja la prima de antigüedad en meses de sueldo
  const primaMeses = useMemo(() => cuentaDespido(caso.sueldo, caso.anios, 0).primaMeses, [caso]);
  useEffect(() => { if (cargada && L.despido) enviar({ prima: primaMeses }); }, [cargada, primaMeses]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (cargada && D && tocado) enviar({ marcadas: marcadas.flatMap((m, i) => (m ? [i] : [])) });
  }, [cargada, marcadas, tocado]); // eslint-disable-line react-hooks/exhaustive-deps

  const elegir = (i: number) => {
    setActiva(i);
    enviar({ ir: i });
  };
  const marcar = (i: number) => {
    setTocado(true);
    setMarcadas((m) => m.map((v, k) => (k === i ? !v : v)));
    elegir(i);
  };
  const cambiarCaso = (k: keyof Caso, v: string) => {
    const num = Number(v.replace(/[^\d]/g, ""));
    if (!Number.isFinite(num)) return;
    setCaso((c) => ({ ...c, [k]: k === "anios" ? Math.min(50, num) : Math.min(5_000_000, num) }));
  };

  // idioma: la figura no tiene palabras; el texto de al lado sí (español o inglés)
  const src = `${import.meta.env.BASE_URL}v3/laminas/${id}.html?v=${VERSION}`;
  const num = `${n}/${total}`;
  const rotulo = L.cap ?? `${C.lamina} ${num}`;
  const h = `lv-${id}-t`;
  // ir a la etiqueta (con el atributo lang del inglés si la página está en otro idioma)
  const atributos = idioma === "en" && lang !== "en" ? { lang: "en", dir: "ltr" as const } : attrs;
  const numero = (i: number) => (comercial ? String(i + 1).padStart(2, "0") : `${n}.${i + 1}`);
  const claseLista = L.meses ? "lv-piezas lv-piezas--meses" : D ? "lv-piezas lv-piezas--marcas" : "lv-piezas";

  return (
    <section className={pestanas ? "lv lv--grupo sobre-azul" : "lv sobre-azul"} id={`lamina-${id}`} data-lv={id} aria-labelledby={h}
      role={pestanas ? "tabpanel" : undefined} hidden={oculta} {...atributos}>
      {cmsText(pestanas)}
      <div className="lv-in">
        <div className="lv-cabeza">
          <p className="lv-cap">{cmsText(rotulo)}</p>
          <h2 className="lv-h" id={h}>{cmsText(L.titulo)}</h2>
          <p className="lv-entrada">{cmsText(L.entrada)}</p>
        </div>
        <div className="lv-figura">
          <div className="lv-marco">
            {!cargada ? <p className="lv-espera">{cmsText(C.espera)}</p> : null}
            <iframe ref={marco} src={src} title={`${cmsPlainText(L.titulo)}: ${cmsPlainText(C.figura)}`} loading="lazy" onLoad={() => setCargada(true)} />
          </div>
          <div className="lv-pie" aria-hidden="true"><span>{cmsText(L.pie[0])}</span><span>{cmsText(L.pie[1])}</span></div>
          <p className="lv-aria">{cmsText(L.aria)}</p>
        </div>
        <div className="lv-texto">
          {L.despido ? (
            <div className="lv-caso">
              <label>
                <span>{cmsText(L.despido.sueldo)}</span>
                <input inputMode="numeric" value={L.despido.moneda(caso.sueldo)} onChange={(e) => cambiarCaso("sueldo", e.target.value)} aria-describedby={`${h}-nota`} />
              </label>
              <label>
                <span>{cmsText(L.despido.antiguedad)}</span>
                <span className="lv-caso__anios">
                  <input inputMode="numeric" value={String(caso.anios)} onChange={(e) => cambiarCaso("anios", e.target.value)} />
                  <span aria-hidden="true">{cmsText(L.despido.anios)}</span>
                </span>
              </label>
            </div>
          ) : null}
          <p className="lv-instr">{cmsText(L.instruccion)}</p>
          <ol className={claseLista}>
            {nombres.map((nom, i) => {
              const on = i === activa;
              if (D) {
                const hecho = marcadas[i];
                return (
                  <li key={nom} data-on={on ? "" : undefined} data-hecho={hecho ? "" : undefined}>
                    <button type="button" className="lv-pieza lv-marca" aria-pressed={hecho}
                      onMouseEnter={() => { if (window.matchMedia("(hover: hover)").matches) elegir(i); }}
                      onFocus={() => elegir(i)} onClick={() => marcar(i)}>
                      <span className="lv-n">{cmsText(numero(i), false)}</span>
                      <span className="lv-nom">{cmsText(nom, false)}</span>
                      <span className="lv-estado">{cmsText(hecho ? D.si : D.no, false)}</span>
                    </button>
                  </li>
                );
              }
              return (
                <li key={nom} data-on={on ? "" : undefined}>
                  <button type="button" className="lv-pieza" aria-pressed={on}
                    onMouseEnter={(e) => { if (window.matchMedia("(hover: hover)").matches) elegir(i); else e.preventDefault(); }}
                    onFocus={() => elegir(i)} onClick={() => elegir(i)}>
                    <span className="lv-n">{cmsText(numero(i), false)}</span>
                    <span className="lv-nom">{cmsText(nom, false)}</span>
                  </button>
                  {/* teléfono: el detalle se abre bajo su renglón */}
                  {on && !L.meses ? <div className="lv-detalle lv-detalle--fila"><Detalle L={L} C={C} i={i} caso={caso} /></div> : null}
                </li>
              );
            })}
          </ol>
          {D ? (
            <div className="lv-detalle lv-detalle--diag" aria-live="polite" data-vacio={tocado ? undefined : ""}>
              <Resultado L={L} marcadas={marcadas} tocado={tocado} />
            </div>
          ) : (
            <div className={L.meses ? "lv-detalle lv-detalle--meses" : "lv-detalle lv-detalle--caja"} aria-live="polite">
              <Detalle L={L} C={C} i={activa} caso={caso} />
            </div>
          )}
          <p className="lv-cierre">{cmsText(L.cierre)}</p>
          {L.despido ? <p className="lv-fuente" id={`${h}-nota`}>{cmsText(L.despido.nota)}</p> : null}
          {L.fuente ? <p className="lv-fuente">{cmsText(L.fuente)}</p> : null}
          {comercial ? <p className="lv-cta"><Link href="/contact">{cmsText(C.cta, false)}</Link></p> : null}
        </div>
      </div>
      <div className="lv-cajetin" aria-hidden="true">
        <img src={brand.logoLight} alt="" width={86} height={14} />
        <span>{cmsText(rotulo)}</span>
        <span>{cmsText(C.lugar)}</span>
      </div>
    </section>
  );
}

/** Dos o más láminas en una sola sección, con pestañas arriba (Laboral: el diagnóstico y lo que cuesta un
    despido), para que no queden una encima de otra. Las dos se quedan montadas: al volver a una pestaña,
    conserva lo que el visitante marcó o escribió. */
export function LaminasPestanas({ ids, total, lang, attrs, numeros }: {
  ids: VivaId[];
  total: number;
  lang: LanguageCode;
  attrs: { lang?: string; dir?: "ltr" | "rtl" };
  numeros: Record<VivaId, number>;
}) {
  const { locale } = useV3Content();
  const editable = (locale as { laminasVivas?: unknown }).laminasVivas;
  const { L: textos, C } = useMemo(() => editableVivasTexto(lang, editable), [lang, editable]);
  const [actual, setActual] = useState(0);
  const [moverFoco, setMoverFoco] = useState(false);
  const base = useId();
  const tab = (panel: number, i: number) => `${base}-p${panel}-t${i}`;
  // la barra visible es la del panel activo: el foco pasa a su pestaña al cambiar con el teclado o el clic
  useEffect(() => {
    if (!moverFoco) return;
    document.getElementById(tab(actual, actual))?.focus();
    setMoverFoco(false);
  }, [actual, moverFoco]); // eslint-disable-line react-hooks/exhaustive-deps
  const ir = (i: number) => { setActual(((i % ids.length) + ids.length) % ids.length); setMoverFoco(true); };
  const teclas = (e: KeyboardEvent, i: number) => {
    if (e.key === "ArrowRight") { ir(i + 1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { ir(i - 1); e.preventDefault(); }
    else if (e.key === "Home") { ir(0); e.preventDefault(); }
    else if (e.key === "End") { ir(ids.length - 1); e.preventDefault(); }
  };
  const barra = (panel: number) => (
    <div className="lv-pestanas" role="tablist" aria-label={cmsTextLabel(C.tools)}>
      {ids.map((id, i) => (
        <button key={id} type="button" role="tab" id={tab(panel, i)} aria-selected={i === actual} aria-controls={`lamina-${id}`}
          tabIndex={i === actual ? 0 : -1} onClick={() => ir(i)} onKeyDown={(e) => teclas(e, i)}>
          <span className="lv-pestana__n">{cmsText(String(i + 1).padStart(2, "0"), false)}</span>
          <span>{cmsText(textos[id].cap, false)}</span>
        </button>
      ))}
    </div>
  );
  return (
    <>
      {ids.map((id, i) => (
        <LaminaViva key={id} id={id} n={numeros[id]} total={total} lang={lang} attrs={attrs} pestanas={barra(i)} oculta={i !== actual} />
      ))}
    </>
  );
}
