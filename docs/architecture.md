# nokta-hoop architecture

`nokta-hoop` ucu birbirine bagli uc cekirdek katman olarak dusunur:

- `hoop-core` risk sinyallerini, uzman eskalasyonunu ve writeback kararini uretir.
- `hoop-call` canli gorusme ve transcript yasam dongusunu yonetir.
- `hoop-wiki` uzman bilgisini kalici markdown bilgi birikimine cevirir.

Bu katmanlarin ustunde iki servis bulunur:

- `token-server` mobil istemciye Stream token, mentor queue ve transcript API sunar.
- `hoop-proxy` SSE ve MCP benzeri event dagitimi icin hafif entegrasyon noktasi saglar.

Mobil uygulama `apps/mobile` altinda kalir ve sadece public API'lerle konusur.
Secret, Stream yetkisi ve insan kanal entegrasyonlari mobil uygulamaya inmez.
