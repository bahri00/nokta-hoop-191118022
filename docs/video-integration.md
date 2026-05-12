# video integration

Canli gorusme akisinda mobil uygulama dogrudan provider secret tasimaz.

- `apps/mobile` yalnizca `token-server` uzerinden Stream token alir.
- `packages/hoop-call` call kimligi, transcript parse ve export mantigini paylasir.
- `token-server` transcript baslatma, durdurma ve indirme endpoint'lerini proxy eder.

Bu yapi ileride avatar veya farkli senkron iletisim provider'lari eklense bile
mobil istemci yuzeyini sabit tutmayi amaclar.
