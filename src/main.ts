if (import.meta.env.MODE === 'harness' && location.hostname === '127.0.0.1') {
  void import('./harness').then(({ mount }) => mount(document.querySelector('main')!))
} else {
  void import('./shell').then(({ mount }) => mount(document.querySelector('main')!))
}
