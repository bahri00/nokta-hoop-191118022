# hoop protocol

Planlanan hoop protokolu uc asamali bir akis izler:

1. `detect`: `hoop-core` kullanici sorusunda risk veya uzman ihtiyaci algilar.
2. `escalate`: ilgili kanal veya canli gorusme oturumu icin event uretilir.
3. `writeback`: sonuc `hoop-wiki` tarafinda kalici bilgiye donusturulur.

`services/hoop-proxy` bu akista event yayinlayici olarak davranir:

- `GET /events` aktif istemciler icin SSE akisi acar.
- `POST /events` yeni loop event'lerini yayinlar.
- `GET /health` servis canliligini raporlar.

Bu dosya bir uygulama sozlesmesi baslangicidir; Slack, WhatsApp ve email
adapter detaylari daha sonra ayni event sekline map edilecektir.
