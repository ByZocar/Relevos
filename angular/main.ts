import { afterNextRender, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, inject, OnDestroy, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { activarOffline } from '../web/cabina.js';

gsap.registerPlugin(ScrollTrigger);

@Component({
  selector: 'onda-app',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: {
    '(window:online)': 'conectado.set(true)',
    '(window:offline)': 'conectado.set(false)',
    '(onda-render)': 'cambioDeVista($event)',
  },
  template: `
    <div class="scroll-progress" aria-hidden="true"></div>
    <onda-cabina></onda-cabina>
    <div class="offline-banner" role="status" [hidden]="conectado()">Sin conexión · guardado en este dispositivo</div>
  `,
})
class OndaApp implements OnDestroy {
  readonly conectado = signal(navigator.onLine);
  private readonly raiz = inject(ElementRef<HTMLElement>);
  private medios?: gsap.MatchMedia;

  constructor() {
    afterNextRender(() => {
      this.animar(true);
      activarOffline();
    });
  }

  cambioDeVista(evento: Event) {
    const cambio = evento as CustomEvent<{ navegacion: boolean }>;
    this.animar(cambio.detail.navegacion);
  }

  private animar(entrada: boolean) {
    this.medios?.revert();
    const raiz = this.raiz.nativeElement;
    if (!raiz.querySelector('#vista')) return;

    // Cada vista tiene sus propios disparadores y los libera al cambiar de pantalla.
    this.medios = gsap.matchMedia(raiz);
    this.medios.add('(prefers-reduced-motion: no-preference)', () => {
      if (entrada) {
        const elementos = gsap.utils.toArray('.hero-inner > *, .page-heading', raiz);
        gsap.from(elementos, { y: 14, opacity: 0, duration: 0.55, stagger: 0.065, ease: 'power2.out' });
      }
      gsap.fromTo('.scroll-progress', { scaleX: 0 }, {
        scaleX: 1, ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
      });
      const hero = raiz.querySelector('.hero');
      if (hero) {
        const salida = gsap.timeline({
          scrollTrigger: { trigger: hero, start: 'top top+=65', end: 'bottom top+=65', scrub: 0.55 },
        });
        salida.to('.hero-photo', { yPercent: 13, scale: 1.12, ease: 'none' }, 0)
          .to('.hero-meter i', { scaleY: 0.22, opacity: 0.25, stagger: { each: 0.019, from: 'center' }, ease: 'none' }, 0);
      }
      for (const seccion of gsap.utils.toArray<HTMLElement>('.overview, .report-card, .handoff', raiz)) {
        if (entrada && seccion.getBoundingClientRect().top > window.innerHeight) {
          gsap.from(seccion, {
            y: 18, opacity: 0.55, duration: 0.54, ease: 'power2.out',
            scrollTrigger: { trigger: seccion, start: 'top 95%', once: true },
          });
        }
      }
    });
  }

  ngOnDestroy() {
    this.medios?.revert();
  }
}

bootstrapApplication(OndaApp).catch(console.error);
