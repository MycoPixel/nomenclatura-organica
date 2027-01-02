// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { genQuestion } from './lib';
import type { Config } from './lib';

const setCfg = (c: object) => localStorage.setItem('no:cfg', JSON.stringify(c));
const text = () => document.body.textContent ?? '';

const CHALLENGE_CFG: Config = { cat: '0', level: '0', mode: 'classic', kinds: [0], skeletal: false, substituents: ['metil', 'etil', 'n-propil', 'isopropil', 'sec-butil', 'isobutil', 'ter-butil', 'fluoro', 'cloro', 'bromo', 'yodo'] };

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  window.matchMedia = window.matchMedia ?? (((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia);
  window.scrollTo = (() => {}) as typeof window.scrollTo;
});
afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
  document.documentElement.removeAttribute('data-theme');
  document.querySelector('meta[name="theme-color"]')?.remove();
});

describe('interfaz', () => {
  it('tema: cambia el atributo del documento, la barra del navegador y se recuerda', () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Océano' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('ocean');
    expect(localStorage.getItem('no:theme')).toBe('"ocean"');
    expect(meta.getAttribute('content')).toBe('#071820');
    fireEvent.click(screen.getByRole('button', { name: 'Sistema' }));
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(localStorage.getItem('no:theme')).toBe('"auto"');
  });

  it('tema: recuerda la elección al volver a abrir la app', () => {
    localStorage.setItem('no:theme', '"lavender"');
    render(<App />);
    expect(document.documentElement.getAttribute('data-theme')).toBe('lavender');
    expect(screen.getByRole('button', { name: 'Lavanda' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('muestra el inicio y completa una partida clásica de 10 preguntas', () => {
    setCfg({ ...CHALLENGE_CFG, kinds: [0] });
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Nomenclatura orgánica' })).toBeTruthy();
    expect(text()).toContain('2-metilpentano');
    fireEvent.click(screen.getByRole('button', { name: 'Jugar' }));
    for (let i = 1; i <= 10; i++) {
      expect(text()).toContain(`${i}/10`);
      fireEvent.change(document.getElementById('ans') as HTMLInputElement, { target: { value: 'respuesta incorrecta' } });
      fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
      expect(text()).toContain('Incorrecto');
      expect(text()).toContain('Respuesta correcta:');
      fireEvent.click(screen.getByRole('button', { name: i === 10 ? 'Ver resultados' : 'Siguiente' }));
    }
    expect(text()).toContain('Para repasar');
    expect(screen.getByRole('button', { name: 'Jugar de nuevo' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Volver al inicio' }));
    expect(screen.getByRole('button', { name: /Repasar errores \(\d+\)/ })).toBeTruthy();
    const errs = JSON.parse(localStorage.getItem('no:err') ?? '[]');
    expect(errs.length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: `Repasar errores (${errs.length})` })).toBeTruthy();
  });

  it('suma puntos al escribir el nombre correcto en un desafío con semilla', () => {
    window.history.replaceState({}, '', '/?reto=TEST1&c=0&l=0&k=0');
    const q0 = genQuestion(CHALLENGE_CFG, { seed: 'TEST1', n: 0 });
    render(<App />);
    expect(screen.getByText('Desafío TEST1')).toBeTruthy();
    fireEvent.change(document.getElementById('ans') as HTMLInputElement, { target: { value: q0.q.named.name } });
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(text()).toContain('Correcto');
    expect(text()).toMatch(/Racha×1/);
    expect(JSON.parse(localStorage.getItem('no:stats') ?? '{}').correct).toBe(1);
    expect(localStorage.getItem('no:best')).toBeNull();
  });

  it('pistas: dos ayudas visuales y luego se desactiva el botón', () => {
    setCfg(CHALLENGE_CFG);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Jugar' }));
    fireEvent.click(screen.getByRole('button', { name: /Pista/ }));
    expect(text()).toContain('Se destaca la cadena principal.');
    fireEvent.click(screen.getByRole('button', { name: /Otra pista/ }));
    expect(text()).toContain('Se muestran la cadena principal y su numeración.');
    const more = screen.getByRole('button', { name: 'Sin más pistas' }) as HTMLButtonElement;
    expect(more.disabled).toBe(true);
  });

  it('alternativas: cuatro opciones y respuesta con un clic', () => {
    setCfg({ ...CHALLENGE_CFG, cat: '2', level: '1', mode: 'survival', kinds: [1] });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Jugar' }));
    const opts = document.querySelectorAll('.mc .choice');
    expect(opts.length).toBe(4);
    expect(text()).toContain('Vidas');
    fireEvent.click(opts[0]);
    expect(text()).toMatch(/Correcto|Incorrecto/);
  });

  it('elegir estructura: cuatro moléculas y explicación con pasos', () => {
    setCfg({ ...CHALLENGE_CFG, mode: 'practice', kinds: [2] });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Jugar' }));
    const opts = document.querySelectorAll('.mc.struct .choice');
    expect(opts.length).toBe(4);
    expect(opts[0].querySelector('svg')).toBeTruthy();
    fireEvent.click(opts[0]);
    expect(text()).toMatch(/Correcto|Incorrecto/);
    expect(text()).toContain('Cadena principal');
    fireEvent.click(screen.getByRole('button', { name: /Numeración/ }));
    expect(text()).toMatch(/doble enlace manda|sustituyentes reciben/);
  });

  it('guía de nomenclatura: se abre, marca la estadística y vuelve', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Guía de nomenclatura' }));
    expect(screen.getByRole('heading', { name: 'Guía de nomenclatura' })).toBeTruthy();
    expect(text()).toContain('Cadena principal: prefijos');
    expect(text()).toContain('Sustituyentes frecuentes');
    expect(document.querySelectorAll('.sub-diagram')).toHaveLength(11);
    const diagramLines = (name: string) => Array.from(
      screen.getByRole('img', { name: `Estructura del grupo ${name}; R representa el resto de la molécula` }).querySelectorAll('line')
    );
    expect(diagramLines('metil')).toHaveLength(1);
    expect(diagramLines('etil')).toHaveLength(2);
    expect(diagramLines('etil').some(line => line.getAttribute('y1') !== line.getAttribute('y2'))).toBe(true);
    expect(diagramLines('n-propil')).toHaveLength(3);
    expect(diagramLines('n-propil').filter(line => line.getAttribute('y1') !== line.getAttribute('y2'))).toHaveLength(2);
    for (const [name, count] of [['isopropil', 3], ['sec-butil', 4], ['isobutil', 4], ['ter-butil', 4]] as const) {
      expect(diagramLines(name)).toHaveLength(count);
    }
    expect(screen.getByRole('img', { name: 'Estructura del grupo n-propil; R representa el resto de la molécula' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Estructura del grupo isopropil; R representa el resto de la molécula' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Estructura del grupo ter-butil; R representa el resto de la molécula' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Estructura del grupo cloro; R representa el resto de la molécula' })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('no:stats') ?? '{}').guideOpened).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '← Volver' }));
    expect(screen.getByRole('button', { name: 'Jugar' })).toBeTruthy();
  });

  it('panel de aprendizaje: muestra estadísticas persistidas y permite volver', () => {
    localStorage.setItem('no:stats', JSON.stringify({ answered: 8, correct: 5, wrong: 3, games: 2, byCat: { '0': 3, '1': 1, '2': 1, '3': 0 }, byLevel: { '0': 2, '1': 2, '2': 1 }, byKind: { write: 3, name: 1, structure: 1 }, noHintCorrect: 4, fastCorrect: 2, bestStreak: 3, reviewFixed: 1 }));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Mi aprendizaje' }));
    expect(screen.getByRole('heading', { name: 'Mi aprendizaje' })).toBeTruthy();
    expect(text()).toContain('Precisión global');
    expect(text()).toContain('63%');
    expect(text()).toContain('Aciertos por categoría');
    expect(text()).toContain('Errores corregidos');
    fireEvent.click(screen.getByRole('button', { name: '← Volver' }));
    expect(screen.getByRole('button', { name: 'Jugar' })).toBeTruthy();
  });

  it('logros: el interruptor los activa y se recuerda', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Logros' }));
    const sw = screen.getByRole('switch', { name: /Activar logros/ });
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(text()).toContain('desactivados');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(localStorage.getItem('no:achOn')).toBe('true');
    expect(text()).toContain('Logro secreto');
    expect(text()).toContain('Químico platino');
    fireEvent.click(screen.getByRole('button', { name: '← Volver' }));
    expect(screen.getByRole('button', { name: /Logros 0\/\d+/ })).toBeTruthy();
  });

  it('logros activados: un acierto muestra el aviso «Primer nombre»', () => {
    localStorage.setItem('no:achOn', 'true');
    window.history.replaceState({}, '', '/?reto=ACH1&c=0&l=0&k=0');
    const q0 = genQuestion(CHALLENGE_CFG, { seed: 'ACH1', n: 0 });
    render(<App />);
    fireEvent.change(document.getElementById('ans') as HTMLInputElement, { target: { value: q0.q.named.name } });
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(document.querySelector('.toasts')?.textContent).toContain('Primer nombre');
    expect(JSON.parse(localStorage.getItem('no:ach') ?? '{}').primer_nombre).toBeTruthy();
  });

  it('logros desactivados: se registran estadísticas pero no hay avisos', () => {
    setCfg(CHALLENGE_CFG);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Jugar' }));
    fireEvent.change(document.getElementById('ans') as HTMLInputElement, { target: { value: 'mal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(document.querySelector('.toasts')?.textContent).toBe('');
    expect(JSON.parse(localStorage.getItem('no:stats') ?? '{}').answered).toBe(1);
    expect(localStorage.getItem('no:ach')).toBeNull();
  });

  it('copia de progreso: importar un código combina récords y errores', () => {
    const item = genQuestion(CHALLENGE_CFG, { seed: 'ERR' }).item;
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Copia de progreso' }));
    const code = JSON.stringify({ app: 'nomenclatura-organica', v: 2, best: { classic: 999 }, errs: [item], stats: { correct: 3 }, ach: {}, achOn: false });
    fireEvent.change(document.getElementById('importcode') as HTMLTextAreaElement, { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Importar código' }));
    expect(text()).toContain('Importado');
    expect(text()).toContain('Errores agregados al repaso: 1');
    expect(text()).toContain('Récords mejorados: 1');
    fireEvent.click(screen.getByRole('button', { name: '← Volver' }));
    expect(text()).toContain('999');
    expect(screen.getByRole('button', { name: /Repasar errores \(1\)/ })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('no:best') ?? '{}').classic).toBe(999);
  });

  it('copia de progreso: un código inválido muestra el error y no cambia nada', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Copia de progreso' }));
    fireEvent.change(document.getElementById('importcode') as HTMLTextAreaElement, { target: { value: '{"app":"otra"}' } });
    fireEvent.click(screen.getByRole('button', { name: 'Importar código' }));
    expect(text()).toContain('no es un respaldo de Nomenclatura orgánica');
    expect(localStorage.getItem('no:best')).toBeNull();
  });

  it('borrar avance: advierte, permite cancelar y solo borra al confirmar', () => {
    localStorage.setItem('no:best', JSON.stringify({ classic: 123 }));
    localStorage.setItem('no:err', JSON.stringify([genQuestion(CHALLENGE_CFG, { seed: 'DEL' }).item]));
    localStorage.setItem('no:stats', JSON.stringify({ answered: 5 }));
    localStorage.setItem('no:ach', JSON.stringify({ primer_nombre: '2026-01-01T00:00:00.000Z' }));
    localStorage.setItem('no:achOn', 'true');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Copia de progreso' }));
    fireEvent.click(screen.getByRole('button', { name: 'Borrar todo el avance' }));
    expect(text()).toContain('Esta acción no se puede deshacer');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(text()).not.toContain('Esta acción no se puede deshacer');
    expect(localStorage.getItem('no:best')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Borrar todo el avance' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí, borrar todo' }));
    for (const key of ['no:best', 'no:err', 'no:stats', 'no:ach']) expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem('no:achOn')).toBe('true');
    expect(text()).toContain('Se borró todo el avance');
    fireEvent.click(screen.getByRole('button', { name: '← Volver' }));
    expect(text()).not.toMatch(/Repasar errores/);
    expect(text()).toMatch(/Clásico\s*—/);
  });

  it('configuración: categoría, nivel, modo y tipos se guardan y no se pueden quedar sin tipos', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('radio', { name: /^Cicloalcanos/ }));
    expect(JSON.parse(localStorage.getItem('no:cfg') ?? '{}').cat).toBe('1');
    fireEvent.click(screen.getByRole('radio', { name: /^Alquenos/ }));
    expect(JSON.parse(localStorage.getItem('no:cfg') ?? '{}').cat).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: /^Escribir el nombre/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Elegir el nombre/ }));
    expect(JSON.parse(localStorage.getItem('no:cfg') ?? '{}').kinds).toEqual([2]);
    fireEvent.click(screen.getByRole('button', { name: /^Elegir la estructura/ }));
    expect(JSON.parse(localStorage.getItem('no:cfg') ?? '{}').kinds).toEqual([2]);
  });
});
